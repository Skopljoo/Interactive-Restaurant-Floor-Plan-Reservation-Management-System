/**
 * Supabase Realtime Listener Setup for Millisecond Floor Plan Synchronization
 * Connects PostgreSQL CDC (Change Data Capture) directly into the Zustand state.
 */

import { RealtimeChannel } from '@supabase/supabase-js';
import { useFloorPlanStore } from '../../store/floorplan-store';
import { TableLiveState } from '../../types/floorplan';

// Lightweight dummy Supabase client interface for skeleton & decoupling
interface SupabaseClientLike {
  channel: (name: string) => {
    on: (
      type: string,
      filter: { event: string; schema: string; table: string; filter?: string },
      callback: (payload: { new: Record<string, unknown> }) => void
    ) => SupabaseChannelLike;
  };
}

interface SupabaseChannelLike {
  on: (
    type: string,
    filter: { event: string; schema: string; table: string; filter?: string },
    callback: (payload: { new: Record<string, unknown> }) => void
  ) => SupabaseChannelLike;
  subscribe: (callback?: (status: string) => void) => RealtimeChannel | unknown;
  unsubscribe: () => void;
}

/**
 * Initializes real-time listener for a specific restaurant's tables.
 * Whenever any waiter, POS terminal, or guest alters a table state in Postgres,
 * this channel pushes the change to all connected clients in <50ms.
 */
export function setupTableRealtimeSubscription(
  supabase: SupabaseClientLike,
  restaurantId: string
) {
  const store = useFloorPlanStore.getState();
  const channelName = `realtime-restaurant-${restaurantId}`;

  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*', // Listen for INSERT, UPDATE, DELETE
        schema: 'public',
        table: 'table_states',
        filter: `restaurant_id=eq.${restaurantId}`,
      },
      (payload) => {
        if (!payload.new) return;

        const row = payload.new;
        const mappedState: TableLiveState = {
          tableId: row.table_id as string,
          restaurantId: row.restaurant_id as string,
          status: row.status as any,
          guestCount: Number(row.guest_count || 0),
          assignedWaiterId: (row.assigned_waiter_id as string) || null,
          activeReservationId: (row.active_reservation_id as string) || null,
          posTicketId: (row.pos_ticket_id as string) || null,
          totalAmountPending: Number(row.total_amount_pending || 0),
          notes: (row.notes as string) || null,
          lastStatusChange: (row.last_status_change as string) || new Date().toISOString(),
        };

        // Instantly push into Zustand state across all components
        store.onRemoteStateReceived(mappedState);
      }
    )
    .subscribe((status: string) => {
      console.log(`[Supabase Realtime] Channel ${channelName} status:`, status);
    });

  return () => {
    channel.unsubscribe();
  };
}

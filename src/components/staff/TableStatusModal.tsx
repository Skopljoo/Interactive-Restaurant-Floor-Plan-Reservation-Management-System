'use client';

import React, { useState } from 'react';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import { TableStatus } from '../../types/floorplan';

interface TableStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerateQrClick?: (tableId: string) => void;
}

export const TableStatusModal: React.FC<TableStatusModalProps> = ({
  isOpen,
  onClose,
  onGenerateQrClick,
}) => {
  const {
    selectedTableId,
    tables,
    tableStates,
    updateTableStatusOptimistic,
    setSelectedTable,
  } = useFloorPlanStore();

  const [isUpdating, setIsUpdating] = useState(false);
  const [notes, setNotes] = useState('');

  if (!isOpen || !selectedTableId) return null;

  const currentTable = tables.find((t) => t.id === selectedTableId);
  if (!currentTable) return null;

  const currentState = tableStates[selectedTableId] || {
    tableId: selectedTableId,
    restaurantId: '',
    status: 'FREE',
    guestCount: 0,
    lastStatusChange: new Date().toISOString(),
  };

  const handleStatusChange = async (newStatus: TableStatus) => {
    setIsUpdating(true);
    try {
      await updateTableStatusOptimistic(
        selectedTableId,
        newStatus,
        {
          notes: notes || currentState.notes,
        },
        async (state) => {
          // In production: Supabase RPC or API Route call:
          // await supabase.from('table_states').upsert(state);
          console.log('Synchronized to database via Supabase/WebSocket:', state);
        }
      );
    } catch (err) {
      console.error('Failed to change status:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const statusOptions: TableStatus[] = ['FREE', 'RESERVED', 'OCCUPIED', 'BILL_PENDING', 'PAID'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold tracking-tight text-white">
                Sto {currentTable.tableNumber}
              </h3>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                  TABLE_STATUS_COLORS[currentState.status].badge
                }`}
              >
                {TABLE_STATUS_COLORS[currentState.status].label.split(' ')[0]}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Kapacitet: {currentTable.capacity} osoba | Oblik: {currentTable.shape}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedTable(null);
              onClose();
            }}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            ✕
          </button>
        </div>

        {/* Status Buttons Grid */}
        <div className="space-y-2 mb-6">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
            Promijeni Status Stola (Real-time Sync)
          </label>
          <div className="grid grid-cols-1 gap-2">
            {statusOptions.map((st) => {
              const info = TABLE_STATUS_COLORS[st];
              const isCurrent = currentState.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusChange(st)}
                  className={`flex items-center justify-between p-3 rounded-xl border text-sm font-medium transition-all ${
                    isCurrent
                      ? 'border-white bg-slate-800 ring-2 ring-blue-500/50 shadow-md'
                      : 'border-slate-800 bg-slate-800/40 hover:bg-slate-800/90 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: info.bg, boxShadow: `0 0 8px ${info.glow}` }}
                    />
                    <span>{info.label}</span>
                  </div>
                  {isCurrent && (
                    <span className="text-xs text-blue-400 font-semibold uppercase">Aktivan</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onGenerateQrClick?.(currentTable.id)}
            className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition border border-slate-700 flex items-center justify-center gap-2"
          >
            <span>📱</span> Preuzmi QR Kod
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedTable(null);
              onClose();
            }}
            className="py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition shadow-lg shadow-blue-500/20"
          >
            Zatvori
          </button>
        </div>
      </div>
    </div>
  );
};

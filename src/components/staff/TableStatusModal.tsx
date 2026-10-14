'use client';

import React, { useState } from 'react';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import { TableStatus } from '../../types/floorplan';
import { QrCode, Receipt, Utensils, Clock, CheckCircle } from 'lucide-react';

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
    activeOrders,
    currency,
    updateTableStatusOptimistic,
    updateOrderStatus,
    setSelectedTable,
  } = useFloorPlanStore();

  const [isUpdating, setIsUpdating] = useState(false);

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

  const tableOrders = activeOrders[selectedTableId] || [];

  const handleStatusChange = async (newStatus: TableStatus) => {
    setIsUpdating(true);
    try {
      await updateTableStatusOptimistic(
        selectedTableId,
        newStatus,
        {},
        async (state) => {
          console.log('Status synchronized:', state);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn font-sans">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 text-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold tracking-tight text-white font-mono">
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
              Kapacitet: {currentTable.capacity} osoba &bull; Oblik: {currentTable.shape}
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

        {/* Live Guest Orders Section (If any order was sent from guest mobile menu) */}
        {tableOrders.length > 0 && (
          <div className="mb-5 p-4 rounded-2xl bg-sky-950/40 border border-sky-800/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-sky-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300 font-mono">
                  Gost Narudžbe sa QR Menija ({tableOrders.length})
                </h4>
              </div>
              <span className="text-xs font-bold text-white font-mono bg-sky-500/20 px-2 py-0.5 rounded border border-sky-500/30">
                Ukupno:{' '}
                {tableOrders.reduce((sum, o) => sum + o.totalAmount, 0).toFixed(2)} {currency}
              </span>
            </div>

            <div className="space-y-2">
              {tableOrders.map((order, oIdx) => (
                <div key={order.id || oIdx} className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-400 border-b border-slate-800/60 pb-1">
                    <span className="font-mono">Ticket #{order.id.slice(-4).toUpperCase()}</span>
                    <span className="text-[10px] bg-emerald-500/15 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/30 font-bold">
                      {order.status}
                    </span>
                  </div>

                  {/* Items */}
                  <div className="space-y-1">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-slate-200">
                        <span>
                          {it.quantity}x {it.item.name}
                        </span>
                        <span className="font-mono text-slate-400">
                          {(it.item.price * it.quantity).toFixed(2)} {currency}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.notes && (
                    <p className="text-[11px] text-amber-300/90 italic bg-amber-950/30 p-1.5 rounded border border-amber-900/40">
                      Napomena: &ldquo;{order.notes}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Status Buttons Grid */}
        <div className="space-y-2 mb-5">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block font-mono">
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
                      ? 'border-white bg-slate-800 ring-2 ring-sky-500/50 shadow-md'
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
                    <span className="text-xs text-sky-400 font-semibold uppercase font-mono">
                      Aktivan
                    </span>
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
            className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded-xl text-xs font-semibold transition border border-sky-800/50 flex items-center justify-center gap-2"
          >
            <QrCode className="w-4 h-4 text-sky-400" />
            <span>Prikaži & Printaj QR Kod</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedTable(null);
              onClose();
            }}
            className="py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition shadow-lg shadow-sky-500/20"
          >
            Zatvori
          </button>
        </div>
      </div>
    </div>
  );
};

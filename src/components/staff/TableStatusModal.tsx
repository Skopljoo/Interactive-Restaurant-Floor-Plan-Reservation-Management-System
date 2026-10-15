'use client';

import React, { useState, useEffect } from 'react';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import { TableStatus } from '../../types/floorplan';
import {
  QrCode,
  Receipt,
  Utensils,
  Clock,
  CheckCircle,
  Plus,
  Minus,
  DollarSign,
  Coffee,
  Pizza,
  Wine,
  UserCheck,
  X,
  CreditCard,
} from 'lucide-react';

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
    addOrderItemQuick,
    settleTableBill,
    setSelectedTable,
  } = useFloorPlanStore();

  const [isUpdating, setIsUpdating] = useState(false);
  const [elapsedMinutes, setElapsedMinutes] = useState(24);

  // Live timer effect
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setElapsedMinutes((prev) => prev + 1);
    }, 60000);
    return () => clearInterval(interval);
  }, [isOpen]);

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
  const totalAmount = currentState.totalAmountPending || tableOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const handleStatusChange = async (newStatus: TableStatus) => {
    setIsUpdating(true);
    try {
      await updateTableStatusOptimistic(selectedTableId, newStatus, {
        guestCount: newStatus === 'FREE' ? 0 : currentState.guestCount || 2,
      });
    } catch (err) {
      console.error('Failed to change status:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleGuestCountChange = (delta: number) => {
    const newCount = Math.max(0, Math.min(currentTable.capacity + 2, (currentState.guestCount || 0) + delta));
    updateTableStatusOptimistic(selectedTableId, currentState.status, { guestCount: newCount });
  };

  const statusOptions: TableStatus[] = ['FREE', 'OCCUPIED', 'RESERVED', 'BILL_PENDING', 'PAID'];

  const quickMenuItems = [
    { name: 'Espresso Barcaffè', price: 3.0, category: 'Topli napici', icon: Coffee },
    { name: 'Sarajevski Ćevapi (10)', price: 12.0, category: 'Glavna jela', icon: Utensils },
    { name: 'Pizza Capricciosa', price: 14.0, category: 'Pizze', icon: Pizza },
    { name: 'Teleći medaljoni', price: 24.0, category: 'Specijaliteti', icon: Utensils },
    { name: 'Vranac Pro Corde 0.75l', price: 35.0, category: 'Vina', icon: Wine },
    { name: 'Točeno Pivo 0.5l', price: 5.5, category: 'Pivo', icon: Wine },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fadeIn font-sans text-slate-100">
      <div className="relative w-full max-w-xl bg-[#16161a] border border-[#27272a] rounded-3xl shadow-2xl p-6 text-white max-h-[92vh] overflow-y-auto space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#27272a] pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-xl font-bold tracking-tight text-white font-mono">
                Sto {currentTable.tableNumber}
              </h3>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                  TABLE_STATUS_COLORS[currentState.status].badge
                }`}
              >
                {TABLE_STATUS_COLORS[currentState.status].label}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Kapacitet: <strong className="text-white">{currentTable.capacity} osoba</strong> &bull; Oblik:{' '}
              <strong className="text-white capitalize">{currentTable.shape}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedTable(null);
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-[#27272a] hover:bg-[#3f3f46] text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Timer & Occupancy Summary (Req 3) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {/* Timer Card */}
          <div className="p-3 bg-[#1e1e24] rounded-2xl border border-[#2d2d34]">
            <span className="text-[10px] text-slate-400 uppercase font-mono block mb-1 flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-400" />
              <span>Tajmer Zauzetosti:</span>
            </span>
            <span className="text-base font-bold font-mono text-white">
              {currentState.status === 'FREE' ? '0 min' : `${elapsedMinutes} min`}
            </span>
            <span className="text-[9px] text-slate-400 block mt-0.5">
              {currentState.status === 'OCCUPIED' ? 'Gosti aktivno sjede' : 'Status ažuriran'}
            </span>
          </div>

          {/* Guest Count Selector */}
          <div className="p-3 bg-[#1e1e24] rounded-2xl border border-[#2d2d34]">
            <span className="text-[10px] text-slate-400 uppercase font-mono block mb-1 flex items-center gap-1">
              <UserCheck className="w-3 h-3 text-sky-400" />
              <span>Broj Gostiju:</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleGuestCountChange(-1)}
                className="w-6 h-6 rounded bg-[#27272a] hover:bg-[#323238] flex items-center justify-center text-slate-300"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-base font-bold font-mono text-white w-6 text-center">
                {currentState.guestCount || 0}
              </span>
              <button
                type="button"
                onClick={() => handleGuestCountChange(1)}
                className="w-6 h-6 rounded bg-[#27272a] hover:bg-[#323238] flex items-center justify-center text-slate-300"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <span className="text-[9px] text-slate-400 block mt-0.5">Max {currentTable.capacity} mjesta</span>
          </div>

          {/* Current Bill Total */}
          <div className="p-3 bg-[#1e1e24] rounded-2xl border border-[#2d2d34] col-span-2 sm:col-span-1">
            <span className="text-[10px] text-slate-400 uppercase font-mono block mb-1 flex items-center gap-1">
              <Receipt className="w-3 h-3 text-emerald-400" />
              <span>Iznos Računa:</span>
            </span>
            <span className="text-base font-bold font-mono text-emerald-400">
              {totalAmount.toFixed(2)} {currency}
            </span>
            <span className="text-[9px] text-slate-400 block mt-0.5">
              {tableOrders.length} narudžbi
            </span>
          </div>
        </div>

        {/* Status Switcher Buttons (Req 3: Slobodan, Zauzet, Rezervisan, Račun izdat) */}
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block font-mono mb-2">
            Promijeni Status Stola (1-Klik):
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {statusOptions.map((st) => {
              const info = TABLE_STATUS_COLORS[st];
              const isCurrent = currentState.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusChange(st)}
                  className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                    isCurrent
                      ? 'border-white bg-[#26262e] ring-2 ring-sky-500/50 shadow-md font-bold text-white'
                      : 'border-[#2d2d34] bg-[#1e1e24] hover:bg-[#27272e] text-slate-300'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: info.bg, boxShadow: `0 0 6px ${info.glow}` }}
                  />
                  <span className="text-[10px] leading-tight font-mono">{info.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Add Menu Items (Req 3: Dodjeljivanje aktivnih narudžbi i artikala) */}
        <div className="p-4 bg-[#1e1e24] rounded-2xl border border-[#2d2d34] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase font-mono">
              <Utensils className="w-3.5 h-3.5 text-amber-400" />
              <span>Brzo Dodavanje Artikala u Narudžbu:</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Klikni za dodavanje</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {quickMenuItems.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => addOrderItemQuick(currentTable.id, item.name, item.price, item.category)}
                className="p-2 bg-[#16161a] hover:bg-[#25252e] border border-[#2d2d34] hover:border-sky-500/50 rounded-xl text-left transition flex items-center justify-between group"
              >
                <div className="truncate mr-1">
                  <div className="text-[11px] font-bold text-slate-200 group-hover:text-white truncate">
                    {item.name}
                  </div>
                  <div className="text-[10px] font-mono text-emerald-400 font-bold">
                    +{item.price.toFixed(2)} {currency}
                  </div>
                </div>
                <div className="w-5 h-5 rounded bg-[#27272a] flex items-center justify-center text-slate-400 group-hover:bg-sky-600 group-hover:text-white shrink-0">
                  <Plus className="w-3 h-3" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Active Orders List */}
        {tableOrders.length > 0 && (
          <div className="p-4 rounded-2xl bg-sky-950/20 border border-sky-800/40 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-sky-300 font-mono">
              <span>Aktivne Stavke Narudžbe ({tableOrders.length})</span>
              <span className="text-white">Ukupno: {totalAmount.toFixed(2)} {currency}</span>
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
              {tableOrders.map((ord, idx) => (
                <div key={ord.id || idx} className="flex justify-between py-1 border-b border-sky-900/30 text-slate-300">
                  <span>{ord.items.map((i) => `${i.quantity}x ${i.item.name}`).join(', ')}</span>
                  <span className="font-mono text-white font-bold">{ord.totalAmount.toFixed(2)} {currency}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Actions: Issue Bill / Settle & Free Table */}
        <div className="pt-2 border-t border-[#27272a] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleStatusChange('BILL_PENDING')}
              className="py-2 px-3 bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
              <span>Izdaj Račun</span>
            </button>

            <button
              type="button"
              onClick={() => settleTableBill(currentTable.id)}
              className="py-2 px-3 bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>Naplati i Oslobodi Sto</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onGenerateQrClick?.(currentTable.id)}
              className="py-2 px-3 bg-[#27272a] hover:bg-[#323238] border border-[#3f3f46] text-slate-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5 text-sky-400" />
              <span>QR Kod</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedTable(null);
                onClose();
              }}
              className="py-2 px-4 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition shadow-md shadow-sky-600/20"
            >
              Zatvori
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

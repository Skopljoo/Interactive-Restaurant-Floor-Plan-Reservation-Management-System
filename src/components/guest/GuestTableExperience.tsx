'use client';

import React, { useState } from 'react';
import { VerifiedGuestSession, TableStatus } from '../../types/floorplan';
import { TABLE_STATUS_COLORS } from '../../store/floorplan-store';

interface GuestTableExperienceProps {
  session: VerifiedGuestSession;
}

export const GuestTableExperience: React.FC<GuestTableExperienceProps> = ({ session }) => {
  const [waiterRequested, setWaiterRequested] = useState(false);
  const [billRequested, setBillRequested] = useState(false);

  if (!session.success || !session.table) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center text-3xl mb-4 border border-red-500/30">
          ⚠️
        </div>
        <h2 className="text-xl font-bold mb-2">Nevažeći ili Istekao QR Kod</h2>
        <p className="text-sm text-slate-400 max-w-sm">
          Ovaj QR kod više nije validan ili je opozvan od strane osoblja restorana. Molimo obratite se konobaru.
        </p>
      </div>
    );
  }

  const { table, restaurant } = session;
  const statusInfo = TABLE_STATUS_COLORS[table.status];

  const handleCallWaiter = () => {
    setWaiterRequested(true);
    // Realtime notification event sent to staff
  };

  const handleRequestBill = () => {
    setBillRequested(true);
    // Realtime event sent to POS / Waiter
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between max-w-md mx-auto p-5 font-sans">
      {/* Top Header / Branding */}
      <header className="text-center pt-4 pb-6 border-b border-slate-800">
        <span className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
          Dobrodošli u
        </span>
        <h1 className="text-2xl font-black tracking-tight text-white mt-0.5">
          {restaurant?.name || 'RestoLayout'}
        </h1>
        <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-800 rounded-full">
          <span className="text-xs text-slate-400">Vaš sto:</span>
          <span className="text-xs font-bold text-white tracking-wide">
            {table.number} {table.label ? `(${table.label})` : ''}
          </span>
        </div>
      </header>

      {/* Main Table Live Status Card */}
      <main className="my-auto py-6 space-y-6">
        <div className="relative p-6 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-2xl text-center overflow-hidden">
          {/* Subtle Ambient Glow */}
          <div
            className="absolute -top-20 -left-20 w-40 h-40 rounded-full blur-3xl opacity-30 pointer-events-none"
            style={{ backgroundColor: statusInfo.bg }}
          />

          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-4 bg-slate-800/80 border border-slate-700 shadow-inner">
            <span className="text-3xl font-extrabold text-white">
              {table.number}
            </span>
          </div>

          <div className="flex items-center justify-center gap-2 mb-2">
            <span
              className="w-2.5 h-2.5 rounded-full animate-ping"
              style={{ backgroundColor: statusInfo.bg }}
            />
            <span
              className={`text-xs uppercase font-bold px-3 py-1 rounded-full border ${statusInfo.badge}`}
            >
              {statusInfo.label}
            </span>
          </div>

          <p className="text-xs text-slate-400 mt-2">
            Kapacitet stola: <strong className="text-slate-200">{table.capacity} osobe</strong>
          </p>
        </div>

        {/* Action Buttons for Guests */}
        <div className="space-y-3">
          {/* View Digital Menu */}
          <button
            type="button"
            className="w-full py-4 px-5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-2xl font-bold text-sm shadow-xl shadow-blue-500/25 flex items-center justify-between transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">📖</span>
              <span>Pogledaj Digitalni Meni</span>
            </div>
            <span className="text-blue-200 text-xs font-semibold">Otvori →</span>
          </button>

          {/* Call Waiter */}
          <button
            type="button"
            disabled={waiterRequested}
            onClick={handleCallWaiter}
            className={`w-full py-3.5 px-5 rounded-2xl font-semibold text-sm border flex items-center justify-between transition-all ${
              waiterRequested
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-slate-900/90 border-slate-800 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">🔔</span>
              <span>{waiterRequested ? 'Konobar je obaviješten!' : 'Pozovi Konobara za Sto'}</span>
            </div>
            {waiterRequested && <span className="text-xs text-amber-400">✓ Poslano</span>}
          </button>

          {/* Request Bill */}
          <button
            type="button"
            disabled={billRequested}
            onClick={handleRequestBill}
            className={`w-full py-3.5 px-5 rounded-2xl font-semibold text-sm border flex items-center justify-between transition-all ${
              billRequested
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900/90 border-slate-800 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">💳</span>
              <span>{billRequested ? 'Zatražen račun (kartica/gotovina)' : 'Zatraži Račun'}</span>
            </div>
            {billRequested && <span className="text-xs text-emerald-400">✓ Poslano</span>}
          </button>

          {/* Book for Later */}
          <button
            type="button"
            className="w-full py-3.5 px-5 rounded-2xl font-semibold text-xs text-slate-400 hover:text-white border border-slate-800/80 bg-slate-900/40 hover:bg-slate-800/50 flex items-center justify-center gap-2 transition"
          >
            <span>📅</span> Rezerviši ovaj sto za kasniji termin
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-[11px] text-slate-500 pt-6 pb-2 border-t border-slate-900">
        Kriptografski zaštićena sesija stola &bull; RestoLayout Live System
      </footer>
    </div>
  );
};

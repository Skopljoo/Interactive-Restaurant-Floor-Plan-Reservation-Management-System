import React, { useEffect, useState, useMemo } from 'react';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from './store/floorplan-store';
import {
  MOCK_RESTAURANT,
  MOCK_FLOOR,
  MOCK_LAYOUT_STANDARD,
  MOCK_TABLES,
  MOCK_TABLE_STATES,
} from './data/mock-floorplan';
import { InteractiveFloorCanvas } from './components/canvas/InteractiveFloorCanvas';
import { TableStatusModal } from './components/staff/TableStatusModal';
import { GuestTableExperience } from './components/guest/GuestTableExperience';
import { FloorEditorToolbar } from './components/editor/FloorEditorToolbar';
import { QrSecurityManager } from './lib/security/qr-crypto';
import { CanvasTable } from './types/floorplan';
import {
  QrCode,
  Users,
  Smartphone,
  LayoutGrid,
  Edit3,
  Eye,
  Plus,
  Trash2,
  RefreshCw,
} from 'lucide-react';

export default function App() {
  const {
    initializeFloor,
    tables,
    tableStates,
    selectedTableId,
    setSelectedTable,
    activeFilterStatus,
    setStatusFilter,
    isEditorMode,
    setEditorMode,
    deleteTable,
  } = useFloorPlanStore();

  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [qrModalTableId, setQrModalTableId] = useState<string | null>(null);
  const [guestSimulatorToken, setGuestSimulatorToken] = useState<string | null>(null);
  const [guestSimulatorTable, setGuestSimulatorTable] = useState<CanvasTable | null>(null);

  // Initialize store on load
  useEffect(() => {
    initializeFloor(
      MOCK_RESTAURANT.id,
      MOCK_FLOOR,
      MOCK_LAYOUT_STANDARD,
      MOCK_TABLES,
      MOCK_TABLE_STATES
    );
  }, [initializeFloor]);

  // Statistics calculation
  const stats = useMemo(() => {
    let free = 0;
    let reserved = 0;
    let occupied = 0;
    let billPending = 0;
    let paid = 0;
    let totalSeats = 0;
    let occupiedSeats = 0;

    tables.forEach((t) => {
      totalSeats += t.capacity;
      const st = tableStates[t.id]?.status || 'FREE';
      if (st === 'FREE') free += 1;
      else if (st === 'RESERVED') reserved += 1;
      else if (st === 'OCCUPIED') {
        occupied += 1;
        occupiedSeats += t.capacity;
      } else if (st === 'BILL_PENDING') {
        billPending += 1;
        occupiedSeats += t.capacity;
      } else if (st === 'PAID') paid += 1;
    });

    const occupancyRate = totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0;

    return { free, reserved, occupied, billPending, paid, totalSeats, occupiedSeats, occupancyRate };
  }, [tables, tableStates]);

  // Table click handling
  const handleTableClick = (table: CanvasTable) => {
    setSelectedTable(table.id);
    if (!isEditorMode) {
      setIsStaffModalOpen(true);
    }
  };

  // Launch Guest Simulator
  const handleLaunchGuestSimulator = (table: CanvasTable) => {
    const qr = QrSecurityManager.generateTableQrToken(
      {
        tableId: table.id,
        restaurantId: MOCK_RESTAURANT.id,
        tableNumber: table.tableNumber,
      },
      'demo-restaurant-hmac-secret-2026'
    );
    setGuestSimulatorToken(qr.fullToken);
    setGuestSimulatorTable(table);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-sans">
      {/* 1. Header Bar */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md px-6 py-3.5 sticky top-0 z-30 shadow-lg">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo & Venue Name */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-xl shadow-lg shadow-blue-500/25">
              🍽️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  RestoLayout & Live Floor
                </h1>
                <span className="text-[10px] font-mono uppercase bg-blue-500/15 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full font-semibold">
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {MOCK_RESTAURANT.name} &bull; {MOCK_FLOOR.name}
              </p>
            </div>
          </div>

          {/* Mode Switcher: Staff Monitor vs Owner Floor Builder */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 shadow-inner">
            <button
              type="button"
              onClick={() => setEditorMode(false)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                !isEditorMode
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Live Monitor (Osoblje)</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorMode(true)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                isEditorMode
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md shadow-amber-500/30 font-extrabold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Uređivač Tlocrta (Vlasnik)</span>
            </button>
          </div>

          {/* Real-time KPI Status Pills */}
          <div className="flex items-center gap-2 overflow-x-auto py-1 max-w-full">
            <button
              onClick={() => setStatusFilter(activeFilterStatus === 'FREE' ? 'ALL' : 'FREE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                activeFilterStatus === 'FREE'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 ring-2 ring-emerald-500/40'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-emerald-500/50'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981]" />
              <span>Slobodno:</span>
              <strong className="text-white">{stats.free}</strong>
            </button>

            <button
              onClick={() => setStatusFilter(activeFilterStatus === 'OCCUPIED' ? 'ALL' : 'OCCUPIED')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                activeFilterStatus === 'OCCUPIED'
                  ? 'bg-red-500/20 border-red-500 text-red-300 ring-2 ring-red-500/40'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-red-500/50'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444]" />
              <span>Zauzeto:</span>
              <strong className="text-white">{stats.occupied}</strong>
            </button>

            <button
              onClick={() => setStatusFilter(activeFilterStatus === 'RESERVED' ? 'ALL' : 'RESERVED')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                activeFilterStatus === 'RESERVED'
                  ? 'bg-amber-500/20 border-amber-500 text-amber-300 ring-2 ring-amber-500/40'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-amber-500/50'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_6px_#f59e0b]" />
              <span>Rezervisano:</span>
              <strong className="text-white">{stats.reserved}</strong>
            </button>

            {activeFilterStatus !== 'ALL' && (
              <button
                onClick={() => setStatusFilter('ALL')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Prikaži Sve
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. Main Work Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left 3 Columns: Editor Toolbar & Canvas */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* If Owner Editor Mode is Active, show Editor Toolbar */}
          {isEditorMode && <FloorEditorToolbar />}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white flex items-center gap-1.5">
                <LayoutGrid className="w-4 h-4 text-blue-400" />
                {isEditorMode ? 'Radna Površina za Crtanje Objekta' : 'Interaktivna Mapa Stolova (Live)'}
              </span>
              <span className="text-xs text-slate-400">
                {isEditorMode
                  ? '• Prevucite stolove mišem, dodajte nove klikom na mapu ili crtajte zidove.'
                  : '• Kliknite na sto za promjenu statusa ili preuzimanje QR koda.'}
              </span>
            </div>

            {!isEditorMode && tables.length > 0 && (
              <button
                onClick={() => handleLaunchGuestSimulator(tables[0])}
                className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 shadow-sm"
              >
                <Smartphone className="w-3.5 h-3.5" /> Simuliraj Gost QR PWA
              </button>
            )}
          </div>

          {/* The Canvas Component */}
          <div className="h-[640px] w-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative">
            <InteractiveFloorCanvas onTableClick={handleTableClick} />
          </div>
        </div>

        {/* Right 1 Column: Capacity KPI & Table Directory */}
        <div className="flex flex-col gap-5">
          {/* Capacity Card */}
          <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur-md shadow-xl">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Ukupan Kapacitet Objekta</span>
              <span className="text-blue-400 font-mono">{stats.occupancyRate}% popunjeno</span>
            </h3>

            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden mt-3 mb-4">
              <div
                className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${stats.occupancyRate}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                <span className="text-slate-400 block mb-0.5">Broj Stolova</span>
                <strong className="text-lg text-white font-mono">{tables.length}</strong>
              </div>
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                <span className="text-slate-400 block mb-0.5">Sjedećih Mjesta</span>
                <strong className="text-lg text-blue-400 font-mono">{stats.totalSeats}</strong>
              </div>
            </div>
          </div>

          {/* Table List with Quick Actions */}
          <div className="flex-1 p-5 rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur-md shadow-xl flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Svi Stolovi ({tables.length})
              </h3>
            </div>

            {tables.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs">
                Nema postavljenih stolova. Uključite <strong>Uređivač Tlocrta</strong> i kliknite na mapu da dodate svoj prvi sto!
              </div>
            ) : (
              <div className="space-y-2 overflow-y-auto max-h-[460px] pr-1">
                {tables.map((table) => {
                  const liveStatus = tableStates[table.id]?.status || 'FREE';
                  const colorInfo = TABLE_STATUS_COLORS[liveStatus];
                  const isSelected = selectedTableId === table.id;

                  return (
                    <div
                      key={table.id}
                      onClick={() => handleTableClick(table)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'bg-slate-800 border-blue-500 ring-1 ring-blue-500 shadow-md'
                          : 'bg-slate-950/40 border-slate-800/70 hover:bg-slate-800/50 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: colorInfo.bg, boxShadow: `0 0 6px ${colorInfo.glow}` }}
                        />
                        <div>
                          <div className="text-sm font-bold text-white flex items-center gap-1.5">
                            <span>Sto {table.tableNumber}</span>
                            <span className="text-[11px] font-normal text-slate-400">
                              ({table.capacity} os.)
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            Oblik: {table.shape} &bull; X: {table.x}, Y: {table.y}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isEditorMode ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteTable(table.id);
                            }}
                            className="p-1 hover:bg-red-950 rounded text-red-400 transition"
                            title="Obriši ovaj sto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${colorInfo.badge}`}>
                              {colorInfo.label.split(' ')[0]}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLaunchGuestSimulator(table);
                              }}
                              className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition"
                              title="Simuliraj QR za ovaj sto"
                            >
                              <QrCode className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Staff Status Modal (Active when in Monitor mode) */}
      <TableStatusModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        onGenerateQrClick={(tableId) => {
          setIsStaffModalOpen(false);
          setQrModalTableId(tableId);
        }}
      />

      {/* QR Code Preview Modal */}
      {qrModalTableId && (() => {
        const table = tables.find((t) => t.id === qrModalTableId);
        if (!table) return null;
        const qr = QrSecurityManager.generateTableQrToken(
          {
            tableId: table.id,
            restaurantId: MOCK_RESTAURANT.id,
            tableNumber: table.tableNumber,
          },
          'demo-restaurant-hmac-secret-2026'
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-1">
                QR Kod: Sto {table.tableNumber}
              </h3>
              <p className="text-xs text-slate-400 mb-5">
                Kriptografski potpisani token za printanje na stolu
              </p>

              <div className="bg-white p-4 rounded-2xl mx-auto w-48 h-48 flex flex-col items-center justify-center shadow-inner border border-slate-200">
                <QrCode className="w-36 h-36 text-slate-900" />
                <span className="text-[10px] text-slate-700 font-mono font-bold mt-1">
                  STO {table.tableNumber}
                </span>
              </div>

              <div className="mt-4 p-3 bg-slate-950 rounded-xl border border-slate-800 text-left">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                  URL za Goste
                </span>
                <p className="text-[11px] font-mono text-blue-400 break-all line-clamp-2">
                  {qr.qrUrl}
                </p>
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleLaunchGuestSimulator(table);
                    setQrModalTableId(null);
                  }}
                  className="flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition"
                >
                  Otvori PWA Prikaz
                </button>
                <button
                  type="button"
                  onClick={() => setQrModalTableId(null)}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
                >
                  Zatvori
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Guest Mobile Simulator */}
      {guestSimulatorToken && guestSimulatorTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-[390px] h-[780px] bg-slate-950 rounded-[44px] border-[8px] border-slate-800 shadow-2xl overflow-hidden flex flex-col">
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-4 bg-slate-800 rounded-full z-40" />
            <div className="absolute top-7 right-4 z-40">
              <button
                type="button"
                onClick={() => setGuestSimulatorToken(null)}
                className="bg-slate-900/90 text-slate-300 hover:text-white px-2.5 py-1 rounded-full text-xs font-bold border border-slate-700 shadow"
              >
                ✕ Izađi
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pt-6">
              <GuestTableExperience
                session={{
                  success: true,
                  restaurant: {
                    name: MOCK_RESTAURANT.name,
                    slug: MOCK_RESTAURANT.slug,
                    currency: MOCK_RESTAURANT.currency,
                  },
                  table: {
                    id: guestSimulatorTable.id,
                    number: guestSimulatorTable.tableNumber,
                    label: guestSimulatorTable.label,
                    capacity: guestSimulatorTable.capacity,
                    status: tableStates[guestSimulatorTable.id]?.status || 'FREE',
                  },
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

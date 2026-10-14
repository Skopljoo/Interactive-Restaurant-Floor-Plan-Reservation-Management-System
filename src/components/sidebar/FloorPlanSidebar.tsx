'use client';

import React, { useState } from 'react';
import { useFloorPlanStore, TABLE_STATUS_COLORS, SidebarTab } from '../../store/floorplan-store';
import { CanvasTable, TableShape, LiveActivityEvent } from '../../types/floorplan';
import { TableShapeIcon } from '../ui/TableShapeIcons';
import {
  Users,
  Search,
  PlusCircle,
  Edit3,
  Copy,
  Trash2,
  QrCode,
  RotateCw,
  Maximize2,
  CheckCircle2,
  Sliders,
  ChevronDown,
  ChevronRight,
  Bell,
  Receipt,
  Utensils,
  Type,
  Check,
} from 'lucide-react';

interface FloorPlanSidebarProps {
  onOpenQrModal: (table: CanvasTable) => void;
  onTableClick: (table: CanvasTable) => void;
}

export const FloorPlanSidebar: React.FC<FloorPlanSidebarProps> = ({
  onOpenQrModal,
  onTableClick,
}) => {
  const {
    tables,
    tableStates,
    activeOrders,
    annotations,
    activityEvents,
    selectedTableId,
    setSelectedTable,
    selectedWallId,
    setSelectedWall,
    selectedElementId,
    selectedAnnotationId,
    activeLayout,
    currency,
    isEditorMode,
    activeFilterStatus,
    sidebarActiveTab,
    setSidebarActiveTab,
    deleteTable,
    duplicateTable,
    updateTableDetails,
    updateTableDimensions,
    updateTableShape,
    updateTableRotation,
    setTableExactRotation,
    updateWallDetails,
    deleteWall,
    addNewTable,
    addNewStaticElement,
    setActiveEditorTool,
    updateStaticElementDimensions,
    updateStaticElementRotation,
    setStaticElementExactRotation,
    updateStaticElementDetails,
    deleteStaticElement,
    addNewAnnotation,
    updateAnnotation,
    deleteAnnotation,
    resolveActivityEvent,
    clearActivityEvents,
  } = useFloorPlanStore();

  const [searchQuery, setSearchQuery] = useState('');

  // Dropdown accordions state in editor mode
  const [tablesDropdownOpen, setTablesDropdownOpen] = useState(true);
  const [archDropdownOpen, setArchDropdownOpen] = useState(true);
  const [textDropdownOpen, setTextDropdownOpen] = useState(true);

  const selectedTable = tables.find((t) => t.id === selectedTableId);
  const walls = activeLayout?.canvasData?.walls || [];
  const selectedWall = walls.find((w) => w.id === selectedWallId);
  const staticElements = activeLayout?.canvasData?.staticElements || [];
  const selectedElement = staticElements.find((e) => e.id === selectedElementId);
  const selectedAnnotation = annotations.find((a) => a.id === selectedAnnotationId);

  // Filter tables
  const filteredTables = tables.filter((t) => {
    const matchesSearch =
      t.tableNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.shape.toLowerCase().includes(searchQuery.toLowerCase());
    const liveStatus = tableStates[t.id]?.status || 'FREE';
    const matchesFilter = activeFilterStatus === 'ALL' || liveStatus === activeFilterStatus;
    return matchesSearch && matchesFilter;
  });

  const pendingEventsCount = activityEvents.filter((e) => e.status === 'PENDING').length;

  return (
    <div className="flex flex-col h-full bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur-md overflow-hidden font-sans">
      {/* Top Sidebar Navigation Tabs - Clean Text Only */}
      <div className="grid grid-cols-3 p-1.5 bg-slate-950 border-b border-slate-800 text-xs font-mono font-bold gap-1">
        <button
          type="button"
          onClick={() => setSidebarActiveTab('tables')}
          className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 ${
            sidebarActiveTab === 'tables'
              ? 'bg-slate-800 text-white shadow border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <span>Stolovi ({tables.length})</span>
        </button>

        {isEditorMode ? (
          <>
            <button
              type="button"
              onClick={() => setSidebarActiveTab('inspector')}
              className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 ${
                sidebarActiveTab === 'inspector'
                  ? 'bg-slate-800 text-white shadow border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>Uredi</span>
              {(selectedTable || selectedWall || selectedElement || selectedAnnotation) && (
                <span className="w-2 h-2 rounded-full bg-amber-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidebarActiveTab('add')}
              className={`py-2 px-1 rounded-xl transition flex items-center justify-center gap-1.5 ${
                sidebarActiveTab === 'add'
                  ? 'bg-slate-800 text-white shadow border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>+ Dodaj</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setSidebarActiveTab('live_feed')}
              className={`col-span-2 py-2 px-2 rounded-xl transition flex items-center justify-center gap-2 ${
                sidebarActiveTab === 'live_feed'
                  ? 'bg-slate-800 text-white shadow border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>Live Narudžbe & Zahtjevi</span>
              {pendingEventsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px]">
                  {pendingEventsCount}
                </span>
              )}
            </button>
          </>
        )}
      </div>

      {/* TAB 1: ALL TABLES DIRECTORY */}
      {sidebarActiveTab === 'tables' && (
        <div className="flex-1 flex flex-col p-3.5 space-y-3 overflow-hidden">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Pretraži sto po broju..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-slate-500 font-mono"
            />
          </div>

          {/* Table List Scrollable */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredTables.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs font-mono">
                Nema postavljenih stolova.
              </div>
            ) : (
              filteredTables.map((table) => {
                const liveStatus = tableStates[table.id]?.status || 'FREE';
                const colorInfo = TABLE_STATUS_COLORS[liveStatus];
                const isSelected = selectedTableId === table.id;
                const orders = activeOrders[table.id] || [];

                return (
                  <div
                    key={table.id}
                    onClick={() => onTableClick(table)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-slate-800 border-white ring-1 ring-white shadow-md'
                        : 'bg-slate-950/70 border-slate-800 hover:bg-slate-800/40 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: colorInfo.bg }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white flex items-center gap-1.5 font-mono">
                          <span>Sto {table.tableNumber}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({table.capacity} mjesta)
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono truncate block">
                          {table.shape} &bull; {Math.round(table.width * 1.5)}×{Math.round(table.height * 1.5)}cm &bull; {table.rotation}°
                        </span>
                      </div>
                    </div>

                    {/* Clean Action Buttons */}
                    <div className="flex items-center gap-1 flex-shrink-0 font-mono text-[11px]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenQrModal(table);
                        }}
                        className="px-2 py-1 bg-slate-800 hover:bg-white hover:text-black text-slate-200 rounded border border-slate-700 transition font-bold"
                        title="Prikaži QR kod"
                      >
                        QR
                      </button>

                      {isEditorMode && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTable(table.id);
                              setSidebarActiveTab('inspector');
                            }}
                            className="px-2 py-1 bg-slate-800 hover:bg-white hover:text-black text-slate-200 rounded border border-slate-700 transition"
                            title="Uredi"
                          >
                            Uredi
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateTable(table.id);
                            }}
                            className="px-1.5 py-1 bg-slate-800 hover:bg-emerald-600 text-slate-300 hover:text-white rounded border border-slate-700 transition"
                            title="Dupliciraj"
                          >
                            Klon
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteTable(table.id);
                            }}
                            className="px-1.5 py-1 bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white rounded border border-slate-700 transition"
                            title="Obriši"
                          >
                            X
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIVE MONITOR ORDERS & NOTIFICATIONS FEED */}
      {sidebarActiveTab === 'live_feed' && (
        <div className="flex-1 flex flex-col p-3.5 space-y-3 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs uppercase font-bold text-slate-300 font-mono">
              Live Praćenje ({activityEvents.length})
            </span>
            {activityEvents.length > 0 && (
              <button
                type="button"
                onClick={clearActivityEvents}
                className="text-[10px] text-slate-400 hover:text-white font-mono"
              >
                Očisti Sve
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {activityEvents.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs font-mono">
                Nema aktivnih narudžbi ili poziva. Kada gost skenira QR kod i naruči jelo ili zatraži račun, ovdje se odmah prikazuje!
              </div>
            ) : (
              activityEvents.map((event) => {
                const isPending = event.status === 'PENDING';

                return (
                  <div
                    key={event.id}
                    className={`p-3 rounded-xl border text-xs font-mono space-y-2 transition ${
                      isPending
                        ? 'bg-slate-950 border-amber-500/60 shadow-lg'
                        : 'bg-slate-950/40 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white px-2 py-0.5 bg-slate-800 rounded border border-slate-700">
                          Sto {event.tableNumber}
                        </span>
                        <span className="font-bold text-amber-400">
                          {event.title}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {event.timestamp}
                      </span>
                    </div>

                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {event.description}
                    </p>

                    {event.amount && (
                      <div className="text-right font-bold text-white text-xs">
                        Iznos: {event.amount.toFixed(2)} {currency}
                      </div>
                    )}

                    <div className="pt-1 flex items-center justify-end gap-2 border-t border-slate-800/80">
                      {isPending ? (
                        <button
                          type="button"
                          onClick={() => resolveActivityEvent(event.id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-bold transition flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Označi Riješeno</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-bold">
                          Završeno
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: INSPECTOR (EDIT SELECTED ITEM) */}
      {sidebarActiveTab === 'inspector' && (
        <div className="flex-1 p-4 space-y-4 overflow-y-auto font-mono text-xs">
          {/* 1. TABLE INSPECTOR */}
          {selectedTable ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-white">
                  Sto: {selectedTable.tableNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => deleteTable(selectedTable.id)}
                  className="px-2 py-1 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 rounded text-xs font-bold transition"
                >
                  Obriši Sto
                </button>
              </div>

              {/* Number and Capacity */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase text-slate-400 mb-1">
                    Broj Stola
                  </label>
                  <input
                    type="text"
                    value={selectedTable.tableNumber}
                    onChange={(e) => updateTableDetails(selectedTable.id, { tableNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-slate-400 mb-1">
                    Broj Mjesta
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateTableDetails(selectedTable.id, { capacity: Math.max(1, selectedTable.capacity - 1) })}
                      className="w-7 h-7 bg-slate-800 hover:bg-slate-700 rounded text-white font-bold"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center font-bold text-white">
                      {selectedTable.capacity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateTableDetails(selectedTable.id, { capacity: selectedTable.capacity + 1 })}
                      className="w-7 h-7 bg-slate-800 hover:bg-slate-700 rounded text-white font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Shape Switcher (Text Only) */}
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">
                  Oblik Stola
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { shape: 'square' as TableShape, label: 'Kvadrat' },
                    { shape: 'rect' as TableShape, label: 'Pravougaoni' },
                    { shape: 'round' as TableShape, label: 'Okrugli' },
                    { shape: 'booth' as TableShape, label: 'Separe' },
                    { shape: 'bar_stool' as TableShape, label: 'Šank Stolica' },
                  ].map((s) => (
                    <button
                      key={s.shape}
                      type="button"
                      onClick={() => updateTableShape(selectedTable.id, s.shape)}
                      className={`p-2 rounded-lg border font-bold text-center transition flex items-center justify-center gap-1.5 ${
                        selectedTable.shape === s.shape
                          ? 'bg-white text-black border-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <TableShapeIcon shape={s.shape} className="w-4 h-4 shrink-0" />
                      <span className="truncate">{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Table Dimensions */}
              <div className="space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] uppercase text-slate-400 block font-bold">
                  Dimenzije Stola
                </span>

                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Širina:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width - 10, selectedTable.height)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                    >
                      -
                    </button>
                    <span className="w-16 text-center font-bold text-white">
                      {Math.round(selectedTable.width * 1.5)} cm
                    </span>
                    <button
                      type="button"
                      onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width + 10, selectedTable.height)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    {selectedTable.shape === 'round' ? 'Prečnik:' : 'Dužina:'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width, selectedTable.height - 10)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                    >
                      -
                    </button>
                    <span className="w-16 text-center font-bold text-white">
                      {Math.round(selectedTable.height * 1.5)} cm
                    </span>
                    <button
                      type="button"
                      onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width, selectedTable.height + 10)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Exact Rotation and Direct Buttons */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Rotacija:</span>
                  <span className="text-white font-bold">{selectedTable.rotation}°</span>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {[0, 90, 180, 270].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setTableExactRotation(selectedTable.id, deg)}
                      className={`py-1.5 rounded border text-center font-bold transition ${
                        selectedTable.rotation === deg
                          ? 'bg-white text-black border-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>

                <div className="flex gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => updateTableRotation(selectedTable.id, -45)}
                    className="flex-1 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-center border border-slate-700"
                  >
                    -45°
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTableRotation(selectedTable.id, 45)}
                    className="flex-1 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-center border border-slate-700"
                  >
                    +45°
                  </button>
                </div>
              </div>

              {/* Duplicate & QR Code */}
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => duplicateTable(selectedTable.id)}
                  className="flex-1 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-xl font-bold transition text-center"
                >
                  Dupliciraj Sto
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQrModal(selectedTable)}
                  className="flex-1 py-2 px-3 bg-white text-black hover:bg-slate-200 rounded-xl font-bold transition text-center"
                >
                  QR Kod
                </button>
              </div>
            </div>
          ) : selectedWall ? (
            /* 2. WALL INSPECTOR */
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-white">Uređivanje Zida</h3>
                <button
                  type="button"
                  onClick={() => deleteWall(selectedWall.id)}
                  className="px-2 py-1 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 rounded text-xs font-bold"
                >
                  Obriši Zid
                </button>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Dužina Zida:</span>
                  <strong className="text-white">
                    {Math.round(
                      Math.hypot(selectedWall.end.x - selectedWall.start.x, selectedWall.end.y - selectedWall.start.y) * 1.5
                    )}{' '}
                    cm
                  </strong>
                </div>
              </div>

              {/* Wall Type */}
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">
                  Vrsta Zida
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateWallDetails(selectedWall.id, { isPartition: false, thickness: 16 })}
                    className={`p-2.5 rounded-lg border font-bold text-center transition ${
                      !selectedWall.isPartition
                        ? 'bg-white text-black border-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Nosivi Zid (Puni)
                  </button>

                  <button
                    type="button"
                    onClick={() => updateWallDetails(selectedWall.id, { isPartition: true, thickness: 10 })}
                    className={`p-2.5 rounded-lg border font-bold text-center transition ${
                      selectedWall.isPartition
                        ? 'bg-white text-black border-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Pregrada / Staklo
                  </button>
                </div>
              </div>

              {/* Thickness */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Debljina Zida:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateWallDetails(selectedWall.id, {
                        thickness: Math.max(6, (selectedWall.thickness || 14) - 2),
                      })
                    }
                    className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                  >
                    -
                  </button>
                  <span className="font-bold text-white w-12 text-center">
                    {selectedWall.thickness || 14} px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateWallDetails(selectedWall.id, {
                        thickness: Math.min(30, (selectedWall.thickness || 14) + 2),
                      })
                    }
                    className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ) : selectedElement ? (
            /* 3. STATIC ELEMENT INSPECTOR (POS, BAR, TOALET, DOOR, WINDOW) */
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-white">
                  Element: {selectedElement.label}
                </h3>
                <button
                  type="button"
                  onClick={() => deleteStaticElement(selectedElement.id)}
                  className="px-2 py-1 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 rounded text-xs font-bold"
                >
                  Obriši
                </button>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">
                  Naziv Elementa
                </label>
                <input
                  type="text"
                  value={selectedElement.label}
                  onChange={(e) => updateStaticElementDetails(selectedElement.id, { label: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                />
              </div>

              {/* Dimensions */}
              <div className="space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Širina:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateStaticElementDimensions(selectedElement.id, selectedElement.width - 20, selectedElement.height)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                    >
                      -
                    </button>
                    <span className="font-bold text-white w-16 text-center">
                      {Math.round(selectedElement.width * 1.5)} cm
                    </span>
                    <button
                      type="button"
                      onClick={() => updateStaticElementDimensions(selectedElement.id, selectedElement.width + 20, selectedElement.height)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Dužina:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateStaticElementDimensions(selectedElement.id, selectedElement.width, selectedElement.height - 20)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                    >
                      -
                    </button>
                    <span className="font-bold text-white w-16 text-center">
                      {Math.round(selectedElement.height * 1.5)} cm
                    </span>
                    <button
                      type="button"
                      onClick={() => updateStaticElementDimensions(selectedElement.id, selectedElement.width, selectedElement.height + 20)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Rotation */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Rotacija:</span>
                  <span className="text-white font-bold">{selectedElement.rotation}°</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[0, 90, 180, 270].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setStaticElementExactRotation(selectedElement.id, deg)}
                      className={`py-1.5 rounded border text-center font-bold transition ${
                        selectedElement.rotation === deg
                          ? 'bg-white text-black border-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : selectedAnnotation ? (
            /* 4. TEXT ANNOTATION INSPECTOR */
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-white">Tekstualna Oznaka</h3>
                <button
                  type="button"
                  onClick={() => deleteAnnotation(selectedAnnotation.id)}
                  className="px-2 py-1 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 rounded text-xs font-bold"
                >
                  Obriši
                </button>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">
                  Tekst Oznake
                </label>
                <input
                  type="text"
                  value={selectedAnnotation.text}
                  onChange={(e) => updateAnnotation(selectedAnnotation.id, { text: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold"
                />
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">Veličina Fonta:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateAnnotation(selectedAnnotation.id, { fontSize: Math.max(9, selectedAnnotation.fontSize - 1) })}
                    className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                  >
                    -
                  </button>
                  <span className="font-bold text-white w-12 text-center">
                    {selectedAnnotation.fontSize} px
                  </span>
                  <button
                    type="button"
                    onClick={() => updateAnnotation(selectedAnnotation.id, { fontSize: Math.min(32, selectedAnnotation.fontSize + 1) })}
                    className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 px-4 text-center space-y-2 text-slate-400">
              <p className="font-bold text-white">Ništa Nije Označeno</p>
              <p className="text-[11px] leading-relaxed">
                Kliknite na sto, zid, vrata, prozor ili tekst na nacrtu za uređivanje dimenzija, oblika i ugla.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ADD ELEMENTS - CAD ACCORDION / DROPDOWN MENU (TEXT ONLY) */}
      {sidebarActiveTab === 'add' && (
        <div className="flex-1 p-3.5 space-y-3 overflow-y-auto font-mono text-xs">
          {/* Dropdown 1: Dodavanje Stolova */}
          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <button
              type="button"
              onClick={() => setTablesDropdownOpen(!tablesDropdownOpen)}
              className="w-full px-3 py-2.5 bg-slate-900 flex items-center justify-between font-bold text-white hover:bg-slate-800/80 transition"
            >
              <span>STOLOVI ZA RESTORAN</span>
              {tablesDropdownOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>

            {tablesDropdownOpen && (
              <div className="p-2 space-y-1.5 border-t border-slate-800">
                {[
                  { shape: 'square' as TableShape, cap: 2, label: 'Sto Kvadratni (2 osobe)' },
                  { shape: 'rect' as TableShape, cap: 4, label: 'Sto Pravougaoni (4 osobe)' },
                  { shape: 'rect' as TableShape, cap: 6, label: 'Sto Veliki (6 osoba)' },
                  { shape: 'round' as TableShape, cap: 4, label: 'Okrugli Sto (4 osobe)' },
                  { shape: 'round' as TableShape, cap: 8, label: 'Okrugli VIP Sto (8 osoba)' },
                  { shape: 'booth' as TableShape, cap: 4, label: 'Separe / Booth (4 osobe)' },
                  { shape: 'bar_stool' as TableShape, cap: 1, label: 'Šank Stolica (1 osoba)' },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      addNewTable(350 + (idx % 3) * 110, 220 + Math.floor(idx / 3) * 110, item.shape, item.cap);
                      setSidebarActiveTab('inspector');
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <TableShapeIcon shape={item.shape} className="w-4 h-4 text-slate-300 group-hover:text-black" />
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[10px] font-bold">+ Dodaj</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dropdown 2: Arhitektonski Elementi (Vrata, Prozor, Zid, Šank, Kasa) */}
          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <button
              type="button"
              onClick={() => setArchDropdownOpen(!archDropdownOpen)}
              className="w-full px-3 py-2.5 bg-slate-900 flex items-center justify-between font-bold text-white hover:bg-slate-800/80 transition"
            >
              <span>ARHITEKTONSKI ELEMENTI</span>
              {archDropdownOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>

            {archDropdownOpen && (
              <div className="p-2 space-y-1.5 border-t border-slate-800">
                {/* Wall Tool */}
                <button
                  type="button"
                  onClick={() => setActiveEditorTool('draw_wall')}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                >
                  <div>
                    <span className="block font-bold">Zid (Nosivi / Pregradni)</span>
                    <span className="text-[10px] text-slate-400 block">Kliknite 2 tačke na tlocrtu</span>
                  </div>
                  <span className="text-[10px] font-bold">Crtaj</span>
                </button>

                {/* Door Tool (snaps to wall) */}
                <button
                  type="button"
                  onClick={() => {
                    addNewStaticElement('door', 'Vrata', 650, 790);
                    setSidebarActiveTab('inspector');
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                >
                  <div>
                    <span className="block font-bold">Vrata sa Lukom Otvaranja</span>
                    <span className="text-[10px] text-slate-400 block">Automatski se snepaju na zidove</span>
                  </div>
                  <span className="text-[10px] font-bold">+ Dodaj</span>
                </button>

                {/* Window Tool (snaps to wall) */}
                <button
                  type="button"
                  onClick={() => {
                    addNewStaticElement('window', 'Prozor', 650, 40);
                    setSidebarActiveTab('inspector');
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                >
                  <div>
                    <span className="block font-bold">Prozor (Arhitektonski CAD)</span>
                    <span className="text-[10px] text-slate-400 block">Automatski se snepa na zidove</span>
                  </div>
                  <span className="text-[10px] font-bold">+ Dodaj</span>
                </button>

                {/* POS Kasa */}
                <button
                  type="button"
                  onClick={() => {
                    addNewStaticElement('pos_counter', 'POS Kasa');
                    setSidebarActiveTab('inspector');
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                >
                  <span className="font-bold">POS Kasa / Pult za Naplatu</span>
                  <span className="text-[10px] font-bold">+ Dodaj</span>
                </button>

                {/* Bar */}
                <button
                  type="button"
                  onClick={() => {
                    addNewStaticElement('bar', 'Centralni Šank & Bar');
                    setSidebarActiveTab('inspector');
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                >
                  <span className="font-bold">Šank / Bar sa Stolicama</span>
                  <span className="text-[10px] font-bold">+ Dodaj</span>
                </button>

                {/* Toaleti */}
                <button
                  type="button"
                  onClick={() => {
                    addNewStaticElement('restroom', 'Toaleti M/Ž');
                    setSidebarActiveTab('inspector');
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                >
                  <span className="font-bold">Toaleti (Muški / Ženski)</span>
                  <span className="text-[10px] font-bold">+ Dodaj</span>
                </button>
              </div>
            )}
          </div>

          {/* Dropdown 3: Tekstualne Oznake na Tlocrtu */}
          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <button
              type="button"
              onClick={() => setTextDropdownOpen(!textDropdownOpen)}
              className="w-full px-3 py-2.5 bg-slate-900 flex items-center justify-between font-bold text-white hover:bg-slate-800/80 transition"
            >
              <span>TEKST NA NACRTU</span>
              {textDropdownOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>

            {textDropdownOpen && (
              <div className="p-2 space-y-1.5 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    addNewAnnotation(500, 300, 'GLAVNA SALA');
                    setSidebarActiveTab('inspector');
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                >
                  <div>
                    <span className="block font-bold">Oznaka Zone / Naziv Sale</span>
                    <span className="text-[10px] text-slate-400 block">npr. Glavna Sala, Terasa</span>
                  </div>
                  <span className="text-[10px] font-bold">+ Dodaj</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveEditorTool('add_text')}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-white hover:text-black transition text-left flex items-center justify-between border border-slate-800"
                >
                  <div>
                    <span className="block font-bold">Klikni za Postavljanje Teksta</span>
                    <span className="text-[10px] text-slate-400 block">Kliknite bilo gdje na tlocrt</span>
                  </div>
                  <span className="text-[10px] font-bold">Alat</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

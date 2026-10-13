import React, { useState } from 'react';
import { useFloorPlanStore, EditorTool } from '../../store/floorplan-store';
import { TableShape } from '../../types/floorplan';
import {
  MousePointer,
  PlusCircle,
  Square,
  Circle,
  Grid,
  Trash2,
  RotateCcw,
  RefreshCw,
  Armchair,
  Coffee,
  Sparkles,
} from 'lucide-react';

export const FloorEditorToolbar: React.FC = () => {
  const {
    isEditorMode,
    setEditorMode,
    activeEditorTool,
    setActiveEditorTool,
    pendingTableShape,
    pendingTableCapacity,
    setPendingTableTemplate,
    addNewStaticElement,
    clearEntireCanvas,
    resetToDefaultLayout,
    selectedTableId,
    tables,
    deleteTable,
    updateTableRotation,
    updateTableDetails,
  } = useFloorPlanStore();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  if (!isEditorMode) return null;

  const selectedTable = tables.find((t) => t.id === selectedTableId);

  const tablePresets: { shape: TableShape; capacity: number; label: string; icon: string }[] = [
    { shape: 'square', capacity: 2, label: 'Kvadrat (2 os.)', icon: '▫️' },
    { shape: 'rect', capacity: 4, label: 'Sto za 4 (Pravougaoni)', icon: '▭' },
    { shape: 'rect', capacity: 6, label: 'Sto za 6 (Veliki)', icon: '▬' },
    { shape: 'round', capacity: 4, label: 'Okrugli (4 os.)', icon: '⚪' },
    { shape: 'round', capacity: 8, label: 'VIP Okrugli (8 os.)', icon: '⭕' },
    { shape: 'booth', capacity: 4, label: 'Separe / Booth', icon: '🛋️' },
  ];

  return (
    <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl p-4 shadow-2xl space-y-4">
      {/* Top Banner */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
          <h2 className="text-sm font-bold text-white tracking-wide uppercase">
            Alati za Crtanje Objekta (Editor)
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetToDefaultLayout}
            className="px-2.5 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition border border-slate-700 flex items-center gap-1"
            title="Vrati početni demo raspored"
          >
            <RefreshCw className="w-3 h-3" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="px-2.5 py-1 text-[11px] bg-red-950/60 hover:bg-red-900/80 text-red-300 rounded-lg transition border border-red-800/60 flex items-center gap-1"
            title="Očisti sve stolove i unutrašnje zidove da crtaš od nule"
          >
            <Trash2 className="w-3 h-3" /> Prazan Objekat
          </button>
        </div>
      </div>

      {/* Primary Tool Switcher */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setActiveEditorTool('select')}
          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition border ${
            activeEditorTool === 'select'
              ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-500/25 ring-2 ring-blue-500/30'
              : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-800'
          }`}
        >
          <MousePointer className="w-3.5 h-3.5" />
          <span>Odaberi & Pomjeri</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveEditorTool('add_table')}
          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition border ${
            activeEditorTool === 'add_table'
              ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-500/25 ring-2 ring-blue-500/30'
              : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-800'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Dodaj Sto (Klik)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveEditorTool('draw_wall')}
          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition border ${
            activeEditorTool === 'draw_wall'
              ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-500/25 ring-2 ring-blue-500/30'
              : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-800'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
          <span>Crtaj Zid</span>
        </button>
      </div>

      {/* Sub-palette: When 'add_table' is active */}
      {activeEditorTool === 'add_table' && (
        <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Izaberite šablon stola:</span>
            <span className="text-blue-400 font-semibold">Kliknite na mapu za postavljanje</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {tablePresets.map((preset, idx) => {
              const isCurrent =
                pendingTableShape === preset.shape && pendingTableCapacity === preset.capacity;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPendingTableTemplate(preset.shape, preset.capacity)}
                  className={`p-2.5 rounded-lg border text-xs font-medium text-left transition flex items-center gap-2 ${
                    isCurrent
                      ? 'bg-blue-500/20 border-blue-500 text-white shadow'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-base">{preset.icon}</span>
                  <div>
                    <strong className="block text-[11px] leading-tight">{preset.label}</strong>
                    <span className="text-[10px] text-slate-400">{preset.capacity} osobe</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-palette: When 'draw_wall' is active */}
      {activeEditorTool === 'draw_wall' && (
        <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 text-xs text-slate-300 flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="text-lg">🧱</span>
            <span>
              <strong>Alat za zidove:</strong> Kliknite na početnu tačku na mapi, zatim kliknite na krajnju tačku.
            </span>
          </div>
          <span className="text-[11px] font-mono text-blue-400 bg-blue-500/10 px-2 py-1 rounded border border-blue-500/20">
            Snap 20px aktivan
          </span>
        </div>
      )}

      {/* Quick Add Architectural Elements */}
      <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2 overflow-x-auto">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
          Dodaj Element:
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => addNewStaticElement('bar', 'Glavni Šank & Bar')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition border border-slate-700 flex items-center gap-1.5"
          >
            <span>🍸</span> Šank / Bar
          </button>
          <button
            type="button"
            onClick={() => addNewStaticElement('pos_counter', 'POS Kasa')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition border border-slate-700 flex items-center gap-1.5"
          >
            <span>💳</span> POS Kasa
          </button>
          <button
            type="button"
            onClick={() => addNewStaticElement('restroom', 'Toaleti (M/Ž)')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition border border-slate-700 flex items-center gap-1.5"
          >
            <span>🚻</span> Toaleti
          </button>
        </div>
      </div>

      {/* Inspector / Actions for Selected Table */}
      {selectedTable && (
        <div className="p-3 bg-blue-950/30 border border-blue-800/40 rounded-xl space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                Označen Sto: <strong className="text-blue-400">{selectedTable.tableNumber}</strong>
              </span>
              <span className="text-[11px] text-slate-400">
                ({selectedTable.capacity} mjesta)
              </span>
            </div>
            <button
              type="button"
              onClick={() => deleteTable(selectedTable.id)}
              className="px-2.5 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 rounded-lg text-xs font-bold transition flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> Obriši Sto
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">Rotiraj:</span>
            <button
              type="button"
              onClick={() => updateTableRotation(selectedTable.id, -45)}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-mono"
            >
              -45°
            </button>
            <button
              type="button"
              onClick={() => updateTableRotation(selectedTable.id, 45)}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-mono"
            >
              +45°
            </button>
            <button
              type="button"
              onClick={() => updateTableRotation(selectedTable.id, 90)}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-mono"
            >
              +90°
            </button>
            <span className="text-[11px] font-mono text-slate-400 ml-auto">
              Ugao: {selectedTable.rotation}°
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-400">Kapacitet:</span>
            <button
              type="button"
              onClick={() => updateTableDetails(selectedTable.id, { capacity: Math.max(1, selectedTable.capacity - 1) })}
              className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center"
            >
              -
            </button>
            <span className="font-mono text-xs font-bold text-white">{selectedTable.capacity}</span>
            <button
              type="button"
              onClick={() => updateTableDetails(selectedTable.id, { capacity: selectedTable.capacity + 1 })}
              className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center"
            >
              +
            </button>

            <span className="text-[11px] text-slate-400 ml-auto">Broj:</span>
            <input
              type="text"
              value={selectedTable.tableNumber}
              onChange={(e) => updateTableDetails(selectedTable.id, { tableNumber: e.target.value })}
              className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-white font-mono text-center"
            />
          </div>
        </div>
      )}

      {/* Confirmation Modal for Clearing Canvas */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-sm w-full text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center text-2xl mx-auto mb-3 border border-red-500/30">
              ⚠️
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Očistiti Cijeli Objekat?</h3>
            <p className="text-xs text-slate-400 mb-5">
              Ovo će obrisati sve trenutne stolove i unutrašnje elemente kako biste mogli nacrtati svoj objekat od nule.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  clearEntireCanvas();
                  setConfirmClearOpen(false);
                }}
                className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition"
              >
                Da, Očisti Sve
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Odustani
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useFloorPlanStore, EditorTool, BlueprintTheme } from '../../store/floorplan-store';
import { TableShape } from '../../types/floorplan';
import { TableShapeIcon } from '../ui/TableShapeIcons';
import {
  MousePointer,
  PlusCircle,
  Grid,
  Trash2,
  RefreshCw,
  Maximize2,
  RotateCw,
  Sparkles,
  Layers,
  Settings,
} from 'lucide-react';

export const FloorEditorToolbar: React.FC = () => {
  const {
    isEditorMode,
    activeEditorTool,
    setActiveEditorTool,
    pendingTableShape,
    pendingTableCapacity,
    setPendingTableTemplate,
    addNewStaticElement,
    clearEntireCanvas,
    resetToDefaultLayout,
    selectedTableId,
    selectedElementId,
    tables,
    activeLayout,
    deleteTable,
    updateTableRotation,
    updateTableDimensions,
    updateTableDetails,
    updateStaticElementRotation,
    updateStaticElementDimensions,
    updateStaticElementDetails,
    deleteStaticElement,
    blueprintTheme,
    setBlueprintTheme,
    setIsOnboardingOpen,
    isFullscreenCAD,
    setIsFullscreenCAD,
  } = useFloorPlanStore();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  if (!isEditorMode) return null;

  const selectedTable = tables.find((t) => t.id === selectedTableId);
  const staticElements = activeLayout?.canvasData?.staticElements || [];
  const selectedElement = staticElements.find((e) => e.id === selectedElementId);

  const tablePresets: { shape: TableShape; capacity: number; label: string; tag: string }[] = [
    { shape: 'square', capacity: 2, label: 'Kvadrat (2 os.)', tag: '[KVADRAT]' },
    { shape: 'rect', capacity: 4, label: 'Sto za 4 (Pravougaoni)', tag: '[PRAVOUGAONIK]' },
    { shape: 'rect', capacity: 6, label: 'Sto za 6 (Veliki)', tag: '[VELIKI]' },
    { shape: 'round', capacity: 4, label: 'Okrugli (4 os.)', tag: '[KRUG]' },
    { shape: 'round', capacity: 8, label: 'VIP Okrugli (8 os.)', tag: '[VIP KRUG]' },
    { shape: 'booth', capacity: 4, label: 'Separe / Booth', tag: '[SEPARE]' },
    { shape: 'bar_stool', capacity: 1, label: 'Šank Stolica', tag: '[ŠANK]' },
  ];

  return (
    <div className="bg-slate-900/95 backdrop-blur-xl border border-sky-800/60 rounded-2xl p-4 shadow-2xl space-y-4 font-sans">
      {/* Top Banner & Quick Venue Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
          <h2 className="text-xs sm:text-sm font-bold text-white tracking-wide uppercase font-mono">
            CAD ALATI ZA ARHITEKTONSKI NACRT
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Fullscreen Studio Toggle Button */}
          <button
            type="button"
            onClick={() => setIsFullscreenCAD(true)}
            className="px-3 py-1.5 text-xs bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition font-mono font-bold flex items-center gap-1.5 shadow-md shadow-sky-600/30"
            title="Otvori tlocrt u punom ekranu (Architect Studio)"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Fullscreen Studio
          </button>

          {/* Blueprint Theme Switcher */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setBlueprintTheme('black-white')}
              className={`px-2.5 py-1 rounded-lg transition font-bold ${
                blueprintTheme === 'black-white'
                  ? 'bg-white text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Crno-Bijeli
            </button>
            <button
              type="button"
              onClick={() => setBlueprintTheme('blueprint')}
              className={`px-2.5 py-1 rounded-lg transition ${
                blueprintTheme === 'blueprint'
                  ? 'bg-sky-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Plavi Nacrt
            </button>
            <button
              type="button"
              onClick={() => setBlueprintTheme('cad-dark')}
              className={`px-2.5 py-1 rounded-lg transition ${
                blueprintTheme === 'cad-dark'
                  ? 'bg-slate-800 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Grafit CAD
            </button>
          </div>

          {/* Setup / Reset Actions */}
          <button
            type="button"
            onClick={() => setIsOnboardingOpen(true)}
            className="px-2.5 py-1 text-[11px] bg-sky-950 hover:bg-sky-900 text-sky-200 rounded-lg transition border border-sky-800 flex items-center gap-1 font-semibold"
            title="Postavke objekta / skiciraj od nule"
          >
            <Settings className="w-3 h-3" /> Postavke Objekta
          </button>
          <button
            type="button"
            onClick={resetToDefaultLayout}
            className="px-2.5 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition border border-slate-700 flex items-center gap-1"
            title="Vrati ogledni šablon"
          >
            <RefreshCw className="w-3 h-3" /> Demo
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="px-2.5 py-1 text-[11px] bg-red-950/60 hover:bg-red-900/80 text-red-300 rounded-lg transition border border-red-800/60 flex items-center gap-1"
            title="Očisti sve stolove i počni od nule"
          >
            <Trash2 className="w-3 h-3" /> Prazan Nacrt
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
              ? 'bg-sky-600 text-white border-sky-500 shadow-lg shadow-sky-500/25 ring-2 ring-sky-500/30'
              : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-800'
          }`}
        >
          <MousePointer className="w-3.5 h-3.5" />
          <span>Odaberi, Pomjeri & Resize</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveEditorTool('add_table')}
          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition border ${
            activeEditorTool === 'add_table'
              ? 'bg-sky-600 text-white border-sky-500 shadow-lg shadow-sky-500/25 ring-2 ring-sky-500/30'
              : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-800'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Dodaj Sto (Klik na mapu)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveEditorTool('draw_wall')}
          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition border ${
            activeEditorTool === 'draw_wall'
              ? 'bg-sky-600 text-white border-sky-500 shadow-lg shadow-sky-500/25 ring-2 ring-sky-500/30'
              : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-800'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
          <span>Crtaj Zid (2 Klika)</span>
        </button>
      </div>

      {/* Sub-palette: When 'add_table' is active */}
      {activeEditorTool === 'add_table' && (
        <div className="p-3 bg-slate-950/80 rounded-xl border border-sky-900/60 space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Izaberite oblik stola za postavljanje:</span>
            <span className="text-sky-400 font-mono font-semibold">Kliknite bilo gdje na tlocrt</span>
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
                      ? 'bg-sky-500/20 border-sky-500 text-white shadow ring-1 ring-sky-400/40'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="p-1 rounded bg-slate-800 text-sky-300 border border-slate-700 shrink-0">
                    <TableShapeIcon shape={preset.shape} className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block text-[11px] leading-tight">{preset.label}</strong>
                    <span className="text-[10px] text-slate-400 font-mono">{preset.capacity} osobe</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-palette: When 'draw_wall' is active */}
      {activeEditorTool === 'draw_wall' && (
        <div className="p-3 bg-slate-950/80 rounded-xl border border-sky-900/60 text-xs text-slate-300 flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-[10px] font-mono font-bold text-sky-300">
              [ZID]
            </span>
            <span>
              <strong>Alat za zidove:</strong> Kliknite početnu tačku zida, a zatim drugu tačku za završetak.
            </span>
          </div>
          <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 px-2 py-1 rounded border border-sky-500/20">
            Snap 20cm
          </span>
        </div>
      )}

      {/* Quick Add Architectural Elements (Vrata, Prozor, POS Kasa, Bar, Toaleti) */}
      <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2 overflow-x-auto">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap font-mono">
          Dodaj Element:
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => addNewStaticElement('door', 'Vrata', 600, 790)}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded-lg text-xs font-semibold transition border border-sky-800/40 flex items-center gap-1.5 shadow-sm font-mono"
            title="Dodaj vrata koja se snepaju na zid"
          >
            [VRATA]
          </button>
          <button
            type="button"
            onClick={() => addNewStaticElement('window', 'Prozor', 600, 40)}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded-lg text-xs font-semibold transition border border-sky-800/40 flex items-center gap-1.5 shadow-sm font-mono"
            title="Dodaj prozor koji se snepa na zid"
          >
            [PROZOR]
          </button>
          <button
            type="button"
            onClick={() => addNewStaticElement('pos_counter', 'POS Kasa')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded-lg text-xs font-semibold transition border border-sky-800/40 flex items-center gap-1.5 shadow-sm font-mono"
          >
            [KASA] POS Kasa
          </button>
          <button
            type="button"
            onClick={() => addNewStaticElement('bar', 'Centralni Šank & Bar')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded-lg text-xs font-semibold transition border border-sky-800/40 flex items-center gap-1.5 shadow-sm font-mono"
          >
            [BAR] Šank
          </button>
          <button
            type="button"
            onClick={() => addNewStaticElement('restroom', 'Toaleti M/Ž')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded-lg text-xs font-semibold transition border border-sky-800/40 flex items-center gap-1.5 shadow-sm font-mono"
          >
            [WC] Toalet
          </button>
          <button
            type="button"
            onClick={() => addNewStaticElement('stage', 'Bina / Muzika')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded-lg text-xs font-semibold transition border border-sky-800/40 flex items-center gap-1.5 shadow-sm font-mono"
          >
            [BINA] Bina
          </button>
        </div>
      </div>

      {/* INSPECTOR & RESIZE CONTROLS for SELECTED TABLE */}
      {selectedTable && (
        <div className="p-3.5 bg-sky-950/40 border border-sky-700/60 rounded-xl space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-sky-800/50 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white font-mono">
                Označen Sto: <strong className="text-sky-300">{selectedTable.tableNumber}</strong>
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                ({selectedTable.capacity} mjesta &bull; {selectedTable.shape})
              </span>
            </div>
            <button
              type="button"
              onClick={() => deleteTable(selectedTable.id)}
              className="px-2.5 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 rounded-lg text-xs font-bold transition flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> Obriši
            </button>
          </div>

          {/* RESIZE CONTROLS FOR TABLE */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/60 p-2.5 rounded-lg border border-sky-900/50">
            {/* Width */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-300">
                Širina: <strong className="text-sky-300">{Math.round(selectedTable.width * 1.5)} cm</strong>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width - 10, selectedTable.height)}
                  className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
                  title="Smanji širinu"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width + 10, selectedTable.height)}
                  className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
                  title="Povećaj širinu"
                >
                  +
                </button>
              </div>
            </div>

            {/* Height (or Radius for round) */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-300">
                {selectedTable.shape === 'round' ? 'Prečnik:' : 'Dužina:'} <strong className="text-sky-300">{Math.round(selectedTable.height * 1.5)} cm</strong>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width, selectedTable.height - 10)}
                  className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
                  title="Smanji dužinu"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width, selectedTable.height + 10)}
                  className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
                  title="Povećaj dužinu"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Quick Size Presets & Rotation */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {/* Quick Size presets */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-slate-400 font-mono uppercase mr-1">Preset:</span>
              <button
                type="button"
                onClick={() => updateTableDimensions(selectedTable.id, 70, 70)}
                className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded text-[10px] font-mono"
              >
                S (Mali)
              </button>
              <button
                type="button"
                onClick={() => updateTableDimensions(selectedTable.id, 100, 80)}
                className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded text-[10px] font-mono"
              >
                M (Standard)
              </button>
              <button
                type="button"
                onClick={() => updateTableDimensions(selectedTable.id, 140, 90)}
                className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-sky-200 rounded text-[10px] font-mono"
              >
                L (Veliki)
              </button>
            </div>

            {/* Rotation */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-slate-400 font-mono mr-1">Rotiraj:</span>
              <button
                type="button"
                onClick={() => updateTableRotation(selectedTable.id, -45)}
                className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono"
              >
                -45°
              </button>
              <button
                type="button"
                onClick={() => updateTableRotation(selectedTable.id, 45)}
                className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono"
              >
                +45°
              </button>
              <button
                type="button"
                onClick={() => updateTableRotation(selectedTable.id, 90)}
                className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono"
              >
                90°
              </button>
            </div>
          </div>

          {/* Capacity and Number input */}
          <div className="flex items-center gap-3 pt-1">
            <span className="text-[11px] text-slate-300 font-mono">Broj mjesta:</span>
            <button
              type="button"
              onClick={() => updateTableDetails(selectedTable.id, { capacity: Math.max(1, selectedTable.capacity - 1) })}
              className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
            >
              -
            </button>
            <span className="font-mono text-xs font-bold text-white">{selectedTable.capacity}</span>
            <button
              type="button"
              onClick={() => updateTableDetails(selectedTable.id, { capacity: selectedTable.capacity + 1 })}
              className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
            >
              +
            </button>

            <span className="text-[11px] text-slate-300 font-mono ml-auto">Oznaka stola:</span>
            <input
              type="text"
              value={selectedTable.tableNumber}
              onChange={(e) => updateTableDetails(selectedTable.id, { tableNumber: e.target.value })}
              className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs text-white font-mono text-center font-bold"
            />
          </div>
        </div>
      )}

      {/* INSPECTOR & RESIZE CONTROLS for SELECTED STATIC ELEMENT (POS KASA, ŠANK, TOALET) */}
      {selectedElement && (
        <div className="p-3.5 bg-sky-950/40 border border-sky-700/60 rounded-xl space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-sky-800/50 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white font-mono">
                Označen Element: <strong className="text-sky-300">{selectedElement.label}</strong>
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                ({selectedElement.type})
              </span>
            </div>
            <button
              type="button"
              onClick={() => deleteStaticElement(selectedElement.id)}
              className="px-2.5 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 rounded-lg text-xs font-bold transition flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> Obriši
            </button>
          </div>

          {/* RESIZE CONTROLS FOR STATIC ELEMENT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/60 p-2.5 rounded-lg border border-sky-900/50">
            {/* Width */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-300">
                Širina: <strong className="text-sky-300">{Math.round(selectedElement.width * 1.5)} cm</strong>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateStaticElementDimensions(selectedElement.id, selectedElement.width - 20, selectedElement.height)}
                  className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
                  title="Smanji širinu"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => updateStaticElementDimensions(selectedElement.id, selectedElement.width + 20, selectedElement.height)}
                  className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
                  title="Povećaj širinu"
                >
                  +
                </button>
              </div>
            </div>

            {/* Height */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-slate-300">
                Dužina: <strong className="text-sky-300">{Math.round(selectedElement.height * 1.5)} cm</strong>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateStaticElementDimensions(selectedElement.id, selectedElement.width, selectedElement.height - 20)}
                  className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
                  title="Smanji dužinu"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => updateStaticElementDimensions(selectedElement.id, selectedElement.width, selectedElement.height + 20)}
                  className="w-6 h-6 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-white flex items-center justify-center font-mono"
                  title="Povećaj dužinu"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Rotation & Label Edit */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-slate-400 font-mono mr-1">Rotiraj:</span>
              <button
                type="button"
                onClick={() => updateStaticElementRotation(selectedElement.id, -45)}
                className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono"
              >
                -45°
              </button>
              <button
                type="button"
                onClick={() => updateStaticElementRotation(selectedElement.id, 45)}
                className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono"
              >
                +45°
              </button>
              <button
                type="button"
                onClick={() => updateStaticElementRotation(selectedElement.id, 90)}
                className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-mono"
              >
                90°
              </button>
            </div>

            <div className="flex items-center gap-1 ml-auto">
              <span className="text-[10px] text-slate-400 font-mono">Naziv:</span>
              <input
                type="text"
                value={selectedElement.label}
                onChange={(e) => updateStaticElementDetails(selectedElement.id, { label: e.target.value })}
                className="w-36 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs text-white font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Clearing Canvas */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-sm w-full text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center text-lg font-mono font-bold mx-auto mb-3 border border-red-500/30">
              [!]
            </div>
            <h3 className="text-lg font-bold text-white mb-2 font-mono">Očistiti Tlocrt Objekta?</h3>
            <p className="text-xs text-slate-400 mb-5 leading-relaxed">
              Ovo će ukloniti sve trenutne stolove i elemente i ostaviti čisto platno kako biste sami od nule skicirali svoj restoran.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  clearEntireCanvas();
                  setConfirmClearOpen(false);
                }}
                className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition font-mono"
              >
                Da, Očisti Nacrt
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

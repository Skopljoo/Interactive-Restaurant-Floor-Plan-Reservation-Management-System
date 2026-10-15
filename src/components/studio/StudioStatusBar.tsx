import React from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
import { Grid, Crosshair, ZoomIn, Layers } from 'lucide-react';

interface StudioStatusBarProps {
  cursorPos?: { x: number; y: number; z?: number };
}

export const StudioStatusBar: React.FC<StudioStatusBarProps> = ({
  cursorPos = { x: 0, y: 0, z: 0 },
}) => {
  const {
    cadToggles,
    toggleCadSetting,
    zoomLevel,
    cadScale,
    setCadScale,
    activeDrawingTab,
    isEditorMode,
    blueprintTheme,
  } = useFloorPlanStore();

  return (
    <div className="h-6 bg-[#18181b] border-t border-[#27272a] text-[#a1a1aa] px-3 flex items-center justify-between text-[11px] font-mono select-none flex-shrink-0 z-20">
      {/* Left: Coordinate Display (X, Y in cm / px) */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-slate-300">
          <Crosshair className="w-3 h-3 text-sky-400" />
          <span>
            X: <strong className="text-white">{Math.round(cursorPos.x)}</strong>
          </span>
          <span className="text-slate-600">|</span>
          <span>
            Y: <strong className="text-white">{Math.round(cursorPos.y)}</strong>
          </span>
        </div>

        <div className="h-3 w-px bg-[#3f3f46]" />

        {/* Status Mode Badge */}
        <span
          className={`px-1.5 py-0.2 rounded text-[10px] font-sans font-bold uppercase tracking-wider ${
            isEditorMode
              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
          }`}
        >
          {isEditorMode ? 'Režim Uređivanja' : 'Live Operacije (Uživo)'}
        </span>
      </div>

      {/* Center: Active Room & Theme */}
      <div className="hidden sm:flex items-center gap-2 text-slate-400 text-[10px]">
        <span>Prostorija: <strong className="text-white">{activeDrawingTab}</strong></span>
        <span className="text-slate-600">&bull;</span>
        <span className="capitalize">{blueprintTheme.replace('-', ' ')}</span>
      </div>

      {/* Right: Viewport Controls & Scale */}
      <div className="flex items-center gap-2">
        {/* Grid Toggle */}
        <button
          type="button"
          onClick={() => toggleCadSetting('grid')}
          className={`px-1.5 py-0.5 rounded transition ${
            cadToggles.grid ? 'bg-sky-950 text-sky-400 font-bold' : 'text-slate-500 hover:text-slate-300'
          }`}
          title="Uključi / Isključi mrežu (F7)"
        >
          GRID
        </button>

        {/* Snap Toggle */}
        <button
          type="button"
          onClick={() => toggleCadSetting('snap')}
          className={`px-1.5 py-0.5 rounded transition ${
            cadToggles.snap ? 'bg-emerald-950 text-emerald-400 font-bold' : 'text-slate-500 hover:text-slate-300'
          }`}
          title="Magnetno poravnanje (F9)"
        >
          SNAP
        </button>

        <div className="h-3 w-px bg-[#3f3f46]" />

        {/* Zoom percentage */}
        <span className="text-slate-300 font-bold">
          {Math.round(zoomLevel * 100)}%
        </span>

        {/* Architectural Scale Selector */}
        <select
          value={cadScale}
          onChange={(e) => setCadScale(e.target.value)}
          className="bg-transparent text-slate-300 hover:text-white outline-none cursor-pointer text-[10px]"
          title="Arhitektonsko mjerilo"
        >
          <option value="1:20" className="bg-[#18181b]">1:20</option>
          <option value="1:50" className="bg-[#18181b]">1:50</option>
          <option value="1:100" className="bg-[#18181b]">1:100</option>
        </select>
      </div>
    </div>
  );
};

import React from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
import {
  Grid,
  Magnet,
  Compass,
  Crosshair,
  Maximize2,
  Sliders,
  ChevronDown,
  Layers,
  Settings,
} from 'lucide-react';

interface CadStatusBarProps {
  cursorPos: { x: number; y: number };
}

export const CadStatusBar: React.FC<CadStatusBarProps> = ({ cursorPos }) => {
  const {
    cadToggles,
    toggleCadSetting,
    cadScale,
    setCadScale,
    cadWorkspace,
    setCadWorkspace,
    isEditorMode,
    setEditorMode,
    addCommandLog,
  } = useFloorPlanStore();

  const scales = ['1:1', '1:20', '1:50', '1:100', '1:200'];

  return (
    <div className="h-6 bg-[#252526] border-t border-[#3e3e42] text-[#cccccc] px-3 flex items-center justify-between text-[11px] font-mono select-none flex-shrink-0 z-40">
      {/* Left: Real-time Cursor Coordinates */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-[#1e1e1e] px-2 py-0.5 rounded border border-[#3e3e42]">
          <span className="text-slate-400">X:</span>
          <span className="text-white font-bold w-16 text-right">
            {(cursorPos.x * 1.5).toFixed(2)}
          </span>
          <span className="text-slate-400">Y:</span>
          <span className="text-white font-bold w-16 text-right">
            {(cursorPos.y * 1.5).toFixed(2)}
          </span>
          <span className="text-slate-400">Z:</span>
          <span className="text-slate-400 font-bold">0.00</span>
        </div>

        <div className="h-3.5 w-px bg-[#3e3e42]" />

        {/* Model Space Toggle */}
        <button
          type="button"
          className="px-2 py-0.5 bg-[#1e1e1e] hover:bg-[#37373d] text-white rounded border border-[#3e3e42] font-bold"
          title="Model Space (Aktivni tlocrt)"
        >
          MODEL
        </button>
      </div>

      {/* Right: AutoCAD Toggles with Blue Active State */}
      <div className="flex items-center gap-1">
        {/* Grid Display (F7) */}
        <button
          type="button"
          onClick={() => toggleCadSetting('grid')}
          className={`px-2 py-0.5 rounded flex items-center gap-1 border transition ${
            cadToggles.grid
              ? 'bg-[#007acc] text-white border-sky-400 font-bold'
              : 'bg-[#1e1e1e] border-[#3e3e42] text-[#888888] hover:text-[#cccccc]'
          }`}
          title="Grid Display (F7)"
        >
          <Grid className="w-3.5 h-3.5" />
          <span>GRID</span>
        </button>

        {/* Snap Mode (F9) */}
        <button
          type="button"
          onClick={() => toggleCadSetting('snap')}
          className={`px-2 py-0.5 rounded flex items-center gap-1 border transition ${
            cadToggles.snap
              ? 'bg-[#007acc] text-white border-sky-400 font-bold'
              : 'bg-[#1e1e1e] border-[#3e3e42] text-[#888888] hover:text-[#cccccc]'
          }`}
          title="Snap Mode (F9)"
        >
          <Magnet className="w-3.5 h-3.5" />
          <span>SNAP</span>
        </button>

        {/* Ortho Mode (F8) */}
        <button
          type="button"
          onClick={() => toggleCadSetting('ortho')}
          className={`px-2 py-0.5 rounded flex items-center gap-1 border transition ${
            cadToggles.ortho
              ? 'bg-[#007acc] text-white border-sky-400 font-bold'
              : 'bg-[#1e1e1e] border-[#3e3e42] text-[#888888] hover:text-[#cccccc]'
          }`}
          title="Ortho Mode 90° (F8 / Shift)"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>ORTHO</span>
        </button>

        {/* Object Snap / OSNAP (F3) */}
        <button
          type="button"
          onClick={() => toggleCadSetting('osnap')}
          className={`px-2 py-0.5 rounded flex items-center gap-1 border transition ${
            cadToggles.osnap
              ? 'bg-[#007acc] text-white border-sky-400 font-bold'
              : 'bg-[#1e1e1e] border-[#3e3e42] text-[#888888] hover:text-[#cccccc]'
          }`}
          title="Object Snap Endpoint & Midpoint (F3)"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>OSNAP</span>
        </button>

        <div className="h-3.5 w-px bg-[#3e3e42] mx-1" />

        {/* Annotation Scale Selector */}
        <div className="flex items-center bg-[#1e1e1e] px-1.5 py-0.5 rounded border border-[#3e3e42]">
          <span className="text-slate-400 mr-1 text-[10px]">Mjerilo:</span>
          <select
            value={cadScale}
            onChange={(e) => setCadScale(e.target.value)}
            className="bg-transparent text-white font-mono text-[11px] outline-none cursor-pointer"
          >
            {scales.map((s) => (
              <option key={s} value={s} className="bg-[#252526]">
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Clean Screen / Fullscreen (F11) */}
        <button
          type="button"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            } else {
              document.exitFullscreen().catch(() => {});
            }
          }}
          className="p-1 hover:bg-[#37373d] rounded text-slate-400 hover:text-white"
          title="Clean Screen / Fullscreen (Ctrl+0 / F11)"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

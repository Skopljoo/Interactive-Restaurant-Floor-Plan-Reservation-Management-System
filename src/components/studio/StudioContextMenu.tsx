import React from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
import {
  CornerDownLeft,
  X,
  Copy,
  Layers,
  Trash2,
} from 'lucide-react';

interface StudioContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onCloseLoop?: () => void;
  onFinishPolyline?: () => void;
}

export const StudioContextMenu: React.FC<StudioContextMenuProps> = ({
  x,
  y,
  onClose,
  onCloseLoop,
  onFinishPolyline,
}) => {
  const {
    abortActiveTool,
    selectedTableId,
    selectedWallId,
    copySelectedTable,
    pasteTable,
    deleteTable,
    deleteWall,
    lastExecutedCommand,
    executeCadCommand,
  } = useFloorPlanStore();

  const handleEnter = () => {
    onFinishPolyline?.();
    onClose();
  };

  const handleCancel = () => {
    abortActiveTool();
    onClose();
  };

  const handleCloseLoop = () => {
    onCloseLoop?.();
    onClose();
  };

  const handleCopy = () => {
    copySelectedTable();
    onClose();
  };

  const handlePaste = () => {
    pasteTable();
    onClose();
  };

  const handleDelete = () => {
    if (selectedTableId) deleteTable(selectedTableId);
    else if (selectedWallId) deleteWall(selectedWallId);
    onClose();
  };

  const handleRepeatLast = () => {
    if (lastExecutedCommand) {
      executeCadCommand(lastExecutedCommand);
    }
    onClose();
  };

  return (
    <div
      className="fixed z-50 bg-[#202024] border border-[#3f3f46] shadow-2xl rounded-xl py-1 w-52 text-xs font-sans text-slate-200 select-none animate-fadeIn"
      style={{ left: Math.min(window.innerWidth - 220, x), top: Math.min(window.innerHeight - 250, y) }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={handleEnter}
        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between transition"
      >
        <div className="flex items-center gap-2">
          <CornerDownLeft className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-bold">Potvrdi tačku (Enter)</span>
        </div>
        <span className="text-[10px] text-slate-400">↵</span>
      </button>

      <button
        type="button"
        onClick={handleCancel}
        className="w-full px-3 py-1.5 text-left hover:bg-red-600 hover:text-white flex items-center justify-between transition"
      >
        <div className="flex items-center gap-2">
          <X className="w-3.5 h-3.5 text-red-400" />
          <span>Odustani (Esc)</span>
        </div>
        <span className="text-[10px] text-slate-400">Esc</span>
      </button>

      {onCloseLoop && (
        <button
          type="button"
          onClick={handleCloseLoop}
          className="w-full px-3 py-1.5 text-left hover:bg-emerald-600 hover:text-white flex items-center gap-2 transition"
        >
          <Layers className="w-3.5 h-3.5 text-emerald-400" />
          <span>Zatvori petlju zida (Close)</span>
        </button>
      )}

      <div className="border-t border-[#2e2e33] my-1" />

      {selectedTableId && (
        <>
          <button
            type="button"
            onClick={handleCopy}
            className="w-full px-3 py-1.5 text-left hover:bg-[#2d2d32] flex items-center gap-2 transition"
          >
            <Copy className="w-3.5 h-3.5 text-amber-400" />
            <span>Kopiraj sto</span>
          </button>
          <button
            type="button"
            onClick={handlePaste}
            className="w-full px-3 py-1.5 text-left hover:bg-[#2d2d32] flex items-center gap-2 transition"
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>Zalijepi sto</span>
          </button>
        </>
      )}

      {(selectedTableId || selectedWallId) && (
        <button
          type="button"
          onClick={handleDelete}
          className="w-full px-3 py-1.5 text-left hover:bg-red-950/60 text-red-400 flex items-center gap-2 transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Obriši element</span>
        </button>
      )}

      {lastExecutedCommand && (
        <button
          type="button"
          onClick={handleRepeatLast}
          className="w-full px-3 py-1.5 text-left hover:bg-[#2d2d32] flex items-center justify-between text-slate-400 hover:text-white border-t border-[#2e2e33] mt-1 pt-1"
        >
          <span>Ponovi: {lastExecutedCommand}</span>
          <span className="text-[9px] font-mono text-slate-500">Space</span>
        </button>
      )}
    </div>
  );
};

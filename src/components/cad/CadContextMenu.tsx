import React from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
import {
  CornerDownLeft,
  X,
  Repeat,
  Copy,
  Layers,
  Trash2,
  Sliders,
  CheckCircle,
} from 'lucide-react';

interface CadContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onCloseLoop?: () => void;
  onFinishPolyline?: () => void;
}

export const CadContextMenu: React.FC<CadContextMenuProps> = ({
  x,
  y,
  onClose,
  onCloseLoop,
  onFinishPolyline,
}) => {
  const {
    cadToolState,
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
      className="fixed z-50 bg-[#252526] border border-[#3e3e42] shadow-2xl rounded py-1 w-52 text-xs font-sans text-[#cccccc] select-none animate-fadeIn"
      style={{ left: Math.min(window.innerWidth - 220, x), top: Math.min(window.innerHeight - 250, y) }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. Enter / Complete Action */}
      <button
        type="button"
        onClick={handleEnter}
        className="w-full px-3 py-1.5 text-left hover:bg-[#007acc] hover:text-white flex items-center justify-between transition"
      >
        <div className="flex items-center gap-2">
          <CornerDownLeft className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-bold">Enter</span>
        </div>
        <span className="text-[10px] text-slate-400">↵</span>
      </button>

      {/* 2. Cancel Action */}
      <button
        type="button"
        onClick={handleCancel}
        className="w-full px-3 py-1.5 text-left hover:bg-[#37373d] hover:text-white flex items-center justify-between transition"
      >
        <div className="flex items-center gap-2">
          <X className="w-3.5 h-3.5 text-red-400" />
          <span>Cancel</span>
        </div>
        <span className="text-[10px] text-slate-400">Esc</span>
      </button>

      {/* 3. Close Loop (when drawing wall) */}
      {cadToolState === 'DRAWING_WALL_ACTIVE' && (
        <button
          type="button"
          onClick={handleCloseLoop}
          className="w-full px-3 py-1.5 text-left hover:bg-[#37373d] hover:text-white flex items-center gap-2 text-emerald-400 transition"
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Close (Zatvori Zid)</span>
        </button>
      )}

      <div className="border-t border-[#3e3e42] my-1" />

      {/* 4. Repeat Command */}
      {lastExecutedCommand && (
        <button
          type="button"
          onClick={handleRepeatLast}
          className="w-full px-3 py-1.5 text-left hover:bg-[#37373d] hover:text-white flex items-center gap-2 transition"
        >
          <Repeat className="w-3.5 h-3.5 text-amber-400" />
          <span>Repeat {lastExecutedCommand}</span>
        </button>
      )}

      {/* 5. Copy & Paste */}
      <button
        type="button"
        onClick={handleCopy}
        className="w-full px-3 py-1.5 text-left hover:bg-[#37373d] hover:text-white flex items-center justify-between transition"
      >
        <div className="flex items-center gap-2">
          <Copy className="w-3.5 h-3.5" />
          <span>Copy</span>
        </div>
        <span className="text-[10px] text-slate-400">Ctrl+C</span>
      </button>

      <button
        type="button"
        onClick={handlePaste}
        className="w-full px-3 py-1.5 text-left hover:bg-[#37373d] hover:text-white flex items-center justify-between transition"
      >
        <div className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5" />
          <span>Paste</span>
        </div>
        <span className="text-[10px] text-slate-400">Ctrl+V</span>
      </button>

      {/* 6. Delete */}
      {(selectedTableId || selectedWallId) && (
        <>
          <div className="border-t border-[#3e3e42] my-1" />
          <button
            type="button"
            onClick={handleDelete}
            className="w-full px-3 py-1.5 text-left hover:bg-red-900 hover:text-white flex items-center justify-between text-red-300 transition"
          >
            <div className="flex items-center gap-2">
              <Trash2 className="w-3.5 h-3.5" />
              <span>Erase</span>
            </div>
            <span className="text-[10px]">Del</span>
          </button>
        </>
      )}
    </div>
  );
};

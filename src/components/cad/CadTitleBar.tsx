import React, { useState } from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
import {
  FileText,
  FolderOpen,
  Save,
  Printer,
  Undo2,
  Redo2,
  ChevronDown,
  Layers,
  Monitor,
  Maximize2,
  Minimize2,
  X,
  Plus,
  HelpCircle,
  Smartphone,
  Sliders,
  Settings,
} from 'lucide-react';

interface CadTitleBarProps {
  onOpenGuestSimulator?: () => void;
  onOpenVenueSetup?: () => void;
}

export const CadTitleBar: React.FC<CadTitleBarProps> = ({
  onOpenGuestSimulator,
  onOpenVenueSetup,
}) => {
  const {
    venueName,
    cadWorkspace,
    setCadWorkspace,
    drawingTabs,
    activeDrawingTab,
    setActiveDrawingTab,
    addDrawingTab,
    undo,
    redo,
    undoStack,
    redoStack,
    addCommandLog,
    saveHistorySnapshot,
    resetToDefaultLayout,
    clearEntireCanvas,
  } = useFloorPlanStore();

  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [qatMenuOpen, setQatMenuOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);

  const handleSave = () => {
    saveHistorySnapshot();
    addCommandLog('QSAVE: Tlocrt restorana uspješno spremljen u lokalnu bazu.', 'info');
  };

  const handlePlot = () => {
    window.print();
    addCommandLog('PLOT: Priprema za štampu CAD nacrta restorana...', 'info');
  };

  const toggleFullscreenBrowser = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div className="bg-[#1e1e1e] border-b border-[#3e3e42] text-[#cccccc] select-none flex-shrink-0 z-40">
      {/* 1. Main Title Bar & Quick Access Toolbar */}
      <div className="h-9 px-2 flex items-center justify-between text-xs font-sans">
        {/* Left: AutoCAD "A" Logo & QAT */}
        <div className="flex items-center gap-1 relative">
          {/* Big AutoCAD Red "A" Logo Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAppMenuOpen(!appMenuOpen)}
              className="w-7 h-7 bg-[#c41e3a] hover:bg-[#a01830] text-white font-black text-sm rounded flex items-center justify-center font-mono shadow-sm transition"
              title="AutoCAD Restaurant Menu"
            >
              A
            </button>

            {/* Application Menu Dropdown */}
            {appMenuOpen && (
              <div
                className="absolute top-8 left-0 w-64 bg-[#252526] border border-[#3e3e42] shadow-2xl rounded py-1 z-50 text-xs font-sans animate-fadeIn"
                onMouseLeave={() => setAppMenuOpen(false)}
              >
                <div className="px-3 py-1.5 border-b border-[#3e3e42] font-bold text-white uppercase text-[10px] tracking-wider text-slate-400">
                  AutoCAD Floor Plan Menu
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearEntireCanvas();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#37373d] hover:text-white flex items-center gap-2.5 transition"
                >
                  <FileText className="w-3.5 h-3.5 text-sky-400" />
                  <span>New (Prazan crtež)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetToDefaultLayout();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#37373d] hover:text-white flex items-center gap-2.5 transition"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Open Demo Template</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSave();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#37373d] hover:text-white flex items-center gap-2.5 transition"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Save (Spremi promjene)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handlePlot();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#37373d] hover:text-white flex items-center gap-2.5 transition"
                >
                  <Printer className="w-3.5 h-3.5 text-purple-400" />
                  <span>Plot / Export PDF</span>
                </button>
                <div className="border-t border-[#3e3e42] my-1" />
                <button
                  type="button"
                  onClick={() => {
                    onOpenVenueSetup?.();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#37373d] hover:text-white flex items-center gap-2.5 transition"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>Drawing Properties & Venue</span>
                </button>
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-[#3e3e42] mx-1" />

          {/* Quick Access Toolbar Icons */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={clearEntireCanvas}
              className="p-1.5 hover:bg-[#37373d] rounded text-[#cccccc] hover:text-white transition"
              title="New Drawing (Ctrl+N)"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetToDefaultLayout}
              className="p-1.5 hover:bg-[#37373d] rounded text-[#cccccc] hover:text-white transition"
              title="Open Template (Ctrl+O)"
            >
              <FolderOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="p-1.5 hover:bg-[#37373d] rounded text-[#cccccc] hover:text-white transition"
              title="Save (Ctrl+S)"
            >
              <Save className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handlePlot}
              className="p-1.5 hover:bg-[#37373d] rounded text-[#cccccc] hover:text-white transition"
              title="Plot / Print (Ctrl+P)"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
            <div className="h-3.5 w-px bg-[#3e3e42] mx-0.5" />
            <button
              type="button"
              onClick={undo}
              disabled={undoStack.length === 0}
              className={`p-1.5 rounded transition ${
                undoStack.length === 0
                  ? 'text-[#666666] cursor-not-allowed'
                  : 'hover:bg-[#37373d] text-[#cccccc] hover:text-white'
              }`}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={redoStack.length === 0}
              className={`p-1.5 rounded transition ${
                redoStack.length === 0
                  ? 'text-[#666666] cursor-not-allowed'
                  : 'hover:bg-[#37373d] text-[#cccccc] hover:text-white'
              }`}
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>

            {/* Customize Quick Access Dropdown Arrow */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQatMenuOpen(!qatMenuOpen)}
                className="p-1 hover:bg-[#37373d] rounded text-[#aaaaaa] hover:text-white"
                title="Customize Quick Access Toolbar"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
              {qatMenuOpen && (
                <div
                  className="absolute top-6 left-0 w-52 bg-[#252526] border border-[#3e3e42] shadow-xl rounded py-1 z-50 text-[11px]"
                  onMouseLeave={() => setQatMenuOpen(false)}
                >
                  <div className="px-3 py-1 font-bold text-slate-400 border-b border-[#3e3e42]">
                    Customize Quick Access
                  </div>
                  {['New', 'Open', 'Save', 'Save As', 'Plot', 'Undo', 'Redo', 'Workspace Switcher'].map(
                    (item) => (
                      <div key={item} className="px-3 py-1 flex items-center justify-between text-[#cccccc]">
                        <span>{item}</span>
                        <span className="text-emerald-400 font-bold">&#10003;</span>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Workspace Switcher */}
            <div className="relative ml-2">
              <button
                type="button"
                onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
                className="flex items-center gap-1.5 px-2 py-0.5 bg-[#252526] hover:bg-[#2d2d30] border border-[#3e3e42] rounded text-[11px] font-mono text-[#e0e0e0] transition"
              >
                <span>{cadWorkspace}</span>
                <ChevronDown className="w-3 h-3 text-[#aaaaaa]" />
              </button>

              {workspaceMenuOpen && (
                <div
                  className="absolute top-6 left-0 w-48 bg-[#252526] border border-[#3e3e42] shadow-xl rounded py-1 z-50 text-[11px] font-mono"
                  onMouseLeave={() => setWorkspaceMenuOpen(false)}
                >
                  {(['Restaurant Layout', 'Service View', 'Architectural CAD'] as const).map((ws) => (
                    <button
                      key={ws}
                      type="button"
                      onClick={() => {
                        setCadWorkspace(ws);
                        setWorkspaceMenuOpen(false);
                      }}
                      className={`w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-[#37373d] ${
                        cadWorkspace === ws ? 'text-sky-400 font-bold' : 'text-[#cccccc]'
                      }`}
                    >
                      <span>{ws}</span>
                      {cadWorkspace === ws && <span>&#10003;</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center: File / Title Display */}
        <div className="text-center font-mono text-xs hidden md:flex items-center gap-2 text-[#cccccc]">
          <span className="text-white font-bold">{venueName || 'RestoLayout'}</span>
          <span className="text-[#666666]">&bull;</span>
          <span className="text-slate-400">AutoCAD Floor Plan Professional 2026</span>
          <span className="text-[#666666]">&bull;</span>
          <span className="text-amber-400 text-[11px]">[{activeDrawingTab}.dwg]</span>
        </div>

        {/* Right: InfoCenter & Window Controls */}
        <div className="flex items-center gap-1.5">
          {onOpenGuestSimulator && (
            <button
              type="button"
              onClick={onOpenGuestSimulator}
              className="px-2 py-0.5 bg-[#007acc] hover:bg-[#0062a3] text-white rounded text-[11px] font-bold flex items-center gap-1 shadow-sm transition"
              title="Test QR kod meni kao gost"
            >
              <Smartphone className="w-3 h-3" />
              <span>Gost QR</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreenBrowser}
            className="p-1 hover:bg-[#37373d] text-[#aaaaaa] hover:text-white rounded transition"
            title="Full Screen (F11)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. File Tabs Bar (AutoCAD Drawing Tabs: Start, Glavna Sala*, Terasa, +) */}
      <div className="h-6 bg-[#252526] border-t border-[#3e3e42] flex items-center px-1 gap-1 text-[11px] font-mono overflow-x-auto">
        {drawingTabs.map((tab) => {
          const isActive = activeDrawingTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveDrawingTab(tab)}
              className={`h-full px-3 flex items-center gap-2 border-t-2 transition ${
                isActive
                  ? 'bg-[#1e1e1e] border-sky-400 text-white font-bold'
                  : 'bg-[#2d2d30] border-transparent text-[#999999] hover:bg-[#37373d] hover:text-[#cccccc]'
              }`}
            >
              <span>{tab}</span>
              {isActive && tab !== 'Start' && (
                <X className="w-3 h-3 hover:text-red-400 rounded transition" />
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => addDrawingTab(`Sprat ${drawingTabs.length}`)}
          className="h-full px-2 text-[#999999] hover:text-white hover:bg-[#37373d] rounded transition flex items-center"
          title="Novi crtež / etaža"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

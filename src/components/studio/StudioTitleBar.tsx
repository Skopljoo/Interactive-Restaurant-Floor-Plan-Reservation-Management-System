import React, { useState, useRef } from 'react';
import { useFloorPlanStore, BlueprintTheme } from '../../store/floorplan-store';
import {
  FileText,
  FolderOpen,
  Save,
  Download,
  Upload,
  Printer,
  Undo2,
  Redo2,
  ChevronDown,
  Layers,
  Maximize2,
  Plus,
  BarChart3,
  Play,
  Pencil,
  Sun,
  Moon,
  Compass,
  Sparkles,
  X,
  Check,
} from 'lucide-react';

interface StudioTitleBarProps {
  onOpenVenueSetup?: () => void;
  onOpenAnalytics?: () => void;
  onOpenGuestSimulator?: () => void;
}

export const StudioTitleBar: React.FC<StudioTitleBarProps> = ({
  onOpenVenueSetup,
  onOpenAnalytics,
  onOpenGuestSimulator,
}) => {
  const {
    venueName,
    rooms,
    activeRoomId,
    switchRoom,
    addRoom,
    deleteRoom,
    undo,
    redo,
    undoStack,
    redoStack,
    isEditorMode,
    activateLiveMode,
    activateEditorMode,
    blueprintTheme,
    setBlueprintTheme,
    exportLayoutToJson,
    importLayoutFromJson,
    resetToDefaultLayout,
    clearEntireCanvas,
    addCommandLog,
  } = useFloorPlanStore();

  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [isAddRoomModalOpen, setIsAddRoomModalOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRoomName.trim()) {
      addRoom(newRoomName.trim());
      setNewRoomName('');
      setIsAddRoomModalOpen(false);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) {
          importLayoutFromJson(content);
        }
      };
      reader.readAsText(file);
    }
    if (e.target) e.target.value = '';
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div className="bg-[#18181b] border-b border-[#27272a] text-[#e4e4e7] select-none flex-shrink-0 z-40 font-sans shadow-md">
      {/* Hidden File Input for JSON Layout Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportFile}
        accept=".json"
        className="hidden"
      />

      {/* 1. Main Header Bar */}
      <div className="h-10 px-3 flex items-center justify-between text-xs">
        {/* Left: Studio Brand & Quick Access */}
        <div className="flex items-center gap-2">
          {/* Studio Brand Menu Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAppMenuOpen(!appMenuOpen)}
              className="flex items-center gap-2 px-2.5 py-1 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-bold rounded-lg shadow-sm transition"
              title="Glavni meni studija"
            >
              <Compass className="w-4 h-4 text-sky-100" />
              <span className="tracking-wide text-xs uppercase font-mono">Plan Studio</span>
              <ChevronDown className="w-3 h-3 text-sky-200" />
            </button>

            {/* Dropdown Menu */}
            {appMenuOpen && (
              <div
                className="absolute top-10 left-0 w-64 bg-[#202024] border border-[#3f3f46] shadow-2xl rounded-xl py-1.5 z-50 text-xs animate-fadeIn"
                onMouseLeave={() => setAppMenuOpen(false)}
              >
                <div className="px-3 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-[#27272a]">
                  Layout Builder & Plan Editor
                </div>

                <button
                  type="button"
                  onClick={() => {
                    clearEntireCanvas();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#2e2e33] flex items-center gap-2.5 transition text-slate-200"
                >
                  <FileText className="w-3.5 h-3.5 text-sky-400" />
                  <span>Novo prazno platno</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    resetToDefaultLayout();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#2e2e33] flex items-center gap-2.5 transition text-slate-200"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Učitaj početni šablon</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportLayoutToJson();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#2e2e33] flex items-center gap-2.5 transition text-slate-200"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Sačuvaj / Exportuj projekat (.json)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    fileInputRef.current?.click();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#2e2e33] flex items-center gap-2.5 transition text-slate-200"
                >
                  <Upload className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Uvezi tlocrt (Import .json)</span>
                </button>

                <div className="border-t border-[#27272a] my-1" />

                <button
                  type="button"
                  onClick={() => {
                    window.print();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#2e2e33] flex items-center gap-2.5 transition text-slate-200"
                >
                  <Printer className="w-3.5 h-3.5 text-purple-400" />
                  <span>Printaj / Štampaj plan</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenVenueSetup?.();
                    setAppMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#2e2e33] flex items-center gap-2.5 transition text-slate-200"
                >
                  <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                  <span>Postavke restorana</span>
                </button>
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-[#3f3f46] mx-1" />

          {/* Quick Action Icons */}
          <button
            type="button"
            onClick={exportLayoutToJson}
            className="p-1.5 hover:bg-[#27272a] rounded-md text-slate-300 hover:text-white transition flex items-center gap-1"
            title="Brzi Export JSON (Ctrl+S)"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline text-[11px]">Sačuvaj</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 hover:bg-[#27272a] rounded-md text-slate-300 hover:text-white transition flex items-center gap-1"
            title="Importuj JSON tlocrt"
          >
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline text-[11px]">Uvezi</span>
          </button>

          <div className="h-4 w-px bg-[#3f3f46] mx-1" />

          <button
            type="button"
            onClick={undo}
            disabled={undoStack.length === 0}
            className={`p-1.5 rounded-md transition ${
              undoStack.length === 0
                ? 'text-slate-600 cursor-not-allowed'
                : 'hover:bg-[#27272a] text-slate-300 hover:text-white'
            }`}
            title="Poništi (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={redo}
            disabled={redoStack.length === 0}
            className={`p-1.5 rounded-md transition ${
              redoStack.length === 0
                ? 'text-slate-600 cursor-not-allowed'
                : 'hover:bg-[#27272a] text-slate-300 hover:text-white'
            }`}
            title="Ponovi (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center: Restaurant Venue Title */}
        <div className="font-mono text-xs hidden md:flex items-center gap-2 text-slate-300">
          <span className="text-white font-bold tracking-wide">{venueName || 'RestoPlan'}</span>
          <span className="text-slate-600">&bull;</span>
          <span className="text-sky-400">Layout Builder & Live Floor Management</span>
        </div>

        {/* Right: Mode Switch, Theme Selector & Analytics */}
        <div className="flex items-center gap-2">
          {/* Theme Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setThemeMenuOpen(!themeMenuOpen)}
              className="flex items-center gap-1.5 px-2 py-1 bg-[#27272a] hover:bg-[#323238] border border-[#3f3f46] rounded-md text-xs transition"
              title="Promijeni temu platna"
            >
              {blueprintTheme === 'blueprint' && <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />}
              {blueprintTheme === 'black-white' && <span className="w-2.5 h-2.5 rounded-full bg-white border border-black" />}
              {blueprintTheme === 'cad-dark' && <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 border border-zinc-600" />}
              <span className="capitalize text-[11px]">
                {blueprintTheme === 'blueprint' ? 'Blueprint' : blueprintTheme === 'black-white' ? 'Light B&W' : 'Dark Mode'}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {themeMenuOpen && (
              <div
                className="absolute top-8 right-0 w-44 bg-[#202024] border border-[#3f3f46] shadow-xl rounded-xl py-1 z-50 text-xs"
                onMouseLeave={() => setThemeMenuOpen(false)}
              >
                <div className="px-3 py-1 font-bold text-slate-400 uppercase text-[10px] border-b border-[#27272a]">
                  Odabir Teme Platna
                </div>
                {[
                  { id: 'cad-dark' as BlueprintTheme, label: 'Classic Dark Mode', color: '#18181b' },
                  { id: 'black-white' as BlueprintTheme, label: 'Light Mode (B&W)', color: '#ffffff' },
                  { id: 'blueprint' as BlueprintTheme, label: 'Blueprint Mode', color: '#071933' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setBlueprintTheme(t.id);
                      setThemeMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-[#2d2d32] transition ${
                      blueprintTheme === t.id ? 'text-sky-400 font-bold' : 'text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full border border-slate-600" style={{ backgroundColor: t.color }} />
                      <span>{t.label}</span>
                    </div>
                    {blueprintTheme === t.id && <Check className="w-3.5 h-3.5 text-sky-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Analytics Button */}
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/60 text-indigo-200 hover:text-white rounded-md text-xs font-semibold shadow-sm transition"
            title="Otvori analitiku i statistiku stolova"
          >
            <BarChart3 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Statistika</span>
          </button>

          {/* MAIN MODE SWITCH BUTTON (Editor <-> Live Operations) */}
          {isEditorMode ? (
            <button
              type="button"
              onClick={activateLiveMode}
              className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-md text-xs shadow-md shadow-emerald-950/50 transition animate-pulse"
              title="Sačuvaj skicu i aktiviraj praćenje stolova uživo"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Aktiviraj Live Režim</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={activateEditorMode}
              className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold rounded-md text-xs shadow-md shadow-sky-950/50 transition"
              title="Vrati se u režim crtanja i uređivanja"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Uredi Tlocrt</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 hover:bg-[#27272a] text-slate-400 hover:text-white rounded-md transition"
            title="Puni ekran (F11)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Multi-Room & Tab System Bar (Glavna sala, Ljetna terasa, VIP Salon, + Dodaj novi tab) */}
      <div className="h-7 bg-[#202024] border-t border-[#27272a] flex items-center px-2 gap-1 text-xs overflow-x-auto">
        <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider px-1">Prostorije:</span>

        {rooms.map((room) => {
          const isActive = room.id === activeRoomId;
          const tableCount = room.tables?.length || 0;
          return (
            <div
              key={room.id}
              onClick={() => switchRoom(room.id)}
              className={`h-full px-3 flex items-center gap-2 border-t-2 cursor-pointer transition select-none group ${
                isActive
                  ? 'bg-[#18181b] border-sky-400 text-white font-bold'
                  : 'bg-[#27272a] border-transparent text-slate-400 hover:bg-[#323238] hover:text-slate-200'
              }`}
            >
              <span>{room.name}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isActive ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-700/40 text-slate-500'}`}>
                {tableCount}
              </span>

              {/* Delete room button if more than 1 room */}
              {rooms.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Da li ste sigurni da želite obrisati prostoriju "${room.name}"?`)) {
                      deleteRoom(room.id);
                    }
                  }}
                  className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-0.5 rounded transition"
                  title="Obriši ovu prostoriju"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        {/* ADD NEW TAB BUTTON (+ Dodaj novi tab) */}
        <button
          type="button"
          onClick={() => setIsAddRoomModalOpen(true)}
          className="h-full px-2.5 text-sky-400 hover:text-sky-300 hover:bg-[#2e2e33] rounded transition flex items-center gap-1 font-semibold text-xs ml-1"
          title="Dodaj novu prostoriju (Prazno platno od nule)"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Dodaj novu salu / tab</span>
        </button>
      </div>

      {/* Modal for Adding New Room */}
      {isAddRoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#202024] border border-[#3f3f46] rounded-2xl p-5 w-full max-w-sm shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#2e2e33] pb-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-400" />
                <span>Nova Prostorija / Tab</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddRoomModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Kreira se potpuno novo, prazno platno vezano isključivo za ovu prostoriju.
            </p>

            <form onSubmit={handleCreateRoom} className="space-y-3">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Naziv prostorije / sale:</label>
                <input
                  type="text"
                  autoFocus
                  required
                  placeholder="npr. VIP Salon, Zimska Bašta, Prvi sprat"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#18181b] border border-[#3f3f46] focus:border-sky-500 rounded-lg text-white text-xs outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddRoomModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-300 hover:bg-[#2d2d32] text-xs"
                >
                  Odustani
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg text-xs shadow-md"
                >
                  Kreiraj prazno platno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useRef, useState } from 'react';
import { useFloorPlanStore, EditorTool, BlueprintTheme } from '../../store/floorplan-store';
import { TableShape, StaticElementType } from '../../types/floorplan';
import { TableShapeIcon } from '../ui/TableShapeIcons';
import {
  MousePointer,
  Square,
  Circle,
  Slash,
  Maximize2,
  Copy,
  Trash2,
  RotateCw,
  Layers,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  DoorOpen,
  QrCode,
  Users,
  Grid,
  FolderOpen,
  Printer,
  Sliders,
  Type,
  Utensils,
  Receipt,
  Download,
  Upload,
  Ruler,
  StickyNote as StickyIcon,
  Wine,
  Sparkles,
  Tv,
  Music,
  Compass,
  FileDown,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Maximize,
  ShieldAlert,
  ArrowRightCircle,
  Gamepad2,
  CheckCircle2,
} from 'lucide-react';

interface StudioRibbonBarProps {
  onOpenQrModal?: () => void;
  onOpenGuestSimulator?: () => void;
  onOpenStaffMonitor?: () => void;
  onOpenAnalytics?: () => void;
  onExportPng?: () => void;
}

export const StudioRibbonBar: React.FC<StudioRibbonBarProps> = ({
  onOpenQrModal,
  onOpenGuestSimulator,
  onOpenStaffMonitor,
  onOpenAnalytics,
  onExportPng,
}) => {
  const {
    cadToolState,
    setCadToolState,
    abortActiveTool,
    activeEditorTool,
    setActiveEditorTool,
    activeRibbonTab,
    setActiveRibbonTab,
    cadLayers,
    activeCadLayerId,
    setActiveCadLayerId,
    toggleLayerLock,
    toggleLayerVisibility,
    cadToggles,
    toggleCadSetting,
    setPendingTableTemplate,
    addNewStaticElement,
    addNewAnnotation,
    addNewDimension,
    addNewStickyNote,
    selectedTableId,
    selectedWallId,
    selectedElementId,
    selectedAnnotationId,
    selectedDimensionId,
    selectedStickyNoteId,
    tables,
    activeLayout,
    annotations,
    dimensions,
    stickyNotes,
    deleteTable,
    deleteWall,
    deleteStaticElement,
    deleteAnnotation,
    deleteDimension,
    deleteStickyNote,
    copySelectedTable,
    pasteTable,
    updateTableRotation,
    updateTableDimensions,
    updateTableCapacity,
    updateTableRadius,
    updateWallThickness,
    updateTableDetails,
    toggleTableLock,
    zoomLevel,
    setZoomLevel,
    setPanOffset,
    blueprintTheme,
    setBlueprintTheme,
    exportLayoutToJson,
    importLayoutFromJson,
    resetToDefaultLayout,
    clearEntireCanvas,
    addCommandLog,
    isEditorMode,
    activateLiveMode,
    activateEditorMode,
    activeFilterStatus,
    setStatusFilter,
    rooms,
    activeRoomId,
    switchRoom,
    addRoom,
  } = useFloorPlanStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [insertCategory, setInsertCategory] = useState<'tables' | 'walls_doors' | 'sanitary' | 'bar_kitchen' | 'decor'>('tables');

  const ribbonTabs = [
    'Home',
    'Insert',
    'Annotate',
    'Parametric',
    'View',
    'Manage',
    'Import / Export',
    'Live Operacije',
  ];

  const handleStartDrawWall = (isPartition = false) => {
    setActiveEditorTool('draw_wall');
    setCadToolState('DRAWING_WALL_ACTIVE');
    addCommandLog(
      `POLYLINE: Kontinuirano crtanje ${isPartition ? 'pregradnog' : 'nosećeg'} zida. Kliknite početnu tačku.`,
      'prompt'
    );
  };

  const handleSelectTableTool = (shape: TableShape, capacity: number, label: string) => {
    setPendingTableTemplate(shape, capacity);
    setActiveEditorTool('add_table');
    setCadToolState('PLACING_TABLE');
    addCommandLog(`TABLE: Izabran ${label} (${capacity}p). Kliknite na platno za postavljanje.`, 'prompt');
  };

  const handleAddArchitecturalElement = (type: StaticElementType, label: string) => {
    addNewStaticElement(type, label);
  };

  const handleDeleteSelected = () => {
    if (selectedTableId) {
      deleteTable(selectedTableId);
      addCommandLog('DELETE: Sto obrisan.', 'info');
    } else if (selectedWallId) {
      deleteWall(selectedWallId);
      addCommandLog('DELETE: Zid obrisan.', 'info');
    } else if (selectedElementId) {
      deleteStaticElement(selectedElementId);
      addCommandLog('DELETE: Element obrisan.', 'info');
    } else if (selectedAnnotationId) {
      deleteAnnotation(selectedAnnotationId);
      addCommandLog('DELETE: Oznaka obrisana.', 'info');
    } else if (selectedDimensionId) {
      deleteDimension(selectedDimensionId);
      addCommandLog('DELETE: Mjerna linija obrisana.', 'info');
    } else if (selectedStickyNoteId) {
      deleteStickyNote(selectedStickyNoteId);
      addCommandLog('DELETE: Bilješka obrisana.', 'info');
    }
  };

  // Get currently selected item for Parametric Tab
  const selectedTable = tables.find((t) => t.id === selectedTableId);
  const selectedWall = activeLayout?.canvasData?.walls?.find((w) => w.id === selectedWallId);
  const selectedElement = activeLayout?.canvasData?.staticElements?.find((e) => e.id === selectedElementId);

  return (
    <div className="bg-[#1f1f23] border-b border-[#2d2d32] text-[#d4d4d8] flex-shrink-0 z-30 select-none">
      {/* Hidden File Input for JSON Layout Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
              const content = event.target?.result as string;
              if (content) importLayoutFromJson(content);
            };
            reader.readAsText(file);
          }
          if (e.target) e.target.value = '';
        }}
        accept=".json"
        className="hidden"
      />

      {/* 1. Ribbon Tab Headers */}
      <div className="h-7 px-3 flex items-center gap-1 border-b border-[#2d2d32] text-xs font-sans">
        {ribbonTabs.map((tab) => {
          const isActive = activeRibbonTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveRibbonTab(tab)}
              className={`h-full px-3.5 flex items-center font-medium transition rounded-t-sm ${
                isActive
                  ? 'bg-[#18181b] text-sky-400 border-b-2 border-sky-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#27272a]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* 2. Ribbon Panels Container */}
      <div className="h-24 bg-[#18181b] px-3 py-1.5 flex items-stretch gap-2 overflow-x-auto text-[11px] font-sans">
        {/* ================= TAB 1: HOME ================= */}
        {activeRibbonTab === 'Home' && (
          <>
            {/* Select Tool */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-2 mr-1">
              <button
                type="button"
                onClick={() => {
                  abortActiveTool();
                  setActiveEditorTool('select');
                  setCadToolState('IDLE_SELECT');
                }}
                className={`flex flex-col items-center justify-center p-2 rounded-lg w-16 h-16 transition border ${
                  activeEditorTool === 'select'
                    ? 'bg-sky-950/80 border-sky-500 text-sky-300 font-bold shadow-sm'
                    : 'hover:bg-[#27272a] border-transparent text-slate-300'
                }`}
                title="Select & Move Tool (Esc)"
              >
                <MousePointer className="w-5 h-5 mb-1" />
                <span className="text-[10px] leading-tight">Označi</span>
              </button>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Alat
              </div>
            </div>

            {/* Quick Draw Panel */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-2 mr-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStartDrawWall(false)}
                  className={`flex flex-col items-center justify-center p-2 rounded-lg w-16 h-16 transition border ${
                    activeEditorTool === 'draw_wall'
                      ? 'bg-sky-950/80 border-sky-500 text-sky-300 font-bold shadow-sm'
                      : 'hover:bg-[#27272a] border-transparent text-slate-300'
                  }`}
                  title="Crtanje zida (W)"
                >
                  <Slash className="w-5 h-5 mb-1 text-sky-400" />
                  <span className="text-[10px] leading-tight">Zid</span>
                </button>

                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => handleSelectTableTool('square', 2, 'Kvadratni sto 2p')}
                    className="flex items-center gap-1 px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded border border-[#3f3f46] text-[10px]"
                    title="Kvadratni sto za 2"
                  >
                    <Square className="w-3.5 h-3.5 text-amber-400" />
                    <span>Kvadrat 2p</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTableTool('rect', 4, 'Pravougaoni sto 4p')}
                    className="flex items-center gap-1 px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded border border-[#3f3f46] text-[10px]"
                    title="Pravougaoni sto za 4"
                  >
                    <Square className="w-3.5 h-3.5 text-sky-400" />
                    <span>Pravoug 4p</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTableTool('round', 4, 'Okrugli sto 4p')}
                    className="flex items-center gap-1 px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded border border-[#3f3f46] text-[10px]"
                    title="Okrugli sto za 4"
                  >
                    <Circle className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Okrugli 4p</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddArchitecturalElement('door_single', 'Vrata Jednokrilna')}
                    className="flex items-center gap-1 px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded border border-[#3f3f46] text-[10px]"
                    title="Jednokrilna vrata"
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-purple-400" />
                    <span>Vrata</span>
                  </button>
                </div>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Brzo Crtanje
              </div>
            </div>

            {/* Modify Panel */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-2 mr-1">
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedTableId) updateTableRotation(selectedTableId, 45);
                    else addCommandLog('ROTATE: Označite sto za rotaciju.', 'error');
                  }}
                  className="flex flex-col items-center p-1.5 hover:bg-[#27272a] rounded text-[10px]"
                  title="Rotiraj +45° (R)"
                >
                  <RotateCw className="w-4 h-4 text-sky-400" />
                  <span>Rotiraj</span>
                </button>
                <button
                  type="button"
                  onClick={copySelectedTable}
                  className="flex flex-col items-center p-1.5 hover:bg-[#27272a] rounded text-[10px]"
                  title="Kopiraj sto (Ctrl+C)"
                >
                  <Copy className="w-4 h-4 text-amber-400" />
                  <span>Kopiraj</span>
                </button>
                <button
                  type="button"
                  onClick={() => pasteTable()}
                  className="flex flex-col items-center p-1.5 hover:bg-[#27272a] rounded text-[10px]"
                  title="Zalijepi (Ctrl+V)"
                >
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Zalijepi</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="flex flex-col items-center p-1.5 hover:bg-red-950/40 rounded text-[10px] text-red-400"
                  title="Obriši označeno (Delete)"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Obriši</span>
                </button>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Modifikacija
              </div>
            </div>

            {/* Fast Elements Strip */}
            <div className="flex flex-col justify-between pr-2">
              <div className="flex items-center gap-1.5">
                {[
                  { shape: 'square' as TableShape, cap: 2, label: 'Kvadrat' },
                  { shape: 'rect' as TableShape, cap: 4, label: 'Pravougaoni' },
                  { shape: 'round' as TableShape, cap: 4, label: 'Okrugli' },
                  { shape: 'booth' as TableShape, cap: 4, label: 'Separe' },
                  { shape: 'bar_stool' as TableShape, cap: 1, label: 'Šank Stolica' },
                ].map((s) => (
                  <button
                    key={s.shape}
                    type="button"
                    onClick={() => handleSelectTableTool(s.shape, s.cap, s.label)}
                    className="flex flex-col items-center justify-center p-1 bg-[#27272a] hover:bg-[#323238] rounded border border-[#3f3f46] w-14 h-16 transition"
                    title={`Dodaj ${s.label} (${s.cap}p)`}
                  >
                    <TableShapeIcon shape={s.shape} className="w-5 h-5 mb-1" />
                    <span className="text-[9px] leading-tight text-center">{s.label}</span>
                  </button>
                ))}
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Oblici Stolova
              </div>
            </div>
          </>
        )}

        {/* ================= TAB 2: INSERT (Expanded Library - Req 5 & 6) ================= */}
        {activeRibbonTab === 'Insert' && (
          <div className="flex items-stretch gap-2 w-full">
            {/* Category Switcher Tabs */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-2 mr-1">
              <div className="grid grid-cols-2 gap-1 w-44">
                <button
                  type="button"
                  onClick={() => setInsertCategory('tables')}
                  className={`px-2 py-1 rounded text-[10px] text-left font-medium transition ${
                    insertCategory === 'tables' ? 'bg-sky-600 text-white font-bold' : 'bg-[#27272a] hover:bg-[#323238] text-slate-300'
                  }`}
                >
                  🪑 Stolovi
                </button>
                <button
                  type="button"
                  onClick={() => setInsertCategory('walls_doors')}
                  className={`px-2 py-1 rounded text-[10px] text-left font-medium transition ${
                    insertCategory === 'walls_doors' ? 'bg-sky-600 text-white font-bold' : 'bg-[#27272a] hover:bg-[#323238] text-slate-300'
                  }`}
                >
                  🚪 Zidovi & Vrata
                </button>
                <button
                  type="button"
                  onClick={() => setInsertCategory('sanitary')}
                  className={`px-2 py-1 rounded text-[10px] text-left font-medium transition ${
                    insertCategory === 'sanitary' ? 'bg-sky-600 text-white font-bold' : 'bg-[#27272a] hover:bg-[#323238] text-slate-300'
                  }`}
                >
                  🚻 Sanitarije & Ulazi
                </button>
                <button
                  type="button"
                  onClick={() => setInsertCategory('bar_kitchen')}
                  className={`px-2 py-1 rounded text-[10px] text-left font-medium transition ${
                    insertCategory === 'bar_kitchen' ? 'bg-sky-600 text-white font-bold' : 'bg-[#27272a] hover:bg-[#323238] text-slate-300'
                  }`}
                >
                  🍹 Šank & Kuhinja
                </button>
                <button
                  type="button"
                  onClick={() => setInsertCategory('decor')}
                  className={`col-span-2 px-2 py-1 rounded text-[10px] text-center font-medium transition ${
                    insertCategory === 'decor' ? 'bg-sky-600 text-white font-bold' : 'bg-[#27272a] hover:bg-[#323238] text-slate-300'
                  }`}
                >
                  🌿 Dekoracija, Bina & Zabava
                </button>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Biblioteka Elemenata
              </div>
            </div>

            {/* Elements Display for selected Category */}
            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto">
              {insertCategory === 'tables' && (
                <>
                  {[
                    { shape: 'square' as TableShape, cap: 2, label: 'Kvadrat za 2', desc: 'Bistro sto' },
                    { shape: 'square' as TableShape, cap: 4, label: 'Kvadrat za 4', desc: 'Porodični sto' },
                    { shape: 'rect' as TableShape, cap: 4, label: 'Pravougaoni za 4', desc: 'Standardni sto' },
                    { shape: 'rect' as TableShape, cap: 6, label: 'Pravougaoni za 6', desc: 'Veliki sto' },
                    { shape: 'round' as TableShape, cap: 4, label: 'Okrugli za 4', desc: 'Kružni sto' },
                    { shape: 'round' as TableShape, cap: 8, label: 'VIP Okrugli za 8', desc: 'Veliki banket' },
                    { shape: 'booth' as TableShape, cap: 4, label: 'Kožni Separe za 4', desc: 'Udobni lounge' },
                    { shape: 'bar_stool' as TableShape, cap: 1, label: 'Barska Stolica', desc: 'Šank stolica' },
                  ].map((t) => (
                    <button
                      key={`${t.shape}-${t.cap}`}
                      type="button"
                      onClick={() => handleSelectTableTool(t.shape, t.cap, t.label)}
                      className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-20 h-16 transition flex-shrink-0"
                    >
                      <TableShapeIcon shape={t.shape} className="w-5 h-5 mb-1" />
                      <span className="text-[10px] font-bold leading-tight text-center truncate w-full">{t.label}</span>
                      <span className="text-[8px] text-slate-400">{t.cap} osobe</span>
                    </button>
                  ))}
                </>
              )}

              {insertCategory === 'walls_doors' && (
                <>
                  {/* Walls */}
                  <button
                    type="button"
                    onClick={() => handleStartDrawWall(false)}
                    className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-20 h-16 transition flex-shrink-0"
                  >
                    <Slash className="w-5 h-5 mb-1 text-sky-400" />
                    <span className="text-[10px] font-bold">Noseći Zid</span>
                    <span className="text-[8px] text-slate-400">14 cm polyline</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartDrawWall(true)}
                    className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-20 h-16 transition flex-shrink-0"
                  >
                    <Slash className="w-5 h-5 mb-1 text-amber-400" />
                    <span className="text-[10px] font-bold">Pregrada</span>
                    <span className="text-[8px] text-slate-400">8 cm staklo</span>
                  </button>

                  <div className="h-14 w-px bg-[#2d2d32] mx-1 flex-shrink-0" />

                  {/* Doors (Req 6) */}
                  {[
                    { type: 'door_single' as StaticElementType, label: 'Jednokrilna Vrata', icon: DoorOpen },
                    { type: 'door_double' as StaticElementType, label: 'Dvokrilna Vrata', icon: DoorOpen },
                    { type: 'door_sliding' as StaticElementType, label: 'Klizna Vrata', icon: ArrowRightCircle },
                    { type: 'door_glass_patio' as StaticElementType, label: 'Staklena Terasa', icon: Maximize },
                  ].map((d) => (
                    <button
                      key={d.type}
                      type="button"
                      onClick={() => handleAddArchitecturalElement(d.type, d.label)}
                      className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-20 h-16 transition flex-shrink-0"
                    >
                      <d.icon className="w-5 h-5 mb-1 text-purple-400" />
                      <span className="text-[9px] font-bold text-center leading-tight truncate w-full">{d.label}</span>
                      <span className="text-[8px] text-slate-400">Vrata</span>
                    </button>
                  ))}

                  <div className="h-14 w-px bg-[#2d2d32] mx-1 flex-shrink-0" />

                  {/* Windows (Req 6) */}
                  {[
                    { type: 'window_standard' as StaticElementType, label: 'Standardni Prozor' },
                    { type: 'window_panoramic' as StaticElementType, label: 'Panoramski Prozor' },
                    { type: 'window_corner' as StaticElementType, label: 'Ugaoni Prozor' },
                  ].map((w) => (
                    <button
                      key={w.type}
                      type="button"
                      onClick={() => handleAddArchitecturalElement(w.type, w.label)}
                      className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-20 h-16 transition flex-shrink-0"
                    >
                      <Maximize2 className="w-5 h-5 mb-1 text-sky-400" />
                      <span className="text-[9px] font-bold text-center leading-tight truncate w-full">{w.label}</span>
                      <span className="text-[8px] text-slate-400">Prozor</span>
                    </button>
                  ))}
                </>
              )}

              {insertCategory === 'sanitary' && (
                <>
                  {[
                    { type: 'wc_male' as StaticElementType, label: 'Muški WC', sub: 'Pisoari & M oznaka' },
                    { type: 'wc_female' as StaticElementType, label: 'Ženski WC', sub: 'Kabine & Ž oznaka' },
                    { type: 'wc_accessible' as StaticElementType, label: 'Invalidski WC', sub: 'Pristupačni' },
                    { type: 'entrance_main' as StaticElementType, label: 'Glavni Ulaz', sub: 'Otirač & Strelice' },
                    { type: 'emergency_exit' as StaticElementType, label: 'Izlaz za nuždu', sub: 'Evakuacija' },
                  ].map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handleAddArchitecturalElement(item.type, item.label)}
                      className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-24 h-16 transition flex-shrink-0"
                    >
                      <Users className="w-5 h-5 mb-1 text-emerald-400" />
                      <span className="text-[10px] font-bold text-center leading-tight truncate w-full">{item.label}</span>
                      <span className="text-[8px] text-slate-400">{item.sub}</span>
                    </button>
                  ))}
                </>
              )}

              {insertCategory === 'bar_kitchen' && (
                <>
                  {[
                    { type: 'bar_straight' as StaticElementType, label: 'Šank Ravni', icon: Utensils, sub: 'Pult & Stolice' },
                    { type: 'bar_corner' as StaticElementType, label: 'Šank Ugaoni (L)', icon: Utensils, sub: 'L-profil bar' },
                    { type: 'pos_counter' as StaticElementType, label: 'POS Terminal', icon: Receipt, sub: 'Kasa & Printer' },
                    { type: 'kitchen_pass' as StaticElementType, label: 'Kuhinjski Pult', icon: Utensils, sub: 'Izdavanje jela' },
                    { type: 'drink_showcase' as StaticElementType, label: 'Vitrina sa Pićem', icon: Wine, sub: 'Vina & Hladnjak' },
                    { type: 'storage_room' as StaticElementType, label: 'Skladište', icon: Layers, sub: 'Police & Roba' },
                  ].map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handleAddArchitecturalElement(item.type, item.label)}
                      className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-24 h-16 transition flex-shrink-0"
                    >
                      <item.icon className="w-5 h-5 mb-1 text-amber-400" />
                      <span className="text-[10px] font-bold text-center leading-tight truncate w-full">{item.label}</span>
                      <span className="text-[8px] text-slate-400">{item.sub}</span>
                    </button>
                  ))}
                </>
              )}

              {insertCategory === 'decor' && (
                <>
                  {[
                    { type: 'kids_corner' as StaticElementType, label: 'Dječiji Kutak', icon: Sparkles, sub: 'Igraonica' },
                    { type: 'stage' as StaticElementType, label: 'Muzička Bina', icon: Music, sub: 'Podijum & Zvuk' },
                    { type: 'billiard_table' as StaticElementType, label: 'Bilijar Sto', icon: Gamepad2, sub: 'Čoho & Kugle' },
                    { type: 'plant_planter' as StaticElementType, label: 'Saksije Cvijeća', icon: Sparkles, sub: 'Dekorativno' },
                    { type: 'partition_screen' as StaticElementType, label: 'Pregradni Panel', icon: Slash, sub: 'Paravan' },
                    { type: 'tv_display' as StaticElementType, label: 'TV / Projektor', icon: Tv, sub: 'Zidni ekran' },
                  ].map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handleAddArchitecturalElement(item.type, item.label)}
                      className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-24 h-16 transition flex-shrink-0"
                    >
                      <item.icon className="w-5 h-5 mb-1 text-pink-400" />
                      <span className="text-[10px] font-bold text-center leading-tight truncate w-full">{item.label}</span>
                      <span className="text-[8px] text-slate-400">{item.sub}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 3: ANNOTATE (Dimensions, Text & Notes - Req 2) ================= */}
        {activeRibbonTab === 'Annotate' && (
          <div className="flex items-center gap-4">
            {/* Text Annotations */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => addNewAnnotation(400, 300, 'ZONA SALE', 14)}
                  className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-20 h-16"
                  title="Dodaj naziv zone ili prostorije"
                >
                  <Type className="w-5 h-5 mb-1 text-purple-400" />
                  <span className="text-[10px] font-bold">Tekst</span>
                  <span className="text-[8px] text-slate-400">Oznaka</span>
                </button>

                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => addNewAnnotation(300, 200, 'VIP LOUNGE', 16)}
                    className="px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded text-[10px]"
                  >
                    VIP Oznaka
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewAnnotation(300, 200, 'NEPUŠAČKA ZONA', 12)}
                    className="px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded text-[10px]"
                  >
                    Nepušačka
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewAnnotation(300, 200, 'ŠANK SERVIS', 12)}
                    className="px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded text-[10px]"
                  >
                    Servis
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewAnnotation(300, 200, 'TERASA', 14)}
                    className="px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded text-[10px]"
                  >
                    Terasa
                  </button>
                </div>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Tekstualne Oznake
              </div>
            </div>

            {/* Measurement & Dimension Lines (Dimenzije u metrima / cm) */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => addNewDimension({ x: 200, y: 120 }, { x: 500, y: 120 }, 300, '3.00 m')}
                  className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-20 h-16"
                  title="Postavi kotnu liniju dužine 3 metra"
                >
                  <Ruler className="w-5 h-5 mb-1 text-amber-400" />
                  <span className="text-[10px] font-bold">Kotna Linija</span>
                  <span className="text-[8px] text-slate-400">3.00 m</span>
                </button>

                <div className="grid grid-cols-3 gap-1">
                  {[
                    { label: '1.50 m', cm: 150 },
                    { label: '2.00 m', cm: 200 },
                    { label: '3.50 m', cm: 350 },
                    { label: '5.00 m', cm: 500 },
                    { label: '8.00 m', cm: 800 },
                    { label: '10.0 m', cm: 1000 },
                  ].map((dim) => (
                    <button
                      key={dim.label}
                      type="button"
                      onClick={() =>
                        addNewDimension(
                          { x: 300, y: 150 },
                          { x: 300 + Math.round(dim.cm * 0.7), y: 150 },
                          dim.cm,
                          dim.label
                        )
                      }
                      className="px-2 py-1 bg-[#27272a] hover:bg-[#323238] rounded text-[10px] text-center font-mono"
                    >
                      {dim.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Dimenzije & Kote (m / cm)
              </div>
            </div>

            {/* Sticky Notes / Bilješke */}
            <div className="flex flex-col justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => addNewStickyNote(400, 250, 'Provjeriti raspored stolica za večerašnji prijem.', 'yellow')}
                  className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-20 h-16"
                >
                  <StickyIcon className="w-5 h-5 mb-1 text-yellow-400" />
                  <span className="text-[10px] font-bold">Žuta Bilješka</span>
                  <span className="text-[8px] text-slate-400">Opaska</span>
                </button>

                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => addNewStickyNote(400, 250, 'Rezervisano za VIP delegaciju.', 'blue')}
                    className="px-2 py-2 bg-blue-950/60 hover:bg-blue-900 border border-blue-700/50 text-blue-200 rounded text-[9px]"
                  >
                    Plava Bilješka
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewStickyNote(400, 250, 'Slobodan prolaz za kolica.', 'green')}
                    className="px-2 py-2 bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-700/50 text-emerald-200 rounded text-[9px]"
                  >
                    Zelena Bilješka
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewStickyNote(400, 250, 'Ukloniti zvučnik prije 23h.', 'pink')}
                    className="px-2 py-2 bg-pink-950/60 hover:bg-pink-900 border border-pink-700/50 text-pink-200 rounded text-[9px]"
                  >
                    Roza Bilješka
                  </button>
                </div>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Arhitektonske Bilješke
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: PARAMETRIC (Object Parameters - Req 2) ================= */}
        {activeRibbonTab === 'Parametric' && (
          <div className="flex items-center gap-4 w-full">
            {selectedTable ? (
              /* Selected Table Controls */
              <div className="flex items-center gap-3">
                <div className="bg-[#27272a] p-2 rounded-lg border border-[#3f3f46] flex flex-col justify-between h-16 w-36">
                  <span className="text-[10px] font-bold text-sky-400 truncate">
                    Sto: {selectedTable.tableNumber} ({selectedTable.shape})
                  </span>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Kapacitet:</span>
                    <select
                      value={selectedTable.capacity}
                      onChange={(e) => updateTableCapacity(selectedTable.id, parseInt(e.target.value, 10))}
                      className="bg-[#18181b] border border-[#3f3f46] text-white px-1.5 py-0.5 rounded text-xs"
                    >
                      {[1, 2, 4, 6, 8, 10, 12, 16].map((num) => (
                        <option key={num} value={num}>
                          {num} osoba
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Dimensions (Width / Height) */}
                <div className="flex flex-col justify-between bg-[#27272a] p-2 rounded-lg border border-[#3f3f46] h-16">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 w-12">Širina:</span>
                    <input
                      type="range"
                      min="40"
                      max="240"
                      value={selectedTable.width}
                      onChange={(e) => updateTableDimensions(selectedTable.id, parseInt(e.target.value, 10), selectedTable.height)}
                      className="w-20"
                    />
                    <span className="text-[10px] font-mono text-white w-8">{selectedTable.width}px</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 w-12">Dužina:</span>
                    <input
                      type="range"
                      min="40"
                      max="240"
                      value={selectedTable.height}
                      onChange={(e) => updateTableDimensions(selectedTable.id, selectedTable.width, parseInt(e.target.value, 10))}
                      className="w-20"
                    />
                    <span className="text-[10px] font-mono text-white w-8">{selectedTable.height}px</span>
                  </div>
                </div>

                {/* Rotation Controls */}
                <div className="flex flex-col justify-between bg-[#27272a] p-2 rounded-lg border border-[#3f3f46] h-16">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 w-12">Rotacija:</span>
                    <input
                      type="range"
                      min="0"
                      max="360"
                      step="5"
                      value={selectedTable.rotation || 0}
                      onChange={(e) => updateTableRotation(selectedTable.id, parseInt(e.target.value, 10) - (selectedTable.rotation || 0))}
                      className="w-20"
                    />
                    <span className="text-[10px] font-mono text-white w-8">{selectedTable.rotation || 0}°</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[0, 45, 90, 180].map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => updateTableRotation(selectedTable.id, deg - (selectedTable.rotation || 0))}
                        className="px-1.5 py-0.5 bg-[#18181b] hover:bg-[#323238] rounded text-[9px] font-mono"
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lock Object */}
                <button
                  type="button"
                  onClick={() => toggleTableLock(selectedTable.id)}
                  className={`flex flex-col items-center justify-center p-2 rounded-lg border h-16 w-16 transition ${
                    selectedTable.isLocked
                      ? 'bg-amber-950/80 border-amber-600 text-amber-300 font-bold'
                      : 'bg-[#27272a] border-[#3f3f46] hover:bg-[#323238] text-slate-300'
                  }`}
                  title="Zaključaj poziciju stola"
                >
                  {selectedTable.isLocked ? <Lock className="w-5 h-5 mb-1 text-amber-400" /> : <Unlock className="w-5 h-5 mb-1 text-slate-400" />}
                  <span className="text-[10px]">{selectedTable.isLocked ? 'Zaključan' : 'Otključan'}</span>
                </button>
              </div>
            ) : selectedWall ? (
              /* Selected Wall Controls */
              <div className="flex items-center gap-3">
                <div className="bg-[#27272a] p-2 rounded-lg border border-[#3f3f46] flex flex-col justify-between h-16 w-44">
                  <span className="text-[10px] font-bold text-sky-400">Označeni Zid</span>
                  <span className="text-[10px] text-slate-300">
                    Dužina: {Math.round(Math.hypot(selectedWall.end.x - selectedWall.start.x, selectedWall.end.y - selectedWall.start.y))} px
                  </span>
                  <span className="text-[9px] text-slate-400">{selectedWall.isPartition ? 'Pregradni zid' : 'Strukturni zid'}</span>
                </div>

                <div className="bg-[#27272a] p-2 rounded-lg border border-[#3f3f46] flex flex-col justify-between h-16">
                  <span className="text-[10px] text-slate-400">Debljina zida:</span>
                  <div className="flex items-center gap-1">
                    {[8, 12, 16, 22].map((th) => (
                      <button
                        key={th}
                        type="button"
                        onClick={() => updateWallThickness(selectedWall.id, th)}
                        className={`px-2 py-1 rounded text-[10px] font-mono ${
                          selectedWall.thickness === th ? 'bg-sky-600 text-white font-bold' : 'bg-[#18181b] hover:bg-[#323238]'
                        }`}
                      >
                        {th}px
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : selectedElement ? (
              /* Selected Element Controls */
              <div className="flex items-center gap-3">
                <div className="bg-[#27272a] p-2 rounded-lg border border-[#3f3f46] flex flex-col justify-between h-16 w-48">
                  <span className="text-[10px] font-bold text-sky-400 truncate">{selectedElement.label}</span>
                  <span className="text-[10px] text-slate-300">Tip: {selectedElement.type}</span>
                  <span className="text-[9px] text-slate-400">
                    {selectedElement.width} x {selectedElement.height} px
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 flex items-center gap-2 px-3">
                <Sliders className="w-4 h-4 text-sky-400" />
                <span>Kliknite na bilo koji sto, zid ili element na platnu da promijenite njegove dimenzije, rotaciju i kapacitet.</span>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 5: VIEW (Grid, Zoom, Theme - Req 2 & 7) ================= */}
        {activeRibbonTab === 'View' && (
          <div className="flex items-center gap-3">
            {/* Zoom Controls */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoomLevel(zoomLevel + 0.15)}
                  className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-14 h-16"
                  title="Uvećaj (Zoom In)"
                >
                  <ZoomIn className="w-5 h-5 mb-1 text-sky-400" />
                  <span className="text-[10px]">Zoom +</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(zoomLevel - 0.15)}
                  className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-14 h-16"
                  title="Umanji (Zoom Out)"
                >
                  <ZoomOut className="w-5 h-5 mb-1 text-sky-400" />
                  <span className="text-[10px]">Zoom -</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomLevel(1);
                    setPanOffset({ x: 0, y: 0 });
                  }}
                  className="flex flex-col items-center justify-center p-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg border border-[#3f3f46] w-16 h-16"
                  title="Resetuj prikaz (100% i centrirano)"
                >
                  <RefreshCw className="w-5 h-5 mb-1 text-amber-400" />
                  <span className="text-[10px]">Reset (100%)</span>
                </button>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Zumiranje
              </div>
            </div>

            {/* Grid & Snapping Controls */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleCadSetting('grid')}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-lg border w-20 h-16 transition ${
                    cadToggles.grid
                      ? 'bg-sky-950/80 border-sky-500 text-sky-300 font-bold'
                      : 'bg-[#27272a] border-[#3f3f46] hover:bg-[#323238] text-slate-400'
                  }`}
                  title="Prikaži ili sakrij arhitektonsku mrežu"
                >
                  <Grid className="w-5 h-5 mb-1" />
                  <span className="text-[10px]">Mreža: {cadToggles.grid ? 'Uklj' : 'Isklj'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleCadSetting('snap')}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-lg border w-20 h-16 transition ${
                    cadToggles.snap
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-[#27272a] border-[#3f3f46] hover:bg-[#323238] text-slate-400'
                  }`}
                  title="Magnetno privlačenje na mrežu"
                >
                  <MagnetIcon className="w-5 h-5 mb-1" />
                  <span className="text-[10px]">Snapping: {cadToggles.snap ? 'Uklj' : 'Isklj'}</span>
                </button>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Mreža & Snapping
              </div>
            </div>

            {/* Theme Mode Selector (Req 7) */}
            <div className="flex flex-col justify-between">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'cad-dark' as BlueprintTheme, label: 'Dark Mode', desc: 'Tamna tema' },
                  { id: 'black-white' as BlueprintTheme, label: 'Light B&W', desc: 'Tehnički crtež' },
                  { id: 'blueprint' as BlueprintTheme, label: 'Blueprint', desc: 'Arhitektonski' },
                ].map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setBlueprintTheme(th.id)}
                    className={`flex flex-col items-center justify-center p-1 rounded-lg border w-22 h-16 transition ${
                      blueprintTheme === th.id
                        ? 'bg-sky-950/80 border-sky-400 text-sky-300 font-bold shadow-sm'
                        : 'bg-[#27272a] border-[#3f3f46] hover:bg-[#323238] text-slate-300'
                    }`}
                  >
                    <span className="text-[11px] font-bold">{th.label}</span>
                    <span className="text-[9px] text-slate-400">{th.desc}</span>
                  </button>
                ))}
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Vizuelne Teme Platna
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 6: MANAGE (Layers & Rooms - Req 2 & 4) ================= */}
        {activeRibbonTab === 'Manage' && (
          <div className="flex items-center gap-4">
            {/* Layers Management */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-3">
              <div className="flex items-center gap-2">
                <div className="flex flex-col gap-1 w-52">
                  <div className="flex items-center gap-1.5 bg-[#27272a] px-2 py-1 rounded border border-[#3f3f46]">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor: cadLayers.find((l) => l.id === activeCadLayerId)?.color || '#fff',
                      }}
                    />
                    <select
                      value={activeCadLayerId}
                      onChange={(e) => setActiveCadLayerId(e.target.value)}
                      className="bg-transparent text-white text-[11px] font-mono outline-none flex-1 cursor-pointer"
                    >
                      {cadLayers.map((l) => (
                        <option key={l.id} value={l.id} className="bg-[#18181b]">
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
                    <span>Kontrola sloja:</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleLayerLock(activeCadLayerId)}
                        className="p-1 hover:bg-[#323238] rounded"
                        title="Zaključaj / Otključaj sloj"
                      >
                        {cadLayers.find((l) => l.id === activeCadLayerId)?.locked ? (
                          <Lock className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleLayerVisibility(activeCadLayerId)}
                        className="p-1 hover:bg-[#323238] rounded"
                        title="Prikaži / Sakrij sloj"
                      >
                        {cadLayers.find((l) => l.id === activeCadLayerId)?.visible ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-red-400" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Upravljanje Slojevima
              </div>
            </div>

            {/* Room Switcher in Manage */}
            <div className="flex flex-col justify-between border-r border-[#2d2d32] pr-3">
              <div className="flex items-center gap-1">
                {rooms.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => switchRoom(r.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                      r.id === activeRoomId
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-[#27272a] border-[#3f3f46] text-slate-300 hover:bg-[#323238]'
                    }`}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Odabir Prostorije
              </div>
            </div>

            {/* Reset Actions */}
            <div className="flex flex-col justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={clearEntireCanvas}
                  className="px-3 py-2 bg-red-950/40 hover:bg-red-900 border border-red-800/60 text-red-300 rounded-lg text-xs transition"
                  title="Isprazni trenutnu salu"
                >
                  Isprazni salu
                </button>
                <button
                  type="button"
                  onClick={resetToDefaultLayout}
                  className="px-3 py-2 bg-[#27272a] hover:bg-[#323238] border border-[#3f3f46] text-slate-300 rounded-lg text-xs transition"
                  title="Vrati demo postavku"
                >
                  Vrati demo raspored
                </button>
              </div>
              <div className="text-[9px] text-slate-500 font-mono text-center uppercase tracking-wider">
                Reset
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 7: IMPORT / EXPORT (Req 2) ================= */}
        {activeRibbonTab === 'Import / Export' && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={exportLayoutToJson}
              className="flex flex-col items-center justify-center p-2 rounded-lg w-28 h-16 bg-[#27272a] hover:bg-[#323238] border border-emerald-600/60 text-emerald-300 shadow-sm"
              title="Preuzmi .json fajl projekta i sačuvaj u LocalStorage"
            >
              <Download className="w-5 h-5 mb-1 text-emerald-400" />
              <span className="text-[10px] font-bold">Export JSON</span>
              <span className="text-[8px] text-slate-400">Download .json</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center p-2 rounded-lg w-28 h-16 bg-[#27272a] hover:bg-[#323238] border border-sky-600/60 text-sky-300 shadow-sm"
              title="Učitaj prethodno snimljeni .json layout"
            >
              <Upload className="w-5 h-5 mb-1 text-sky-400" />
              <span className="text-[10px] font-bold">Import Layout</span>
              <span className="text-[8px] text-slate-400">Učitaj .json</span>
            </button>

            {onExportPng && (
              <button
                type="button"
                onClick={onExportPng}
                className="flex flex-col items-center justify-center p-2 rounded-lg w-28 h-16 bg-[#27272a] hover:bg-[#323238] border border-purple-600/60 text-purple-300 shadow-sm"
                title="Izvoz tlocrta u PNG sliku visoke rezolucije"
              >
                <FileDown className="w-5 h-5 mb-1 text-purple-400" />
                <span className="text-[10px] font-bold">Export kao Slika</span>
                <span className="text-[8px] text-slate-400">PNG / Slika</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="flex flex-col items-center justify-center p-2 rounded-lg w-24 h-16 bg-[#27272a] hover:bg-[#323238] border border-[#3f3f46] text-slate-300"
              title="Štampanje tlocrta na štampaču ili u PDF"
            >
              <Printer className="w-5 h-5 mb-1 text-slate-300" />
              <span className="text-[10px] font-bold">Printaj / PDF</span>
              <span className="text-[8px] text-slate-400">A4 / A3 Plot</span>
            </button>
          </div>
        )}

        {/* ================= TAB 8: LIVE OPERACIJE (Req 3) ================= */}
        {activeRibbonTab === 'Live Operacije' && (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 border-r border-[#2d2d32] pr-3">
              <button
                type="button"
                onClick={onOpenQrModal}
                className="flex flex-col items-center justify-center p-2 rounded-lg w-20 h-16 bg-[#27272a] hover:bg-[#323238] text-white border border-[#3f3f46]"
                title="Prikaži QR kod za selektovani sto"
              >
                <QrCode className="w-5 h-5 mb-1 text-sky-400" />
                <span className="text-[10px]">QR Kod</span>
              </button>

              <button
                type="button"
                onClick={onOpenGuestSimulator}
                className="flex flex-col items-center justify-center p-2 rounded-lg w-24 h-16 bg-[#27272a] hover:bg-[#323238] text-white border border-[#3f3f46]"
                title="Simulacija mobilnog menija gosta"
              >
                <Users className="w-5 h-5 mb-1 text-emerald-400" />
                <span className="text-[10px]">Gost Meni</span>
              </button>

              <button
                type="button"
                onClick={onOpenStaffMonitor}
                className="flex flex-col items-center justify-center p-2 rounded-lg w-24 h-16 bg-[#27272a] hover:bg-[#323238] text-white border border-[#3f3f46]"
                title="Pregled narudžbi i statusa stolova (Live Monitor)"
              >
                <Utensils className="w-5 h-5 mb-1 text-amber-400" />
                <span className="text-[10px]">Live Monitor</span>
              </button>
            </div>

            {/* Filter controls */}
            <div className="flex flex-col justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Filter Statusa Stolova:</span>
              <div className="flex items-center gap-1 pt-1">
                {(['ALL', 'FREE', 'OCCUPIED', 'RESERVED', 'BILL_PENDING'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2 py-1 rounded text-[10px] font-mono font-bold transition border ${
                      activeFilterStatus === st
                        ? 'bg-sky-600 border-sky-400 text-white shadow-sm'
                        : 'bg-[#27272a] border-[#3f3f46] text-slate-400 hover:text-white'
                    }`}
                  >
                    {st === 'ALL' ? 'SVI' : st}
                  </button>
                ))}
              </div>
              <span className="text-[9px] text-emerald-400 font-mono flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Real-Time Sinkronizacija Aktivna
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Helper Magnet Icon
const MagnetIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 15v-7a6 6 0 0 1 12 0v7" />
    <path d="M4 15h4" />
    <path d="M16 15h4" />
    <path d="M4 19h4" />
    <path d="M16 19h4" />
  </svg>
);

import React from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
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
  Move,
  Layers,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  DoorOpen,
  Split,
  QrCode,
  Users,
  Grid,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Printer,
  ChevronDown,
  Scissors,
  FlipHorizontal,
  Scale,
  Type,
  Utensils,
  Receipt,
  CheckCircle2,
} from 'lucide-react';

interface CadRibbonBarProps {
  onOpenQrModal?: () => void;
  onOpenGuestSimulator?: () => void;
  onOpenStaffMonitor?: () => void;
}

export const CadRibbonBar: React.FC<CadRibbonBarProps> = ({
  onOpenQrModal,
  onOpenGuestSimulator,
  onOpenStaffMonitor,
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
    setPendingTableTemplate,
    addNewStaticElement,
    addNewAnnotation,
    selectedTableId,
    selectedWallId,
    selectedElementId,
    selectedAnnotationId,
    deleteTable,
    deleteWall,
    deleteStaticElement,
    deleteAnnotation,
    copySelectedTable,
    pasteTable,
    updateTableRotation,
    addCommandLog,
    isEditorMode,
    setEditorMode,
    activeFilterStatus,
    setStatusFilter,
  } = useFloorPlanStore();

  const ribbonTabs = [
    'Home',
    'Insert',
    'Annotate',
    'Parametric',
    'View',
    'Manage',
    'QR & Tables',
  ];

  const handleStartDrawWall = () => {
    setActiveEditorTool('draw_wall');
    setCadToolState('DRAWING_WALL_ACTIVE');
    addCommandLog('POLYLINE: Kliknite početnu tačku zida. [Shift] za 90° | [Enter/Esc] za prekid.', 'prompt');
  };

  const handleSelectTableTool = (shape: TableShape, capacity: number, label: string) => {
    setPendingTableTemplate(shape, capacity);
    setActiveEditorTool('add_table');
    setCadToolState('PLACING_TABLE');
    addCommandLog(`TABLE: Izabran ${label} (${capacity}p). Kliknite na platno za postavljanje.`, 'prompt');
  };

  const handleAddArchitecturalElement = (type: StaticElementType, label: string) => {
    addNewStaticElement(type, label);
    addCommandLog(`INSERT: Dodat arhitektonski element: ${label}.`, 'info');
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
      addCommandLog('DELETE: Tekstualna oznaka obrisana.', 'info');
    }
  };

  return (
    <div className="bg-[#252526] border-b border-[#3e3e42] text-[#cccccc] flex-shrink-0 z-30 select-none">
      {/* 1. Ribbon Tab Headers (Home, Insert, Annotate, ...) */}
      <div className="h-7 px-2 flex items-center gap-0.5 border-b border-[#3e3e42] text-xs font-sans">
        {ribbonTabs.map((tab) => {
          const isActive = activeRibbonTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveRibbonTab(tab)}
              className={`h-full px-3.5 flex items-center font-medium transition ${
                isActive
                  ? 'bg-[#1e1e1e] text-white border-b-2 border-sky-400 font-bold'
                  : 'text-[#aaaaaa] hover:text-[#e0e0e0] hover:bg-[#2d2d30]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* 2. Ribbon Panels Container */}
      <div className="h-24 bg-[#1e1e1e] px-2 py-1.5 flex items-stretch gap-1 overflow-x-auto text-[11px] font-sans">
        {/* ================= TAB: HOME ================= */}
        {activeRibbonTab === 'Home' && (
          <>
            {/* Panel 1: Select / Navigation */}
            <div className="flex flex-col justify-between border-r border-[#3e3e42] pr-2 mr-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    abortActiveTool();
                    setActiveEditorTool('select');
                    setCadToolState('IDLE_SELECT');
                  }}
                  className={`flex flex-col items-center justify-center p-2 rounded w-16 h-16 transition border ${
                    activeEditorTool === 'select'
                      ? 'bg-[#094771] border-sky-400 text-white font-bold'
                      : 'hover:bg-[#2d2d30] border-transparent text-[#cccccc]'
                  }`}
                  title="Select & Move Tool (Esc)"
                >
                  <MousePointer className="w-5 h-5 mb-1" />
                  <span className="text-[10px] leading-tight">Select</span>
                </button>
              </div>
              <div className="text-[9px] text-[#888888] font-mono text-center uppercase tracking-wider">
                Select
              </div>
            </div>

            {/* Panel 2: Draw Panel */}
            <div className="flex flex-col justify-between border-r border-[#3e3e42] pr-2 mr-1">
              <div className="flex items-center gap-1">
                {/* Polyline (Zidovi) - Main Tool */}
                <button
                  type="button"
                  onClick={handleStartDrawWall}
                  className={`flex flex-col items-center justify-center p-2 rounded w-16 h-16 transition border ${
                    activeEditorTool === 'draw_wall'
                      ? 'bg-[#094771] border-sky-400 text-white font-bold'
                      : 'hover:bg-[#2d2d30] border-transparent text-[#cccccc]'
                  }`}
                  title="Polyline Zidovi (W / PL) - Kontinuirano crtanje"
                >
                  <Slash className="w-5 h-5 mb-1 text-sky-400" />
                  <span className="text-[10px] leading-tight">Polyline (Zid)</span>
                </button>

                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => handleSelectTableTool('round', 4, 'Okrugli sto')}
                    className="flex items-center gap-1 px-2 py-1 bg-[#252526] hover:bg-[#37373d] text-[#cccccc] rounded border border-[#3e3e42] text-[10px]"
                    title="Circle (Okrugli sto 4p)"
                  >
                    <Circle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Circle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTableTool('rect', 4, 'Pravougaoni sto')}
                    className="flex items-center gap-1 px-2 py-1 bg-[#252526] hover:bg-[#37373d] text-[#cccccc] rounded border border-[#3e3e42] text-[10px]"
                    title="Rectangle (Pravougaoni sto)"
                  >
                    <Square className="w-3.5 h-3.5 text-sky-400" />
                    <span>Rect</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddArchitecturalElement('door', 'Vrata')}
                    className="flex items-center gap-1 px-2 py-1 bg-[#252526] hover:bg-[#37373d] text-[#cccccc] rounded border border-[#3e3e42] text-[10px]"
                    title="Arc / Door Opening"
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Door Arc</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewAnnotation(400, 300, 'ZONA SALA')}
                    className="flex items-center gap-1 px-2 py-1 bg-[#252526] hover:bg-[#37373d] text-[#cccccc] rounded border border-[#3e3e42] text-[10px]"
                    title="Tekstualna Oznaka"
                  >
                    <Type className="w-3.5 h-3.5 text-purple-400" />
                    <span>Text</span>
                  </button>
                </div>
              </div>
              <div className="text-[9px] text-[#888888] font-mono text-center uppercase tracking-wider">
                Draw
              </div>
            </div>

            {/* Panel 3: Modify Panel */}
            <div className="flex flex-col justify-between border-r border-[#3e3e42] pr-2 mr-1">
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedTableId) updateTableRotation(selectedTableId, 45);
                    else addCommandLog('ROTATE: Selektujte sto za rotaciju.', 'error');
                  }}
                  className="flex flex-col items-center p-1 hover:bg-[#2d2d30] rounded border border-transparent hover:border-[#3e3e42] text-[10px]"
                  title="Rotate +45° (R)"
                >
                  <RotateCw className="w-4 h-4 text-sky-400" />
                  <span>Rotate</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    copySelectedTable();
                    addCommandLog('COPY: Kopirano (Ctrl+C).', 'info');
                  }}
                  className="flex flex-col items-center p-1 hover:bg-[#2d2d30] rounded border border-transparent hover:border-[#3e3e42] text-[10px]"
                  title="Copy (Ctrl+C)"
                >
                  <Copy className="w-4 h-4 text-amber-400" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pasteTable();
                    addCommandLog('PASTE: Zalijepljeno (Ctrl+V).', 'info');
                  }}
                  className="flex flex-col items-center p-1 hover:bg-[#2d2d30] rounded border border-transparent hover:border-[#3e3e42] text-[10px]"
                  title="Paste (Ctrl+V)"
                >
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Paste</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="flex flex-col items-center p-1 hover:bg-[#3d2525] rounded border border-transparent hover:border-red-900 text-[10px] text-red-300"
                  title="Delete (Delete / Backspace)"
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                  <span>Delete</span>
                </button>
              </div>
              <div className="text-[9px] text-[#888888] font-mono text-center uppercase tracking-wider">
                Modify
              </div>
            </div>

            {/* Panel 4: Restaurant Elements Panel (Table Shapes & Architecture) */}
            <div className="flex flex-col justify-between border-r border-[#3e3e42] pr-2 mr-1">
              <div className="flex items-center gap-1.5">
                {/* 5 Architectural Table Types */}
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
                    className="flex flex-col items-center justify-center p-1.5 bg-[#252526] hover:bg-[#37373d] text-[#cccccc] hover:text-white rounded border border-[#3e3e42] w-14 h-16 transition"
                    title={`Dodaj ${s.label} (${s.cap} osobe)`}
                  >
                    <TableShapeIcon shape={s.shape} className="w-5 h-5 mb-1" />
                    <span className="text-[9px] leading-tight text-center">{s.label}</span>
                  </button>
                ))}

                <div className="h-14 w-px bg-[#3e3e42]" />

                {/* Quick Add Architectural Built-ins */}
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => handleAddArchitecturalElement('bar', 'Centralni Šank')}
                    className="px-2 py-1 bg-[#252526] hover:bg-[#37373d] rounded text-[10px] border border-[#3e3e42] flex items-center gap-1"
                  >
                    <Utensils className="w-3 h-3 text-amber-400" />
                    <span>Šank</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddArchitecturalElement('pos_counter', 'POS Kasa')}
                    className="px-2 py-1 bg-[#252526] hover:bg-[#37373d] rounded text-[10px] border border-[#3e3e42] flex items-center gap-1"
                  >
                    <Receipt className="w-3 h-3 text-sky-400" />
                    <span>Kasa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddArchitecturalElement('restroom', 'Toaleti')}
                    className="px-2 py-1 bg-[#252526] hover:bg-[#37373d] rounded text-[10px] border border-[#3e3e42] flex items-center gap-1"
                  >
                    <Users className="w-3 h-3 text-emerald-400" />
                    <span>WC</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddArchitecturalElement('window', 'Prozor')}
                    className="px-2 py-1 bg-[#252526] hover:bg-[#37373d] rounded text-[10px] border border-[#3e3e42] flex items-center gap-1"
                  >
                    <Maximize2 className="w-3 h-3 text-purple-400" />
                    <span>Prozor</span>
                  </button>
                </div>
              </div>
              <div className="text-[9px] text-[#888888] font-mono text-center uppercase tracking-wider">
                Restaurant Elements
              </div>
            </div>

            {/* Panel 5: Layers Panel */}
            <div className="flex flex-col justify-between pr-2">
              <div className="flex items-center gap-2">
                <div className="flex flex-col gap-1 w-48">
                  {/* Active Layer Selector */}
                  <div className="flex items-center gap-1.5 bg-[#252526] px-2 py-1 rounded border border-[#3e3e42]">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          cadLayers.find((l) => l.id === activeCadLayerId)?.color || '#ffffff',
                      }}
                    />
                    <select
                      value={activeCadLayerId}
                      onChange={(e) => setActiveCadLayerId(e.target.value)}
                      className="bg-transparent text-white text-[11px] font-mono outline-none flex-1 cursor-pointer"
                    >
                      {cadLayers.map((l) => (
                        <option key={l.id} value={l.id} className="bg-[#252526]">
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Layer Quick Toggles */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
                    <span>Sloj kontrola:</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleLayerLock(activeCadLayerId)}
                        className="p-1 hover:bg-[#37373d] rounded"
                        title="Zaključaj / Otključaj sloj"
                      >
                        {cadLayers.find((l) => l.id === activeCadLayerId)?.locked ? (
                          <Lock className="w-3 h-3 text-amber-400" />
                        ) : (
                          <Unlock className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleLayerVisibility(activeCadLayerId)}
                        className="p-1 hover:bg-[#37373d] rounded"
                        title="Prikaži / Sakrij sloj"
                      >
                        {cadLayers.find((l) => l.id === activeCadLayerId)?.visible ? (
                          <Eye className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <EyeOff className="w-3 h-3 text-red-400" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-[9px] text-[#888888] font-mono text-center uppercase tracking-wider">
                Layers
              </div>
            </div>
          </>
        )}

        {/* ================= TAB: QR & TABLES ================= */}
        {activeRibbonTab === 'QR & Tables' && (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 border-r border-[#3e3e42] pr-3">
              <button
                type="button"
                onClick={onOpenQrModal}
                className="flex flex-col items-center justify-center p-2 rounded w-20 h-16 bg-[#252526] hover:bg-[#37373d] text-white border border-[#3e3e42]"
                title="Prikaži QR kod za selektovani sto"
              >
                <QrCode className="w-5 h-5 mb-1 text-sky-400" />
                <span className="text-[10px]">QR Kod</span>
              </button>

              <button
                type="button"
                onClick={onOpenGuestSimulator}
                className="flex flex-col items-center justify-center p-2 rounded w-24 h-16 bg-[#252526] hover:bg-[#37373d] text-white border border-[#3e3e42]"
                title="Simulacija mobilnog menija gosta"
              >
                <Users className="w-5 h-5 mb-1 text-emerald-400" />
                <span className="text-[10px]">Gost Meni</span>
              </button>

              <button
                type="button"
                onClick={onOpenStaffMonitor}
                className="flex flex-col items-center justify-center p-2 rounded w-24 h-16 bg-[#252526] hover:bg-[#37373d] text-white border border-[#3e3e42]"
                title="Pregled narudžbi i statusa stolova (Live Monitor)"
              >
                <Utensils className="w-5 h-5 mb-1 text-amber-400" />
                <span className="text-[10px]">Live Monitor</span>
              </button>
            </div>

            {/* Live Filter Controls */}
            <div className="flex flex-col justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Filter Statusa Stolova:</span>
              <div className="flex items-center gap-1 pt-1">
                {(['ALL', 'FREE', 'OCCUPIED', 'RESERVED'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold transition border ${
                      activeFilterStatus === st
                        ? 'bg-[#094771] border-sky-400 text-white'
                        : 'bg-[#252526] border-[#3e3e42] text-slate-400 hover:text-white'
                    }`}
                  >
                    {st === 'ALL' ? 'SVI' : st}
                  </button>
                ))}
              </div>
              <span className="text-[9px] text-slate-500 font-mono">Live WebSocket Sync Aktivan</span>
            </div>
          </div>
        )}

        {/* ================= OTHER TABS ================= */}
        {['Insert', 'Annotate', 'Parametric', 'View', 'Manage'].includes(activeRibbonTab) && (
          <div className="flex items-center gap-3 text-xs text-slate-400 px-4">
            <span>Alatna traka <strong>{activeRibbonTab}</strong>: Svi AutoCAD alati za arhitektonske kote, mjerila i anotacije su dostupni. Prebacite se na tab <strong>Home</strong> za direktno crtanje.</span>
          </div>
        )}
      </div>
    </div>
  );
};

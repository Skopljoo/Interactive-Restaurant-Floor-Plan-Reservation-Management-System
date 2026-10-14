import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import { TableShape, TableStatus } from '../../types/floorplan';
import { TableShapeIcon } from '../ui/TableShapeIcons';
import {
  Sliders,
  Maximize2,
  RotateCw,
  QrCode,
  Users,
  Layers,
  Trash2,
  Copy,
  ExternalLink,
  Printer,
  X,
  ChevronDown,
  Building,
} from 'lucide-react';

interface CadPropertiesPanelProps {
  onOpenQrModal?: () => void;
}

export const CadPropertiesPanel: React.FC<CadPropertiesPanelProps> = ({ onOpenQrModal }) => {
  const {
    tables,
    tableStates,
    activeLayout,
    annotations,
    selectedTableId,
    selectedWallId,
    selectedElementId,
    selectedAnnotationId,
    setSelectedTable,
    setSelectedWall,
    setSelectedElement,
    setSelectedAnnotation,
    updateTableDetails,
    updateTableDimensions,
    updateTableShape,
    updateTablePosition,
    setTableExactRotation,
    updateWallDetails,
    deleteTable,
    deleteWall,
    deleteStaticElement,
    duplicateTable,
    copySelectedTable,
    venueName,
    cadScale,
    cadLayers,
    activeCadLayerId,
    updateTableStatusOptimistic,
    addCommandLog,
  } = useFloorPlanStore();

  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const selectedTable = tables.find((t) => t.id === selectedTableId);
  const walls = activeLayout?.canvasData?.walls || [];
  const selectedWall = walls.find((w) => w.id === selectedWallId);
  const staticElements = activeLayout?.canvasData?.staticElements || [];
  const selectedElement = staticElements.find((e) => e.id === selectedElementId);
  const selectedAnnotation = annotations.find((a) => a.id === selectedAnnotationId);

  const selectedLiveState = selectedTable ? tableStates[selectedTable.id] : null;

  // Generate QR Code data URL when selected table changes
  useEffect(() => {
    if (selectedTable) {
      const guestUrl = `${window.location.origin}/?table=${selectedTable.id}`;
      QRCode.toDataURL(guestUrl, {
        width: 140,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      })
        .then(setQrDataUrl)
        .catch(console.error);
    } else {
      setQrDataUrl('');
    }
  }, [selectedTable]);

  return (
    <aside className="w-72 bg-[#252526] border-l border-[#3e3e42] text-[#cccccc] flex flex-col h-full flex-shrink-0 select-none z-30 font-sans">
      {/* 1. Header: AutoCAD Properties Palette Title */}
      <div className="h-8 bg-[#1e1e1e] border-b border-[#3e3e42] px-3 flex items-center justify-between text-xs font-bold text-white">
        <div className="flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-mono uppercase tracking-wide">Properties</span>
        </div>
        {(selectedTable || selectedWall || selectedElement || selectedAnnotation) && (
          <button
            type="button"
            onClick={() => {
              setSelectedTable(null);
              setSelectedWall(null);
              setSelectedElement(null);
              setSelectedAnnotation(null);
            }}
            className="p-1 hover:bg-[#37373d] text-slate-400 hover:text-white rounded"
            title="Deselect (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 2. Content Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs font-mono">
        {/* CASE A: TABLE PROPERTIES */}
        {selectedTable ? (
          <div className="space-y-4 animate-fadeIn">
            {/* Top Object Type Badge */}
            <div className="flex items-center justify-between border-b border-[#3e3e42] pb-2">
              <div>
                <span className="text-[10px] text-sky-400 uppercase font-bold block">
                  Table Object
                </span>
                <strong className="text-white text-sm">{selectedTable.tableNumber}</strong>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => duplicateTable(selectedTable.id)}
                  className="p-1.5 bg-[#1e1e1e] hover:bg-[#37373d] rounded border border-[#3e3e42] text-slate-300"
                  title="Duplicate Table"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteTable(selectedTable.id)}
                  className="p-1.5 bg-[#3d2525] hover:bg-red-800 rounded border border-red-900 text-red-200"
                  title="Delete Table"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Section: General */}
            <div className="space-y-2 bg-[#1e1e1e] p-2.5 rounded border border-[#3e3e42]">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block border-b border-[#3e3e42]/60 pb-1">
                General
              </span>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Naziv/Broj:</span>
                <input
                  type="text"
                  value={selectedTable.tableNumber}
                  onChange={(e) => updateTableDetails(selectedTable.id, { tableNumber: e.target.value })}
                  className="w-28 bg-[#252526] border border-[#3e3e42] rounded px-2 py-0.5 text-white font-bold text-right"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Sloj (Layer):</span>
                <span className="text-sky-300 font-bold">Stolovi & Stolice</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Status:</span>
                <select
                  value={selectedLiveState?.status || 'FREE'}
                  onChange={(e) => updateTableStatusOptimistic(selectedTable.id, e.target.value as TableStatus)}
                  className="w-28 bg-[#252526] border border-[#3e3e42] rounded px-1.5 py-0.5 text-white font-bold cursor-pointer text-[10px]"
                >
                  <option value="FREE">Slobodno (FREE)</option>
                  <option value="OCCUPIED">Zauzeto (OCCUPIED)</option>
                  <option value="RESERVED">Rezervisano</option>
                  <option value="BILL_PENDING">Račun Čeka</option>
                </select>
              </div>
            </div>

            {/* Section: Geometry */}
            <div className="space-y-2 bg-[#1e1e1e] p-2.5 rounded border border-[#3e3e42]">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block border-b border-[#3e3e42]/60 pb-1">
                Geometry (CAD cm)
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400 text-[10px] block">Pozicija X:</span>
                  <input
                    type="number"
                    value={Math.round(selectedTable.x * 1.5)}
                    onChange={(e) =>
                      updateTablePosition(selectedTable.id, Math.round(Number(e.target.value) / 1.5), selectedTable.y)
                    }
                    className="w-full bg-[#252526] border border-[#3e3e42] rounded px-2 py-0.5 text-white text-right font-mono"
                  />
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Pozicija Y:</span>
                  <input
                    type="number"
                    value={Math.round(selectedTable.y * 1.5)}
                    onChange={(e) =>
                      updateTablePosition(selectedTable.id, selectedTable.x, Math.round(Number(e.target.value) / 1.5))
                    }
                    className="w-full bg-[#252526] border border-[#3e3e42] rounded px-2 py-0.5 text-white text-right font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-slate-400 text-[10px] block">Širina:</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateTableDimensions(selectedTable.id, Math.max(30, selectedTable.width - 10), selectedTable.height)
                      }
                      className="px-1.5 py-0.5 bg-[#252526] hover:bg-[#37373d] text-white rounded font-bold"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center font-bold text-white">
                      {Math.round(selectedTable.width * 1.5)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width + 10, selectedTable.height)}
                      className="px-1.5 py-0.5 bg-[#252526] hover:bg-[#37373d] text-white rounded font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px] block">Dužina:</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateTableDimensions(selectedTable.id, selectedTable.width, Math.max(20, selectedTable.height - 10))
                      }
                      className="px-1.5 py-0.5 bg-[#252526] hover:bg-[#37373d] text-white rounded font-bold"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center font-bold text-white">
                      {Math.round(selectedTable.height * 1.5)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateTableDimensions(selectedTable.id, selectedTable.width, selectedTable.height + 10)}
                      className="px-1.5 py-0.5 bg-[#252526] hover:bg-[#37373d] text-white rounded font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Exact Rotation */}
              <div className="pt-1 flex items-center justify-between">
                <span className="text-slate-400">Rotacija (°):</span>
                <div className="flex items-center gap-1">
                  {[0, 90, 180, 270].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setTableExactRotation(selectedTable.id, deg)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        selectedTable.rotation === deg
                          ? 'bg-[#007acc] text-white border-sky-400'
                          : 'bg-[#252526] border-[#3e3e42] text-slate-400'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Section: Shape & Capacity */}
            <div className="space-y-2 bg-[#1e1e1e] p-2.5 rounded border border-[#3e3e42]">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block border-b border-[#3e3e42]/60 pb-1">
                Tip Oblika & Kapacitet
              </span>

              <div className="grid grid-cols-2 gap-1">
                {[
                  { shape: 'square' as TableShape, label: 'Kvadrat' },
                  { shape: 'rect' as TableShape, label: 'Pravougaonik' },
                  { shape: 'round' as TableShape, label: 'Krug' },
                  { shape: 'booth' as TableShape, label: 'Separe' },
                  { shape: 'bar_stool' as TableShape, label: 'Šank Stolica' },
                ].map((s) => (
                  <button
                    key={s.shape}
                    type="button"
                    onClick={() => updateTableShape(selectedTable.id, s.shape)}
                    className={`p-1.5 rounded border text-[10px] font-bold flex items-center gap-1.5 transition ${
                      selectedTable.shape === s.shape
                        ? 'bg-[#094771] border-sky-400 text-white'
                        : 'bg-[#252526] border-[#3e3e42] text-slate-400 hover:text-white'
                    }`}
                  >
                    <TableShapeIcon shape={s.shape} className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{s.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-400">Broj stolica:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateTableDetails(selectedTable.id, { capacity: Math.max(1, selectedTable.capacity - 1) })
                    }
                    className="w-6 h-6 bg-[#252526] hover:bg-[#37373d] text-white rounded font-bold"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-bold text-white text-sm">
                    {selectedTable.capacity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateTableDetails(selectedTable.id, { capacity: selectedTable.capacity + 1 })}
                    className="w-6 h-6 bg-[#252526] hover:bg-[#37373d] text-white rounded font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Section: QR Code & Guest Experience */}
            <div className="space-y-2 bg-[#1e1e1e] p-2.5 rounded border border-[#3e3e42]">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block border-b border-[#3e3e42]/60 pb-1">
                QR Meni & Rezervacija
              </span>

              {qrDataUrl && (
                <div className="flex items-center gap-3">
                  <img
                    src={qrDataUrl}
                    alt={`QR Sto ${selectedTable.tableNumber}`}
                    className="w-20 h-20 bg-white p-1 rounded border border-[#3e3e42]"
                  />
                  <div className="space-y-1.5 text-[10px]">
                    <span className="text-slate-400 block">ID: {selectedTable.id}</span>
                    <button
                      type="button"
                      onClick={() => {
                        window.open(`/?table=${selectedTable.id}`, '_blank');
                      }}
                      className="px-2 py-1 bg-[#007acc] hover:bg-[#0062a3] text-white rounded font-bold flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Testiraj Meni</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenQrModal?.()}
                      className="px-2 py-1 bg-[#252526] hover:bg-[#37373d] text-slate-300 rounded border border-[#3e3e42] flex items-center gap-1"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Printaj Karticu</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : selectedWall ? (
          /* CASE B: WALL PROPERTIES */
          <div className="space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-[#3e3e42] pb-2">
              <div>
                <span className="text-[10px] text-sky-400 uppercase font-bold block">
                  Wall Entity
                </span>
                <strong className="text-white text-sm">
                  Zid: {Math.round(Math.hypot(selectedWall.end.x - selectedWall.start.x, selectedWall.end.y - selectedWall.start.y) * 1.5)} cm
                </strong>
              </div>
              <button
                type="button"
                onClick={() => deleteWall(selectedWall.id)}
                className="p-1.5 bg-[#3d2525] hover:bg-red-800 rounded border border-red-900 text-red-200"
                title="Delete Wall"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 bg-[#1e1e1e] p-2.5 rounded border border-[#3e3e42]">
              <span className="text-[10px] text-slate-400 font-bold uppercase block border-b border-[#3e3e42]/60 pb-1">
                Tip Zida
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateWallDetails(selectedWall.id, { isPartition: false, thickness: 16 })}
                  className={`p-2 rounded border font-bold text-center text-[10px] ${
                    !selectedWall.isPartition
                      ? 'bg-[#007acc] text-white border-sky-400'
                      : 'bg-[#252526] border-[#3e3e42] text-slate-400'
                  }`}
                >
                  Nosivi (Puni)
                </button>
                <button
                  type="button"
                  onClick={() => updateWallDetails(selectedWall.id, { isPartition: true, thickness: 10 })}
                  className={`p-2 rounded border font-bold text-center text-[10px] ${
                    selectedWall.isPartition
                      ? 'bg-[#007acc] text-white border-sky-400'
                      : 'bg-[#252526] border-[#3e3e42] text-slate-400'
                  }`}
                >
                  Pregrada / Staklo
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-400">Debljina:</span>
                <span className="text-white font-bold">{selectedWall.thickness || 14} px</span>
              </div>
            </div>
          </div>
        ) : selectedElement ? (
          /* CASE C: ARCHITECTURAL BUILT-IN ELEMENT */
          <div className="space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-[#3e3e42] pb-2">
              <div>
                <span className="text-[10px] text-sky-400 uppercase font-bold block">
                  Built-in Element
                </span>
                <strong className="text-white text-sm">{selectedElement.label}</strong>
              </div>
              <button
                type="button"
                onClick={() => deleteStaticElement(selectedElement.id)}
                className="p-1.5 bg-[#3d2525] hover:bg-red-800 rounded border border-red-900 text-red-200"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 bg-[#1e1e1e] p-2.5 rounded border border-[#3e3e42]">
              <div className="flex justify-between">
                <span className="text-slate-400">Tip:</span>
                <span className="text-sky-300 font-bold uppercase">{selectedElement.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Rotacija:</span>
                <span className="text-white font-bold">{selectedElement.rotation}°</span>
              </div>
            </div>
          </div>
        ) : (
          /* CASE D: NO SELECTION (DRAWING SUMMARY) */
          <div className="space-y-4 py-4 text-center">
            <Building className="w-10 h-10 text-slate-600 mx-auto" />
            <div>
              <strong className="text-white text-xs block font-mono">
                {venueName || 'Nacrt Objekta'}
              </strong>
              <span className="text-[11px] text-slate-500">AutoCAD Drawing Properties</span>
            </div>

            <div className="text-left bg-[#1e1e1e] p-2.5 rounded border border-[#3e3e42] space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Ukupno stolova:</span>
                <strong className="text-white">{tables.length}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ukupno zidova:</span>
                <strong className="text-white">{walls.length}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Aktivno mjerilo:</span>
                <strong className="text-sky-400">{cadScale}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Koordinatni sistem:</span>
                <strong className="text-slate-300">WCS (World)</strong>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed px-2">
              Kliknite na sto, zid ili element za uređivanje koordinata, rotacije, kapaciteta i QR koda.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};

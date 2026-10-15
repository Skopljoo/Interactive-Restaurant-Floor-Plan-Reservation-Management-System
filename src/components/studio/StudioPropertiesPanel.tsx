import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import { TableShape, TableStatus, CanvasTable } from '../../types/floorplan';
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
  Lock,
  Unlock,
  X,
  Building,
  CheckCircle2,
} from 'lucide-react';

interface StudioPropertiesPanelProps {
  onOpenQrModal?: (table: CanvasTable) => void;
}

export const StudioPropertiesPanel: React.FC<StudioPropertiesPanelProps> = ({ onOpenQrModal }) => {
  const {
    tables,
    tableStates,
    activeLayout,
    annotations,
    dimensions,
    stickyNotes,
    selectedTableId,
    selectedWallId,
    selectedElementId,
    selectedAnnotationId,
    selectedDimensionId,
    selectedStickyNoteId,
    setSelectedTable,
    setSelectedWall,
    setSelectedElement,
    setSelectedAnnotation,
    setSelectedDimension,
    setSelectedStickyNote,
    updateTableDetails,
    updateTableDimensions,
    updateTableCapacity,
    updateTableShape,
    updateTablePosition,
    setTableExactRotation,
    toggleTableLock,
    updateWallDetails,
    updateWallThickness,
    updateStaticElementDetails,
    updateStaticElementDimensions,
    setStaticElementExactRotation,
    updateAnnotation,
    updateDimension,
    updateStickyNote,
    deleteTable,
    deleteWall,
    deleteStaticElement,
    deleteAnnotation,
    deleteDimension,
    deleteStickyNote,
    duplicateTable,
    copySelectedTable,
    venueName,
    cadLayers,
    activeCadLayerId,
    updateTableStatusOptimistic,
    addCommandLog,
    isEditorMode,
  } = useFloorPlanStore();

  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const selectedTable = tables.find((t) => t.id === selectedTableId);
  const walls = activeLayout?.canvasData?.walls || [];
  const selectedWall = walls.find((w) => w.id === selectedWallId);
  const staticElements = activeLayout?.canvasData?.staticElements || [];
  const selectedElement = staticElements.find((e) => e.id === selectedElementId);
  const selectedAnnotation = annotations.find((a) => a.id === selectedAnnotationId);
  const selectedDimension = dimensions.find((d) => d.id === selectedDimensionId);
  const selectedStickyNote = stickyNotes.find((n) => n.id === selectedStickyNoteId);

  const selectedLiveState = selectedTable ? tableStates[selectedTable.id] : null;

  useEffect(() => {
    if (selectedTable && typeof window !== 'undefined') {
      const guestUrl = `${window.location.origin}/?table=${selectedTable.id}`;
      QRCode.toDataURL(guestUrl, {
        width: 140,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      })
        .then(setQrDataUrl)
        .catch(console.error);
    }
  }, [selectedTable]);

  const handleClosePanel = () => {
    setSelectedTable(null);
    setSelectedWall(null);
    setSelectedElement(null);
    setSelectedAnnotation(null);
    setSelectedDimension(null);
    setSelectedStickyNote(null);
  };

  const hasSelection =
    !!selectedTable ||
    !!selectedWall ||
    !!selectedElement ||
    !!selectedAnnotation ||
    !!selectedDimension ||
    !!selectedStickyNote;

  return (
    <div className="w-80 bg-[#1c1c20] border-l border-[#2d2d34] flex flex-col h-full text-xs text-[#d4d4d8] select-none shadow-xl flex-shrink-0 z-20 font-sans">
      {/* 1. Palette Title Bar */}
      <div className="h-9 px-3 bg-[#24242a] border-b border-[#2d2d34] flex items-center justify-between font-bold text-white tracking-wide">
        <div className="flex items-center gap-1.5">
          <Sliders className="w-4 h-4 text-sky-400" />
          <span className="uppercase text-[11px] font-mono">
            {selectedTable
              ? `Sto ${selectedTable.tableNumber}`
              : selectedWall
              ? 'Parametri Zida'
              : selectedElement
              ? 'Arhitektonski Element'
              : selectedAnnotation
              ? 'Tekstualna Oznaka'
              : selectedDimension
              ? 'Mjerna Kotna Linija'
              : selectedStickyNote
              ? 'Bilješka'
              : 'Svojstva & Parametri'}
          </span>
        </div>
        {hasSelection && (
          <button
            type="button"
            onClick={handleClosePanel}
            className="p-1 hover:bg-[#32323a] text-slate-400 hover:text-white rounded"
            title="Deselektuj"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 2. Content Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* ================= A. TABLE PROPERTIES ================= */}
        {selectedTable && (
          <>
            {/* Quick Status Pill */}
            {selectedLiveState && (
              <div className="p-2.5 rounded-xl bg-[#26262e] border border-[#373742] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 uppercase font-mono">Trenutni Status:</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                      TABLE_STATUS_COLORS[selectedLiveState.status].badge
                    }`}
                  >
                    {TABLE_STATUS_COLORS[selectedLiveState.status].label}
                  </span>
                </div>

                {/* Status Switcher Buttons */}
                <div className="grid grid-cols-2 gap-1 pt-1">
                  {(['FREE', 'OCCUPIED', 'RESERVED', 'BILL_PENDING'] as TableStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateTableStatusOptimistic(selectedTable.id, st)}
                      className={`px-2 py-1 rounded text-[10px] font-medium border text-left flex items-center gap-1.5 transition ${
                        selectedLiveState.status === st
                          ? 'bg-sky-600/30 border-sky-500 text-white font-bold'
                          : 'bg-[#18181b] border-[#3f3f46] text-slate-400 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: TABLE_STATUS_COLORS[st].bg }}
                      />
                      <span>{st}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* General Settings */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">
                Opšti Podaci
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Broj stola:</label>
                  <input
                    type="text"
                    value={selectedTable.tableNumber}
                    onChange={(e) => updateTableDetails(selectedTable.id, { tableNumber: e.target.value })}
                    className="w-full px-2 py-1 bg-[#18181b] border border-[#3f3f46] rounded text-white font-mono text-xs outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Kapacitet (osoba):</label>
                  <select
                    value={selectedTable.capacity}
                    onChange={(e) => updateTableCapacity(selectedTable.id, parseInt(e.target.value, 10))}
                    className="w-full px-2 py-1 bg-[#18181b] border border-[#3f3f46] rounded text-white text-xs outline-none focus:border-sky-500"
                  >
                    {[1, 2, 4, 6, 8, 10, 12, 16].map((c) => (
                      <option key={c} value={c}>
                        {c} osoba
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Oblik stola:</label>
                <div className="grid grid-cols-3 gap-1">
                  {(['square', 'rect', 'round', 'booth', 'bar_stool'] as TableShape[]).map((sh) => (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => updateTableShape(selectedTable.id, sh)}
                      className={`px-2 py-1.5 rounded border text-[10px] capitalize flex items-center justify-center gap-1 transition ${
                        selectedTable.shape === sh
                          ? 'bg-sky-600/30 border-sky-500 text-sky-300 font-bold'
                          : 'bg-[#18181b] border-[#3f3f46] text-slate-400 hover:text-white'
                      }`}
                    >
                      <TableShapeIcon shape={sh} className="w-3 h-3" />
                      <span>{sh}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Geometry & Dimensions (Req 2 Parametric) */}
            <div className="space-y-2 pt-2 border-t border-[#2d2d34]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">
                Geometrija & Dimenzije
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Širina (px):</label>
                  <input
                    type="number"
                    value={selectedTable.width}
                    onChange={(e) =>
                      updateTableDimensions(
                        selectedTable.id,
                        parseInt(e.target.value, 10) || 50,
                        selectedTable.height
                      )
                    }
                    className="w-full px-2 py-1 bg-[#18181b] border border-[#3f3f46] rounded text-white font-mono text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Visina (px):</label>
                  <input
                    type="number"
                    value={selectedTable.height}
                    onChange={(e) =>
                      updateTableDimensions(
                        selectedTable.id,
                        selectedTable.width,
                        parseInt(e.target.value, 10) || 50
                      )
                    }
                    className="w-full px-2 py-1 bg-[#18181b] border border-[#3f3f46] rounded text-white font-mono text-xs outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                  <span>Rotacija:</span>
                  <span className="font-mono text-white font-bold">{selectedTable.rotation}°</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="5"
                  value={selectedTable.rotation || 0}
                  onChange={(e) => setTableExactRotation(selectedTable.id, parseInt(e.target.value, 10))}
                  className="w-full"
                />
              </div>

              {/* Lock Toggle */}
              <button
                type="button"
                onClick={() => toggleTableLock(selectedTable.id)}
                className={`w-full py-2 px-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition ${
                  selectedTable.isLocked
                    ? 'bg-amber-950/40 border-amber-600/70 text-amber-300'
                    : 'bg-[#27272a] border-[#3f3f46] text-slate-300 hover:text-white'
                }`}
              >
                {selectedTable.isLocked ? <Lock className="w-4 h-4 text-amber-400" /> : <Unlock className="w-4 h-4 text-slate-400" />}
                <span>{selectedTable.isLocked ? 'Sto je Zaključan' : 'Otključan (Može se pomicati)'}</span>
              </button>
            </div>

            {/* QR Code Section */}
            <div className="space-y-2 pt-2 border-t border-[#2d2d34]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">
                QR Kod za Gost Meni
              </span>
              <div className="bg-white p-2 rounded-xl flex items-center justify-center shadow-md">
                {qrDataUrl && <img src={qrDataUrl} alt="QR kod" className="w-24 h-24" />}
              </div>
              <button
                type="button"
                onClick={() => onOpenQrModal?.(selectedTable)}
                className="w-full py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Prikaži & Printaj QR</span>
              </button>
            </div>

            {/* Quick Actions */}
            <div className="pt-2 border-t border-[#2d2d34] flex items-center gap-2">
              <button
                type="button"
                onClick={() => duplicateTable(selectedTable.id)}
                className="flex-1 py-1.5 bg-[#27272a] hover:bg-[#323238] rounded-lg text-slate-300 border border-[#3f3f46] flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5 text-amber-400" />
                <span>Dupliciraj</span>
              </button>
              <button
                type="button"
                onClick={() => deleteTable(selectedTable.id)}
                className="py-1.5 px-3 bg-red-950/40 hover:bg-red-900 text-red-300 border border-red-800/60 rounded-lg flex items-center justify-center"
                title="Obriši sto"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}

        {/* ================= B. WALL PROPERTIES ================= */}
        {selectedWall && (
          <div className="space-y-4">
            <div className="p-3 bg-[#26262e] rounded-xl border border-[#373742] space-y-2">
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Tip Zida:</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateWallDetails(selectedWall.id, { isPartition: false })}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold ${
                    !selectedWall.isPartition ? 'bg-sky-600 border-sky-400 text-white' : 'bg-[#18181b] border-[#3f3f46] text-slate-400'
                  }`}
                >
                  Noseći Zid
                </button>
                <button
                  type="button"
                  onClick={() => updateWallDetails(selectedWall.id, { isPartition: true })}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold ${
                    selectedWall.isPartition ? 'bg-sky-600 border-sky-400 text-white' : 'bg-[#18181b] border-[#3f3f46] text-slate-400'
                  }`}
                >
                  Pregrada
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Debljina zida:</label>
              <div className="grid grid-cols-4 gap-1">
                {[8, 12, 16, 22].map((th) => (
                  <button
                    key={th}
                    type="button"
                    onClick={() => updateWallThickness(selectedWall.id, th)}
                    className={`py-1.5 rounded border font-mono text-xs ${
                      selectedWall.thickness === th
                        ? 'bg-sky-600/30 border-sky-500 text-white font-bold'
                        : 'bg-[#18181b] border-[#3f3f46] text-slate-400'
                    }`}
                  >
                    {th}px
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => deleteWall(selectedWall.id)}
              className="w-full py-2 bg-red-950/40 hover:bg-red-900 text-red-300 border border-red-800/60 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Obriši Zid</span>
            </button>
          </div>
        )}

        {/* ================= C. STATIC ELEMENT PROPERTIES ================= */}
        {selectedElement && (
          <div className="space-y-4">
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Naziv elementa:</label>
              <input
                type="text"
                value={selectedElement.label}
                onChange={(e) => updateStaticElementDetails(selectedElement.id, { label: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#18181b] border border-[#3f3f46] rounded text-white text-xs outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Širina (px):</label>
                <input
                  type="number"
                  value={selectedElement.width}
                  onChange={(e) =>
                    updateStaticElementDimensions(
                      selectedElement.id,
                      parseInt(e.target.value, 10) || 40,
                      selectedElement.height
                    )
                  }
                  className="w-full px-2 py-1 bg-[#18181b] border border-[#3f3f46] rounded text-white font-mono text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Visina (px):</label>
                <input
                  type="number"
                  value={selectedElement.height}
                  onChange={(e) =>
                    updateStaticElementDimensions(
                      selectedElement.id,
                      selectedElement.width,
                      parseInt(e.target.value, 10) || 40
                    )
                  }
                  className="w-full px-2 py-1 bg-[#18181b] border border-[#3f3f46] rounded text-white font-mono text-xs outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Rotacija:</label>
              <input
                type="range"
                min="0"
                max="360"
                step="5"
                value={selectedElement.rotation || 0}
                onChange={(e) => setStaticElementExactRotation(selectedElement.id, parseInt(e.target.value, 10))}
                className="w-full"
              />
            </div>

            <button
              type="button"
              onClick={() => deleteStaticElement(selectedElement.id)}
              className="w-full py-2 bg-red-950/40 hover:bg-red-900 text-red-300 border border-red-800/60 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Obriši Element</span>
            </button>
          </div>
        )}

        {/* ================= D. ANNOTATION PROPERTIES ================= */}
        {selectedAnnotation && (
          <div className="space-y-4">
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Tekst oznake:</label>
              <input
                type="text"
                value={selectedAnnotation.text}
                onChange={(e) => updateAnnotation(selectedAnnotation.id, { text: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#18181b] border border-[#3f3f46] rounded text-white text-xs outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Veličina fonta:</label>
              <select
                value={selectedAnnotation.fontSize || 13}
                onChange={(e) => updateAnnotation(selectedAnnotation.id, { fontSize: parseInt(e.target.value, 10) })}
                className="w-full px-2 py-1 bg-[#18181b] border border-[#3f3f46] rounded text-white text-xs outline-none"
              >
                {[10, 12, 13, 14, 16, 18, 22, 28].map((s) => (
                  <option key={s} value={s}>
                    {s}px
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => deleteAnnotation(selectedAnnotation.id)}
              className="w-full py-2 bg-red-950/40 hover:bg-red-900 text-red-300 border border-red-800/60 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Obriši Oznaku</span>
            </button>
          </div>
        )}

        {/* ================= E. DIMENSION PROPERTIES ================= */}
        {selectedDimension && (
          <div className="space-y-4">
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Tekst kote:</label>
              <input
                type="text"
                value={selectedDimension.label || ''}
                onChange={(e) => updateDimension(selectedDimension.id, { label: e.target.value })}
                className="w-full px-2 py-1.5 bg-[#18181b] border border-[#3f3f46] rounded text-white text-xs outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Dužina u cm:</label>
              <input
                type="number"
                value={selectedDimension.valueCm}
                onChange={(e) =>
                  updateDimension(selectedDimension.id, {
                    valueCm: parseInt(e.target.value, 10) || 100,
                    label: `${((parseInt(e.target.value, 10) || 100) / 100).toFixed(2)} m`,
                  })
                }
                className="w-full px-2 py-1 bg-[#18181b] border border-[#3f3f46] rounded text-white font-mono text-xs outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => deleteDimension(selectedDimension.id)}
              className="w-full py-2 bg-red-950/40 hover:bg-red-900 text-red-300 border border-red-800/60 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Obriši Kotnu Liniju</span>
            </button>
          </div>
        )}

        {/* ================= F. STICKY NOTE PROPERTIES ================= */}
        {selectedStickyNote && (
          <div className="space-y-4">
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Tekst bilješke:</label>
              <textarea
                rows={3}
                value={selectedStickyNote.text}
                onChange={(e) => updateStickyNote(selectedStickyNote.id, { text: e.target.value })}
                className="w-full p-2 bg-[#18181b] border border-[#3f3f46] rounded text-white text-xs outline-none resize-none"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Boja papirića:</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { color: 'yellow', bg: 'bg-yellow-400' },
                  { color: 'blue', bg: 'bg-blue-400' },
                  { color: 'green', bg: 'bg-emerald-400' },
                  { color: 'pink', bg: 'bg-pink-400' },
                ].map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onClick={() => updateStickyNote(selectedStickyNote.id, { color: c.color as any })}
                    className={`h-7 rounded-lg ${c.bg} border ${
                      selectedStickyNote.color === c.color ? 'border-white ring-2 ring-sky-400' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => deleteStickyNote(selectedStickyNote.id)}
              className="w-full py-2 bg-red-950/40 hover:bg-red-900 text-red-300 border border-red-800/60 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Obriši Bilješku</span>
            </button>
          </div>
        )}

        {/* ================= G. EMPTY STATE ================= */}
        {!hasSelection && (
          <div className="flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-2 h-64">
            <Sliders className="w-8 h-8 text-slate-600 mb-1" />
            <span className="text-xs font-semibold text-slate-400">Nema označenog objekta</span>
            <p className="text-[11px] leading-relaxed">
              Kliknite na sto, zid, vrata, prozor ili oznaku na platnu za detaljno parametarsko podešavanje.
            </p>
          </div>
        )}
      </div>

      {/* 3. Panel Footer */}
      <div className="p-2.5 bg-[#202026] border-t border-[#2d2d34] text-[10px] text-slate-500 font-mono flex items-center justify-between">
        <span>RestoPlan Studio</span>
        <span>Mjerilo: 1:50</span>
      </div>
    </div>
  );
};

'use client';

import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import {
  CanvasTable,
  TableStatus,
  WallSegment,
  StaticElement,
  TextAnnotation,
  DimensionLine,
  StickyNote,
  Point2D,
} from '../../types/floorplan';
import { LayoutEngine } from '../../lib/canvas/layout-engine';
import { RotateCw, Move, Maximize2, Compass, ZoomIn, ZoomOut, RefreshCw, Crosshair, Clock, CreditCard } from 'lucide-react';
import { StudioContextMenu } from '../studio/StudioContextMenu';
import { StudioCommandLine } from '../studio/StudioCommandLine';

interface InteractiveFloorCanvasProps {
  onTableClick?: (table: CanvasTable) => void;
  readOnly?: boolean;
  onCursorMove?: (pos: { x: number; y: number }) => void;
}

export const InteractiveFloorCanvas: React.FC<InteractiveFloorCanvasProps> = ({
  onTableClick,
  readOnly = false,
  onCursorMove,
}) => {
  const {
    activeLayout,
    venueName,
    currency,
    tables,
    tableStates,
    annotations,
    dimensions,
    stickyNotes,
    selectedTableId,
    setSelectedTable,
    selectedWallId,
    setSelectedWall,
    selectedElementId,
    setSelectedElement,
    selectedAnnotationId,
    setSelectedAnnotation,
    selectedDimensionId,
    setSelectedDimension,
    selectedStickyNoteId,
    setSelectedStickyNote,
    zoomLevel,
    setZoomLevel,
    panOffset,
    setPanOffset,
    activeFilterStatus,
    isEditorMode,
    activeEditorTool,
    setActiveEditorTool,
    blueprintTheme,
    addNewTable,
    updateTablePosition,
    updateTableDimensions,
    updateTableRotation,
    setTableExactRotation,
    deleteTable,
    addNewWall,
    updateWallEndpoints,
    deleteWall,
    updateStaticElementPosition,
    updateStaticElementDimensions,
    updateStaticElementRotation,
    setStaticElementExactRotation,
    deleteStaticElement,
    addNewAnnotation,
    updateAnnotation,
    deleteAnnotation,
    addNewDimension,
    updateDimension,
    deleteDimension,
    addNewStickyNote,
    updateStickyNote,
    deleteStickyNote,
    copySelectedTable,
    pasteTable,
    cadToolState,
    setCadToolState,
    abortActiveTool,
    cadToggles,
    pendingTableShape,
    pendingTableCapacity,
    pendingTableRotation,
    addCommandLog,
    executeCadCommand,
    lastExecutedCommand,
    undo,
    redo,
    toggleCadSetting,
  } = useFloorPlanStore();

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Pan state
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isSpaceDown, setIsSpaceDown] = useState(false);

  // Dragging Entity
  const [draggingEntity, setDraggingEntity] = useState<{
    type: 'table' | 'element' | 'wall-start' | 'wall-end' | 'annotation' | 'dimension' | 'sticky';
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Resizing Entity
  const [resizingEntity, setResizingEntity] = useState<{
    type: 'table' | 'element';
    id: string;
    handle: 'se' | 'e' | 's';
    initialWidth: number;
    initialHeight: number;
    initialX: number;
    initialY: number;
    startX: number;
    startY: number;
    rotation: number;
  } | null>(null);

  // Rotating Entity
  const [rotatingEntity, setRotatingEntity] = useState<{
    type: 'table' | 'element';
    id: string;
    centerX: number;
    centerY: number;
  } | null>(null);

  // Wall Drawing state
  const [wallStartPoint, setWallStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [firstWallPoint, setFirstWallPoint] = useState<{ x: number; y: number } | null>(null);
  const [mouseCanvasPos, setMouseCanvasPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isShiftDown, setIsShiftDown] = useState(false);

  // Context Menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (e.key === 'Shift') {
        setIsShiftDown(true);
      }

      if (e.code === 'Space') {
        setIsSpaceDown(true);
        if (!wallStartPoint && cadToolState === 'IDLE_SELECT' && !selectedTableId && !selectedWallId) {
          e.preventDefault();
          if (lastExecutedCommand) {
            executeCadCommand(lastExecutedCommand);
          }
        }
      }

      if (e.key === 'Escape') {
        if (wallStartPoint) {
          setWallStartPoint(null);
          setFirstWallPoint(null);
          setCadToolState('IDLE_SELECT');
          setActiveEditorTool('select');
          addCommandLog('POLYLINE prekinut.', 'prompt');
        } else {
          abortActiveTool();
          setSelectedTable(null);
          setSelectedWall(null);
          setSelectedElement(null);
          setSelectedAnnotation(null);
          setSelectedDimension?.(null);
          setSelectedStickyNote?.(null);
        }
        setContextMenu(null);
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (isEditorMode) {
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
            addCommandLog('DELETE: Mjera obrisana.', 'info');
          } else if (selectedStickyNoteId) {
            deleteStickyNote(selectedStickyNoteId);
            addCommandLog('DELETE: Bilješka obrisana.', 'info');
          }
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        if (selectedTableId) {
          copySelectedTable();
          addCommandLog('COPY: Sto kopiran.', 'info');
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        pasteTable();
        addCommandLog('PASTE: Sto zalijepljen.', 'info');
      }

      if (e.key.toLowerCase() === 'r' && selectedTableId && isEditorMode) {
        updateTableRotation(selectedTableId, 45);
        addCommandLog('ROTATE: Sto rotiran +45°.', 'info');
      }

      if (e.key === 'F7') {
        e.preventDefault();
        toggleCadSetting('grid');
      }
      if (e.key === 'F9') {
        e.preventDefault();
        toggleCadSetting('snap');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setIsShiftDown(false);
      if (e.code === 'Space') setIsSpaceDown(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    selectedTableId,
    selectedElementId,
    selectedWallId,
    selectedAnnotationId,
    selectedDimensionId,
    selectedStickyNoteId,
    activeEditorTool,
    cadToolState,
    wallStartPoint,
    mouseCanvasPos,
    copySelectedTable,
    pasteTable,
    updateTableRotation,
    deleteTable,
    deleteStaticElement,
    deleteWall,
    deleteAnnotation,
    deleteDimension,
    deleteStickyNote,
    setSelectedTable,
    setSelectedWall,
    setSelectedElement,
    setSelectedAnnotation,
    setSelectedDimension,
    setSelectedStickyNote,
    abortActiveTool,
    setCadToolState,
    setActiveEditorTool,
    addCommandLog,
    executeCadCommand,
    lastExecutedCommand,
    undo,
    redo,
    toggleCadSetting,
    isEditorMode,
  ]);

  const canvasWidth = activeLayout?.canvasData?.canvasWidth || 1400;
  const canvasHeight = activeLayout?.canvasData?.canvasHeight || 850;
  const walls: WallSegment[] = activeLayout?.canvasData?.walls || [];
  const staticElements: StaticElement[] = activeLayout?.canvasData?.staticElements || [];

  // Theme styling definitions (Classic Dark, Light B&W, Blueprint)
  const themeStyles = useMemo(() => {
    const isGridOn = cadToggles?.grid ?? true;
    if (blueprintTheme === 'blueprint') {
      return {
        bg: '#071933',
        minorGrid: isGridOn ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
        majorGrid: isGridOn ? 'rgba(56, 189, 248, 0.28)' : 'transparent',
        wallStroke: '#38bdf8',
        wallPartitionStroke: 'rgba(56, 189, 248, 0.55)',
        wallFill: '#0b2952',
        tableBg: '#092548',
        tableStroke: '#38bdf8',
        tableText: '#ffffff',
        tableSubText: '#7dd3fc',
        dimensionColor: '#facc15',
        selectionStroke: '#38bdf8',
      };
    }
    if (blueprintTheme === 'black-white') {
      return {
        bg: '#ffffff',
        minorGrid: isGridOn ? 'rgba(0, 0, 0, 0.05)' : 'transparent',
        majorGrid: isGridOn ? 'rgba(0, 0, 0, 0.14)' : 'transparent',
        wallStroke: '#000000',
        wallPartitionStroke: '#52525b',
        wallFill: '#000000',
        tableBg: '#ffffff',
        tableStroke: '#000000',
        tableText: '#000000',
        tableSubText: '#52525b',
        dimensionColor: '#000000',
        selectionStroke: '#2563eb',
      };
    }
    // Classic Dark Mode
    return {
      bg: '#141417',
      minorGrid: isGridOn ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
      majorGrid: isGridOn ? 'rgba(255, 255, 255, 0.11)' : 'transparent',
      wallStroke: '#e4e4e7',
      wallPartitionStroke: '#71717a',
      wallFill: '#27272a',
      tableBg: '#1f1f24',
      tableStroke: '#71717a',
      tableText: '#f4f4f5',
      tableSubText: '#a1a1aa',
      dimensionColor: '#38bdf8',
      selectionStroke: '#38bdf8',
    };
  }, [blueprintTheme, cadToggles?.grid]);

  // Coordinate Helper
  const getCanvasCoordinates = (e: React.MouseEvent | MouseEvent): { x: number; y: number } => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const rawX = (e.clientX - rect.left - panOffset.x) / zoomLevel;
    const rawY = (e.clientY - rect.top - panOffset.y) / zoomLevel;
    const snapStep = cadToggles?.snap ? 20 : 5;
    return {
      x: LayoutEngine.snap(rawX, snapStep),
      y: LayoutEngine.snap(rawY, snapStep),
    };
  };

  // OSNAP endpoint detection
  const osnapCandidate = useMemo(() => {
    if (!cadToggles?.osnap) return null;
    const SNAP_RADIUS = 16;
    let bestDist = SNAP_RADIUS;
    let found: { point: { x: number; y: number }; type: 'endpoint' | 'midpoint' } | null = null;

    for (const w of walls) {
      const d1 = Math.hypot(mouseCanvasPos.x - w.start.x, mouseCanvasPos.y - w.start.y);
      if (d1 < bestDist) {
        bestDist = d1;
        found = { point: { x: w.start.x, y: w.start.y }, type: 'endpoint' };
      }
      const d2 = Math.hypot(mouseCanvasPos.x - w.end.x, mouseCanvasPos.y - w.end.y);
      if (d2 < bestDist) {
        bestDist = d2;
        found = { point: { x: w.end.x, y: w.end.y }, type: 'endpoint' };
      }
      const mx = (w.start.x + w.end.x) / 2;
      const my = (w.start.y + w.end.y) / 2;
      const dm = Math.hypot(mouseCanvasPos.x - mx, mouseCanvasPos.y - my);
      if (dm < bestDist) {
        bestDist = dm;
        found = { point: { x: mx, y: my }, type: 'midpoint' };
      }
    }
    return found;
  }, [cadToggles?.osnap, walls, mouseCanvasPos]);

  // Event Handlers
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (contextMenu) setContextMenu(null);

    // Pan with Middle Click or Spacebar
    if (e.button === 1 || (e.button === 0 && isSpaceDown) || isPanning) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      return;
    }

    if (e.button !== 0) return;
    const coords = getCanvasCoordinates(e);

    // Continuous Polyline Wall Drawing
    if (isEditorMode && (activeEditorTool === 'draw_wall' || cadToolState === 'DRAWING_WALL_ACTIVE')) {
      const targetPoint = osnapCandidate ? osnapCandidate.point : coords;

      if (!wallStartPoint) {
        setWallStartPoint(targetPoint);
        setFirstWallPoint(targetPoint);
        addCommandLog(`Tačka 1: (${targetPoint.x}, ${targetPoint.y}). Kliknite sledeću tačku.`, 'prompt');
      } else {
        let finalEnd = targetPoint;
        if (cadToggles?.ortho || isShiftDown) {
          const dx = targetPoint.x - wallStartPoint.x;
          const dy = targetPoint.y - wallStartPoint.y;
          finalEnd = Math.abs(dx) >= Math.abs(dy)
            ? { x: targetPoint.x, y: wallStartPoint.y }
            : { x: wallStartPoint.x, y: targetPoint.y };
        }

        addNewWall(wallStartPoint, finalEnd, false);
        setWallStartPoint(finalEnd);
      }
      return;
    }

    // Placing new Table on click
    if (isEditorMode && (activeEditorTool === 'add_table' || cadToolState === 'PLACING_TABLE')) {
      addNewTable(coords.x, coords.y, pendingTableShape, pendingTableCapacity, pendingTableRotation);
      setActiveEditorTool('select');
      setCadToolState('IDLE_SELECT');
      return;
    }

    // Background Click: Deselect
    if ((e.target as SVGElement).id === 'canvas-bg') {
      setSelectedTable(null);
      setSelectedWall(null);
      setSelectedElement(null);
      setSelectedAnnotation(null);
      setSelectedDimension(null);
      setSelectedStickyNote(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getCanvasCoordinates(e);
    setMouseCanvasPos(coords);
    onCursorMove?.(coords);

    if (isPanning && (isSpaceDown || e.buttons === 4 || e.buttons === 1)) {
      setPanOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    // Dragging Entity
    if (draggingEntity && isEditorMode) {
      const newX = coords.x - draggingEntity.offsetX;
      const newY = coords.y - draggingEntity.offsetY;

      if (draggingEntity.type === 'table') {
        const table = tables.find((t) => t.id === draggingEntity.id);
        if (table && !table.isLocked) {
          updateTablePosition(draggingEntity.id, newX, newY);
        }
      } else if (draggingEntity.type === 'element') {
        updateStaticElementPosition(draggingEntity.id, newX, newY);
      } else if (draggingEntity.type === 'annotation') {
        updateAnnotation(draggingEntity.id, { x: newX, y: newY });
      } else if (draggingEntity.type === 'sticky') {
        updateStickyNote(draggingEntity.id, { x: newX, y: newY });
      } else if (draggingEntity.type === 'wall-start' || draggingEntity.type === 'wall-end') {
        const wall = walls.find((w) => w.id === draggingEntity.id);
        if (wall) {
          if (draggingEntity.type === 'wall-start') {
            updateWallEndpoints(wall.id, { x: newX, y: newY }, wall.end);
          } else {
            updateWallEndpoints(wall.id, wall.start, { x: newX, y: newY });
          }
        }
      }
      return;
    }

    // Resizing Entity
    if (resizingEntity && isEditorMode) {
      const deltaX = coords.x - resizingEntity.startX;
      const deltaY = coords.y - resizingEntity.startY;
      const rad = -(resizingEntity.rotation * Math.PI) / 180;
      const localDX = deltaX * Math.cos(rad) - deltaY * Math.sin(rad);
      const localDY = deltaX * Math.sin(rad) + deltaY * Math.cos(rad);

      let newW = resizingEntity.initialWidth;
      let newH = resizingEntity.initialHeight;

      if (resizingEntity.handle === 'se') {
        newW = Math.max(40, resizingEntity.initialWidth + localDX);
        newH = Math.max(40, resizingEntity.initialHeight + localDY);
      } else if (resizingEntity.handle === 'e') {
        newW = Math.max(40, resizingEntity.initialWidth + localDX);
      } else if (resizingEntity.handle === 's') {
        newH = Math.max(40, resizingEntity.initialHeight + localDY);
      }

      if (resizingEntity.type === 'table') {
        updateTableDimensions(resizingEntity.id, Math.round(newW), Math.round(newH));
      } else {
        updateStaticElementDimensions(resizingEntity.id, Math.round(newW), Math.round(newH));
      }
      return;
    }

    // Rotating Entity
    if (rotatingEntity && isEditorMode) {
      const dx = coords.x - rotatingEntity.centerX;
      const dy = coords.y - rotatingEntity.centerY;
      let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90);
      deg = (deg % 360 + 360) % 360;
      if (isShiftDown) deg = Math.round(deg / 15) * 15;

      if (rotatingEntity.type === 'table') {
        setTableExactRotation(rotatingEntity.id, deg);
      } else {
        setStaticElementExactRotation(rotatingEntity.id, deg);
      }
    }
  };

  const handleMouseUp = () => {
    if (isPanning && !isSpaceDown) setIsPanning(false);
    setDraggingEntity(null);
    setResizingEntity(null);
    setRotatingEntity(null);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    const newZoom = Math.max(0.2, Math.min(3.5, zoomLevel * zoomFactor));

    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const newOffsetX = mouseX - (mouseX - panOffset.x) * (newZoom / zoomLevel);
      const newOffsetY = mouseY - (mouseY - panOffset.y) * (newZoom / zoomLevel);

      setZoomLevel(newZoom);
      setPanOffset({ x: newOffsetX, y: newOffsetY });
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleTableMouseDown = (e: React.MouseEvent, table: CanvasTable) => {
    e.stopPropagation();

    // LIVE OPERATIONS MODE CLICK (Req 3): Open live inspector directly
    if (!isEditorMode) {
      setSelectedTable(table.id);
      onTableClick?.(table);
      return;
    }

    setSelectedTable(table.id);
    if (e.button === 0 && activeEditorTool === 'select' && !table.isLocked) {
      const coords = getCanvasCoordinates(e);
      setDraggingEntity({
        type: 'table',
        id: table.id,
        offsetX: coords.x - table.x,
        offsetY: coords.y - table.y,
      });
    }
  };

  const handleElementMouseDown = (e: React.MouseEvent, elem: StaticElement) => {
    e.stopPropagation();
    if (!isEditorMode) return;
    setSelectedElement(elem.id);
    if (e.button === 0 && activeEditorTool === 'select') {
      const coords = getCanvasCoordinates(e);
      setDraggingEntity({
        type: 'element',
        id: elem.id,
        offsetX: coords.x - elem.x,
        offsetY: coords.y - elem.y,
      });
    }
  };

  const handleResizeStart = (
    e: React.MouseEvent,
    type: 'table' | 'element',
    id: string,
    handle: 'se' | 'e' | 's',
    initialWidth: number,
    initialHeight: number,
    rotation: number,
    initialX: number,
    initialY: number
  ) => {
    e.stopPropagation();
    const coords = getCanvasCoordinates(e);
    setResizingEntity({
      type,
      id,
      handle,
      initialWidth,
      initialHeight,
      initialX,
      initialY,
      startX: coords.x,
      startY: coords.y,
      rotation,
    });
  };

  const handleRotateStart = (
    e: React.MouseEvent,
    type: 'table' | 'element',
    id: string,
    centerX: number,
    centerY: number
  ) => {
    e.stopPropagation();
    setRotatingEntity({ type, id, centerX, centerY });
  };

  const handleWallNodeMouseDown = (e: React.MouseEvent, wallId: string, node: 'start' | 'end') => {
    e.stopPropagation();
    if (!isEditorMode) return;
    setSelectedWall(wallId);
    setDraggingEntity({
      type: node === 'start' ? 'wall-start' : 'wall-end',
      id: wallId,
      offsetX: 0,
      offsetY: 0,
    });
  };

  // Helper: Render Architectural Chairs around table
  const renderArchitecturalChairs = (table: CanvasTable) => {
    const chairs: React.ReactNode[] = [];
    const chairSize = 14;
    const padding = 7;

    if (table.shape === 'round') {
      const radius = table.width / 2 + padding + chairSize / 2;
      const count = table.capacity;
      for (let i = 0; i < count; i++) {
        const angle = (i * 2 * Math.PI) / count - Math.PI / 2;
        const cx = table.width / 2 + radius * Math.cos(angle);
        const cy = table.height / 2 + radius * Math.sin(angle);
        chairs.push(
          <circle
            key={`chair-${i}`}
            cx={cx}
            cy={cy}
            r={chairSize / 2}
            fill="none"
            stroke={themeStyles.tableStroke}
            strokeWidth="1.6"
          />
        );
      }
    } else if (table.shape === 'bar_stool') {
      // Single stool
    } else {
      // Rectangular / Square distribution
      const count = table.capacity;
      const sideCount = Math.ceil(count / 2);
      // Top side
      for (let i = 0; i < sideCount; i++) {
        const cx = ((i + 1) * table.width) / (sideCount + 1);
        chairs.push(
          <rect
            key={`chair-top-${i}`}
            x={cx - chairSize / 2}
            y={-padding - chairSize}
            width={chairSize}
            height={chairSize}
            rx={3}
            fill="none"
            stroke={themeStyles.tableStroke}
            strokeWidth="1.6"
          />
        );
      }
      // Bottom side
      const bottomCount = count - sideCount;
      for (let i = 0; i < bottomCount; i++) {
        const cx = ((i + 1) * table.width) / (bottomCount + 1);
        chairs.push(
          <rect
            key={`chair-bot-${i}`}
            x={cx - chairSize / 2}
            y={table.height + padding}
            width={chairSize}
            height={chairSize}
            rx={3}
            fill="none"
            stroke={themeStyles.tableStroke}
            strokeWidth="1.6"
          />
        );
      }
    }
    return <g style={{ pointerEvents: 'none' }}>{chairs}</g>;
  };

  // Render Table with Live Mode Status & Info (Req 3)
  const renderTableShape = (table: CanvasTable, status: TableStatus, isSelected: boolean) => {
    const colorTheme = TABLE_STATUS_COLORS[status];
    const centerX = table.width / 2;
    const centerY = table.height / 2;
    const isBlackWhite = blueprintTheme === 'black-white';

    const tableFill = isBlackWhite ? '#ffffff' : isEditorMode ? themeStyles.tableBg : colorTheme.bg;
    const tableStroke = isBlackWhite
      ? '#000000'
      : isSelected
      ? '#38bdf8'
      : isEditorMode
      ? themeStyles.tableStroke
      : colorTheme.border;

    const liveState = tableStates[table.id];
    const pendingAmount = liveState?.totalAmountPending || 0;
    const isOccupied = status === 'OCCUPIED' || status === 'BILL_PENDING';

    return (
      <g
        key={table.id}
        transform={`translate(${table.x}, ${table.y}) rotate(${table.rotation}, ${centerX}, ${centerY})`}
        style={{
          cursor: isEditorMode ? (activeEditorTool === 'select' ? 'move' : 'crosshair') : 'pointer',
        }}
        onMouseDown={(e) => handleTableMouseDown(e, table)}
      >
        {/* Selection Ring */}
        {isSelected && (
          <rect
            x={-8}
            y={-8}
            width={table.width + 16}
            height={table.height + 16}
            rx={table.shape === 'round' ? (table.width + 16) / 2 : 8}
            fill="none"
            stroke={themeStyles.selectionStroke}
            strokeWidth="2"
            strokeDasharray="5 3"
          />
        )}

        {/* Table Geometry based on shape */}
        {table.shape === 'round' ? (
          <g>
            <circle cx={centerX} cy={centerY} r={table.width / 2} fill={tableFill} stroke={tableStroke} strokeWidth="2.5" />
            <circle cx={centerX} cy={centerY} r={table.width / 2 - 4} fill="none" stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.25)'} strokeWidth="1" />
          </g>
        ) : table.shape === 'booth' ? (
          <g>
            <rect x={0} y={0} width={table.width} height={table.height} rx={8} fill={tableFill} stroke={tableStroke} strokeWidth="2.5" />
            <rect x={8} y={8} width={table.width - 16} height={table.height - 16} rx={4} fill={isBlackWhite ? '#ffffff' : 'rgba(0,0,0,0.2)'} stroke={tableStroke} strokeWidth="1.5" />
          </g>
        ) : table.shape === 'bar_stool' ? (
          <g>
            <circle cx={centerX} cy={centerY} r={table.width / 2} fill={tableFill} stroke={tableStroke} strokeWidth="2.5" />
            <circle cx={centerX} cy={centerY} r={4} fill={tableStroke} />
          </g>
        ) : (
          <g>
            <rect x={0} y={0} width={table.width} height={table.height} rx={6} fill={tableFill} stroke={tableStroke} strokeWidth="2.5" />
            <rect x={4} y={4} width={table.width - 8} height={table.height - 8} rx={4} fill="none" stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.25)'} strokeWidth="1" />
          </g>
        )}

        {renderArchitecturalChairs(table)}

        {/* Table Number & Capacity */}
        <text
          x={centerX}
          y={centerY - 4}
          textAnchor="middle"
          dominantBaseline="central"
          fill={themeStyles.tableText}
          fontSize={table.width < 75 ? '10' : '12'}
          fontWeight="900"
          fontFamily="monospace"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {table.tableNumber}
        </text>

        <text
          x={centerX}
          y={centerY + 10}
          textAnchor="middle"
          dominantBaseline="central"
          fill={themeStyles.tableSubText}
          fontSize="9"
          fontWeight="700"
          fontFamily="monospace"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {table.capacity}p
        </text>

        {/* LIVE OPERATIONS STATUS BADGE & TIMER (Req 3) */}
        {!isEditorMode && (
          <g transform={`translate(${centerX}, ${table.height + 18})`} style={{ pointerEvents: 'none' }}>
            {/* Status indicator dot */}
            <circle cx={-32} cy={0} r={4} fill={colorTheme.bg} stroke="#fff" strokeWidth="1.5" />
            <rect x={-24} y={-9} width={isOccupied ? 68 : 50} height={18} rx={6} fill="#18181b" stroke={colorTheme.border} strokeWidth="1.5" />
            <text x={isOccupied ? 10 : 1} y={1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize="9" fontWeight="800" fontFamily="monospace">
              {status === 'FREE' ? 'SLOBODNO' : status === 'OCCUPIED' ? `${pendingAmount.toFixed(0)} KM` : status === 'BILL_PENDING' ? 'RAČUN' : 'REZ'}
            </text>
          </g>
        )}

        {/* Editor Resize & Rotate Gizmos */}
        {isEditorMode && isSelected && renderResizeAndRotationGizmo('table', table.id, table.width, table.height, table.rotation, table.x + centerX, table.y + centerY, table.x, table.y)}
      </g>
    );
  };

  // Resize and Rotation Gizmos
  const renderResizeAndRotationGizmo = (
    type: 'table' | 'element',
    id: string,
    width: number,
    height: number,
    rotation: number,
    worldCenterX: number,
    worldCenterY: number,
    posX: number,
    posY: number
  ) => {
    return (
      <g>
        {/* Rotation Stem at Top */}
        <line x1={width / 2} y1={0} x2={width / 2} y2={-20} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
        <g
          transform={`translate(${width / 2}, -20)`}
          style={{ cursor: 'grab' }}
          title="Povuci za rotaciju"
          onMouseDown={(e) => handleRotateStart(e, type, id, worldCenterX, worldCenterY)}
        >
          <circle cx={0} cy={0} r={6} fill="#0284c7" stroke="#ffffff" strokeWidth="2" />
        </g>

        {/* SE Corner Resize Handle */}
        <g
          transform={`translate(${width}, ${height})`}
          style={{ cursor: 'nwse-resize' }}
          onMouseDown={(e) => handleResizeStart(e, type, id, 'se', width, height, rotation, posX, posY)}
        >
          <rect x={-5} y={-5} width={10} height={10} fill="#09090b" stroke="#ffffff" strokeWidth="2" rx={2} />
        </g>
      </g>
    );
  };

  // Render Wall Segment
  const renderWall = (w: WallSegment) => {
    const isSelected = selectedWallId === w.id;
    const dx = w.end.x - w.start.x;
    const dy = w.end.y - w.start.y;
    const len = Math.hypot(dx, dy);
    const midX = (w.start.x + w.end.x) / 2;
    const midY = (w.start.y + w.end.y) / 2;
    const thickness = w.thickness || 14;

    const strokeColor = isSelected ? '#38bdf8' : w.isPartition ? themeStyles.wallPartitionStroke : themeStyles.wallStroke;

    return (
      <g
        key={w.id}
        onClick={(e) => {
          if (isEditorMode) {
            e.stopPropagation();
            setSelectedWall(w.id);
          }
        }}
      >
        <line
          x1={w.start.x}
          y1={w.start.y}
          x2={w.end.x}
          y2={w.end.y}
          stroke={strokeColor}
          strokeWidth={thickness}
          strokeLinecap="square"
          style={{ cursor: isEditorMode ? 'pointer' : 'default' }}
        />

        {w.isPartition && (
          <line
            x1={w.start.x}
            y1={w.start.y}
            x2={w.end.x}
            y2={w.end.y}
            stroke="#ffffff"
            strokeWidth={thickness * 0.3}
            strokeDasharray="4 4"
          />
        )}

        {isEditorMode && isSelected && (
          <g>
            <g transform={`translate(${midX}, ${midY})`}>
              <rect x={-35} y={-11} width={70} height={22} rx={6} fill="#18181b" stroke="#38bdf8" strokeWidth="1.5" />
              <text x={0} y={1} textAnchor="middle" dominantBaseline="central" fill="#ffffff" fontSize="10" fontFamily="monospace" fontWeight="800">
                {Math.round(len * 1.5)} cm
              </text>
            </g>

            {/* Start Node Drag Handle */}
            <g transform={`translate(${w.start.x}, ${w.start.y})`} style={{ cursor: 'crosshair' }} onMouseDown={(e) => handleWallNodeMouseDown(e, w.id, 'start')}>
              <circle cx={0} cy={0} r={8} fill="#18181b" stroke="#38bdf8" strokeWidth="2.5" />
            </g>

            {/* End Node Drag Handle */}
            <g transform={`translate(${w.end.x}, ${w.end.y})`} style={{ cursor: 'crosshair' }} onMouseDown={(e) => handleWallNodeMouseDown(e, w.id, 'end')}>
              <circle cx={0} cy={0} r={8} fill="#18181b" stroke="#38bdf8" strokeWidth="2.5" />
            </g>
          </g>
        )}
      </g>
    );
  };

  // Render Static Elements (Expanded Library - Req 5 & 6)
  const renderStaticElement = (elem: StaticElement) => {
    const isSelected = selectedElementId === elem.id;
    const isBlackWhite = blueprintTheme === 'black-white';
    const elemBg = isBlackWhite ? '#ffffff' : '#0c223d';
    const elemStroke = isBlackWhite ? '#000000' : isSelected ? '#38bdf8' : '#0284c7';
    const textFill = isBlackWhite ? '#000000' : '#e0f2fe';
    const centerX = elem.width / 2;
    const centerY = elem.height / 2;

    return (
      <g
        key={elem.id}
        transform={`translate(${elem.x}, ${elem.y}) rotate(${elem.rotation}, ${centerX}, ${centerY})`}
        onMouseDown={(e) => handleElementMouseDown(e, elem)}
        style={{ cursor: isEditorMode ? 'move' : 'default' }}
      >
        {isSelected && (
          <rect
            x={-6}
            y={-6}
            width={elem.width + 12}
            height={elem.height + 12}
            rx={4}
            fill="none"
            stroke={themeStyles.selectionStroke}
            strokeWidth="2"
            strokeDasharray="5 3"
          />
        )}

        {/* 1. DOORS (Req 6) */}
        {elem.type === 'door' || elem.type === 'door_single' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} fill="#ffffff" stroke="none" />
            <line x1={0} y1={elem.height / 2} x2={0} y2={elem.height / 2 - elem.width * 0.9} stroke="#000000" strokeWidth="2.5" />
            <path
              d={`M 0 ${elem.height / 2 - elem.width * 0.9} A ${elem.width * 0.9} ${elem.width * 0.9} 0 0 1 ${elem.width * 0.9} ${elem.height / 2}`}
              fill="none"
              stroke="#000000"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <rect x={-3} y={0} width={6} height={elem.height} fill="#000000" />
            <rect x={elem.width - 3} y={0} width={6} height={elem.height} fill="#000000" />
            <text x={centerX} y={centerY + 10} textAnchor="middle" fill="#000000" fontSize="9" fontWeight="800" fontFamily="monospace">
              VRATA
            </text>
          </g>
        ) : elem.type === 'door_double' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} fill="#ffffff" stroke="none" />
            <line x1={0} y1={elem.height / 2} x2={0} y2={elem.height / 2 - elem.width * 0.45} stroke="#000000" strokeWidth="2" />
            <line x1={elem.width} y1={elem.height / 2} x2={elem.width} y2={elem.height / 2 - elem.width * 0.45} stroke="#000000" strokeWidth="2" />
            <path
              d={`M 0 ${elem.height / 2 - elem.width * 0.45} A ${elem.width * 0.45} ${elem.width * 0.45} 0 0 1 ${centerX} ${elem.height / 2}`}
              fill="none"
              stroke="#000000"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <path
              d={`M ${elem.width} ${elem.height / 2 - elem.width * 0.45} A ${elem.width * 0.45} ${elem.width * 0.45} 0 0 0 ${centerX} ${elem.height / 2}`}
              fill="none"
              stroke="#000000"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <text x={centerX} y={centerY + 12} textAnchor="middle" fill="#000000" fontSize="8" fontWeight="800" fontFamily="monospace">
              DVOKRILNA
            </text>
          </g>
        ) : elem.type === 'door_sliding' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} fill={elemBg} stroke={elemStroke} strokeWidth="1.8" />
            <line x1={4} y1={elem.height / 2} x2={elem.width - 4} y2={elem.height / 2} stroke={elemStroke} strokeWidth="1.5" strokeDasharray="4 2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill={textFill} fontSize="9" fontWeight="800" fontFamily="monospace">
              KLIZNA ➔
            </text>
          </g>
        ) : elem.type === 'door_glass_patio' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} fill="rgba(56, 189, 248, 0.15)" stroke={elemStroke} strokeWidth="2" />
            <line x1={centerX} y1={0} x2={centerX} y2={elem.height} stroke={elemStroke} strokeWidth="1.5" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill={textFill} fontSize="9" fontWeight="800" fontFamily="monospace">
              STAKLENA TERASA
            </text>
          </g>
        ) : elem.type === 'window' || elem.type === 'window_standard' ? (
          /* WINDOWS (Req 6) */
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} fill="#ffffff" stroke="#000000" strokeWidth="2" />
            <line x1={0} y1={elem.height * 0.3} x2={elem.width} y2={elem.height * 0.3} stroke="#000000" strokeWidth="1.2" />
            <line x1={0} y1={elem.height * 0.5} x2={elem.width} y2={elem.height * 0.5} stroke="#000000" strokeWidth="1.8" />
            <line x1={0} y1={elem.height * 0.7} x2={elem.width} y2={elem.height * 0.7} stroke="#000000" strokeWidth="1.2" />
            <text x={centerX} y={centerY - 8} textAnchor="middle" fill="#000000" fontSize="8" fontWeight="800" fontFamily="monospace">
              PROZOR
            </text>
          </g>
        ) : elem.type === 'window_panoramic' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} fill="rgba(186, 230, 253, 0.2)" stroke={elemStroke} strokeWidth="2.5" />
            <line x1={4} y1={centerY} x2={elem.width - 4} y2={centerY} stroke={elemStroke} strokeWidth="2" strokeDasharray="6 3" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill={textFill} fontSize="9" fontWeight="800" fontFamily="monospace">
              PANORAMA PROZOR
            </text>
          </g>
        ) : elem.type === 'window_corner' ? (
          <g>
            <path d={`M 0 0 L ${elem.width} 0 L ${elem.width} ${elem.height} L ${elem.width - 15} ${elem.height} L ${elem.width - 15} 15 L 0 15 Z`} fill="rgba(186, 230, 253, 0.2)" stroke={elemStroke} strokeWidth="2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill={textFill} fontSize="8" fontWeight="800" fontFamily="monospace">
              UGAO
            </text>
          </g>
        ) : elem.type === 'wc_male' ? (
          /* SANITARY (Req 5) */
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2" />
            <text x={centerX} y={centerY - 10} textAnchor="middle" fill="#38bdf8" fontSize="18" fontWeight="900" fontFamily="sans-serif">
              🚹 M
            </text>
            <text x={centerX} y={centerY + 14} textAnchor="middle" fill={textFill} fontSize="9" fontWeight="800" fontFamily="monospace">
              MUŠKI WC
            </text>
          </g>
        ) : elem.type === 'wc_female' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2" />
            <text x={centerX} y={centerY - 10} textAnchor="middle" fill="#ec4899" fontSize="18" fontWeight="900" fontFamily="sans-serif">
              🚺 Ž
            </text>
            <text x={centerX} y={centerY + 14} textAnchor="middle" fill={textFill} fontSize="9" fontWeight="800" fontFamily="monospace">
              ŽENSKI WC
            </text>
          </g>
        ) : elem.type === 'wc_accessible' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2" />
            <text x={centerX} y={centerY - 10} textAnchor="middle" fill="#10b981" fontSize="18" fontWeight="900" fontFamily="sans-serif">
              ♿
            </text>
            <text x={centerX} y={centerY + 14} textAnchor="middle" fill={textFill} fontSize="9" fontWeight="800" fontFamily="monospace">
              INVALIDSKI WC
            </text>
          </g>
        ) : elem.type === 'entrance_main' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={4} fill="#1e293b" stroke="#10b981" strokeWidth="2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#10b981" fontSize="10" fontWeight="900" fontFamily="monospace">
              ⬆ GLAVNI ULAZ ⬆
            </text>
          </g>
        ) : elem.type === 'emergency_exit' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={4} fill="#064e3b" stroke="#10b981" strokeWidth="2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#34d399" fontSize="9" fontWeight="900" fontFamily="monospace">
              EXIT / NUŽDA ➔
            </text>
          </g>
        ) : elem.type === 'bar_straight' || elem.type === 'bar' ? (
          /* BAR & KITCHEN (Req 5) */
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2.5" />
            <line x1={8} y1={elem.height - 12} x2={elem.width - 8} y2={elem.height - 12} stroke={elemStroke} strokeWidth="1.8" />
            <text x={centerX} y={centerY - 2} textAnchor="middle" fill={textFill} fontSize="11" fontWeight="900" fontFamily="monospace">
              {elem.label || 'ŠANK'}
            </text>
          </g>
        ) : elem.type === 'bar_corner' ? (
          <g>
            <path d={`M 0 0 L ${elem.width} 0 L ${elem.width} 50 L 50 50 L 50 ${elem.height} L 0 ${elem.height} Z`} fill={elemBg} stroke={elemStroke} strokeWidth="2.5" />
            <text x={centerX - 10} y={centerY - 10} textAnchor="middle" fill={textFill} fontSize="11" fontWeight="900" fontFamily="monospace">
              UGAONI ŠANK
            </text>
          </g>
        ) : elem.type === 'pos_counter' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2.5" />
            <rect x={centerX - 14} y={centerY - 12} width={28} height={18} rx={2} fill="#18181b" stroke={elemStroke} strokeWidth="1.5" />
            <text x={centerX} y={centerY + 16} textAnchor="middle" fill={textFill} fontSize="9" fontWeight="900" fontFamily="monospace">
              POS KASA
            </text>
          </g>
        ) : elem.type === 'kitchen_pass' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke="#f59e0b" strokeWidth="2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#f59e0b" fontSize="10" fontWeight="900" fontFamily="monospace">
              🍳 KUHINJSKI PULT
            </text>
          </g>
        ) : elem.type === 'drink_showcase' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={4} fill="rgba(56, 189, 248, 0.15)" stroke="#38bdf8" strokeWidth="1.8" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#38bdf8" fontSize="9" fontWeight="800" fontFamily="monospace">
              🍷 VITRINA ZA PIĆE
            </text>
          </g>
        ) : elem.type === 'storage_room' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={4} fill={elemBg} stroke="#64748b" strokeWidth="2" strokeDasharray="4 2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill={textFill} fontSize="10" fontWeight="800" fontFamily="monospace">
              📦 SKLADIŠTE
            </text>
          </g>
        ) : elem.type === 'kids_corner' ? (
          /* DECOR & HOSPITALITY (Req 5) */
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={8} fill="rgba(244, 114, 182, 0.15)" stroke="#f472b6" strokeWidth="2" strokeDasharray="4 2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#f472b6" fontSize="10" fontWeight="900" fontFamily="monospace">
              🧸 DJEČIJI KUTAK
            </text>
          </g>
        ) : elem.type === 'stage' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill="#312e81" stroke="#a855f7" strokeWidth="2.5" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#c084fc" fontSize="11" fontWeight="900" fontFamily="monospace">
              🎵 MUZIČKA BINA
            </text>
          </g>
        ) : elem.type === 'billiard_table' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill="#065f46" stroke="#047857" strokeWidth="3" />
            {/* 6 Pockets */}
            <circle cx={4} cy={4} r={4} fill="#000" />
            <circle cx={elem.width - 4} cy={4} r={4} fill="#000" />
            <circle cx={4} cy={elem.height - 4} r={4} fill="#000" />
            <circle cx={elem.width - 4} cy={elem.height - 4} r={4} fill="#000" />
            <circle cx={centerX} cy={4} r={3.5} fill="#000" />
            <circle cx={centerX} cy={elem.height - 4} r={3.5} fill="#000" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#6ee7b7" fontSize="10" fontWeight="900" fontFamily="monospace">
              🎱 BILIJAR STO
            </text>
          </g>
        ) : elem.type === 'plant_planter' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={elem.width / 2} fill="#14532d" stroke="#22c55e" strokeWidth="2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#86efac" fontSize="14">
              🌿
            </text>
          </g>
        ) : elem.type === 'partition_screen' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={3} fill="#475569" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="6 3" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#f1f5f9" fontSize="8" fontWeight="800" fontFamily="monospace">
              PREGRADA
            </text>
          </g>
        ) : elem.type === 'tv_display' ? (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={2} fill="#09090b" stroke="#38bdf8" strokeWidth="2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill="#38bdf8" fontSize="8" fontWeight="900" fontFamily="monospace">
              TV EKRAN
            </text>
          </g>
        ) : (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2" />
            <text x={centerX} y={centerY} textAnchor="middle" dominantBaseline="central" fill={textFill} fontSize="11" fontWeight="800" fontFamily="monospace">
              {elem.label}
            </text>
          </g>
        )}

        {isEditorMode && isSelected && (
          <circle
            cx={elem.width - 6}
            cy={6}
            r={10}
            fill="#ef4444"
            stroke="#ffffff"
            strokeWidth="2"
            style={{ cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation();
              deleteStaticElement(elem.id);
            }}
          />
        )}
      </g>
    );
  };

  // Render Dimension Lines (Kotne Linije - Req 2)
  const renderDimension = (dim: DimensionLine) => {
    const isSelected = selectedDimensionId === dim.id;
    const midX = (dim.start.x + dim.end.x) / 2;
    const midY = (dim.start.y + dim.end.y) / 2;

    return (
      <g
        key={dim.id}
        onClick={(e) => {
          if (isEditorMode) {
            e.stopPropagation();
            setSelectedDimension(dim.id);
          }
        }}
        style={{ cursor: isEditorMode ? 'pointer' : 'default' }}
      >
        <line
          x1={dim.start.x}
          y1={dim.start.y}
          x2={dim.end.x}
          y2={dim.end.y}
          stroke={isSelected ? '#38bdf8' : themeStyles.dimensionColor}
          strokeWidth="1.8"
        />
        {/* End ticks */}
        <line x1={dim.start.x - 4} y1={dim.start.y - 6} x2={dim.start.x + 4} y2={dim.start.y + 6} stroke={themeStyles.dimensionColor} strokeWidth="2" />
        <line x1={dim.end.x - 4} y1={dim.end.y - 6} x2={dim.end.x + 4} y2={dim.end.y + 6} stroke={themeStyles.dimensionColor} strokeWidth="2" />

        {/* Text Badge */}
        <g transform={`translate(${midX}, ${midY - 10})`}>
          <rect x={-36} y={-9} width={72} height={18} rx={4} fill="#18181b" stroke={themeStyles.dimensionColor} strokeWidth="1" />
          <text x={0} y={1} textAnchor="middle" dominantBaseline="central" fill={themeStyles.dimensionColor} fontSize="10" fontFamily="monospace" fontWeight="800">
            {dim.label || `${(dim.valueCm / 100).toFixed(2)} m`}
          </text>
        </g>
      </g>
    );
  };

  // Render Sticky Notes (Req 2)
  const renderStickyNote = (note: StickyNote) => {
    const isSelected = selectedStickyNoteId === note.id;
    const colorMap = {
      yellow: { bg: '#fef08a', text: '#713f12', border: '#eab308' },
      blue: { bg: '#bae6fd', text: '#0369a1', border: '#38bdf8' },
      green: { bg: '#bbf7d0', text: '#15803d', border: '#22c55e' },
      pink: { bg: '#fbcfe8', text: '#9d174d', border: '#f472b6' },
    };
    const c = colorMap[note.color || 'yellow'];

    return (
      <g
        key={note.id}
        transform={`translate(${note.x}, ${note.y})`}
        onClick={(e) => {
          if (isEditorMode) {
            e.stopPropagation();
            setSelectedStickyNote(note.id);
          }
        }}
        onMouseDown={(e) => {
          if (isEditorMode && e.button === 0) {
            e.stopPropagation();
            setSelectedStickyNote(note.id);
            const coords = getCanvasCoordinates(e);
            setDraggingEntity({
              type: 'sticky',
              id: note.id,
              offsetX: coords.x - note.x,
              offsetY: coords.y - note.y,
            });
          }
        }}
        style={{ cursor: isEditorMode ? 'move' : 'default' }}
      >
        <rect
          x={0}
          y={0}
          width={note.width || 140}
          height={note.height || 80}
          rx={6}
          fill={c.bg}
          stroke={isSelected ? '#2563eb' : c.border}
          strokeWidth={isSelected ? 2 : 1}
        />
        <text
          x={10}
          y={18}
          fill={c.text}
          fontSize="10"
          fontWeight="700"
          fontFamily="sans-serif"
          style={{ userSelect: 'none' }}
        >
          {note.text}
        </text>
      </g>
    );
  };

  // Render Text Annotations
  const renderAnnotation = (ann: TextAnnotation) => {
    const isSelected = selectedAnnotationId === ann.id;

    return (
      <g
        key={ann.id}
        transform={`translate(${ann.x}, ${ann.y}) rotate(${ann.rotation || 0})`}
        onMouseDown={(e) => {
          e.stopPropagation();
          setSelectedAnnotation(ann.id);
          if (isEditorMode) {
            const coords = getCanvasCoordinates(e);
            setDraggingEntity({
              type: 'annotation',
              id: ann.id,
              offsetX: coords.x - ann.x,
              offsetY: coords.y - ann.y,
            });
          }
        }}
        style={{ cursor: isEditorMode ? 'move' : 'default' }}
      >
        {isEditorMode && isSelected && (
          <rect
            x={-6}
            y={-14}
            width={ann.text.length * (ann.fontSize * 0.7) + 12}
            height={ann.fontSize + 12}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />
        )}
        <text
          x={0}
          y={0}
          fill={themeStyles.tableText}
          fontSize={ann.fontSize || 13}
          fontWeight="800"
          fontFamily="monospace"
          letterSpacing="1"
          style={{ userSelect: 'none' }}
        >
          {ann.text}
        </text>
      </g>
    );
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none bg-[#141417] text-[#cccccc]"
      onContextMenu={handleContextMenu}
    >
      {/* 1. Top Right: Modern Architect Plan Navigator */}
      <div className="absolute top-3 right-4 z-20 flex flex-col items-end gap-2 pointer-events-auto select-none">
        <div className="relative w-20 h-20 bg-[#1e1e24] border border-[#2d2d34] shadow-2xl rounded-2xl flex items-center justify-center text-xs font-mono">
          <span className="absolute top-1 text-[9px] text-slate-400 font-bold">N</span>
          <span className="absolute bottom-1 text-[9px] text-slate-400 font-bold">S</span>
          <span className="absolute right-1 text-[9px] text-slate-400 font-bold">E</span>
          <span className="absolute left-1 text-[9px] text-slate-400 font-bold">W</span>

          <button
            type="button"
            onClick={() => {
              setZoomLevel(1);
              setPanOffset({ x: 0, y: 0 });
            }}
            className="w-10 h-10 bg-[#282830] hover:bg-sky-600 text-[#cccccc] hover:text-white border border-[#3e3e48] rounded-xl flex flex-col items-center justify-center transition shadow"
            title="Resetuj pogled (100% centrirano)"
          >
            <Compass className="w-4 h-4 mb-0.5 text-sky-400" />
            <span className="text-[8px] font-bold">RESET</span>
          </button>
        </div>

        {/* Mini Navigation Bar */}
        <div className="flex items-center bg-[#1e1e24] border border-[#2d2d34] rounded-xl shadow-lg p-0.5 text-slate-300">
          <button
            type="button"
            onClick={() => setZoomLevel(Math.min(3.5, zoomLevel + 0.15))}
            className="p-1.5 hover:bg-[#2d2d34] hover:text-white rounded-lg"
            title="Zoom In (+)"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel(Math.max(0.2, zoomLevel - 0.15))}
            className="p-1.5 hover:bg-[#2d2d34] hover:text-white rounded-lg"
            title="Zoom Out (-)"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoomLevel(1);
              setPanOffset({ x: 0, y: 0 });
            }}
            className="p-1.5 hover:bg-[#2d2d34] hover:text-white rounded-lg"
            title="Centriraj platno"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsPanning(!isPanning)}
            className={`p-1.5 rounded-lg transition ${
              isPanning ? 'bg-sky-600 text-white' : 'hover:bg-[#2d2d34] hover:text-white'
            }`}
            title="Pan Režim (ili drži Space)"
          >
            <Move className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Main SVG Floor Plan Stage */}
      <svg
        id="resto-floor-canvas-svg"
        ref={svgRef}
        className={`w-full h-full select-none ${
          isPanning
            ? 'cursor-grabbing'
            : isSpaceDown
            ? 'cursor-grab'
            : isEditorMode
            ? 'cursor-crosshair'
            : 'cursor-default'
        }`}
        style={{ backgroundColor: themeStyles.bg }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <defs>
          <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke={themeStyles.minorGrid} strokeWidth="1" />
          </pattern>
          <pattern id="majorGridPattern" width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill="url(#gridPattern)" />
            <path d="M 100 0 L 0 0 0 100" fill="none" stroke={themeStyles.majorGrid} strokeWidth="1.5" />
          </pattern>
        </defs>

        <g transform={`translate(${panOffset.x}, ${panOffset.y}) scale(${zoomLevel})`}>
          <rect id="canvas-bg" x={0} y={0} width={canvasWidth} height={canvasHeight} fill="url(#majorGridPattern)" />

          {/* 1. Walls */}
          {walls.map((w) => renderWall(w))}

          {/* Continuous Polyline Wall Drawing Preview */}
          {isEditorMode && wallStartPoint && (() => {
            let previewEnd = mouseCanvasPos;
            if (cadToggles?.ortho || isShiftDown) {
              const dx = mouseCanvasPos.x - wallStartPoint.x;
              const dy = mouseCanvasPos.y - wallStartPoint.y;
              previewEnd = Math.abs(dx) >= Math.abs(dy)
                ? { x: mouseCanvasPos.x, y: wallStartPoint.y }
                : { x: wallStartPoint.x, y: mouseCanvasPos.y };
            }
            const len = Math.hypot(previewEnd.x - wallStartPoint.x, previewEnd.y - wallStartPoint.y);
            const midX = (wallStartPoint.x + previewEnd.x) / 2;
            const midY = (wallStartPoint.y + previewEnd.y) / 2;

            return (
              <g style={{ pointerEvents: 'none' }}>
                <line
                  x1={wallStartPoint.x}
                  y1={wallStartPoint.y}
                  x2={previewEnd.x}
                  y2={previewEnd.y}
                  stroke="#38bdf8"
                  strokeWidth="14"
                  strokeDasharray="6 4"
                  strokeLinecap="square"
                />
                {len > 15 && (
                  <g transform={`translate(${midX}, ${midY - 18})`}>
                    <rect x={-50} y={-11} width={100} height={22} rx={4} fill="#18181b" stroke="#38bdf8" strokeWidth="1.5" />
                    <text x={0} y={1} textAnchor="middle" dominantBaseline="central" fill="#ffffff" fontSize="10" fontFamily="monospace" fontWeight="800">
                      {Math.round(len * 1.5)} cm
                    </text>
                  </g>
                )}
              </g>
            );
          })()}

          {/* 2. Dimension Lines (Req 2) */}
          {dimensions.map((dim) => renderDimension(dim))}

          {/* 3. Static Architectural Elements (Req 5 & 6) */}
          {staticElements.map((elem) => renderStaticElement(elem))}

          {/* 4. Text Annotations */}
          {annotations.map((ann) => renderAnnotation(ann))}

          {/* 5. Sticky Notes */}
          {stickyNotes.map((note) => renderStickyNote(note))}

          {/* 6. Tables (Req 3 Live Module Interactive) */}
          {tables.map((table) => {
            const status = tableStates[table.id]?.status || 'FREE';
            const isSelected = selectedTableId === table.id;
            return renderTableShape(table, status, isSelected);
          })}
        </g>
      </svg>

      {/* 3. Studio Quick Command Line / Console */}
      <StudioCommandLine />

      {/* 4. Context Menu */}
      {contextMenu && (
        <StudioContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onFinishPolyline={() => {
            setWallStartPoint(null);
            setFirstWallPoint(null);
            setCadToolState('IDLE_SELECT');
          }}
          onCloseLoop={() => {
            if (firstWallPoint && wallStartPoint) {
              addNewWall(wallStartPoint, firstWallPoint, false);
              setWallStartPoint(null);
              setFirstWallPoint(null);
              setCadToolState('IDLE_SELECT');
            }
          }}
        />
      )}
    </div>
  );
};

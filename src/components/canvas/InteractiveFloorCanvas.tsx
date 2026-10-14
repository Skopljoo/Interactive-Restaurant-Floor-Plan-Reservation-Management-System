'use client';

import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import { CanvasTable, TableStatus, WallSegment, StaticElement, TextAnnotation, Point2D } from '../../types/floorplan';
import { LayoutEngine } from '../../lib/canvas/layout-engine';
import { RotateCw, Move, Maximize2, Compass, ZoomIn, ZoomOut, RefreshCw, Crosshair } from 'lucide-react';
import { CadContextMenu } from '../cad/CadContextMenu';
import { CadCommandLine } from '../cad/CadCommandLine';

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
    tables,
    tableStates,
    annotations,
    selectedTableId,
    setSelectedTable,
    selectedWallId,
    setSelectedWall,
    selectedElementId,
    setSelectedElement,
    selectedAnnotationId,
    setSelectedAnnotation,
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
    copySelectedTable,
    pasteTable,
    // CAD State Machine and toggles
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

  // Dragging Entity (Position move or Wall node move)
  const [draggingEntity, setDraggingEntity] = useState<{
    type: 'table' | 'element' | 'wall-start' | 'wall-end' | 'annotation';
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Resizing Entity with rotation-aware coordinate space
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

  // Rotating Entity via Canvas Gizmo
  const [rotatingEntity, setRotatingEntity] = useState<{
    type: 'table' | 'element';
    id: string;
    centerX: number;
    centerY: number;
  } | null>(null);

  // Wall Drawing state (for new wall tool / continuous polyline)
  const [wallStartPoint, setWallStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [firstWallPoint, setFirstWallPoint] = useState<{ x: number; y: number } | null>(null);
  const [mouseCanvasPos, setMouseCanvasPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isShiftDown, setIsShiftDown] = useState(false);

  // CAD Context Menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  // Keyboard Shortcuts: CAD standard hotkeys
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
        // If idle and not dragging, Space repeats last command (classic AutoCAD behavior)
        if (!wallStartPoint && cadToolState === 'IDLE_SELECT' && !selectedTableId && !selectedWallId) {
          if (lastExecutedCommand) {
            e.preventDefault();
            executeCadCommand(lastExecutedCommand);
          }
        }
      }

      // F-Keys for CAD Toggles
      if (e.key === 'F3') {
        e.preventDefault();
        toggleCadSetting('osnap');
        return;
      }
      if (e.key === 'F7') {
        e.preventDefault();
        toggleCadSetting('grid');
        return;
      }
      if (e.key === 'F8') {
        e.preventDefault();
        toggleCadSetting('ortho');
        return;
      }
      if (e.key === 'F9') {
        e.preventDefault();
        toggleCadSetting('snap');
        return;
      }

      // 1. Copy Table (Ctrl+C / Cmd+C)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
        if (selectedTableId) {
          e.preventDefault();
          copySelectedTable();
        }
        return;
      }

      // 2. Paste Table (Ctrl+V / Cmd+V)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V')) {
        e.preventDefault();
        pasteTable(mouseCanvasPos);
        return;
      }

      // 3. Undo / Redo (Ctrl+Z / Ctrl+Y)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        redo();
        return;
      }

      // 4. Rotation (R)
      if (e.key === 'r' || e.key === 'R') {
        if (selectedTableId) {
          updateTableRotation(selectedTableId, 45);
        } else if (selectedElementId) {
          updateStaticElementRotation(selectedElementId, 45);
        } else if (selectedAnnotationId) {
          const ann = annotations.find((a) => a.id === selectedAnnotationId);
          if (ann) {
            updateAnnotation(ann.id, { rotation: ((ann.rotation || 0) + 45) % 360 });
          }
        } else if (activeEditorTool === 'add_table' || cadToolState === 'PLACING_TABLE') {
          const nextRot = ((useFloorPlanStore.getState().pendingTableRotation || 0) + 45) % 360;
          useFloorPlanStore.getState().setPendingTableRotation(nextRot);
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedTableId) {
          deleteTable(selectedTableId);
        } else if (selectedElementId) {
          deleteStaticElement(selectedElementId);
        } else if (selectedWallId) {
          deleteWall(selectedWallId);
        } else if (selectedAnnotationId) {
          deleteAnnotation(selectedAnnotationId);
        }
      } else if (e.key === 'Enter') {
        // Complete continuous wall drawing immediately and revert state
        if (wallStartPoint || activeEditorTool === 'draw_wall' || cadToolState === 'DRAWING_WALL_ACTIVE') {
          e.preventDefault();
          setWallStartPoint(null);
          setFirstWallPoint(null);
          setCadToolState('IDLE_SELECT');
          setActiveEditorTool('select');
          addCommandLog('POLYLINE: Crtanje zida završeno [Enter].');
        }
      } else if (e.key === 'Escape') {
        // Strict CAD abort: cancel active command, return to IDLE_SELECT, clear selection
        abortActiveTool();
        setWallStartPoint(null);
        setFirstWallPoint(null);
        setSelectedTable(null);
        setSelectedWall(null);
        setSelectedElement(null);
        setSelectedAnnotation(null);
        setContextMenu(null);
        setActiveEditorTool('select');
        addCommandLog('*Cancel* [Esc]');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setIsShiftDown(false);
      }
      if (e.code === 'Space') {
        setIsSpaceDown(false);
      }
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
    activeEditorTool,
    cadToolState,
    wallStartPoint,
    mouseCanvasPos,
    annotations,
    copySelectedTable,
    pasteTable,
    updateTableRotation,
    updateStaticElementRotation,
    updateAnnotation,
    deleteTable,
    deleteStaticElement,
    deleteWall,
    deleteAnnotation,
    setSelectedTable,
    setSelectedWall,
    setSelectedElement,
    setSelectedAnnotation,
    abortActiveTool,
    setCadToolState,
    setActiveEditorTool,
    addCommandLog,
    executeCadCommand,
    lastExecutedCommand,
    undo,
    redo,
    toggleCadSetting,
  ]);

  const canvasWidth = activeLayout?.canvasData?.canvasWidth || 1400;
  const canvasHeight = activeLayout?.canvasData?.canvasHeight || 850;
  const walls: WallSegment[] = activeLayout?.canvasData?.walls || [];
  const staticElements: StaticElement[] = activeLayout?.canvasData?.staticElements || [];

  // Theme styling definitions - Default: 'cad-dark'
  const themeStyles = useMemo(() => {
    const isGridOn = cadToggles?.grid ?? true;
    if (blueprintTheme === 'blueprint') {
      return {
        bg: '#071933',
        minorGrid: isGridOn ? 'rgba(56, 189, 248, 0.1)' : 'transparent',
        majorGrid: isGridOn ? 'rgba(56, 189, 248, 0.25)' : 'transparent',
        wallStroke: '#7dd3fc',
        wallPartitionStroke: 'rgba(56, 189, 248, 0.5)',
        wallFill: '#0b2952',
        cadLine: '#38bdf8',
        tableBg: 'rgba(7, 41, 82, 0.9)',
        tableStroke: '#38bdf8',
        tableText: '#ffffff',
        tableSubText: '#7dd3fc',
        dimensionColor: '#facc15',
        textPrimary: '#e0f2fe',
        textSecondary: '#7dd3fc',
        titleBlockBg: 'rgba(7, 25, 51, 0.94)',
        titleBlockBorder: '#0284c7',
        chairFill: 'rgba(56, 189, 248, 0.15)',
        chairStroke: '#38bdf8',
        selectionStroke: '#38bdf8',
      };
    }
    if (blueprintTheme === 'black-white') {
      return {
        bg: '#ffffff',
        minorGrid: isGridOn ? 'rgba(0, 0, 0, 0.06)' : 'transparent',
        majorGrid: isGridOn ? 'rgba(0, 0, 0, 0.15)' : 'transparent',
        wallStroke: '#000000',
        wallPartitionStroke: '#52525b',
        wallFill: '#000000',
        cadLine: '#000000',
        tableBg: '#ffffff',
        tableStroke: '#000000',
        tableText: '#000000',
        tableSubText: '#52525b',
        dimensionColor: '#000000',
        textPrimary: '#000000',
        textSecondary: '#52525b',
        titleBlockBg: 'rgba(255, 255, 255, 0.96)',
        titleBlockBorder: '#000000',
        chairFill: '#ffffff',
        chairStroke: '#000000',
        selectionStroke: '#2563eb',
      };
    }

    // Default: 'cad-dark' (Autentična AutoCAD tamna tema #181818)
    return {
      bg: '#181818',
      minorGrid: isGridOn ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
      majorGrid: isGridOn ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
      wallStroke: '#d4d4d8',
      wallPartitionStroke: '#71717a',
      wallFill: '#27272a',
      cadLine: '#a1a1aa',
      tableBg: '#222225',
      tableStroke: '#e4e4e7',
      tableText: '#f4f4f5',
      tableSubText: '#a1a1aa',
      dimensionColor: '#007acc',
      textPrimary: '#ffffff',
      textSecondary: '#a1a1aa',
      titleBlockBg: '#1e1e1e',
      titleBlockBorder: '#3e3e42',
      chairFill: 'rgba(255, 255, 255, 0.08)',
      chairStroke: '#d4d4d8',
      selectionStroke: '#007acc',
    };
  }, [blueprintTheme, cadToggles?.grid]);

  // Convert mouse screen coordinates to SVG Canvas coordinate space
  const getCanvasCoordinates = (e: React.MouseEvent): { x: number; y: number } => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const rawX = (e.clientX - rect.left - panOffset.x) / zoomLevel;
    const rawY = (e.clientY - rect.top - panOffset.y) / zoomLevel;
    const snapStep = cadToggles?.snap ? 20 : 10;
    return {
      x: LayoutEngine.snap(rawX, snapStep),
      y: LayoutEngine.snap(rawY, snapStep),
    };
  };

  // OSNAP Endpoint and Midpoint detector (F3)
  const osnapCandidate = useMemo(() => {
    if (!cadToggles?.osnap) return null;
    const SNAP_RADIUS = 16;
    let bestDist = SNAP_RADIUS;
    let found: { point: { x: number; y: number }; type: 'endpoint' | 'midpoint' } | null = null;

    for (const w of walls) {
      // Endpoint 1
      const d1 = Math.hypot(mouseCanvasPos.x - w.start.x, mouseCanvasPos.y - w.start.y);
      if (d1 < bestDist) {
        bestDist = d1;
        found = { point: { x: w.start.x, y: w.start.y }, type: 'endpoint' };
      }
      // Endpoint 2
      const d2 = Math.hypot(mouseCanvasPos.x - w.end.x, mouseCanvasPos.y - w.end.y);
      if (d2 < bestDist) {
        bestDist = d2;
        found = { point: { x: w.end.x, y: w.end.y }, type: 'endpoint' };
      }
      // Midpoint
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

  // Wall Snapping Helper for Doors & Windows
  const snapToWall = (x: number, y: number, elemWidth: number, elemHeight: number) => {
    const cx = x + elemWidth / 2;
    const cy = y + elemHeight / 2;
    let bestDist = 32; // snap threshold
    let snappedPos: { x: number; y: number } | null = null;
    let snappedRotation: number | null = null;

    for (const w of walls) {
      const vx = w.end.x - w.start.x;
      const vy = w.end.y - w.start.y;
      const wallLenSq = vx * vx + vy * vy;
      if (wallLenSq === 0) continue;

      const t = Math.max(0, Math.min(1, ((cx - w.start.x) * vx + (cy - w.start.y) * vy) / wallLenSq));
      const projX = w.start.x + t * vx;
      const projY = w.start.y + t * vy;
      const dist = Math.hypot(cx - projX, cy - projY);

      if (dist < bestDist) {
        bestDist = dist;
        snappedPos = {
          x: Math.round((projX - elemWidth / 2) / 10) * 10,
          y: Math.round((projY - elemHeight / 2) / 10) * 10,
        };
        const angle = Math.round((Math.atan2(vy, vx) * 180) / Math.PI);
        snappedRotation = ((angle % 360) + 360) % 360;
      }
    }

    return { snappedPos, snappedRotation };
  };

  // Close Loop Handler (from Context Menu or Command Line)
  const handleCloseLoop = () => {
    if (wallStartPoint && firstWallPoint) {
      addNewWall(wallStartPoint, firstWallPoint);
      addCommandLog('POLYLINE: Zatvorena kontura (Close loop).');
    }
    setWallStartPoint(null);
    setFirstWallPoint(null);
    setCadToolState('IDLE_SELECT');
    setActiveEditorTool('select');
    setContextMenu(null);
  };

  // Mouse Down handler
  const handleMouseDown = (e: React.MouseEvent) => {
    if (contextMenu) {
      setContextMenu(null);
    }

    // Middle-click (button 1) or Space+Drag activates Pan
    if (e.button === 1 || isSpaceDown) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      return;
    }

    if (e.button !== 0) return; // Only process left click below

    const rawCoords = getCanvasCoordinates(e);
    const coords = osnapCandidate ? osnapCandidate.point : rawCoords;

    // 1. Tool: Add Table (Placing table on canvas)
    if (isEditorMode && (activeEditorTool === 'add_table' || cadToolState === 'PLACING_TABLE')) {
      addNewTable(coords.x, coords.y);
      // Strictly revert state to IDLE_SELECT to prevent sticking
      setCadToolState('IDLE_SELECT');
      setActiveEditorTool('select');
      addCommandLog(`TABLE: Postavljen novi sto na (${coords.x}, ${coords.y}).`);
      return;
    }

    // 2. Tool: Wall Drawing (Continuous Polyline Mode)
    if (isEditorMode && (activeEditorTool === 'draw_wall' || cadToolState === 'DRAWING_WALL_ACTIVE')) {
      if (!wallStartPoint) {
        setWallStartPoint(coords);
        setFirstWallPoint(coords);
        setCadToolState('DRAWING_WALL_ACTIVE');
        addCommandLog(`POLYLINE: Početna tačka (${coords.x}, ${coords.y}) | Pritisnite [Enter] ili [Esc] za prekid`);
      } else {
        // Ortho 90° snapping if Ortho mode or Shift is active
        let endPoint = coords;
        if (cadToggles?.ortho || e.shiftKey || isShiftDown) {
          const dx = coords.x - wallStartPoint.x;
          const dy = coords.y - wallStartPoint.y;
          if (Math.abs(dx) >= Math.abs(dy)) {
            endPoint = { x: coords.x, y: wallStartPoint.y };
          } else {
            endPoint = { x: wallStartPoint.x, y: coords.y };
          }
        }

        // Add segment and immediately chain to next segment
        if (Math.hypot(endPoint.x - wallStartPoint.x, endPoint.y - wallStartPoint.y) >= 10) {
          addNewWall(wallStartPoint, endPoint);
          setWallStartPoint(endPoint);
          addCommandLog(`POLYLINE: Segment do (${endPoint.x}, ${endPoint.y})`);
        }
      }
      return;
    }

    // 3. Tool: Add Text Annotation
    if (isEditorMode && activeEditorTool === 'add_text') {
      addNewAnnotation(coords.x, coords.y, 'Oznaka Zone');
      setCadToolState('IDLE_SELECT');
      setActiveEditorTool('select');
      return;
    }

    // 4. Pan Background
    const targetTag = (e.target as HTMLElement).tagName;
    const targetId = (e.target as HTMLElement).id;
    if (targetTag === 'svg' || targetId === 'canvas-bg' || targetId === 'gridPattern' || targetId === 'majorGridPattern') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      setSelectedTable(null);
      setSelectedWall(null);
      setSelectedElement(null);
      setSelectedAnnotation(null);
    }
  };

  // Mouse Move handler
  const handleMouseMove = (e: React.MouseEvent) => {
    const rawCoords = getCanvasCoordinates(e);
    const coords = osnapCandidate ? osnapCandidate.point : rawCoords;
    setMouseCanvasPos(coords);
    setIsShiftDown(e.shiftKey);

    if (onCursorMove) {
      onCursorMove({ x: Math.round(coords.x), y: Math.round(coords.y) });
    }

    // 1. Pan canvas
    if (isPanning) {
      setPanOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    // 2. Rotating Entity via CAD Rotation Gizmo
    if (rotatingEntity && isEditorMode) {
      const angleRad = Math.atan2(coords.y - rotatingEntity.centerY, coords.x - rotatingEntity.centerX);
      let angleDeg = Math.round((angleRad * 180) / Math.PI + 90); // +90 because handle is at top
      angleDeg = ((angleDeg % 360) + 360) % 360;
      // Snap to 15 degree increments if close
      const snappedAngle = Math.round(angleDeg / 15) * 15;

      if (rotatingEntity.type === 'table') {
        setTableExactRotation(rotatingEntity.id, snappedAngle);
      } else if (rotatingEntity.type === 'element') {
        setStaticElementExactRotation(rotatingEntity.id, snappedAngle);
      }
      return;
    }

    // 3. Resizing Entity with Rotated Coordinate Projection & Anchor Compensation
    // Fixes: "kada se nesto rotira sirenje i uzvanje je obrnuto"
    if (resizingEntity && isEditorMode) {
      const rawDx = coords.x - resizingEntity.startX;
      const rawDy = coords.y - resizingEntity.startY;
      const rad = (resizingEntity.rotation * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);

      // Project world displacement into local rotated coordinates
      const localDx = rawDx * cosR + rawDy * sinR;
      const localDy = -rawDx * sinR + rawDy * cosR;

      let nextW = resizingEntity.initialWidth;
      let nextH = resizingEntity.initialHeight;

      if (resizingEntity.handle === 'se' || resizingEntity.handle === 'e') {
        nextW = Math.max(30, resizingEntity.initialWidth + localDx);
      }
      if (resizingEntity.handle === 'se' || resizingEntity.handle === 's') {
        nextH = Math.max(14, resizingEntity.initialHeight + localDy);
      }

      // Anchor top-left corner in world space so the item expands smoothly without wobbling/inversion:
      const anchorWorldX =
        resizingEntity.initialX +
        (resizingEntity.initialWidth / 2) * (1 - cosR) +
        (resizingEntity.initialHeight / 2) * sinR;
      const anchorWorldY =
        resizingEntity.initialY +
        (resizingEntity.initialHeight / 2) * (1 - cosR) -
        (resizingEntity.initialWidth / 2) * sinR;

      const newX = anchorWorldX - (nextW / 2) * (1 - cosR) - (nextH / 2) * sinR;
      const newY = anchorWorldY - (nextH / 2) * (1 - cosR) + (nextW / 2) * sinR;

      if (resizingEntity.type === 'table') {
        updateTableDimensions(resizingEntity.id, Math.round(nextW), Math.round(nextH));
        updateTablePosition(resizingEntity.id, Math.round(newX), Math.round(newY));
      } else if (resizingEntity.type === 'element') {
        updateStaticElementDimensions(resizingEntity.id, Math.round(nextW), Math.round(nextH));
        updateStaticElementPosition(resizingEntity.id, Math.round(newX), Math.round(newY));
      }
      return;
    }

    // 4. Dragging Wall Node (Start or End)
    if (draggingEntity && isEditorMode) {
      if (draggingEntity.type === 'wall-start') {
        const wall = walls.find((w) => w.id === draggingEntity.id);
        if (wall) {
          updateWallEndpoints(wall.id, { x: coords.x, y: coords.y }, wall.end);
        }
        return;
      }
      if (draggingEntity.type === 'wall-end') {
        const wall = walls.find((w) => w.id === draggingEntity.id);
        if (wall) {
          updateWallEndpoints(wall.id, wall.start, { x: coords.x, y: coords.y });
        }
        return;
      }
      if (draggingEntity.type === 'annotation') {
        updateAnnotation(draggingEntity.id, {
          x: LayoutEngine.snap(coords.x - draggingEntity.offsetX, 10),
          y: LayoutEngine.snap(coords.y - draggingEntity.offsetY, 10),
        });
        return;
      }

      // Dragging Table or Static Element with Wall Snapping for Door & Window
      let newX = LayoutEngine.snap(coords.x - draggingEntity.offsetX, 20);
      let newY = LayoutEngine.snap(coords.y - draggingEntity.offsetY, 20);

      if (draggingEntity.type === 'table') {
        updateTablePosition(draggingEntity.id, newX, newY);
      } else if (draggingEntity.type === 'element') {
        const elem = staticElements.find((el) => el.id === draggingEntity.id);
        if (elem && (elem.type === 'door' || elem.type === 'window')) {
          // Snap to wall
          const { snappedPos, snappedRotation } = snapToWall(newX, newY, elem.width, elem.height);
          if (snappedPos) {
            newX = snappedPos.x;
            newY = snappedPos.y;
            if (snappedRotation !== null) {
              setStaticElementExactRotation(elem.id, snappedRotation);
            }
          }
        }
        updateStaticElementPosition(draggingEntity.id, newX, newY);
      }
    }
  };

  // Mouse Up handler
  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggingEntity(null);
    setResizingEntity(null);
    setRotatingEntity(null);
  };

  // Double click handler to terminate continuous wall drawing
  const handleDoubleClick = (e: React.MouseEvent) => {
    if (wallStartPoint || activeEditorTool === 'draw_wall' || cadToolState === 'DRAWING_WALL_ACTIVE') {
      e.stopPropagation();
      setWallStartPoint(null);
      setFirstWallPoint(null);
      setCadToolState('IDLE_SELECT');
      setActiveEditorTool('select');
      addCommandLog('POLYLINE: Završeno crtanje zida [Dvoklik].');
    }
  };

  // Smooth Zoom on Wheel toward cursor position
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!svgRef.current) return;
    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.88;
    const newZoom = Math.min(4, Math.max(0.15, zoomLevel * zoomFactor));

    const rect = svgRef.current.getBoundingClientRect();
    const mouseScreenX = e.clientX - rect.left;
    const mouseScreenY = e.clientY - rect.top;

    const mouseWorldX = (mouseScreenX - panOffset.x) / zoomLevel;
    const mouseWorldY = (mouseScreenY - panOffset.y) / zoomLevel;

    const nextPanX = mouseScreenX - mouseWorldX * newZoom;
    const nextPanY = mouseScreenY - mouseWorldY * newZoom;

    setZoomLevel(newZoom);
    setPanOffset({ x: nextPanX, y: nextPanY });
  };

  // Right-Click Context Menu handler
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  // Start dragging a table
  const handleTableMouseDown = (e: React.MouseEvent, table: CanvasTable) => {
    e.stopPropagation();
    setSelectedTable(table.id);

    if (isEditorMode && activeEditorTool === 'select') {
      const coords = getCanvasCoordinates(e);
      setDraggingEntity({
        type: 'table',
        id: table.id,
        offsetX: coords.x - table.x,
        offsetY: coords.y - table.y,
      });
    } else if (!isEditorMode) {
      onTableClick?.(table);
    }
  };

  // Start dragging an architectural element
  const handleElementMouseDown = (e: React.MouseEvent, elem: StaticElement) => {
    e.stopPropagation();
    setSelectedElement(elem.id);

    if (isEditorMode && activeEditorTool === 'select') {
      const coords = getCanvasCoordinates(e);
      setDraggingEntity({
        type: 'element',
        id: elem.id,
        offsetX: coords.x - elem.x,
        offsetY: coords.y - elem.y,
      });
    }
  };

  // Start dragging a wall node
  const handleWallNodeMouseDown = (e: React.MouseEvent, wallId: string, node: 'start' | 'end') => {
    e.stopPropagation();
    setSelectedWall(wallId);
    setDraggingEntity({
      type: node === 'start' ? 'wall-start' : 'wall-end',
      id: wallId,
      offsetX: 0,
      offsetY: 0,
    });
  };

  // Start resizing an entity via handle with rotation awareness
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

  // Start rotating entity via canvas rotation handle
  const handleRotateStart = (
    e: React.MouseEvent,
    type: 'table' | 'element',
    id: string,
    centerX: number,
    centerY: number
  ) => {
    e.stopPropagation();
    setRotatingEntity({
      type,
      id,
      centerX,
      centerY,
    });
  };

  // Helper: Render architectural chairs around table
  const renderArchitecturalChairs = (table: CanvasTable) => {
    if (table.shape === 'bar_stool') return null;
    const chairs: React.ReactNode[] = [];
    const count = table.capacity;
    const clearance = 12;

    if (table.shape === 'round') {
      const radius = table.width / 2 + clearance;
      const centerX = table.width / 2;
      const centerY = table.height / 2;
      const chairRadius = Math.min(10, Math.max(6, table.width / 14));

      for (let i = 0; i < count; i++) {
        const angle = (i * 2 * Math.PI) / count;
        const cx = centerX + radius * Math.cos(angle);
        const cy = centerY + radius * Math.sin(angle);
        const rotDeg = (angle * 180) / Math.PI + 90;

        chairs.push(
          <g key={`ch-r-${i}`} transform={`translate(${cx}, ${cy}) rotate(${rotDeg})`}>
            <rect
              x={-chairRadius}
              y={-chairRadius * 0.7}
              width={chairRadius * 2}
              height={chairRadius * 1.4}
              rx={3}
              fill={themeStyles.chairFill}
              stroke={themeStyles.chairStroke}
              strokeWidth="1.5"
            />
            <path
              d={`M ${-chairRadius * 1.1} ${chairRadius * 0.8} Q 0 ${chairRadius * 1.4} ${chairRadius * 1.1} ${chairRadius * 0.8}`}
              fill="none"
              stroke={themeStyles.chairStroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );
      }
    } else {
      const half = Math.ceil(count / 2);
      const stepX = table.width / (half + 1);
      const chairWidth = Math.min(18, (table.width / (half + 1)) * 0.7);

      for (let i = 1; i <= half; i++) {
        const cx = i * stepX;
        chairs.push(
          <g key={`ch-t-${i}`} transform={`translate(${cx - chairWidth / 2}, ${-clearance})`}>
            <rect
              x={0}
              y={0}
              width={chairWidth}
              height={9}
              rx={2.5}
              fill={themeStyles.chairFill}
              stroke={themeStyles.chairStroke}
              strokeWidth="1.5"
            />
            <path
              d={`M -2 -2 Q ${chairWidth / 2} -4 ${chairWidth + 2} -2`}
              fill="none"
              stroke={themeStyles.chairStroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );

        if (half + i <= count) {
          chairs.push(
            <g key={`ch-b-${i}`} transform={`translate(${cx - chairWidth / 2}, ${table.height + clearance - 9})`}>
              <rect
                x={0}
                y={0}
                width={chairWidth}
                height={9}
                rx={2.5}
                fill={themeStyles.chairFill}
                stroke={themeStyles.chairStroke}
                strokeWidth="1.5"
              />
              <path
                d={`M -2 11 Q ${chairWidth / 2} 13 ${chairWidth + 2} 11`}
                fill="none"
                stroke={themeStyles.chairStroke}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          );
        }
      }
    }
    return <g style={{ pointerEvents: 'none' }}>{chairs}</g>;
  };

  // Helper: Render CAD Dimension lines (Kote)
  const renderCadDimensions = (width: number, height: number) => {
    const offset = 18;
    return (
      <g style={{ pointerEvents: 'none' }} className="animate-fadeIn">
        <line x1={0} y1={-offset} x2={width} y2={-offset} stroke={themeStyles.dimensionColor} strokeWidth="1.2" />
        <line x1={-4} y1={-offset + 4} x2={4} y2={-offset - 4} stroke={themeStyles.dimensionColor} strokeWidth="1.8" />
        <line x1={width - 4} y1={-offset + 4} x2={width + 4} y2={-offset - 4} stroke={themeStyles.dimensionColor} strokeWidth="1.8" />
        <text
          x={width / 2}
          y={-offset - 4}
          textAnchor="middle"
          dominantBaseline="baseline"
          fill={themeStyles.dimensionColor}
          fontSize="10"
          fontFamily="monospace"
          fontWeight="800"
        >
          {Math.round(width * 1.5)} cm
        </text>

        <line x1={width + offset} y1={0} x2={width + offset} y2={height} stroke={themeStyles.dimensionColor} strokeWidth="1.2" />
        <line x1={width + offset - 4} y1={4} x2={width + offset + 4} y2={-4} stroke={themeStyles.dimensionColor} strokeWidth="1.8" />
        <line x1={width + offset - 4} y1={height + 4} x2={width + offset + 4} y2={height - 4} stroke={themeStyles.dimensionColor} strokeWidth="1.8" />
        <text
          x={width + offset + 6}
          y={height / 2}
          textAnchor="start"
          dominantBaseline="central"
          fill={themeStyles.dimensionColor}
          fontSize="10"
          fontFamily="monospace"
          fontWeight="800"
        >
          {Math.round(height * 1.5)} cm
        </text>
      </g>
    );
  };

  // Render Resize Handles & Rotation Gizmo Handle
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
        {/* Rotation Stem & Grip at Top */}
        <line x1={width / 2} y1={0} x2={width / 2} y2={-24} stroke="#2563eb" strokeWidth="1.5" strokeDasharray="2 2" />
        <g
          transform={`translate(${width / 2}, -24)`}
          style={{ cursor: 'grab' }}
          title="Povuci za rotiranje pod bilo kojim uglom"
          onMouseDown={(e) => handleRotateStart(e, type, id, worldCenterX, worldCenterY)}
        >
          <circle cx={0} cy={0} r={7} fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
        </g>

        {/* Quick +45 Deg Rotation Button */}
        <g
          transform={`translate(${width / 2 + 16}, -24)`}
          style={{ cursor: 'pointer' }}
          title="Brza rotacija +45°"
          onClick={(e) => {
            e.stopPropagation();
            if (type === 'table') updateTableRotation(id, 45);
            else updateStaticElementRotation(id, 45);
          }}
        >
          <rect x={-3} y={-8} width={28} height={16} rx={3} fill="#000000" stroke="#ffffff" strokeWidth="1" />
          <text x={11} y={3} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800" fontFamily="monospace">
            +45°
          </text>
        </g>

        {/* Angle Badge */}
        <text x={width / 2} y={-32} textAnchor="middle" fill="#2563eb" fontSize="9" fontWeight="800" fontFamily="monospace">
          {rotation}°
        </text>

        {/* SE Corner Handle (Both width & height) */}
        <g
          transform={`translate(${width}, ${height})`}
          style={{ cursor: 'nwse-resize' }}
          title="Promijeni širinu i dužinu"
          onMouseDown={(e) => handleResizeStart(e, type, id, 'se', width, height, rotation, posX, posY)}
        >
          <rect x={-6} y={-6} width={12} height={12} fill="#000000" stroke="#ffffff" strokeWidth="2" rx={2} />
        </g>

        {/* E Handle (Right Edge: Width only) */}
        <g
          transform={`translate(${width}, ${height / 2})`}
          style={{ cursor: 'ew-resize' }}
          title="Promijeni širinu"
          onMouseDown={(e) => handleResizeStart(e, type, id, 'e', width, height, rotation, posX, posY)}
        >
          <rect x={-5} y={-6} width={10} height={12} fill="#000000" stroke="#ffffff" strokeWidth="2" rx={2} />
        </g>

        {/* S Handle (Bottom Edge: Height only) */}
        <g
          transform={`translate(${width / 2}, ${height})`}
          style={{ cursor: 'ns-resize' }}
          title="Promijeni dužinu"
          onMouseDown={(e) => handleResizeStart(e, type, id, 's', width, height, rotation, posX, posY)}
        >
          <rect x={-6} y={-5} width={12} height={10} fill="#000000" stroke="#ffffff" strokeWidth="2" rx={2} />
        </g>
      </g>
    );
  };

  // Render Table Architectural CAD Drawing
  const renderTableShape = (table: CanvasTable, status: TableStatus, isSelected: boolean) => {
    const colorTheme = TABLE_STATUS_COLORS[status];
    const centerX = table.width / 2;
    const centerY = table.height / 2;
    const isBlackWhite = blueprintTheme === 'black-white';

    const tableFill = isBlackWhite ? '#ffffff' : isEditorMode ? themeStyles.tableBg : colorTheme.bg;
    const tableStroke = isBlackWhite ? '#000000' : isSelected ? '#ffffff' : isEditorMode ? themeStyles.tableStroke : colorTheme.border;

    return (
      <g
        key={table.id}
        transform={`translate(${table.x}, ${table.y}) rotate(${table.rotation}, ${centerX}, ${centerY})`}
        style={{
          cursor: isEditorMode ? (activeEditorTool === 'select' ? 'move' : 'crosshair') : 'pointer',
          transition: draggingEntity?.id === table.id || resizingEntity?.id === table.id || rotatingEntity?.id === table.id ? 'none' : 'transform 0.1s ease',
        }}
        onMouseDown={(e) => handleTableMouseDown(e, table)}
      >
        {isEditorMode && isSelected && renderCadDimensions(table.width, table.height)}

        {isSelected && (
          <rect
            x={-8}
            y={-8}
            width={table.width + 16}
            height={table.height + 16}
            rx={table.shape === 'round' ? (table.width + 16) / 2 : 6}
            fill="none"
            stroke={themeStyles.selectionStroke}
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
        )}

        {/* Table Geometry based on shape */}
        {table.shape === 'round' ? (
          <g>
            <circle cx={centerX} cy={centerY} r={table.width / 2} fill={tableFill} stroke={tableStroke} strokeWidth="2.5" />
            <circle cx={centerX} cy={centerY} r={table.width / 2 - 4} fill="none" stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.25)'} strokeWidth="1" />
            <line x1={centerX - 8} y1={centerY} x2={centerX + 8} y2={centerY} stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.35)'} strokeWidth="1" />
            <line x1={centerX} y1={centerY - 8} x2={centerX} y2={centerY + 8} stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.35)'} strokeWidth="1" />
          </g>
        ) : table.shape === 'booth' ? (
          <g>
            <rect x={0} y={0} width={table.width} height={table.height} rx={8} fill={tableFill} stroke={tableStroke} strokeWidth="2.5" />
            <path
              d={`M 10 10 L ${table.width - 10} 10 L ${table.width - 10} ${table.height - 10} L 10 ${table.height - 10} Z`}
              fill="none"
              stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.25)' : 'rgba(56, 189, 248, 0.35)'}
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <rect x={14} y={14} width={table.width - 28} height={table.height - 28} rx={4} fill={isBlackWhite ? '#ffffff' : 'rgba(0, 0, 0, 0.25)'} stroke={tableStroke} strokeWidth="1.5" />
          </g>
        ) : table.shape === 'bar_stool' ? (
          <g>
            <circle cx={centerX} cy={centerY} r={table.width / 2} fill={tableFill} stroke={tableStroke} strokeWidth="2.5" />
            <circle cx={centerX} cy={centerY} r={table.width / 2 - 4} fill="none" stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.25)' : 'rgba(255, 255, 255, 0.25)'} strokeWidth="1" strokeDasharray="3 2" />
            <circle cx={centerX} cy={centerY} r={4} fill={tableStroke} />
          </g>
        ) : (
          <g>
            <rect x={0} y={0} width={table.width} height={table.height} rx={table.shape === 'square' ? 6 : 4} fill={tableFill} stroke={tableStroke} strokeWidth="2.5" />
            <rect x={4} y={4} width={table.width - 8} height={table.height - 8} rx={table.shape === 'square' ? 4 : 2} fill="none" stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.25)'} strokeWidth="1" />
            <line x1={centerX - 6} y1={centerY} x2={centerX + 6} y2={centerY} stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.35)'} strokeWidth="1" />
            <line x1={centerX} y1={centerY - 6} x2={centerX} y2={centerY + 6} stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.35)'} strokeWidth="1" />
          </g>
        )}

        {renderArchitecturalChairs(table)}

        {!isEditorMode && (
          <circle cx={table.width - 10} cy={10} r={5} fill={colorTheme.bg} stroke="#000000" strokeWidth="1.5" />
        )}

        <text
          x={centerX}
          y={centerY - 5}
          textAnchor="middle"
          dominantBaseline="central"
          fill={themeStyles.tableText}
          fontSize={table.width < 80 ? '11' : '13'}
          fontWeight="900"
          fontFamily="monospace"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {table.tableNumber}
        </text>

        <text
          x={centerX}
          y={centerY + 12}
          textAnchor="middle"
          dominantBaseline="central"
          fill={themeStyles.tableSubText}
          fontSize="10"
          fontWeight="700"
          fontFamily="monospace"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {table.capacity}p
        </text>

        {isEditorMode &&
          isSelected &&
          renderResizeAndRotationGizmo(
            'table',
            table.id,
            table.width,
            table.height,
            table.rotation,
            table.x + centerX,
            table.y + centerY,
            table.x,
            table.y
          )}
      </g>
    );
  };

  // Render Architectural Static Element (POS, Bar, Restroom, Door, Window)
  const renderStaticElement = (elem: StaticElement) => {
    const isSelected = selectedElementId === elem.id;
    const isBlackWhite = blueprintTheme === 'black-white';

    const elemBg = isBlackWhite ? '#ffffff' : '#092540';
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
        {isEditorMode && isSelected && renderCadDimensions(elem.width, elem.height)}

        {isSelected && (
          <rect
            x={-6}
            y={-6}
            width={elem.width + 12}
            height={elem.height + 12}
            rx={4}
            fill="none"
            stroke={themeStyles.selectionStroke}
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
        )}

        {/* 1. DOOR ARCHITECTURAL CAD SYMBOL (Vrata sa lukom otvaranja) */}
        {elem.type === 'door' ? (
          <g>
            {/* Opening gap background */}
            <rect x={0} y={0} width={elem.width} height={elem.height} fill="#ffffff" stroke="none" />
            {/* Door Leaf (leaf swinging 90 degrees) */}
            <line x1={0} y1={elem.height / 2} x2={0} y2={elem.height / 2 - elem.width * 0.9} stroke="#000000" strokeWidth="2.5" />
            {/* Door Swing 90-degree dashed clearance arc */}
            <path
              d={`M 0 ${elem.height / 2 - elem.width * 0.9} A ${elem.width * 0.9} ${elem.width * 0.9} 0 0 1 ${elem.width * 0.9} ${elem.height / 2}`}
              fill="none"
              stroke="#000000"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            {/* Wall jamb ticks */}
            <rect x={-3} y={0} width={6} height={elem.height} fill="#000000" />
            <rect x={elem.width - 3} y={0} width={6} height={elem.height} fill="#000000" />
            <text x={elem.width / 2} y={elem.height / 2 + 10} textAnchor="middle" fill="#000000" fontSize="9" fontWeight="800" fontFamily="monospace">
              VRATA
            </text>
          </g>
        ) : elem.type === 'window' ? (
          /* 2. WINDOW ARCHITECTURAL CAD SYMBOL (Prozor sa 3 linije i staklom) */
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} fill="#ffffff" stroke="#000000" strokeWidth="2" />
            {/* 3 parallel window glass lines */}
            <line x1={0} y1={elem.height * 0.3} x2={elem.width} y2={elem.height * 0.3} stroke="#000000" strokeWidth="1.2" />
            <line x1={0} y1={elem.height * 0.5} x2={elem.width} y2={elem.height * 0.5} stroke="#000000" strokeWidth="1.8" />
            <line x1={0} y1={elem.height * 0.7} x2={elem.width} y2={elem.height * 0.7} stroke="#000000" strokeWidth="1.2" />
            {/* Wall jamb side ticks */}
            <rect x={-2} y={-2} width={4} height={elem.height + 4} fill="#000000" />
            <rect x={elem.width - 2} y={-2} width={4} height={elem.height + 4} fill="#000000" />
            <text x={elem.width / 2} y={elem.height / 2 - 8} textAnchor="middle" fill="#000000" fontSize="8" fontWeight="800" fontFamily="monospace">
              PROZOR
            </text>
          </g>
        ) : elem.type === 'pos_counter' ? (
          /* 3. POS Kasa */
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2.5" />
            <rect x={4} y={4} width={elem.width - 8} height={elem.height - 8} fill="none" stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.2)' : 'rgba(56, 189, 248, 0.3)'} strokeWidth="1" />
            <rect x={elem.width / 2 - 18} y={elem.height / 2 - 14} width={36} height={20} rx={3} fill={isBlackWhite ? '#ffffff' : '#0f172a'} stroke={elemStroke} strokeWidth="1.5" />
            <path d={`M ${elem.width / 2 - 8} ${elem.height / 2 + 6} L ${elem.width / 2 + 8} ${elem.height / 2 + 6}`} stroke={elemStroke} strokeWidth="2" />
            <line x1={8} y1={elem.height - 12} x2={elem.width - 8} y2={elem.height - 12} stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.3)' : 'rgba(56, 189, 248, 0.4)'} strokeWidth="1" strokeDasharray="4 2" />
            <text x={elem.width / 2} y={14} textAnchor="middle" fill={textFill} fontSize="9" fontWeight="900" fontFamily="monospace" style={{ userSelect: 'none' }}>
              POS KASA
            </text>
          </g>
        ) : elem.type === 'bar' ? (
          /* 4. Bar */
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2.5" />
            <line x1={8} y1={elem.height - 14} x2={elem.width - 8} y2={elem.height - 14} stroke={elemStroke} strokeWidth="1.8" />
            <rect x={16} y={12} width={38} height={24} rx={3} fill="none" stroke={elemStroke} strokeWidth="1.2" />
            <circle cx={35} cy={24} r={3} fill={elemStroke} />
            <circle cx={elem.width - 36} cy={22} r={5} fill="none" stroke={elemStroke} strokeWidth="1.5" />
            <circle cx={elem.width - 36} cy={22} r={2} fill={elemStroke} />
            {(() => {
              const stoolCount = Math.max(2, Math.floor(elem.width / 45));
              const stools: React.ReactNode[] = [];
              const step = elem.width / (stoolCount + 1);
              for (let i = 1; i <= stoolCount; i++) {
                stools.push(
                  <g key={`stool-${i}`} transform={`translate(${i * step}, ${elem.height + 10})`}>
                    <circle cx={0} cy={0} r={7} fill={elemBg} stroke={elemStroke} strokeWidth="1.5" />
                    <circle cx={0} cy={0} r={4} fill="none" stroke={elemStroke} strokeWidth="1" />
                  </g>
                );
              }
              return stools;
            })()}
            <text x={elem.width / 2} y={elem.height / 2 - 4} textAnchor="middle" fill={textFill} fontSize="12" fontWeight="900" fontFamily="monospace" style={{ userSelect: 'none' }}>
              {elem.label}
            </text>
          </g>
        ) : elem.type === 'restroom' ? (
          /* 5. Toaleti */
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2.5" />
            <line x1={elem.width / 2} y1={4} x2={elem.width / 2} y2={elem.height - 4} stroke={isBlackWhite ? 'rgba(0, 0, 0, 0.3)' : 'rgba(56, 189, 248, 0.4)'} strokeWidth="1.5" />
            <ellipse cx={elem.width * 0.25} cy={elem.height * 0.4} rx={8} ry={10} fill="none" stroke={elemStroke} strokeWidth="1.2" />
            <rect x={elem.width * 0.25 - 9} y={elem.height * 0.15} width={18} height={8} rx={2} fill="none" stroke={elemStroke} strokeWidth="1.2" />
            <rect x={elem.width * 0.7 - 8} y={elem.height * 0.2} width={16} height={14} rx={4} fill="none" stroke={elemStroke} strokeWidth="1.2" />
            <text x={elem.width / 2} y={elem.height - 12} textAnchor="middle" fill={textFill} fontSize="10" fontWeight="800" fontFamily="monospace" style={{ userSelect: 'none' }}>
              {elem.label}
            </text>
          </g>
        ) : (
          <g>
            <rect x={0} y={0} width={elem.width} height={elem.height} rx={6} fill={elemBg} stroke={elemStroke} strokeWidth="2" />
            <text x={elem.width / 2} y={elem.height / 2} textAnchor="middle" dominantBaseline="central" fill={textFill} fontSize="11" fontWeight="800" fontFamily="monospace" style={{ userSelect: 'none' }}>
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

        {isEditorMode &&
          isSelected &&
          renderResizeAndRotationGizmo(
            'element',
            elem.id,
            elem.width,
            elem.height,
            elem.rotation,
            elem.x + centerX,
            elem.y + centerY,
            elem.x,
            elem.y
          )}
      </g>
    );
  };

  // Render Wall
  const renderWall = (w: WallSegment) => {
    const isSelected = selectedWallId === w.id;
    const dx = w.end.x - w.start.x;
    const dy = w.end.y - w.start.y;
    const len = Math.hypot(dx, dy);
    const midX = (w.start.x + w.end.x) / 2;
    const midY = (w.start.y + w.end.y) / 2;
    const thickness = w.thickness || 14;

    const strokeColor = isSelected ? '#2563eb' : w.isPartition ? themeStyles.wallPartitionStroke : themeStyles.wallStroke;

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
              <rect x={-35} y={-11} width={70} height={22} rx={6} fill="#000000" stroke="#ffffff" strokeWidth="1.5" />
              <text x={0} y={1} textAnchor="middle" dominantBaseline="central" fill="#ffffff" fontSize="10" fontFamily="monospace" fontWeight="800">
                {Math.round(len * 1.5)} cm
              </text>
            </g>

            {/* Start Node Drag Handle */}
            <g transform={`translate(${w.start.x}, ${w.start.y})`} style={{ cursor: 'crosshair' }} onMouseDown={(e) => handleWallNodeMouseDown(e, w.id, 'start')}>
              <circle cx={0} cy={0} r={9} fill="#000000" stroke="#ffffff" strokeWidth="2.5" />
              <circle cx={0} cy={0} r={3} fill="#38bdf8" />
            </g>

            {/* End Node Drag Handle */}
            <g transform={`translate(${w.end.x}, ${w.end.y})`} style={{ cursor: 'crosshair' }} onMouseDown={(e) => handleWallNodeMouseDown(e, w.id, 'end')}>
              <circle cx={0} cy={0} r={9} fill="#000000" stroke="#ffffff" strokeWidth="2.5" />
              <circle cx={0} cy={0} r={3} fill="#38bdf8" />
            </g>

            <circle
              cx={w.end.x + (dx > 0 ? 18 : -18)}
              cy={w.end.y}
              r={10}
              fill="#ef4444"
              stroke="#ffffff"
              strokeWidth="2"
              style={{ cursor: 'pointer' }}
              title="Obriši ovaj zid"
              onClick={(e) => {
                e.stopPropagation();
                deleteWall(w.id);
              }}
            />
          </g>
        )}
      </g>
    );
  };

  // Render Text Annotations on Canvas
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
            stroke="#2563eb"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />
        )}
        <text
          x={0}
          y={0}
          fill="#000000"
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
      className="relative w-full h-full overflow-hidden select-none bg-[#181818] text-[#cccccc]"
      onContextMenu={handleContextMenu}
    >
      {/* 1. Top Right: AutoCAD ViewCube & Navigation Bar */}
      <div className="absolute top-3 right-4 z-20 flex flex-col items-end gap-2 pointer-events-auto select-none">
        {/* 3D ViewCube */}
        <div className="relative w-24 h-24 bg-[#252526] border border-[#3e3e42] shadow-xl flex items-center justify-center text-xs font-mono">
          {/* Compass labels */}
          <span className="absolute top-1 text-[10px] text-slate-400 font-bold">N</span>
          <span className="absolute bottom-1 text-[10px] text-slate-400 font-bold">S</span>
          <span className="absolute right-1.5 text-[10px] text-slate-400 font-bold">E</span>
          <span className="absolute left-1.5 text-[10px] text-slate-400 font-bold">W</span>

          {/* Center Cube Face */}
          <button
            type="button"
            onClick={() => {
              setZoomLevel(1);
              setPanOffset({ x: 0, y: 0 });
            }}
            className="w-12 h-12 bg-[#2d2d2d] hover:bg-[#007acc] text-[#cccccc] hover:text-white border border-[#444] rounded flex flex-col items-center justify-center transition shadow"
            title="Top View (Reset Pogled)"
          >
            <span className="text-[11px] font-extrabold tracking-wider">TOP</span>
          </button>
        </div>

        {/* Mini CAD Navigation Bar */}
        <div className="flex items-center bg-[#252526] border border-[#3e3e42] rounded shadow-lg p-0.5 text-slate-300">
          <button
            type="button"
            onClick={() => setZoomLevel(Math.min(4, zoomLevel + 0.15))}
            className="p-1.5 hover:bg-[#333333] hover:text-white rounded"
            title="Zoom In (+)"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel(Math.max(0.15, zoomLevel - 0.15))}
            className="p-1.5 hover:bg-[#333333] hover:text-white rounded"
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
            className="p-1.5 hover:bg-[#333333] hover:text-white rounded"
            title="Zoom Extents / Fit"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsPanning(!isPanning)}
            className={`p-1.5 rounded transition ${isPanning ? 'bg-[#007acc] text-white' : 'hover:bg-[#333333] hover:text-white'}`}
            title="Pan Mode (Srednji klik ili drži Space)"
          >
            <Move className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Bottom Left: AutoCAD UCS Icon (X Red, Y Green) */}
      <div className="absolute bottom-16 left-4 z-20 pointer-events-none select-none flex flex-col items-center">
        <svg width="46" height="46" viewBox="0 0 46 46">
          <rect x="18" y="18" width="6" height="6" fill="#333333" stroke="#666666" strokeWidth="1" />
          {/* X Axis Red */}
          <line x1="24" y1="21" x2="42" y2="21" stroke="#e04040" strokeWidth="2" />
          <polygon points="42,21 38,18 38,24" fill="#e04040" />
          <text x="36" y="16" fill="#e04040" fontSize="10" fontWeight="bold" fontFamily="monospace">X</text>
          {/* Y Axis Green */}
          <line x1="21" y1="18" x2="21" y2="2" stroke="#40c040" strokeWidth="2" />
          <polygon points="21,2 18,6 24,6" fill="#40c040" />
          <text x="10" y="12" fill="#40c040" fontSize="10" fontWeight="bold" fontFamily="monospace">Y</text>
        </svg>
        <span className="text-[9px] font-mono font-bold text-slate-400 mt-0.5">WCS</span>
      </div>

      {/* 3. Main SVG Floor Plan Stage */}
      <svg
        ref={svgRef}
        className={`w-full h-full select-none ${
          isPanning
            ? 'cursor-grabbing'
            : isSpaceDown
            ? 'cursor-grab'
            : isEditorMode
            ? activeEditorTool === 'draw_wall' || cadToolState === 'DRAWING_WALL_ACTIVE'
              ? 'cursor-crosshair'
              : activeEditorTool === 'add_table' || cadToolState === 'PLACING_TABLE'
              ? 'cursor-crosshair'
              : 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDoubleClick={handleDoubleClick}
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

          {/* 1. Architectural Walls */}
          {walls.map((w) => renderWall(w))}

          {/* Continuous Wall drawing preview with 90° Shift/Ortho Snap & Dimension Badge */}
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
                  stroke="#e4e4e7"
                  strokeWidth="14"
                  strokeDasharray="6 4"
                  strokeLinecap="square"
                />
                <circle cx={wallStartPoint.x} cy={wallStartPoint.y} r={7} fill="#181818" stroke="#ffffff" strokeWidth="2" />
                <circle cx={previewEnd.x} cy={previewEnd.y} r={7} fill="#007acc" stroke="#ffffff" strokeWidth="2" />

                {len > 15 && (
                  <g transform={`translate(${midX}, ${midY - 18})`}>
                    <rect x={-50} y={-11} width={100} height={22} rx={4} fill="#252526" stroke="#3e3e42" strokeWidth="1.5" />
                    <text x={0} y={1} textAnchor="middle" dominantBaseline="central" fill="#ffffff" fontSize="10" fontFamily="monospace" fontWeight="800">
                      {Math.round(len * 1.5)} cm{cadToggles?.ortho || isShiftDown ? ' (90°)' : ''}
                    </text>
                  </g>
                )}
              </g>
            );
          })()}

          {/* 2. Static Architectural Elements (Bar, POS, Toilets, Stage, Door, Window) */}
          {staticElements.map((elem) => renderStaticElement(elem))}

          {/* 3. Text Annotations */}
          {annotations.map((ann) => renderAnnotation(ann))}

          {/* 4. Interactive Restaurant Tables */}
          {tables.map((table) => {
            const status = tableStates[table.id]?.status || 'FREE';
            const isSelected = selectedTableId === table.id;
            return renderTableShape(table, status, isSelected);
          })}

          {/* 5. Ghost Table Silhouette attached to cursor during Table Placement */}
          {isEditorMode && (activeEditorTool === 'add_table' || cadToolState === 'PLACING_TABLE') && (
            <g
              transform={`translate(${mouseCanvasPos.x}, ${mouseCanvasPos.y}) rotate(${pendingTableRotation || 0})`}
              style={{ pointerEvents: 'none' }}
            >
              {pendingTableShape === 'round' ? (
                <circle
                  cx={35}
                  cy={35}
                  r={35}
                  fill="rgba(0, 122, 204, 0.25)"
                  stroke="#007acc"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              ) : (
                <rect
                  x={0}
                  y={0}
                  width={70}
                  height={pendingTableShape === 'rectangular' ? 110 : 70}
                  rx={pendingTableShape === 'booth' ? 8 : 4}
                  fill="rgba(0, 122, 204, 0.25)"
                  stroke="#007acc"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              )}
              <text
                x={35}
                y={pendingTableShape === 'rectangular' ? 55 : 35}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#38bdf8"
                fontSize="11"
                fontWeight="bold"
                fontFamily="monospace"
              >
                {pendingTableCapacity || 4}p
              </text>
              <g transform="translate(0, -18)">
                <rect x={-25} y={-4} width={120} height={16} rx={2} fill="#181818" stroke="#3e3e42" strokeWidth="1" />
                <text x={35} y={7} textAnchor="middle" fill="#38bdf8" fontSize="9" fontFamily="monospace">
                  Klik za postavljanje | [Esc]
                </text>
              </g>
            </g>
          )}

          {/* 6. OSNAP Green Glyphs (Endpoint square / Midpoint triangle) */}
          {osnapCandidate && (
            <g transform={`translate(${osnapCandidate.point.x}, ${osnapCandidate.point.y})`} style={{ pointerEvents: 'none' }}>
              {osnapCandidate.type === 'endpoint' ? (
                <rect x={-5} y={-5} width={10} height={10} fill="none" stroke="#10b981" strokeWidth="2" />
              ) : (
                <polygon points="0,-6 6,5 -6,5" fill="none" stroke="#10b981" strokeWidth="2" />
              )}
              <g transform="translate(10, -8)">
                <rect x={0} y={-2} width={58} height={16} rx={2} fill="#181818" stroke="#10b981" strokeWidth="1" />
                <text x={29} y={9} textAnchor="middle" fill="#10b981" fontSize="9" fontWeight="bold" fontFamily="monospace">
                  {osnapCandidate.type === 'endpoint' ? 'Endpoint' : 'Midpoint'}
                </text>
              </g>
            </g>
          )}
        </g>
      </svg>

      {/* 4. Docked / Floating AutoCAD Command Window (Bottom Center) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-2xl pointer-events-auto">
        <CadCommandLine />
      </div>

      {/* 5. Right-click CAD Context Menu */}
      {contextMenu && (
        <CadContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onCloseLoop={handleCloseLoop}
          onFinishPolyline={() => {
            setWallStartPoint(null);
            setFirstWallPoint(null);
            setCadToolState('IDLE_SELECT');
            setActiveEditorTool('select');
            setContextMenu(null);
          }}
        />
      )}
    </div>
  );
};

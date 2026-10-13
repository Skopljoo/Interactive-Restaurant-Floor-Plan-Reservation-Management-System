'use client';

import React, { useRef, useState, useMemo } from 'react';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import { CanvasTable, TableStatus, WallSegment, StaticElement } from '../../types/floorplan';
import { LayoutEngine } from '../../lib/canvas/layout-engine';
import { Trash2, RotateCw, Move } from 'lucide-react';

interface InteractiveFloorCanvasProps {
  onTableClick?: (table: CanvasTable) => void;
  readOnly?: boolean;
}

export const InteractiveFloorCanvas: React.FC<InteractiveFloorCanvasProps> = ({
  onTableClick,
  readOnly = false,
}) => {
  const {
    activeLayout,
    tables,
    tableStates,
    selectedTableId,
    setSelectedTable,
    selectedWallId,
    setSelectedWall,
    selectedElementId,
    setSelectedElement,
    zoomLevel,
    setZoomLevel,
    panOffset,
    setPanOffset,
    activeFilterStatus,
    isEditorMode,
    activeEditorTool,
    addNewTable,
    updateTablePosition,
    deleteTable,
    addNewWall,
    deleteWall,
    updateStaticElementPosition,
    deleteStaticElement,
  } = useFloorPlanStore();

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Pan state
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Dragging Table or Static Element state
  const [draggingEntity, setDraggingEntity] = useState<{
    type: 'table' | 'element';
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Wall Drawing state
  const [wallStartPoint, setWallStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [mouseCanvasPos, setMouseCanvasPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const canvasWidth = activeLayout?.canvasData?.canvasWidth || 1600;
  const canvasHeight = activeLayout?.canvasData?.canvasHeight || 1000;
  const walls: WallSegment[] = activeLayout?.canvasData?.walls || [];
  const staticElements: StaticElement[] = activeLayout?.canvasData?.staticElements || [];

  // Filter tables if active
  const filteredTables = useMemo(() => {
    if (activeFilterStatus === 'ALL') return tables;
    return tables.filter((t) => {
      const state = tableStates[t.id]?.status || 'FREE';
      return state === activeFilterStatus;
    });
  }, [tables, tableStates, activeFilterStatus]);

  // Convert mouse screen coordinates to SVG Canvas coordinate space
  const getCanvasCoordinates = (e: React.MouseEvent): { x: number; y: number } => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const rawX = (e.clientX - rect.left - panOffset.x) / zoomLevel;
    const rawY = (e.clientY - rect.top - panOffset.y) / zoomLevel;
    return {
      x: LayoutEngine.snap(rawX, 20),
      y: LayoutEngine.snap(rawY, 20),
    };
  };

  // Mouse Down handler
  const handleMouseDown = (e: React.MouseEvent) => {
    const coords = getCanvasCoordinates(e);

    // 1. Tool: Add Table on click anywhere on canvas
    if (isEditorMode && activeEditorTool === 'add_table') {
      addNewTable(coords.x, coords.y);
      return;
    }

    // 2. Tool: Wall Drawing (First click = start point, second click = end point)
    if (isEditorMode && activeEditorTool === 'draw_wall') {
      if (!wallStartPoint) {
        setWallStartPoint(coords);
      } else {
        // Complete the wall
        addNewWall(wallStartPoint, coords);
        setWallStartPoint(null);
      }
      return;
    }

    // 3. Pan Background
    const targetTag = (e.target as HTMLElement).tagName;
    const targetId = (e.target as HTMLElement).id;
    if (targetTag === 'svg' || targetId === 'canvas-bg' || targetId === 'gridPattern') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      // Deselect all
      setSelectedTable(null);
      setSelectedWall(null);
      setSelectedElement(null);
    }
  };

  // Mouse Move handler
  const handleMouseMove = (e: React.MouseEvent) => {
    const coords = getCanvasCoordinates(e);
    setMouseCanvasPos(coords);

    // Pan canvas
    if (isPanning) {
      setPanOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    // Drag table
    if (draggingEntity && isEditorMode) {
      const newX = LayoutEngine.snap(coords.x - draggingEntity.offsetX, 20);
      const newY = LayoutEngine.snap(coords.y - draggingEntity.offsetY, 20);

      if (draggingEntity.type === 'table') {
        updateTablePosition(draggingEntity.id, newX, newY);
      } else if (draggingEntity.type === 'element') {
        updateStaticElementPosition(draggingEntity.id, newX, newY);
      }
    }
  };

  // Mouse Up handler
  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggingEntity(null);
  };

  // Start dragging a table in editor mode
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

  // Render Table
  const renderTableShape = (table: CanvasTable, status: TableStatus, isSelected: boolean) => {
    const colorTheme = TABLE_STATUS_COLORS[status];
    const centerX = table.width / 2;
    const centerY = table.height / 2;

    return (
      <g
        key={table.id}
        transform={`translate(${table.x}, ${table.y}) rotate(${table.rotation}, ${centerX}, ${centerY})`}
        style={{
          cursor: isEditorMode ? (activeEditorTool === 'select' ? 'move' : 'crosshair') : 'pointer',
          transition: draggingEntity?.id === table.id ? 'none' : 'transform 0.1s ease',
        }}
        onMouseDown={(e) => handleTableMouseDown(e, table)}
      >
        {/* Selection highlight border */}
        {isSelected && (
          <rect
            x={-6}
            y={-6}
            width={table.width + 12}
            height={table.height + 12}
            rx={table.shape === 'round' ? (table.width + 12) / 2 : 14}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3"
            strokeDasharray="6 4"
            className="animate-pulse"
          />
        )}

        {/* Table Geometry */}
        {table.shape === 'round' ? (
          <circle
            cx={centerX}
            cy={centerY}
            r={table.width / 2}
            fill={colorTheme.bg}
            stroke={isSelected ? '#ffffff' : colorTheme.border}
            strokeWidth={isSelected ? 3 : 2}
            filter={`drop-shadow(0px 4px 10px ${colorTheme.glow})`}
          />
        ) : table.shape === 'booth' ? (
          <g>
            <path
              d={`M 0 0 Q ${centerX} -8 ${table.width} 0 L ${table.width} ${table.height} Q ${centerX} ${table.height + 8} 0 ${table.height} Z`}
              fill={colorTheme.bg}
              stroke={colorTheme.border}
              strokeWidth="2.5"
            />
            <rect
              x={6}
              y={6}
              width={table.width - 12}
              height={table.height - 12}
              rx={6}
              fill="rgba(0, 0, 0, 0.2)"
            />
          </g>
        ) : (
          <rect
            x={0}
            y={0}
            width={table.width}
            height={table.height}
            rx={table.shape === 'square' ? 12 : 8}
            fill={colorTheme.bg}
            stroke={isSelected ? '#ffffff' : colorTheme.border}
            strokeWidth={isSelected ? 3 : 2}
            filter={`drop-shadow(0px 4px 10px ${colorTheme.glow})`}
          />
        )}

        {/* Chairs */}
        {renderChairs(table)}

        {/* Table Number */}
        <text
          x={centerX}
          y={centerY - 4}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#ffffff"
          fontSize="14"
          fontWeight="700"
          fontFamily="system-ui, -apple-system, sans-serif"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {table.tableNumber}
        </text>

        <text
          x={centerX}
          y={centerY + 14}
          textAnchor="middle"
          dominantBaseline="central"
          fill="rgba(255, 255, 255, 0.85)"
          fontSize="11"
          fontWeight="500"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {table.capacity} os.
        </text>

        {/* Editor mode quick indicator */}
        {isEditorMode && isSelected && (
          <circle
            cx={table.width}
            cy={0}
            r={8}
            fill="#3b82f6"
            stroke="#ffffff"
            strokeWidth="2"
          />
        )}
      </g>
    );
  };

  const renderChairs = (table: CanvasTable) => {
    const chairs: React.ReactNode[] = [];
    const count = table.capacity;
    const pad = 10;

    if (table.shape === 'round') {
      const radius = table.width / 2 + pad;
      const centerX = table.width / 2;
      const centerY = table.height / 2;
      for (let i = 0; i < count; i++) {
        const angle = (i * 2 * Math.PI) / count;
        const cx = centerX + radius * Math.cos(angle);
        const cy = centerY + radius * Math.sin(angle);
        chairs.push(
          <circle key={`ch-${i}`} cx={cx} cy={cy} r={5} fill="#64748b" stroke="#334155" strokeWidth="1" />
        );
      }
    } else {
      const half = Math.ceil(count / 2);
      const stepX = table.width / (half + 1);
      for (let i = 1; i <= half; i++) {
        chairs.push(
          <rect key={`cht-${i}`} x={i * stepX - 6} y={-pad} width={12} height={6} rx={2} fill="#64748b" />
        );
        if (half + i <= count) {
          chairs.push(
            <rect key={`chb-${i}`} x={i * stepX - 6} y={table.height + 4} width={12} height={6} rx={2} fill="#64748b" />
          );
        }
      }
    }
    return <g style={{ pointerEvents: 'none' }}>{chairs}</g>;
  };

  return (
    <div className="relative w-full h-full min-h-[620px] bg-slate-950 overflow-hidden select-none border border-slate-800 rounded-2xl">
      {/* Top Banner Status Info */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700 shadow-xl text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          {activeLayout?.name || 'Tlocrt Restorana'}
        </span>
        {isEditorMode && (
          <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-bold ml-1">
            Režim Uređivanja
          </span>
        )}
        <div className="h-4 w-px bg-slate-700 mx-1" />
        <button
          type="button"
          onClick={() => setZoomLevel(zoomLevel + 0.15)}
          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-sm font-bold transition"
        >
          +
        </button>
        <span className="text-xs text-slate-300 font-mono w-12 text-center">
          {Math.round(zoomLevel * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoomLevel(zoomLevel - 0.15)}
          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-sm font-bold transition"
        >
          -
        </button>
        <button
          type="button"
          onClick={() => {
            setZoomLevel(1);
            setPanOffset({ x: 0, y: 0 });
          }}
          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs transition text-slate-300"
        >
          Reset
        </button>
      </div>

      {/* Editor Guide Tooltip */}
      {isEditorMode && (
        <div className="absolute bottom-4 left-4 z-20 bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700 text-xs text-slate-300 shadow-xl flex items-center gap-2">
          <Move className="w-4 h-4 text-blue-400" />
          {activeEditorTool === 'select' && <span>Prevucite sto mišem da ga premjestite bilo gdje.</span>}
          {activeEditorTool === 'add_table' && <span>Kliknite bilo gdje na mapi da postavite novi sto.</span>}
          {activeEditorTool === 'draw_wall' && (
            <span>
              {wallStartPoint
                ? 'Kliknite drugu tačku da završite zid.'
                : 'Kliknite početnu tačku za crtanje zida.'}
            </span>
          )}
        </div>
      )}

      {/* Main SVG Floor Plan Stage */}
      <svg
        ref={svgRef}
        className={`w-full h-full ${
          isEditorMode
            ? activeEditorTool === 'draw_wall'
              ? 'cursor-crosshair'
              : activeEditorTool === 'add_table'
              ? 'cursor-copy'
              : 'cursor-default'
            : 'cursor-grab active:cursor-grabbing'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <defs>
          <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" />
          </pattern>
        </defs>

        <g transform={`translate(${panOffset.x}, ${panOffset.y}) scale(${zoomLevel})`}>
          {/* Canvas Background */}
          <rect id="canvas-bg" x={0} y={0} width={canvasWidth} height={canvasHeight} fill="url(#gridPattern)" />

          {/* 1. Architectural Walls */}
          {walls.map((w) => {
            const isSelected = selectedWallId === w.id;
            return (
              <g key={w.id} onClick={(e) => {
                if (isEditorMode) {
                  e.stopPropagation();
                  setSelectedWall(w.id);
                }
              }}>
                <line
                  x1={w.start.x}
                  y1={w.start.y}
                  x2={w.end.x}
                  y2={w.end.y}
                  stroke={isSelected ? '#38bdf8' : w.isPartition ? '#64748b' : '#cbd5e1'}
                  strokeWidth={w.thickness || 12}
                  strokeLinecap="round"
                  style={{ cursor: isEditorMode ? 'pointer' : 'default' }}
                />
                {/* Delete button on selected wall in editor mode */}
                {isEditorMode && isSelected && (
                  <circle
                    cx={(w.start.x + w.end.x) / 2}
                    cy={(w.start.y + w.end.y) / 2}
                    r={12}
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth="2"
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteWall(w.id);
                    }}
                  />
                )}
              </g>
            );
          })}

          {/* Wall drawing preview line */}
          {isEditorMode && wallStartPoint && (
            <line
              x1={wallStartPoint.x}
              y1={wallStartPoint.y}
              x2={mouseCanvasPos.x}
              y2={mouseCanvasPos.y}
              stroke="#38bdf8"
              strokeWidth="12"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          )}

          {/* 2. Static Architectural Elements (Bar, POS, Toilets) */}
          {staticElements.map((elem) => {
            const isSelected = selectedElementId === elem.id;
            return (
              <g
                key={elem.id}
                transform={`translate(${elem.x}, ${elem.y}) rotate(${elem.rotation})`}
                onMouseDown={(e) => handleElementMouseDown(e, elem)}
                style={{ cursor: isEditorMode ? 'move' : 'default' }}
              >
                <rect
                  x={0}
                  y={0}
                  width={elem.width}
                  height={elem.height}
                  rx={8}
                  fill="#1e293b"
                  stroke={isSelected ? '#38bdf8' : '#475569'}
                  strokeWidth={isSelected ? 3 : 2}
                />
                <text
                  x={elem.width / 2}
                  y={elem.height / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#94a3b8"
                  fontSize="12"
                  fontWeight="600"
                  style={{ userSelect: 'none' }}
                >
                  {elem.label}
                </text>
                {/* Delete static element in editor */}
                {isEditorMode && isSelected && (
                  <circle
                    cx={elem.width - 6}
                    cy={6}
                    r={9}
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteStaticElement(elem.id);
                    }}
                  />
                )}
              </g>
            );
          })}

          {/* 3. Interactive Restaurant Tables */}
          {tables.map((table) => {
            const status = tableStates[table.id]?.status || 'FREE';
            const isSelected = selectedTableId === table.id;
            return renderTableShape(table, status, isSelected);
          })}
        </g>
      </svg>
    </div>
  );
};

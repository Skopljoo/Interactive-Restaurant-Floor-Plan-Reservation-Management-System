/**
 * Zustand Real-Time State Store for Floor Plan & Table Management
 * Supports full Floor Builder Canvas Editor (Owner mode) & Live Real-time Status Sync (Staff mode)
 */

import { create } from 'zustand';
import {
  CanvasTable,
  TableStatus,
  TableLiveState,
  LayoutPreset,
  Floor,
  WallSegment,
  StaticElement,
  TableShape,
} from '../types/floorplan';
import { MOCK_LAYOUT_STANDARD, MOCK_TABLES, MOCK_TABLE_STATES } from '../data/mock-floorplan';

// Color Palette for Table States
export const TABLE_STATUS_COLORS: Record<TableStatus, {
  bg: string;
  border: string;
  text: string;
  glow: string;
  badge: string;
  label: string;
}> = {
  FREE: {
    bg: '#10b981', // Emerald 500
    border: '#059669',
    text: '#ffffff',
    glow: 'rgba(16, 185, 129, 0.4)',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    label: 'Slobodno (FREE)',
  },
  RESERVED: {
    bg: '#f59e0b', // Amber 500
    border: '#d97706',
    text: '#ffffff',
    glow: 'rgba(245, 158, 11, 0.4)',
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    label: 'Rezervisano (RESERVED)',
  },
  OCCUPIED: {
    bg: '#ef4444', // Red 500
    border: '#dc2626',
    text: '#ffffff',
    glow: 'rgba(239, 68, 68, 0.4)',
    badge: 'bg-red-500/15 text-red-400 border-red-500/30',
    label: 'Zauzeto (OCCUPIED)',
  },
  BILL_PENDING: {
    bg: '#06b6d4', // Cyan 500
    border: '#0891b2',
    text: '#ffffff',
    glow: 'rgba(6, 182, 212, 0.4)',
    badge: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    label: 'Račun Izdat (BILL PENDING)',
  },
  PAID: {
    bg: '#8b5cf6', // Violet 500
    border: '#7c3aed',
    text: '#ffffff',
    glow: 'rgba(139, 92, 246, 0.4)',
    badge: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
    label: 'Plaćeno / Čišćenje (PAID)',
  },
};

export type EditorTool = 'select' | 'add_table' | 'draw_wall' | 'add_element';

interface FloorPlanState {
  restaurantId: string | null;
  activeFloor: Floor | null;
  activeLayout: LayoutPreset | null;
  tables: CanvasTable[];
  tableStates: Record<string, TableLiveState>;
  selectedTableId: string | null;
  selectedWallId: string | null;
  selectedElementId: string | null;
  zoomLevel: number;
  panOffset: { x: number; y: number };
  isEditorMode: boolean; // false = Live Monitor (Staff), true = Floor Builder (Owner)
  activeEditorTool: EditorTool;
  activeFilterStatus: TableStatus | 'ALL';

  // Template to spawn when user clicks on canvas in 'add_table' mode
  pendingTableShape: TableShape;
  pendingTableCapacity: number;

  // Actions
  initializeFloor: (
    restaurantId: string,
    floor: Floor,
    layout: LayoutPreset,
    tables: CanvasTable[],
    initialStates: TableLiveState[]
  ) => void;
  setSelectedTable: (tableId: string | null) => void;
  setSelectedWall: (wallId: string | null) => void;
  setSelectedElement: (elementId: string | null) => void;
  setZoomLevel: (zoom: number) => void;
  setPanOffset: (offset: { x: number; y: number }) => void;
  setEditorMode: (enabled: boolean) => void;
  setActiveEditorTool: (tool: EditorTool) => void;
  setStatusFilter: (status: TableStatus | 'ALL') => void;
  setPendingTableTemplate: (shape: TableShape, capacity: number) => void;

  // Real-Time Table State Sync
  onRemoteStateReceived: (updatedState: TableLiveState) => void;
  updateTableStatusOptimistic: (
    tableId: string,
    newStatus: TableStatus,
    metadata?: Partial<TableLiveState>,
    syncCallback?: (state: TableLiveState) => Promise<void>
  ) => Promise<void>;

  // Owner Floor Builder Operations (Add, Move, Rotate, Resize, Delete)
  addNewTable: (x: number, y: number, customShape?: TableShape, customCapacity?: number) => string;
  updateTablePosition: (tableId: string, x: number, y: number) => void;
  updateTableRotation: (tableId: string, deltaAngle: number) => void;
  updateTableDetails: (tableId: string, updates: Partial<CanvasTable>) => void;
  deleteTable: (tableId: string) => void;

  // Wall Operations (Draw, Delete)
  addNewWall: (start: { x: number; y: number }, end: { x: number; y: number }) => void;
  deleteWall: (wallId: string) => void;

  // Static Elements (Bar, POS, Restrooms, Stairs)
  addNewStaticElement: (type: any, label: string, x?: number, y?: number) => void;
  updateStaticElementPosition: (elementId: string, x: number, y: number) => void;
  deleteStaticElement: (elementId: string) => void;

  // Layout Management
  clearEntireCanvas: () => void;
  resetToDefaultLayout: () => void;
}

export const useFloorPlanStore = create<FloorPlanState>((set, get) => ({
  restaurantId: null,
  activeFloor: null,
  activeLayout: null,
  tables: [],
  tableStates: {},
  selectedTableId: null,
  selectedWallId: null,
  selectedElementId: null,
  zoomLevel: 1,
  panOffset: { x: 0, y: 0 },
  isEditorMode: false,
  activeEditorTool: 'select',
  activeFilterStatus: 'ALL',
  pendingTableShape: 'rect',
  pendingTableCapacity: 4,

  initializeFloor: (restaurantId, floor, layout, tables, initialStates) => {
    // Check localStorage for saved custom owner layout
    const savedCustomKey = `restolayout_saved_${floor.id}`;
    let loadedTables = tables;
    let loadedLayout = layout;

    if (typeof window !== 'undefined') {
      try {
        const savedRaw = localStorage.getItem(savedCustomKey);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw);
          if (parsed.tables && parsed.layout) {
            loadedTables = parsed.tables;
            loadedLayout = parsed.layout;
          }
        }
      } catch (e) {
        console.warn('Could not restore layout from localStorage', e);
      }
    }

    const stateMap: Record<string, TableLiveState> = {};
    initialStates.forEach((st) => {
      stateMap[st.tableId] = st;
    });

    loadedTables.forEach((t) => {
      if (!stateMap[t.id]) {
        stateMap[t.id] = {
          tableId: t.id,
          restaurantId,
          status: 'FREE',
          guestCount: 0,
          lastStatusChange: new Date().toISOString(),
        };
      }
    });

    set({
      restaurantId,
      activeFloor: floor,
      activeLayout: loadedLayout,
      tables: loadedTables,
      tableStates: stateMap,
      selectedTableId: null,
    });
  },

  setSelectedTable: (tableId) => set({ selectedTableId: tableId, selectedWallId: null, selectedElementId: null }),
  setSelectedWall: (wallId) => set({ selectedWallId: wallId, selectedTableId: null, selectedElementId: null }),
  setSelectedElement: (elementId) => set({ selectedElementId: elementId, selectedTableId: null, selectedWallId: null }),
  setZoomLevel: (zoomLevel) => set({ zoomLevel: Math.max(0.3, Math.min(2.5, zoomLevel)) }),
  setPanOffset: (panOffset) => set({ panOffset }),
  setEditorMode: (isEditorMode) => set({ isEditorMode, activeEditorTool: 'select' }),
  setActiveEditorTool: (activeEditorTool) => set({ activeEditorTool }),
  setStatusFilter: (activeFilterStatus) => set({ activeFilterStatus }),
  setPendingTableTemplate: (shape, capacity) => set({ pendingTableShape: shape, pendingTableCapacity: capacity }),

  onRemoteStateReceived: (incoming) => {
    set((state) => ({
      tableStates: {
        ...state.tableStates,
        [incoming.tableId]: incoming,
      },
    }));
  },

  updateTableStatusOptimistic: async (tableId, newStatus, metadata = {}, syncCallback) => {
    const currentStates = get().tableStates;
    const previousState = currentStates[tableId];

    const optimisticRecord: TableLiveState = {
      ...(previousState || {
        tableId,
        restaurantId: get().restaurantId || '',
        guestCount: 0,
        lastStatusChange: new Date().toISOString(),
      }),
      status: newStatus,
      ...metadata,
      lastStatusChange: new Date().toISOString(),
    };

    set((state) => ({
      tableStates: {
        ...state.tableStates,
        [tableId]: optimisticRecord,
      },
    }));

    if (syncCallback) {
      try {
        await syncCallback(optimisticRecord);
      } catch (err) {
        console.error('Failed to sync table status to backend, rolling back state', err);
        if (previousState) {
          set((state) => ({
            tableStates: {
              ...state.tableStates,
              [tableId]: previousState,
            },
          }));
        }
        throw err;
      }
    }
  },

  // Owner: Add new Table wherever clicked
  addNewTable: (x, y, customShape, customCapacity) => {
    const state = get();
    const shape = customShape || state.pendingTableShape;
    const capacity = customCapacity || state.pendingTableCapacity;

    const newId = `tbl-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const nextTableIndex = state.tables.length + 1;
    const tableNumber = `T-${nextTableIndex < 10 ? '0' + nextTableIndex : nextTableIndex}`;

    // Dimensions based on shape
    let width = 80;
    let height = 80;
    if (shape === 'round') {
      width = capacity >= 6 ? 120 : 90;
      height = width;
    } else if (shape === 'rect') {
      width = capacity >= 6 ? 130 : 100;
      height = 80;
    } else if (shape === 'booth') {
      width = 120;
      height = 80;
    } else {
      width = 75;
      height = 75;
    }

    const newTable: CanvasTable = {
      id: newId,
      tableNumber,
      capacity,
      shape,
      x: Math.round(x / 20) * 20,
      y: Math.round(y / 20) * 20,
      width,
      height,
      rotation: 0,
    };

    const newLiveState: TableLiveState = {
      tableId: newId,
      restaurantId: state.restaurantId || '',
      status: 'FREE',
      guestCount: 0,
      lastStatusChange: new Date().toISOString(),
    };

    const updatedTables = [...state.tables, newTable];
    set({
      tables: updatedTables,
      tableStates: {
        ...state.tableStates,
        [newId]: newLiveState,
      },
      selectedTableId: newId,
    });

    // Auto-save to localStorage
    if (typeof window !== 'undefined' && state.activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${state.activeFloor.id}`,
        JSON.stringify({ tables: updatedTables, layout: state.activeLayout })
      );
    }

    return newId;
  },

  updateTablePosition: (tableId, x, y) => {
    const updatedTables = get().tables.map((t) =>
      t.id === tableId ? { ...t, x: Math.round(x / 20) * 20, y: Math.round(y / 20) * 20 } : t
    );
    set({ tables: updatedTables });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: updatedTables, layout: get().activeLayout })
      );
    }
  },

  updateTableRotation: (tableId, deltaAngle) => {
    const updatedTables = get().tables.map((t) => {
      if (t.id === tableId) {
        const nextRotation = (t.rotation + deltaAngle) % 360;
        return { ...t, rotation: nextRotation < 0 ? nextRotation + 360 : nextRotation };
      }
      return t;
    });
    set({ tables: updatedTables });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: updatedTables, layout: get().activeLayout })
      );
    }
  },

  updateTableDetails: (tableId, updates) => {
    const updatedTables = get().tables.map((t) => (t.id === tableId ? { ...t, ...updates } : t));
    set({ tables: updatedTables });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: updatedTables, layout: get().activeLayout })
      );
    }
  },

  deleteTable: (tableId) => {
    const updatedTables = get().tables.filter((t) => t.id !== tableId);
    const updatedStates = { ...get().tableStates };
    delete updatedStates[tableId];

    set({
      tables: updatedTables,
      tableStates: updatedStates,
      selectedTableId: null,
    });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: updatedTables, layout: get().activeLayout })
      );
    }
  },

  // Owner: Add new Wall
  addNewWall: (start, end) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const newWallId = `wall-${Date.now().toString(36)}`;
    const newWall: WallSegment = {
      id: newWallId,
      start: { x: Math.round(start.x / 20) * 20, y: Math.round(start.y / 20) * 20 },
      end: { x: Math.round(end.x / 20) * 20, y: Math.round(end.y / 20) * 20 },
      thickness: 12,
      isPartition: false,
    };

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        walls: [...currentLayout.canvasData.walls, newWall],
      },
    };

    set({ activeLayout: updatedLayout, selectedWallId: newWallId });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: get().tables, layout: updatedLayout })
      );
    }
  },

  deleteWall: (wallId) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        walls: currentLayout.canvasData.walls.filter((w) => w.id !== wallId),
      },
    };

    set({ activeLayout: updatedLayout, selectedWallId: null });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: get().tables, layout: updatedLayout })
      );
    }
  },

  // Static Elements
  addNewStaticElement: (type, label, x = 200, y = 200) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const newElemId = `elem-${Date.now().toString(36)}`;
    let width = 120;
    let height = 80;
    if (type === 'bar') {
      width = 280;
      height = 90;
    } else if (type === 'pos_counter') {
      width = 80;
      height = 80;
    } else if (type === 'restroom') {
      width = 130;
      height = 110;
    }

    const newElement: StaticElement = {
      id: newElemId,
      type,
      x: Math.round(x / 20) * 20,
      y: Math.round(y / 20) * 20,
      width,
      height,
      rotation: 0,
      label,
    };

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        staticElements: [...currentLayout.canvasData.staticElements, newElement],
      },
    };

    set({ activeLayout: updatedLayout, selectedElementId: newElemId });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: get().tables, layout: updatedLayout })
      );
    }
  },

  updateStaticElementPosition: (elementId, x, y) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        staticElements: currentLayout.canvasData.staticElements.map((elem) =>
          elem.id === elementId
            ? { ...elem, x: Math.round(x / 20) * 20, y: Math.round(y / 20) * 20 }
            : elem
        ),
      },
    };

    set({ activeLayout: updatedLayout });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: get().tables, layout: updatedLayout })
      );
    }
  },

  deleteStaticElement: (elementId) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        staticElements: currentLayout.canvasData.staticElements.filter((e) => e.id !== elementId),
      },
    };

    set({ activeLayout: updatedLayout, selectedElementId: null });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: get().tables, layout: updatedLayout })
      );
    }
  },

  // Owner: Clear Entire Canvas to draw from scratch
  clearEntireCanvas: () => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const clearedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        walls: [
          // Keep only boundary perimeter walls
          { id: 'w-top', start: { x: 40, y: 40 }, end: { x: 1360, y: 40 }, thickness: 12 },
          { id: 'w-right', start: { x: 1360, y: 40 }, end: { x: 1360, y: 810 }, thickness: 12 },
          { id: 'w-bottom', start: { x: 1360, y: 810 }, end: { x: 40, y: 810 }, thickness: 12 },
          { id: 'w-left', start: { x: 40, y: 810 }, end: { x: 40, y: 40 }, thickness: 12 },
        ],
        doors: [],
        staticElements: [],
      },
    };

    set({
      tables: [],
      tableStates: {},
      activeLayout: clearedLayout,
      selectedTableId: null,
      selectedWallId: null,
      selectedElementId: null,
    });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: [], layout: clearedLayout })
      );
    }
  },

  // Reset to default demo template
  resetToDefaultLayout: () => {
    const state = get();
    if (typeof window !== 'undefined' && state.activeFloor) {
      localStorage.removeItem(`restolayout_saved_${state.activeFloor.id}`);
    }

    state.initializeFloor(
      state.restaurantId || 'rest-001',
      state.activeFloor || (MOCK_LAYOUT_STANDARD as any),
      MOCK_LAYOUT_STANDARD,
      MOCK_TABLES,
      MOCK_TABLE_STATES
    );
  },
}));

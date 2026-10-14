/**
 * Zustand Real-Time State Store for Floor Plan & Table Management
 * Supports full Floor Builder Canvas Editor (Owner mode) & Live Real-time Status Sync (Staff mode)
 * Includes Venue Onboarding, Black & White Architectural Draft Theme, Wall & Table Editing,
 * Text Annotations, Snapping Windows/Doors, Fullscreen CAD Mode, and Live Activity Stream.
 */

import { create } from 'zustand';
import {
  CanvasTable,
  TableStatus,
  TableLiveState,
  LayoutPreset,
  Floor,
  WallSegment,
  Point2D,
  StaticElement,
  StaticElementType,
  TableShape,
  TextAnnotation,
  LiveActivityEvent,
  CadToolState,
  CadLayer,
  CommandLogEntry,
  CadViewportToggles,
  CadHistorySnapshot,
} from '../types/floorplan';
import { TableOrder } from '../types/menu';
import { MOCK_LAYOUT_STANDARD, MOCK_TABLES, MOCK_TABLE_STATES, MOCK_RESTAURANT } from '../data/mock-floorplan';

// AutoCAD Layers Default Configuration
export const DEFAULT_CAD_LAYERS: CadLayer[] = [
  { id: 'walls', name: '0 - Zidovi & Pregrade', color: '#ffffff', locked: false, visible: true },
  { id: 'tables', name: 'Stolovi & Stolice', color: '#38bdf8', locked: false, visible: true },
  { id: 'vip', name: 'VIP & Lounge Zona', color: '#f59e0b', locked: false, visible: true },
  { id: 'installations', name: 'Instalacije (POS & Bar)', color: '#a855f7', locked: false, visible: true },
  { id: 'service', name: 'Servisni Prolazi', color: '#10b981', locked: false, visible: true },
];

export const DEFAULT_CAD_TOGGLES: CadViewportToggles = {
  grid: true,
  snap: true,
  ortho: false,
  osnap: true,
  polar: false,
  dynamicInput: true,
};

export const DEFAULT_COMMAND_LOGS: CommandLogEntry[] = [
  { id: 'cmd-1', text: 'AutoCAD Restaurant Architect v2026 initialized.', type: 'info' },
  { id: 'cmd-2', text: 'Drawing "Glavna Sala*" loaded. Workspace: Restaurant Layout.', type: 'info' },
  { id: 'cmd-3', text: 'Command: Type a command or select a tool from Ribbon.', type: 'prompt' },
];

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

export type EditorTool = 'select' | 'add_table' | 'draw_wall' | 'add_element' | 'add_text';
export type BlueprintTheme = 'black-white' | 'blueprint' | 'cad-dark';
export type SidebarTab = 'tables' | 'inspector' | 'add' | 'live_feed';

interface FloorPlanState {
  restaurantId: string | null;
  venueName: string;
  venueType: string;
  currency: string;
  activeFloor: Floor | null;
  activeLayout: LayoutPreset | null;
  tables: CanvasTable[];
  tableStates: Record<string, TableLiveState>;
  activeOrders: Record<string, TableOrder[]>;
  annotations: TextAnnotation[];
  activityEvents: LiveActivityEvent[];
  selectedTableId: string | null;
  selectedWallId: string | null;
  selectedElementId: string | null;
  selectedAnnotationId: string | null;
  zoomLevel: number;
  panOffset: { x: number; y: number };
  isEditorMode: boolean; // false = Live Monitor (Staff), true = Floor Builder (Owner)
  isFullscreenCAD: boolean; // Fullscreen CAD AutoCAD-like viewport
  activeEditorTool: EditorTool;
  activeFilterStatus: TableStatus | 'ALL';
  blueprintTheme: BlueprintTheme;
  isOnboardingOpen: boolean;
  sidebarActiveTab: SidebarTab;
  clipboardTable: CanvasTable | null;

  // Template to spawn when user clicks on canvas in 'add_table' mode
  pendingTableShape: TableShape;
  pendingTableCapacity: number;
  pendingTableRotation: number;

  // Actions
  initializeFloor: (
    restaurantId: string,
    floor: Floor,
    layout: LayoutPreset,
    tables: CanvasTable[],
    initialStates: TableLiveState[]
  ) => void;
  setVenueInfo: (name: string, type: string, currency: string) => void;
  setIsOnboardingOpen: (open: boolean) => void;
  setupNewVenue: (name: string, type: string, currency: string, startFromScratch: boolean) => void;
  setBlueprintTheme: (theme: BlueprintTheme) => void;
  setSidebarActiveTab: (tab: SidebarTab) => void;
  setIsFullscreenCAD: (enabled: boolean) => void;

  setSelectedTable: (tableId: string | null) => void;
  setSelectedWall: (wallId: string | null) => void;
  setSelectedElement: (elementId: string | null) => void;
  setSelectedAnnotation: (id: string | null) => void;

  setZoomLevel: (zoom: number) => void;
  setPanOffset: (offset: { x: number; y: number }) => void;
  setEditorMode: (enabled: boolean) => void;
  setActiveEditorTool: (tool: EditorTool) => void;
  setStatusFilter: (status: TableStatus | 'ALL') => void;
  setPendingTableTemplate: (shape: TableShape, capacity: number, rotation?: number) => void;
  setPendingTableRotation: (rotation: number) => void;

  // Real-Time Table State Sync & Orders
  onRemoteStateReceived: (updatedState: TableLiveState) => void;
  updateTableStatusOptimistic: (
    tableId: string,
    newStatus: TableStatus,
    metadata?: Partial<TableLiveState>,
    syncCallback?: (state: TableLiveState) => Promise<void>
  ) => Promise<void>;
  addOrderForTable: (tableId: string, order: TableOrder) => void;
  updateOrderStatus: (tableId: string, orderId: string, status: 'RECEIVED' | 'PREPARING' | 'SERVED') => void;

  // Live Activity Events (Orders, Bills, Waiter Calls)
  addActivityEvent: (event: Omit<LiveActivityEvent, 'id' | 'timestamp' | 'status'>) => void;
  resolveActivityEvent: (eventId: string) => void;
  clearActivityEvents: () => void;

  // Owner Table Operations (Add, Move, Rotate, Resize, Shape, Duplicate, Delete)
  addNewTable: (x: number, y: number, customShape?: TableShape, customCapacity?: number, customRotation?: number) => string;
  updateTablePosition: (tableId: string, x: number, y: number) => void;
  updateTableRotation: (tableId: string, deltaAngle: number) => void;
  setTableExactRotation: (tableId: string, angle: number) => void;
  updateTableDimensions: (tableId: string, width: number, height: number) => void;
  updateTableShape: (tableId: string, shape: TableShape) => void;
  updateTableDetails: (tableId: string, updates: Partial<CanvasTable>) => void;
  duplicateTable: (tableId: string) => string | null;
  copySelectedTable: () => void;
  pasteTable: (targetPosition?: { x: number; y: number }) => string | null;
  deleteTable: (tableId: string) => void;

  // Wall Operations (Draw, Edit endpoints, Details, Delete)
  addNewWall: (start: Point2D, end: Point2D) => void;
  updateWallEndpoints: (wallId: string, start: Point2D, end: Point2D) => void;
  updateWallDetails: (wallId: string, updates: Partial<WallSegment>) => void;
  deleteWall: (wallId: string) => void;

  // Static Elements (Bar, POS, Restrooms, Doors, Windows)
  addNewStaticElement: (type: StaticElementType, label: string, x?: number, y?: number) => void;
  updateStaticElementPosition: (elementId: string, x: number, y: number) => void;
  updateStaticElementDimensions: (elementId: string, width: number, height: number) => void;
  updateStaticElementRotation: (elementId: string, deltaAngle: number) => void;
  setStaticElementExactRotation: (elementId: string, angle: number) => void;
  updateStaticElementDetails: (elementId: string, updates: Partial<StaticElement>) => void;
  deleteStaticElement: (elementId: string) => void;

  // Text Annotations
  addNewAnnotation: (x: number, y: number, text?: string) => string;
  updateAnnotation: (id: string, updates: Partial<TextAnnotation>) => void;
  deleteAnnotation: (id: string) => void;

  // Layout Management
  clearEntireCanvas: () => void;
  resetToDefaultLayout: () => void;

  // AutoCAD State Machine & Navigation
  cadToolState: CadToolState;
  setCadToolState: (state: CadToolState) => void;
  abortActiveTool: () => void;

  // CAD Layers
  cadLayers: CadLayer[];
  activeCadLayerId: string;
  setActiveCadLayerId: (id: string) => void;
  toggleLayerLock: (id: string) => void;
  toggleLayerVisibility: (id: string) => void;

  // CAD Toggles & Scale
  cadToggles: CadViewportToggles;
  toggleCadSetting: (key: keyof CadViewportToggles) => void;
  cadScale: string;
  setCadScale: (scale: string) => void;

  // AutoCAD Ribbon & Workspaces
  activeRibbonTab: string;
  setActiveRibbonTab: (tab: string) => void;
  cadWorkspace: 'Restaurant Layout' | 'Service View' | 'Architectural CAD';
  setCadWorkspace: (ws: 'Restaurant Layout' | 'Service View' | 'Architectural CAD') => void;

  // Drawing Tabs
  drawingTabs: string[];
  activeDrawingTab: string;
  setActiveDrawingTab: (tab: string) => void;
  addDrawingTab: (title: string) => void;

  // Command Window
  commandHistory: CommandLogEntry[];
  lastExecutedCommand: string;
  addCommandLog: (text: string, type?: 'info' | 'command' | 'prompt' | 'error') => void;
  executeCadCommand: (cmdString: string) => void;

  // Undo / Redo
  undoStack: CadHistorySnapshot[];
  redoStack: CadHistorySnapshot[];
  saveHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;
}

export const useFloorPlanStore = create<FloorPlanState>((set, get) => ({
  restaurantId: null,
  venueName: MOCK_RESTAURANT.name,
  venueType: 'Restoran & Lounge',
  currency: 'KM',
  activeFloor: null,
  activeLayout: null,
  tables: [],
  tableStates: {},
  activeOrders: {},
  annotations: [
    { id: 'ann-1', x: 200, y: 350, text: 'GLAVNA SALA', fontSize: 13, rotation: 0 },
    { id: 'ann-2', x: 1050, y: 150, text: 'LJETNA TERASA', fontSize: 13, rotation: 0 },
  ],
  activityEvents: [
    {
      id: 'act-1',
      tableId: 'tbl-2',
      tableNumber: 'T-02',
      type: 'ORDER_PLACED',
      title: 'Nova Narudžba',
      description: '2x Sarajevski Ćevapi, 1x Točeno Pivo',
      amount: 34.0,
      timestamp: 'Prije 3 min',
      status: 'PENDING',
    },
    {
      id: 'act-2',
      tableId: 'tbl-6',
      tableNumber: 'B-01',
      type: 'BILL_REQUESTED',
      title: 'Zahtjev za Račun',
      description: 'Gost želi platiti gotovinom',
      amount: 42.0,
      timestamp: 'Prije 5 min',
      status: 'PENDING',
    },
  ],
  selectedTableId: null,
  selectedWallId: null,
  selectedElementId: null,
  selectedAnnotationId: null,
  zoomLevel: 1,
  panOffset: { x: 0, y: 0 },
  isEditorMode: false,
  isFullscreenCAD: false,
  activeEditorTool: 'select',
  activeFilterStatus: 'ALL',
  blueprintTheme: 'black-white', // Default: Authentic Black & White CAD architectural plot
  isOnboardingOpen: false,
  sidebarActiveTab: 'tables',
  clipboardTable: null,
  pendingTableShape: 'rect',
  pendingTableCapacity: 4,
  pendingTableRotation: 0,

  // AutoCAD State Defaults
  cadToolState: 'IDLE_SELECT',
  cadLayers: DEFAULT_CAD_LAYERS,
  activeCadLayerId: 'walls',
  cadToggles: DEFAULT_CAD_TOGGLES,
  cadScale: '1:50',
  activeRibbonTab: 'Home',
  cadWorkspace: 'Restaurant Layout',
  drawingTabs: ['Start', 'Glavna Sala*', 'Ljetna Terasa'],
  activeDrawingTab: 'Glavna Sala*',
  commandHistory: DEFAULT_COMMAND_LOGS,
  lastExecutedCommand: 'POLYLINE',
  undoStack: [],
  redoStack: [],

  initializeFloor: (restaurantId, floor, layout, tables, initialStates) => {
    const savedCustomKey = `restolayout_saved_${floor.id}`;
    let loadedTables = tables;
    let loadedLayout = layout;
    let loadedVenueName = MOCK_RESTAURANT.name;
    let loadedVenueType = 'Restoran & Lounge';
    let loadedCurrency = 'KM';
    let loadedOrders: Record<string, TableOrder[]> = {};
    let loadedAnnotations = get().annotations;

    if (typeof window !== 'undefined') {
      try {
        const venueRaw = localStorage.getItem('restolayout_venue_info');
        if (venueRaw) {
          const parsedVenue = JSON.parse(venueRaw);
          if (parsedVenue.name) loadedVenueName = parsedVenue.name;
          if (parsedVenue.type) loadedVenueType = parsedVenue.type;
          if (parsedVenue.currency) loadedCurrency = parsedVenue.currency;
        }

        const ordersRaw = localStorage.getItem('restolayout_orders');
        if (ordersRaw) {
          loadedOrders = JSON.parse(ordersRaw);
        }

        const annRaw = localStorage.getItem('restolayout_annotations');
        if (annRaw) {
          loadedAnnotations = JSON.parse(annRaw);
        }

        const savedRaw = localStorage.getItem(savedCustomKey);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw);
          if (parsed.tables && Array.isArray(parsed.tables)) {
            loadedTables = parsed.tables;
          }
          if (parsed.layout) {
            loadedLayout = parsed.layout;
          }
        }
      } catch (e) {
        console.warn('Could not read from localStorage', e);
      }
    }

    const initialStatesMap: Record<string, TableLiveState> = {};
    initialStates.forEach((state) => {
      initialStatesMap[state.tableId] = state;
    });

    loadedTables.forEach((t) => {
      if (!initialStatesMap[t.id]) {
        initialStatesMap[t.id] = {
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
      venueName: loadedVenueName,
      venueType: loadedVenueType,
      currency: loadedCurrency,
      activeFloor: floor,
      activeLayout: loadedLayout,
      tables: loadedTables,
      tableStates: initialStatesMap,
      activeOrders: loadedOrders,
      annotations: loadedAnnotations,
    });
  },

  setVenueInfo: (name, type, currency) => {
    set({ venueName: name, venueType: type, currency });
    if (typeof window !== 'undefined') {
      localStorage.setItem('restolayout_venue_info', JSON.stringify({ name, type, currency }));
    }
  },

  setIsOnboardingOpen: (open) => set({ isOnboardingOpen: open }),
  setIsFullscreenCAD: (enabled) => set({ isFullscreenCAD: enabled }),

  setupNewVenue: (name, type, currency, startFromScratch) => {
    const state = get();
    state.setVenueInfo(name, type, currency);

    if (startFromScratch) {
      state.clearEntireCanvas();
      set({
        isEditorMode: true,
        activeEditorTool: 'select',
        isOnboardingOpen: false,
        sidebarActiveTab: 'add',
      });
    } else {
      state.resetToDefaultLayout();
      set({
        isEditorMode: false,
        isOnboardingOpen: false,
      });
    }
  },

  setBlueprintTheme: (theme) => set({ blueprintTheme: theme }),
  setSidebarActiveTab: (tab) => set({ sidebarActiveTab: tab }),

  setSelectedTable: (tableId) => {
    set({
      selectedTableId: tableId,
      selectedWallId: null,
      selectedElementId: null,
      selectedAnnotationId: null,
      sidebarActiveTab: tableId ? 'inspector' : get().sidebarActiveTab,
    });
  },

  setSelectedWall: (wallId) => {
    set({
      selectedWallId: wallId,
      selectedTableId: null,
      selectedElementId: null,
      selectedAnnotationId: null,
      sidebarActiveTab: wallId ? 'inspector' : get().sidebarActiveTab,
    });
  },

  setSelectedElement: (elementId) => {
    set({
      selectedElementId: elementId,
      selectedTableId: null,
      selectedWallId: null,
      selectedAnnotationId: null,
      sidebarActiveTab: elementId ? 'inspector' : get().sidebarActiveTab,
    });
  },

  setSelectedAnnotation: (id) => {
    set({
      selectedAnnotationId: id,
      selectedTableId: null,
      selectedWallId: null,
      selectedElementId: null,
      sidebarActiveTab: id ? 'inspector' : get().sidebarActiveTab,
    });
  },

  setZoomLevel: (zoom) => set({ zoomLevel: Math.max(0.3, Math.min(2.5, zoom)) }),
  setPanOffset: (offset) => set({ panOffset: offset }),
  setEditorMode: (enabled) => set({ isEditorMode: enabled }),
  setActiveEditorTool: (tool) => set({ activeEditorTool: tool }),
  setStatusFilter: (status) => set({ activeFilterStatus: status }),
  setPendingTableTemplate: (shape, capacity, rotation) =>
    set({
      pendingTableShape: shape,
      pendingTableCapacity: capacity,
      ...(rotation !== undefined ? { pendingTableRotation: rotation } : {}),
    }),
  setPendingTableRotation: (rotation) => set({ pendingTableRotation: rotation }),

  onRemoteStateReceived: (updatedState) => {
    set((state) => ({
      tableStates: {
        ...state.tableStates,
        [updatedState.tableId]: updatedState,
      },
    }));
  },

  updateTableStatusOptimistic: async (tableId, newStatus, metadata, syncCallback) => {
    const state = get();
    const previousState = state.tableStates[tableId];

    const nextState: TableLiveState = {
      ...(previousState || {
        tableId,
        restaurantId: state.restaurantId || '',
        guestCount: 0,
        lastStatusChange: new Date().toISOString(),
      }),
      ...metadata,
      status: newStatus,
      lastStatusChange: new Date().toISOString(),
    };

    set((s) => ({
      tableStates: {
        ...s.tableStates,
        [tableId]: nextState,
      },
    }));

    if (syncCallback) {
      try {
        await syncCallback(nextState);
      } catch (err) {
        console.error('Failed to sync table status to backend, rolling back state', err);
        if (previousState) {
          set((s) => ({
            tableStates: {
              ...s.tableStates,
              [tableId]: previousState,
            },
          }));
        }
        throw err;
      }
    }
  },

  addOrderForTable: (tableId, order) => {
    const state = get();
    const currentOrders = state.activeOrders[tableId] || [];
    const updatedOrders = [...currentOrders, order];

    const currentTableState = state.tableStates[tableId];
    const previousTotal = currentTableState?.totalAmountPending || 0;
    const newTotal = previousTotal + order.totalAmount;

    const nextTableState: TableLiveState = {
      ...(currentTableState || {
        tableId,
        restaurantId: state.restaurantId || '',
        lastStatusChange: new Date().toISOString(),
      }),
      status: 'OCCUPIED',
      guestCount: currentTableState?.guestCount && currentTableState.guestCount > 0 ? currentTableState.guestCount : 2,
      totalAmountPending: newTotal,
      posTicketId: `ORD-${Date.now().toString().slice(-4)}`,
      lastStatusChange: new Date().toISOString(),
    };

    const nextOrdersMap = {
      ...state.activeOrders,
      [tableId]: updatedOrders,
    };

    // Add Live Activity Event
    const newEvent: LiveActivityEvent = {
      id: `act-${Date.now().toString(36)}`,
      tableId,
      tableNumber: order.tableNumber,
      type: 'ORDER_PLACED',
      title: 'Nova Narudžba',
      description: order.items.map((i) => `${i.quantity}x ${i.item.name}`).join(', '),
      amount: order.totalAmount,
      timestamp: 'Upravo',
      status: 'PENDING',
    };

    set({
      activeOrders: nextOrdersMap,
      tableStates: {
        ...state.tableStates,
        [tableId]: nextTableState,
      },
      activityEvents: [newEvent, ...state.activityEvents],
    });

    if (typeof window !== 'undefined') {
      localStorage.setItem('restolayout_orders', JSON.stringify(nextOrdersMap));
    }
  },

  updateOrderStatus: (tableId, orderId, status) => {
    const state = get();
    const orders = state.activeOrders[tableId] || [];
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    const nextOrdersMap = { ...state.activeOrders, [tableId]: updated };

    set({ activeOrders: nextOrdersMap });
    if (typeof window !== 'undefined') {
      localStorage.setItem('restolayout_orders', JSON.stringify(nextOrdersMap));
    }
  },

  addActivityEvent: (event) => {
    const newEvent: LiveActivityEvent = {
      ...event,
      id: `act-${Date.now().toString(36)}`,
      timestamp: 'Upravo',
      status: 'PENDING',
    };
    set((s) => ({ activityEvents: [newEvent, ...s.activityEvents] }));
  },

  resolveActivityEvent: (eventId) => {
    set((s) => ({
      activityEvents: s.activityEvents.map((e) =>
        e.id === eventId ? { ...e, status: 'RESOLVED' } : e
      ),
    }));
  },

  clearActivityEvents: () => set({ activityEvents: [] }),

  // Owner: Add new Table
  addNewTable: (x, y, customShape, customCapacity, customRotation) => {
    const state = get();
    const shape = customShape || state.pendingTableShape;
    const capacity = customCapacity || state.pendingTableCapacity;
    const rotation = customRotation !== undefined ? customRotation : state.pendingTableRotation || 0;

    const newId = `tbl-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const nextTableIndex = state.tables.length + 1;
    const tableNumber = `T-${nextTableIndex < 10 ? '0' + nextTableIndex : nextTableIndex}`;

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
    } else if (shape === 'bar_stool') {
      width = 45;
      height = 45;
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
      rotation,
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
      sidebarActiveTab: 'inspector',
    });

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

  setTableExactRotation: (tableId, angle) => {
    const updatedTables = get().tables.map((t) =>
      t.id === tableId ? { ...t, rotation: ((angle % 360) + 360) % 360 } : t
    );
    set({ tables: updatedTables });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: updatedTables, layout: get().activeLayout })
      );
    }
  },

  updateTableDimensions: (tableId, width, height) => {
    const snappedW = Math.max(40, Math.min(500, Math.round(width / 10) * 10));
    const snappedH = Math.max(40, Math.min(500, Math.round(height / 10) * 10));

    const updatedTables = get().tables.map((t) => {
      if (t.id === tableId) {
        if (t.shape === 'round') {
          const uniform = Math.max(snappedW, snappedH);
          return { ...t, width: uniform, height: uniform };
        }
        return { ...t, width: snappedW, height: snappedH };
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

  updateTableShape: (tableId, shape) => {
    const updatedTables = get().tables.map((t) => {
      if (t.id === tableId) {
        let width = t.width;
        let height = t.height;
        if (shape === 'round') {
          const sz = Math.max(width, height);
          width = sz;
          height = sz;
        } else if (shape === 'square') {
          const sz = Math.min(width, height);
          width = sz;
          height = sz;
        } else if (shape === 'bar_stool') {
          width = 45;
          height = 45;
        }
        return { ...t, shape, width, height };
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

  duplicateTable: (tableId) => {
    const state = get();
    const sourceTable = state.tables.find((t) => t.id === tableId);
    if (!sourceTable) return null;

    const newId = `tbl-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const nextTableIndex = state.tables.length + 1;
    const tableNumber = `T-${nextTableIndex < 10 ? '0' + nextTableIndex : nextTableIndex}`;

    const newTable: CanvasTable = {
      ...sourceTable,
      id: newId,
      tableNumber,
      x: Math.min(1300, sourceTable.x + 40),
      y: Math.min(750, sourceTable.y + 40),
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
      sidebarActiveTab: 'inspector',
    });

    if (typeof window !== 'undefined' && state.activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${state.activeFloor.id}`,
        JSON.stringify({ tables: updatedTables, layout: state.activeLayout })
      );
    }

    return newId;
  },

  copySelectedTable: () => {
    const { selectedTableId, tables } = get();
    if (!selectedTableId) return;
    const sourceTable = tables.find((t) => t.id === selectedTableId);
    if (sourceTable) {
      set({ clipboardTable: { ...sourceTable } });
    }
  },

  pasteTable: (targetPosition) => {
    const state = get();
    const clipboard = state.clipboardTable;
    if (!clipboard) return null;

    const newId = `tbl-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const nextTableIndex = state.tables.length + 1;
    const tableNumber = `T-${nextTableIndex < 10 ? '0' + nextTableIndex : nextTableIndex}`;

    // Target coordinates: use mouse position if passed, otherwise +20 offset from original
    const newX = targetPosition
      ? Math.max(20, Math.min(1300, Math.round(targetPosition.x / 10) * 10))
      : Math.min(1300, clipboard.x + 20);
    const newY = targetPosition
      ? Math.max(20, Math.min(800, Math.round(targetPosition.y / 10) * 10))
      : Math.min(800, clipboard.y + 20);

    const newTable: CanvasTable = {
      ...clipboard,
      id: newId,
      tableNumber,
      x: newX,
      y: newY,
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
      sidebarActiveTab: 'inspector',
    });

    if (typeof window !== 'undefined' && state.activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${state.activeFloor.id}`,
        JSON.stringify({ tables: updatedTables, layout: state.activeLayout })
      );
    }

    return newId;
  },

  deleteTable: (tableId) => {
    const updatedTables = get().tables.filter((t) => t.id !== tableId);
    const updatedStates = { ...get().tableStates };
    delete updatedStates[tableId];

    set({
      tables: updatedTables,
      tableStates: updatedStates,
      selectedTableId: null,
      sidebarActiveTab: 'tables',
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
      thickness: 14,
      isPartition: false,
    };

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        walls: [...currentLayout.canvasData.walls, newWall],
      },
    };

    set({
      activeLayout: updatedLayout,
      selectedWallId: newWallId,
      sidebarActiveTab: 'inspector',
    });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: get().tables, layout: updatedLayout })
      );
    }
  },

  updateWallEndpoints: (wallId, start, end) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        walls: currentLayout.canvasData.walls.map((w) =>
          w.id === wallId
            ? {
                ...w,
                start: { x: Math.round(start.x / 10) * 10, y: Math.round(start.y / 10) * 10 },
                end: { x: Math.round(end.x / 10) * 10, y: Math.round(end.y / 10) * 10 },
              }
            : w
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

  updateWallDetails: (wallId, updates) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        walls: currentLayout.canvasData.walls.map((w) =>
          w.id === wallId ? { ...w, ...updates } : w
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

    set({
      activeLayout: updatedLayout,
      selectedWallId: null,
      sidebarActiveTab: 'tables',
    });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: get().tables, layout: updatedLayout })
      );
    }
  },

  // Static Elements (Bar, POS, Restroom, Door, Window)
  addNewStaticElement: (type, label, x = 300, y = 200) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const newElemId = `elem-${Date.now().toString(36)}`;
    let width = 100;
    let height = 80;
    if (type === 'bar') {
      width = 300;
      height = 90;
    } else if (type === 'pos_counter') {
      width = 100;
      height = 90;
    } else if (type === 'restroom') {
      width = 140;
      height = 110;
    } else if (type === 'door') {
      width = 80;
      height = 24;
    } else if (type === 'window') {
      width = 90;
      height = 16;
    } else if (type === 'stage') {
      width = 240;
      height = 120;
    } else if (type === 'entrance') {
      width = 120;
      height = 50;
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

    set({
      activeLayout: updatedLayout,
      selectedElementId: newElemId,
      sidebarActiveTab: 'inspector',
    });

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
            ? { ...elem, x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10 }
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

  updateStaticElementDimensions: (elementId, width, height) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const snappedW = Math.max(30, Math.min(800, Math.round(width / 10) * 10));
    const snappedH = Math.max(14, Math.min(800, Math.round(height / 10) * 10));

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        staticElements: currentLayout.canvasData.staticElements.map((elem) =>
          elem.id === elementId ? { ...elem, width: snappedW, height: snappedH } : elem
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

  updateStaticElementRotation: (elementId, deltaAngle) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        staticElements: currentLayout.canvasData.staticElements.map((elem) => {
          if (elem.id === elementId) {
            const nextRotation = (elem.rotation + deltaAngle) % 360;
            return { ...elem, rotation: nextRotation < 0 ? nextRotation + 360 : nextRotation };
          }
          return elem;
        }),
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

  setStaticElementExactRotation: (elementId, angle) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        staticElements: currentLayout.canvasData.staticElements.map((elem) =>
          elem.id === elementId ? { ...elem, rotation: ((angle % 360) + 360) % 360 } : elem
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

  updateStaticElementDetails: (elementId, updates) => {
    const currentLayout = get().activeLayout;
    if (!currentLayout) return;

    const updatedLayout: LayoutPreset = {
      ...currentLayout,
      canvasData: {
        ...currentLayout.canvasData,
        staticElements: currentLayout.canvasData.staticElements.map((elem) =>
          elem.id === elementId ? { ...elem, ...updates } : elem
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

    set({
      activeLayout: updatedLayout,
      selectedElementId: null,
      sidebarActiveTab: 'tables',
    });

    if (typeof window !== 'undefined' && get().activeFloor) {
      localStorage.setItem(
        `restolayout_saved_${get().activeFloor?.id}`,
        JSON.stringify({ tables: get().tables, layout: updatedLayout })
      );
    }
  },

  // Text Annotations Operations
  addNewAnnotation: (x, y, text = 'Nova Oznaka') => {
    const newId = `ann-${Date.now().toString(36)}`;
    const newAnn: TextAnnotation = {
      id: newId,
      x: Math.round(x / 20) * 20,
      y: Math.round(y / 20) * 20,
      text,
      fontSize: 13,
      rotation: 0,
    };
    const updated = [...get().annotations, newAnn];
    set({ annotations: updated, selectedAnnotationId: newId, sidebarActiveTab: 'inspector' });

    if (typeof window !== 'undefined') {
      localStorage.setItem('restolayout_annotations', JSON.stringify(updated));
    }
    return newId;
  },

  updateAnnotation: (id, updates) => {
    const updated = get().annotations.map((a) => (a.id === id ? { ...a, ...updates } : a));
    set({ annotations: updated });
    if (typeof window !== 'undefined') {
      localStorage.setItem('restolayout_annotations', JSON.stringify(updated));
    }
  },

  deleteAnnotation: (id) => {
    const updated = get().annotations.filter((a) => a.id !== id);
    set({ annotations: updated, selectedAnnotationId: null, sidebarActiveTab: 'tables' });
    if (typeof window !== 'undefined') {
      localStorage.setItem('restolayout_annotations', JSON.stringify(updated));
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
          { id: 'w-top', start: { x: 40, y: 40 }, end: { x: 1360, y: 40 }, thickness: 16 },
          { id: 'w-right', start: { x: 1360, y: 40 }, end: { x: 1360, y: 810 }, thickness: 16 },
          { id: 'w-bottom', start: { x: 1360, y: 810 }, end: { x: 40, y: 810 }, thickness: 16 },
          { id: 'w-left', start: { x: 40, y: 810 }, end: { x: 40, y: 40 }, thickness: 16 },
        ],
        doors: [
          { id: 'd-main', x: 650, y: 810, width: 80, rotation: 0, swingDirection: 'double' },
        ],
        staticElements: [],
        zones: [],
      },
    };

    set({
      tables: [],
      tableStates: {},
      activeOrders: {},
      activeLayout: clearedLayout,
      selectedTableId: null,
      selectedWallId: null,
      selectedElementId: null,
      selectedAnnotationId: null,
      sidebarActiveTab: 'add',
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

  // AutoCAD State Machine & Navigation Actions
  setCadToolState: (cadToolState) => {
    set({ cadToolState });
    if (cadToolState === 'IDLE_SELECT') {
      set({ activeEditorTool: 'select' });
    } else if (cadToolState === 'DRAWING_WALL_ACTIVE') {
      set({ activeEditorTool: 'draw_wall' });
    } else if (cadToolState === 'PLACING_TABLE') {
      set({ activeEditorTool: 'add_table' });
    }
  },

  abortActiveTool: () => {
    set({
      cadToolState: 'IDLE_SELECT',
      activeEditorTool: 'select',
      selectedTableId: null,
      selectedWallId: null,
      selectedElementId: null,
      selectedAnnotationId: null,
    });
    get().addCommandLog('*Cancel*', 'prompt');
  },

  // CAD Layers Actions
  setActiveCadLayerId: (activeCadLayerId) => set({ activeCadLayerId }),
  toggleLayerLock: (id) =>
    set((s) => ({
      cadLayers: s.cadLayers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
    })),
  toggleLayerVisibility: (id) =>
    set((s) => ({
      cadLayers: s.cadLayers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
    })),

  // CAD Toggles & Scale
  toggleCadSetting: (key) =>
    set((s) => {
      const nextToggles = { ...s.cadToggles, [key]: !s.cadToggles[key] };
      const statusLabel = nextToggles[key] ? '<ON>' : '<OFF>';
      get().addCommandLog(`${key.toUpperCase()} ${statusLabel}`, 'info');
      return { cadToggles: nextToggles };
    }),
  setCadScale: (cadScale) => {
    set({ cadScale });
    get().addCommandLog(`Mjerilo crteža postavljeno na ${cadScale}`, 'info');
  },

  // Ribbon & Workspaces
  setActiveRibbonTab: (activeRibbonTab) => set({ activeRibbonTab }),
  setCadWorkspace: (cadWorkspace) => {
    set({ cadWorkspace });
    if (cadWorkspace === 'Service View') {
      set({ isEditorMode: false });
    } else {
      set({ isEditorMode: true });
    }
    get().addCommandLog(`Radni prostor: ${cadWorkspace}`, 'info');
  },

  // Drawing Tabs
  setActiveDrawingTab: (activeDrawingTab) => {
    set({ activeDrawingTab });
    get().addCommandLog(`Aktiviran crtež: ${activeDrawingTab}`, 'info');
  },
  addDrawingTab: (title) => {
    const nextTabs = [...get().drawingTabs, title];
    set({ drawingTabs: nextTabs, activeDrawingTab: title });
    get().addCommandLog(`Kreiran novi tlocrt: ${title}`, 'info');
  },

  // Command Line
  addCommandLog: (text, type = 'info') => {
    const entry: CommandLogEntry = {
      id: `cmd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      text,
      type,
      timestamp: new Date().toLocaleTimeString(),
    };
    set((s) => ({
      commandHistory: [...s.commandHistory.slice(-50), entry],
    }));
  },

  executeCadCommand: (rawCmd) => {
    const state = get();
    const cleanCmd = rawCmd.trim().toUpperCase();
    if (!cleanCmd) return;

    state.addCommandLog(`Command: ${cleanCmd}`, 'command');
    set({ lastExecutedCommand: cleanCmd });

    switch (cleanCmd) {
      case 'W':
      case 'WALL':
      case 'LINE':
      case 'PL':
      case 'POLYLINE':
      case 'ZID':
        state.setActiveEditorTool('draw_wall');
        set({ cadToolState: 'DRAWING_WALL_ACTIVE' });
        state.addCommandLog('POLYLINE: Kliknite početnu tačku zida. [Shift] za 90° | [Enter/Esc] za kraj.', 'prompt');
        break;

      case 'T':
      case 'TABLE':
      case 'STOL':
      case 'STO':
        state.setActiveEditorTool('add_table');
        set({ cadToolState: 'PLACING_TABLE' });
        state.addCommandLog('TABLE: Kliknite na tlocrt gdje želite postaviti sto.', 'prompt');
        break;

      case 'REC':
      case 'RECT':
      case 'RECTANGLE':
        state.setPendingTableTemplate('rect', 4);
        state.setActiveEditorTool('add_table');
        set({ cadToolState: 'PLACING_TABLE' });
        state.addCommandLog('TABLE (RECT): Postavljanje pravougaonog stola za 4 osobe.', 'prompt');
        break;

      case 'C':
      case 'CIRCLE':
      case 'ROUND':
      case 'KRUG':
        state.setPendingTableTemplate('round', 4);
        state.setActiveEditorTool('add_table');
        set({ cadToolState: 'PLACING_TABLE' });
        state.addCommandLog('TABLE (ROUND): Postavljanje okruglog stola.', 'prompt');
        break;

      case 'BOOTH':
      case 'SEPARE':
        state.setPendingTableTemplate('booth', 4);
        state.setActiveEditorTool('add_table');
        set({ cadToolState: 'PLACING_TABLE' });
        state.addCommandLog('TABLE (BOOTH): Postavljanje separea.', 'prompt');
        break;

      case 'BAR':
      case 'STOOL':
      case 'SANK':
        state.setPendingTableTemplate('bar_stool', 1);
        state.setActiveEditorTool('add_table');
        set({ cadToolState: 'PLACING_TABLE' });
        state.addCommandLog('TABLE (BAR STOOL): Postavljanje šank stolice.', 'prompt');
        break;

      case 'U':
      case 'UNDO':
        state.undo();
        break;

      case 'REDO':
        state.redo();
        break;

      case 'DEL':
      case 'DELETE':
      case 'E':
      case 'ERASE':
        if (state.selectedTableId) {
          state.deleteTable(state.selectedTableId);
          state.addCommandLog('ERASE: Selektovani sto obrisan.', 'info');
        } else if (state.selectedWallId) {
          state.deleteWall(state.selectedWallId);
          state.addCommandLog('ERASE: Selektovani zid obrisan.', 'info');
        } else if (state.selectedElementId) {
          state.deleteStaticElement(state.selectedElementId);
          state.addCommandLog('ERASE: Selektovani element obrisan.', 'info');
        } else {
          state.addCommandLog('ERASE: Nema selektovanog objekta za brisanje.', 'error');
        }
        break;

      case 'CP':
      case 'COPY':
        if (state.selectedTableId) {
          state.copySelectedTable();
          state.addCommandLog('COPY: Sto kopiran u međuspremnik.', 'info');
        } else {
          state.addCommandLog('COPY: Nema selektovanog stola za kopiranje.', 'error');
        }
        break;

      case 'PASTE':
      case 'V':
        state.pasteTable();
        state.addCommandLog('PASTE: Sto postavljen na platno (+20px offset).', 'info');
        break;

      case 'RO':
      case 'ROTATE':
        if (state.selectedTableId) {
          state.updateTableRotation(state.selectedTableId, 45);
          state.addCommandLog('ROTATE: Sto rotiran za +45°.', 'info');
        } else {
          state.addCommandLog('ROTATE: Selektujte objekat za rotaciju.', 'error');
        }
        break;

      case 'GRID':
        state.toggleCadSetting('grid');
        break;

      case 'ORTHO':
        state.toggleCadSetting('ortho');
        break;

      case 'OSNAP':
        state.toggleCadSetting('osnap');
        break;

      case 'SNAP':
        state.toggleCadSetting('snap');
        break;

      case 'ESC':
      case 'CANCEL':
        state.abortActiveTool();
        break;

      case 'CLEAR':
        set({ commandHistory: [] });
        break;

      case 'HELP':
      case '?':
        state.addCommandLog(
          'Dostupne komande: W/LINE (Zid), T (Sto), REC, C, BOOTH, BAR, U (Undo), REDO, DEL (Briši), CP (Kopiraj), PASTE, RO (Rotiraj), GRID, ORTHO, OSNAP, ESC',
          'info'
        );
        break;

      default:
        state.addCommandLog(`Nepoznata naredba "${cleanCmd}". Unesite HELP za listu prečaca.`, 'error');
    }
  },

  // Undo / Redo Stacks
  saveHistorySnapshot: () => {
    const { tables, activeLayout, annotations, undoStack } = get();
    const snapshot: CadHistorySnapshot = {
      tables: JSON.parse(JSON.stringify(tables)),
      walls: JSON.parse(JSON.stringify(activeLayout?.canvasData?.walls || [])),
      staticElements: JSON.parse(JSON.stringify(activeLayout?.canvasData?.staticElements || [])),
      annotations: JSON.parse(JSON.stringify(annotations || [])),
    };
    set({
      undoStack: [...undoStack.slice(-30), snapshot],
      redoStack: [],
    });
  },

  undo: () => {
    const { undoStack, redoStack, tables, activeLayout, annotations } = get();
    if (undoStack.length === 0) {
      get().addCommandLog('Undo: Nema prethodnih stanja za vraćanje.', 'info');
      return;
    }
    const currentSnapshot: CadHistorySnapshot = {
      tables: JSON.parse(JSON.stringify(tables)),
      walls: JSON.parse(JSON.stringify(activeLayout?.canvasData?.walls || [])),
      staticElements: JSON.parse(JSON.stringify(activeLayout?.canvasData?.staticElements || [])),
      annotations: JSON.parse(JSON.stringify(annotations || [])),
    };
    const previous = undoStack[undoStack.length - 1];
    const newUndoStack = undoStack.slice(0, -1);

    set({
      undoStack: newUndoStack,
      redoStack: [currentSnapshot, ...redoStack],
      tables: previous.tables,
      activeLayout: activeLayout
        ? {
            ...activeLayout,
            canvasData: {
              ...activeLayout.canvasData,
              walls: previous.walls,
              staticElements: previous.staticElements,
            },
          }
        : activeLayout,
      annotations: previous.annotations,
    });
    get().addCommandLog('UNDO: Vraćena prethodna geometrija.', 'info');
  },

  redo: () => {
    const { undoStack, redoStack, tables, activeLayout, annotations } = get();
    if (redoStack.length === 0) {
      get().addCommandLog('Redo: Nema radnji za ponavljanje.', 'info');
      return;
    }
    const currentSnapshot: CadHistorySnapshot = {
      tables: JSON.parse(JSON.stringify(tables)),
      walls: JSON.parse(JSON.stringify(activeLayout?.canvasData?.walls || [])),
      staticElements: JSON.parse(JSON.stringify(activeLayout?.canvasData?.staticElements || [])),
      annotations: JSON.parse(JSON.stringify(annotations || [])),
    };
    const next = redoStack[0];
    const newRedoStack = redoStack.slice(1);

    set({
      undoStack: [...undoStack, currentSnapshot],
      redoStack: newRedoStack,
      tables: next.tables,
      activeLayout: activeLayout
        ? {
            ...activeLayout,
            canvasData: {
              ...activeLayout.canvasData,
              walls: next.walls,
              staticElements: next.staticElements,
            },
          }
        : activeLayout,
      annotations: next.annotations,
    });
    get().addCommandLog('REDO: Ponovljena geometrija.', 'info');
  },
}));

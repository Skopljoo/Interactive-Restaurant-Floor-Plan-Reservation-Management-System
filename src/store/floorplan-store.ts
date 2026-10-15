/**
 * Zustand Real-Time State Store for Floor Plan & Table Management
 * Professional Restaurant Layout Builder & Live Operations System
 * Supports Multi-Room Tabs, Parametric Editing, Annotations & Dimensions,
 * Real-time Order Tracking, and Complete JSON Import/Export.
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
  DimensionLine,
  StickyNote,
  FloorRoom,
  LiveActivityEvent,
  StudioToolState,
  StudioLayer,
  CommandLogEntry,
  StudioViewportToggles,
  LayoutHistorySnapshot,
} from '../types/floorplan';
import { TableOrder } from '../types/menu';
import { MOCK_LAYOUT_STANDARD, MOCK_TABLES, MOCK_TABLE_STATES, MOCK_RESTAURANT } from '../data/mock-floorplan';

// Architectural Layers Default Configuration
export const DEFAULT_CAD_LAYERS: StudioLayer[] = [
  { id: 'walls', name: '0 - Zidovi & Pregrade', color: '#ffffff', locked: false, visible: true },
  { id: 'tables', name: 'Stolovi & Namještaj', color: '#38bdf8', locked: false, visible: true },
  { id: 'vip', name: 'VIP & Lounge Zona', color: '#f59e0b', locked: false, visible: true },
  { id: 'installations', name: 'Instalacije (POS & Bar)', color: '#a855f7', locked: false, visible: true },
  { id: 'annotations', name: 'Oznake & Dimenzije', color: '#10b981', locked: false, visible: true },
];

export const DEFAULT_CAD_TOGGLES: StudioViewportToggles = {
  grid: true,
  snap: true,
  ortho: false,
  osnap: true,
  polar: false,
  dynamicInput: true,
};

export const DEFAULT_COMMAND_LOGS: CommandLogEntry[] = [
  { id: 'cmd-1', text: 'Plan Editor Studio v2.4 initialized.', type: 'info' },
  { id: 'cmd-2', text: 'Prostorija "Glavna sala" učitana. Workspace: Layout Builder.', type: 'info' },
  { id: 'cmd-3', text: 'Spreman: Izaberite alat ili prevucite element na platno.', type: 'prompt' },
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

export type EditorTool = 'select' | 'add_table' | 'draw_wall' | 'add_element' | 'add_text' | 'add_dimension';
export type BlueprintTheme = 'cad-dark' | 'black-white' | 'blueprint';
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
  dimensions: DimensionLine[];
  stickyNotes: StickyNote[];
  activityEvents: LiveActivityEvent[];
  selectedTableId: string | null;
  selectedWallId: string | null;
  selectedElementId: string | null;
  selectedAnnotationId: string | null;
  selectedDimensionId: string | null;
  selectedStickyNoteId: string | null;
  zoomLevel: number;
  panOffset: { x: number; y: number };
  isEditorMode: boolean; // false = Live Operations (Staff), true = Layout Builder (Owner)
  isFullscreenCAD: boolean;
  activeEditorTool: EditorTool;
  activeFilterStatus: TableStatus | 'ALL';
  blueprintTheme: BlueprintTheme;
  isOnboardingOpen: boolean;
  sidebarActiveTab: SidebarTab;
  clipboardTable: CanvasTable | null;

  // Multi-Room & Tab System
  rooms: FloorRoom[];
  activeRoomId: string;
  drawingTabs: string[];
  activeDrawingTab: string;
  addRoom: (name: string) => void;
  switchRoom: (roomId: string) => void;
  deleteRoom: (roomId: string) => void;
  renameRoom: (roomId: string, newName: string) => void;
  setActiveDrawingTab: (tab: string) => void;
  addDrawingTab: (title: string) => void;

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
  setSelectedDimension: (id: string | null) => void;
  setSelectedStickyNote: (id: string | null) => void;

  setZoomLevel: (zoom: number) => void;
  setPanOffset: (offset: { x: number; y: number }) => void;
  setEditorMode: (enabled: boolean) => void;
  activateLiveMode: () => void;
  activateEditorMode: () => void;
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
  addOrderItemQuick: (tableId: string, name: string, price: number, category: string) => void;
  settleTableBill: (tableId: string) => void;
  updateOrderStatus: (tableId: string, orderId: string, status: 'RECEIVED' | 'PREPARING' | 'SERVED') => void;

  // Live Activity Events
  addActivityEvent: (event: Omit<LiveActivityEvent, 'id' | 'timestamp' | 'status'>) => void;
  resolveActivityEvent: (eventId: string) => void;
  clearActivityEvents: () => void;

  // Owner Table Operations
  addNewTable: (x: number, y: number, customShape?: TableShape, customCapacity?: number, customRotation?: number) => string;
  updateTablePosition: (tableId: string, x: number, y: number) => void;
  updateTableRotation: (tableId: string, deltaAngle: number) => void;
  setTableExactRotation: (tableId: string, angle: number) => void;
  updateTableDimensions: (tableId: string, width: number, height: number) => void;
  updateTableCapacity: (tableId: string, capacity: number) => void;
  updateTableRadius: (tableId: string, radius: number) => void;
  updateTableShape: (tableId: string, shape: TableShape) => void;
  updateTableDetails: (tableId: string, updates: Partial<CanvasTable>) => void;
  toggleTableLock: (tableId: string) => void;
  duplicateTable: (tableId: string) => string | null;
  copySelectedTable: () => void;
  pasteTable: (targetPosition?: { x: number; y: number }) => string | null;
  deleteTable: (tableId: string) => void;

  // Wall Operations
  addNewWall: (start: Point2D, end: Point2D, isPartition?: boolean) => void;
  updateWallEndpoints: (wallId: string, start: Point2D, end: Point2D) => void;
  updateWallThickness: (wallId: string, thickness: number) => void;
  updateWallDetails: (wallId: string, updates: Partial<WallSegment>) => void;
  deleteWall: (wallId: string) => void;

  // Static Elements
  addNewStaticElement: (type: StaticElementType, label: string, x?: number, y?: number, width?: number, height?: number) => void;
  updateStaticElementPosition: (elementId: string, x: number, y: number) => void;
  updateStaticElementDimensions: (elementId: string, width: number, height: number) => void;
  updateStaticElementRotation: (elementId: string, deltaAngle: number) => void;
  setStaticElementExactRotation: (elementId: string, angle: number) => void;
  updateStaticElementDetails: (elementId: string, updates: Partial<StaticElement>) => void;
  deleteStaticElement: (elementId: string) => void;

  // Annotations, Dimensions & Sticky Notes
  addNewAnnotation: (x: number, y: number, text?: string, fontSize?: number) => string;
  updateAnnotation: (id: string, updates: Partial<TextAnnotation>) => void;
  deleteAnnotation: (id: string) => void;

  addNewDimension: (start: Point2D, end: Point2D, valueCm: number, label?: string) => string;
  updateDimension: (id: string, updates: Partial<DimensionLine>) => void;
  deleteDimension: (id: string) => void;

  addNewStickyNote: (x: number, y: number, text: string, color?: StickyNote['color']) => string;
  updateStickyNote: (id: string, updates: Partial<StickyNote>) => void;
  deleteStickyNote: (id: string) => void;

  // Layout Management & Import / Export
  clearEntireCanvas: () => void;
  resetToDefaultLayout: () => void;
  exportLayoutToJson: () => string;
  importLayoutFromJson: (jsonStr: string) => boolean;
  saveToLocalStorage: (name?: string) => void;
  loadFromLocalStorage: (name?: string) => boolean;

  // Studio State Machine & Navigation
  cadToolState: StudioToolState;
  setCadToolState: (state: StudioToolState) => void;
  abortActiveTool: () => void;

  // Studio Layers
  cadLayers: StudioLayer[];
  activeCadLayerId: string;
  setActiveCadLayerId: (id: string) => void;
  toggleLayerLock: (id: string) => void;
  toggleLayerVisibility: (id: string) => void;

  // Studio Toggles & Scale
  cadToggles: StudioViewportToggles;
  toggleCadSetting: (key: keyof StudioViewportToggles) => void;
  cadScale: string;
  setCadScale: (scale: string) => void;

  // Ribbon & Workspaces
  activeRibbonTab: string;
  setActiveRibbonTab: (tab: string) => void;
  cadWorkspace: 'Restaurant Layout' | 'Service View' | 'Architectural CAD';
  setCadWorkspace: (ws: 'Restaurant Layout' | 'Service View' | 'Architectural CAD') => void;

  // Command Window
  commandHistory: CommandLogEntry[];
  lastExecutedCommand: string;
  addCommandLog: (text: string, type?: 'info' | 'command' | 'prompt' | 'error') => void;
  executeCadCommand: (cmdString: string) => void;

  // Undo / Redo
  undoStack: LayoutHistorySnapshot[];
  redoStack: LayoutHistorySnapshot[];
  saveHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;
}

// Initial mock room setup
const createInitialRooms = (): FloorRoom[] => [
  {
    id: 'room-main',
    name: 'Glavna sala',
    canvasWidth: 1400,
    canvasHeight: 850,
    walls: [...MOCK_LAYOUT_STANDARD.canvasData.walls],
    doors: [...MOCK_LAYOUT_STANDARD.canvasData.doors],
    staticElements: [...MOCK_LAYOUT_STANDARD.canvasData.staticElements],
    zones: [...MOCK_LAYOUT_STANDARD.canvasData.zones],
    tables: [...MOCK_TABLES],
    annotations: [
      { id: 'ann-1', x: 200, y: 350, text: 'GLAVNA SALA', fontSize: 13, rotation: 0 },
      { id: 'ann-2', x: 1050, y: 150, text: 'ZONA BAR', fontSize: 13, rotation: 0 },
    ],
    dimensions: [
      { id: 'dim-1', start: { x: 50, y: 30 }, end: { x: 910, y: 30 }, valueCm: 860, label: 'Širina Sale: 8.60 m' },
    ],
    stickyNotes: [
      { id: 'sn-1', x: 440, y: 190, width: 140, height: 70, text: 'Rezervisano za event u subotu 20h', color: 'yellow' },
    ],
    tableStates: { ...MOCK_TABLE_STATES },
  },
  {
    id: 'room-terrace',
    name: 'Ljetna terasa',
    canvasWidth: 1400,
    canvasHeight: 850,
    walls: [
      { id: 'wt-1', start: { x: 60, y: 60 }, end: { x: 1340, y: 60 }, thickness: 12 },
      { id: 'wt-2', start: { x: 1340, y: 60 }, end: { x: 1340, y: 780 }, thickness: 12 },
      { id: 'wt-3', start: { x: 1340, y: 780 }, end: { x: 60, y: 780 }, thickness: 12 },
      { id: 'wt-4', start: { x: 60, y: 780 }, end: { x: 60, y: 60 }, thickness: 12 },
    ],
    doors: [
      { id: 'dt-1', x: 700, y: 780, width: 120, rotation: 0, swingDirection: 'sliding' },
    ],
    staticElements: [
      { id: 'elem-bar-ter', type: 'bar_straight', x: 100, y: 100, width: 320, height: 90, rotation: 0, label: 'Vanjski Koktel Šank' },
      { id: 'elem-plant-1', type: 'plant_planter', x: 500, y: 100, width: 80, height: 80, rotation: 0, label: 'Palma' },
      { id: 'elem-plant-2', type: 'plant_planter', x: 1200, y: 100, width: 80, height: 80, rotation: 0, label: 'Palma' },
    ],
    zones: [],
    tables: [
      { id: 'tbl-t1', tableNumber: 'TER-01', capacity: 4, shape: 'round', x: 140, y: 280, width: 90, height: 90, rotation: 0 },
      { id: 'tbl-t2', tableNumber: 'TER-02', capacity: 4, shape: 'round', x: 280, y: 280, width: 90, height: 90, rotation: 0 },
      { id: 'tbl-t3', tableNumber: 'TER-03', capacity: 4, shape: 'round', x: 420, y: 280, width: 90, height: 90, rotation: 0 },
      { id: 'tbl-t4', tableNumber: 'TER-04', capacity: 6, shape: 'rect', x: 600, y: 270, width: 130, height: 80, rotation: 0 },
      { id: 'tbl-t5', tableNumber: 'TER-05', capacity: 6, shape: 'rect', x: 800, y: 270, width: 130, height: 80, rotation: 0 },
    ],
    annotations: [
      { id: 'ann-t1', x: 140, y: 240, text: 'LJETNA TERASA - POGLED NA PARK', fontSize: 14, rotation: 0 },
    ],
    dimensions: [
      { id: 'dim-t1', start: { x: 60, y: 40 }, end: { x: 1340, y: 40 }, valueCm: 1280, label: 'Ukupna Dužina Terase: 12.8 m' },
    ],
    stickyNotes: [],
    tableStates: {
      'tbl-t1': { tableId: 'tbl-t1', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: new Date().toISOString() },
      'tbl-t2': { tableId: 'tbl-t2', restaurantId: 'rest-001', status: 'OCCUPIED', guestCount: 3, totalAmountPending: 48.5, lastStatusChange: new Date().toISOString() },
      'tbl-t3': { tableId: 'tbl-t3', restaurantId: 'rest-001', status: 'RESERVED', guestCount: 4, lastStatusChange: new Date().toISOString() },
      'tbl-t4': { tableId: 'tbl-t4', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: new Date().toISOString() },
      'tbl-t5': { tableId: 'tbl-t5', restaurantId: 'rest-001', status: 'BILL_PENDING', guestCount: 5, totalAmountPending: 112.0, lastStatusChange: new Date().toISOString() },
    },
  },
  {
    id: 'room-vip',
    name: 'VIP Salon',
    canvasWidth: 1400,
    canvasHeight: 850,
    walls: [
      { id: 'wv-1', start: { x: 100, y: 100 }, end: { x: 1300, y: 100 }, thickness: 14 },
      { id: 'wv-2', start: { x: 1300, y: 100 }, end: { x: 1300, y: 740 }, thickness: 14 },
      { id: 'wv-3', start: { x: 1300, y: 740 }, end: { x: 100, y: 740 }, thickness: 14 },
      { id: 'wv-4', start: { x: 100, y: 740 }, end: { x: 100, y: 100 }, thickness: 14 },
    ],
    doors: [
      { id: 'dv-1', x: 700, y: 740, width: 100, rotation: 0, swingDirection: 'double' },
    ],
    staticElements: [
      { id: 'elem-vip-bar', type: 'bar_corner', x: 150, y: 150, width: 280, height: 160, rotation: 0, label: 'VIP Lounge Bar' },
      { id: 'elem-billiard', type: 'billiard_table', x: 800, y: 200, width: 220, height: 120, rotation: 0, label: 'Bilijar Sto' },
      { id: 'elem-tv', type: 'tv_display', x: 650, y: 105, width: 120, height: 20, rotation: 0, label: 'OLED 85" Display' },
    ],
    zones: [],
    tables: [
      { id: 'tbl-v1', tableNumber: 'VIP-01', capacity: 8, shape: 'booth', x: 200, y: 440, width: 160, height: 110, rotation: 0 },
      { id: 'tbl-v2', tableNumber: 'VIP-02', capacity: 10, shape: 'round', x: 520, y: 430, width: 140, height: 140, rotation: 0 },
      { id: 'tbl-v3', tableNumber: 'VIP-03', capacity: 6, shape: 'rect', x: 860, y: 440, width: 140, height: 90, rotation: 0 },
    ],
    annotations: [
      { id: 'ann-v1', x: 200, y: 390, text: 'EKSKLUZIVNI VIP SALON & CLUB', fontSize: 15, rotation: 0 },
    ],
    dimensions: [],
    stickyNotes: [
      { id: 'sn-v1', x: 520, y: 340, width: 160, height: 70, text: 'Zatvorena degustacija vina od 21h', color: 'pink' },
    ],
    tableStates: {
      'tbl-v1': { tableId: 'tbl-v1', restaurantId: 'rest-001', status: 'OCCUPIED', guestCount: 6, totalAmountPending: 240.0, lastStatusChange: new Date().toISOString() },
      'tbl-v2': { tableId: 'tbl-v2', restaurantId: 'rest-001', status: 'RESERVED', guestCount: 8, lastStatusChange: new Date().toISOString() },
      'tbl-v3': { tableId: 'tbl-v3', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: new Date().toISOString() },
    },
  },
];

export const useFloorPlanStore = create<FloorPlanState>((set, get) => {
  const initialRooms = createInitialRooms();
  const activeRoom = initialRooms[0];

  return {
    restaurantId: null,
    venueName: MOCK_RESTAURANT.name,
    venueType: 'Restoran & Lounge',
    currency: 'KM',
    activeFloor: null,
    activeLayout: MOCK_LAYOUT_STANDARD,
    tables: activeRoom.tables,
    tableStates: activeRoom.tableStates,
    activeOrders: {},
    annotations: activeRoom.annotations,
    dimensions: activeRoom.dimensions,
    stickyNotes: activeRoom.stickyNotes,
    activityEvents: [
      {
        id: 'act-1',
        tableId: 'tbl-2',
        tableNumber: 'T-02',
        type: 'ORDER_PLACED',
        title: 'Nova Narudžba',
        description: '2x Teleći medaljoni, 1x Vranac Pro Corde',
        amount: 62.0,
        timestamp: 'Prije 2 min',
        status: 'PENDING',
      },
      {
        id: 'act-2',
        tableId: 'tbl-5',
        tableNumber: 'T-05',
        type: 'BILL_REQUESTED',
        title: 'Zahtjev za Račun',
        description: 'Sto T-05 traži kartično plaćanje',
        amount: 148.5,
        timestamp: 'Prije 4 min',
        status: 'PENDING',
      },
    ],
    selectedTableId: null,
    selectedWallId: null,
    selectedElementId: null,
    selectedAnnotationId: null,
    selectedDimensionId: null,
    selectedStickyNoteId: null,
    zoomLevel: 1,
    panOffset: { x: 0, y: 0 },
    isEditorMode: true, // Default to Layout Builder Editor mode
    isFullscreenCAD: false,
    activeEditorTool: 'select',
    activeFilterStatus: 'ALL',
    blueprintTheme: 'blueprint', // Default theme: Blueprint
    isOnboardingOpen: false,
    sidebarActiveTab: 'tables',
    clipboardTable: null,
    pendingTableShape: 'rect',
    pendingTableCapacity: 4,
    pendingTableRotation: 0,

    // Multi-Room State
    rooms: initialRooms,
    activeRoomId: activeRoom.id,
    drawingTabs: initialRooms.map((r) => r.name),
    activeDrawingTab: activeRoom.name,

    // Studio Defaults
    cadToolState: 'IDLE_SELECT',
    cadLayers: DEFAULT_CAD_LAYERS,
    activeCadLayerId: 'walls',
    cadToggles: DEFAULT_CAD_TOGGLES,
    cadScale: '1:50',
    activeRibbonTab: 'Home',
    cadWorkspace: 'Restaurant Layout',
    commandHistory: DEFAULT_COMMAND_LOGS,
    lastExecutedCommand: 'LAYOUT_READY',
    undoStack: [],
    redoStack: [],

    // Multi-Room Management
    addRoom: (name: string) => {
      const state = get();
      // 1. Save current active room state
      const currentRoomIndex = state.rooms.findIndex((r) => r.id === state.activeRoomId);
      const updatedRooms = [...state.rooms];
      if (currentRoomIndex !== -1 && state.activeLayout) {
        updatedRooms[currentRoomIndex] = {
          ...updatedRooms[currentRoomIndex],
          walls: state.activeLayout.canvasData.walls || [],
          doors: state.activeLayout.canvasData.doors || [],
          staticElements: state.activeLayout.canvasData.staticElements || [],
          zones: state.activeLayout.canvasData.zones || [],
          tables: state.tables,
          annotations: state.annotations,
          dimensions: state.dimensions,
          stickyNotes: state.stickyNotes,
          tableStates: state.tableStates,
        };
      }

      // 2. IMPORTANT REQUIREMENT:
      // When user clicks "+ Dodaj novi tab", create a completely NEW, EMPTY canvas (object from scratch)
      const newRoomName = name.trim() || `Prostorija ${state.rooms.length + 1}`;
      const newRoomId = `room-${Date.now().toString(36)}`;
      const emptyRoom: FloorRoom = {
        id: newRoomId,
        name: newRoomName,
        canvasWidth: 1400,
        canvasHeight: 850,
        walls: [],
        doors: [],
        staticElements: [],
        zones: [],
        tables: [],
        annotations: [],
        dimensions: [],
        stickyNotes: [],
        tableStates: {},
      };

      const finalRooms = [...updatedRooms, emptyRoom];
      const emptyLayout: LayoutPreset = {
        id: `layout-${newRoomId}`,
        restaurantId: state.restaurantId || 'rest-001',
        floorId: 'floor-01',
        name: newRoomName,
        isActive: true,
        calculatedCapacity: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        canvasData: {
          version: '2.0.0',
          gridSize: 20,
          snapToGrid: true,
          canvasWidth: 1400,
          canvasHeight: 850,
          walls: [],
          doors: [],
          staticElements: [],
          zones: [],
        },
      };

      set({
        rooms: finalRooms,
        activeRoomId: newRoomId,
        drawingTabs: finalRooms.map((r) => r.name),
        activeDrawingTab: newRoomName,
        tables: [],
        tableStates: {},
        annotations: [],
        dimensions: [],
        stickyNotes: [],
        activeLayout: emptyLayout,
        selectedTableId: null,
        selectedWallId: null,
        selectedElementId: null,
        selectedAnnotationId: null,
        selectedDimensionId: null,
      });

      state.addCommandLog(`TAB: Kreirana nova prazna prostorija "${newRoomName}". Platno je spremno od nule.`, 'info');
    },

    switchRoom: (roomId: string) => {
      const state = get();
      if (state.activeRoomId === roomId) return;

      // Save current room
      const currentRoomIndex = state.rooms.findIndex((r) => r.id === state.activeRoomId);
      const updatedRooms = [...state.rooms];
      if (currentRoomIndex !== -1 && state.activeLayout) {
        updatedRooms[currentRoomIndex] = {
          ...updatedRooms[currentRoomIndex],
          walls: state.activeLayout.canvasData.walls || [],
          doors: state.activeLayout.canvasData.doors || [],
          staticElements: state.activeLayout.canvasData.staticElements || [],
          zones: state.activeLayout.canvasData.zones || [],
          tables: state.tables,
          annotations: state.annotations,
          dimensions: state.dimensions,
          stickyNotes: state.stickyNotes,
          tableStates: state.tableStates,
        };
      }

      const targetRoom = updatedRooms.find((r) => r.id === roomId);
      if (!targetRoom) return;

      const targetLayout: LayoutPreset = {
        id: `layout-${targetRoom.id}`,
        restaurantId: state.restaurantId || 'rest-001',
        floorId: 'floor-01',
        name: targetRoom.name,
        isActive: true,
        calculatedCapacity: targetRoom.tables.reduce((sum, t) => sum + (t.capacity || 0), 0),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        canvasData: {
          version: '2.0.0',
          gridSize: 20,
          snapToGrid: true,
          canvasWidth: targetRoom.canvasWidth || 1400,
          canvasHeight: targetRoom.canvasHeight || 850,
          walls: targetRoom.walls || [],
          doors: targetRoom.doors || [],
          staticElements: targetRoom.staticElements || [],
          zones: targetRoom.zones || [],
        },
      };

      set({
        rooms: updatedRooms,
        activeRoomId: targetRoom.id,
        activeDrawingTab: targetRoom.name,
        activeLayout: targetLayout,
        tables: targetRoom.tables || [],
        tableStates: targetRoom.tableStates || {},
        annotations: targetRoom.annotations || [],
        dimensions: targetRoom.dimensions || [],
        stickyNotes: targetRoom.stickyNotes || [],
        selectedTableId: null,
        selectedWallId: null,
        selectedElementId: null,
        selectedAnnotationId: null,
        selectedDimensionId: null,
        selectedStickyNoteId: null,
      });

      state.addCommandLog(`TAB: Učitana prostorija "${targetRoom.name}".`, 'info');
    },

    deleteRoom: (roomId: string) => {
      const state = get();
      if (state.rooms.length <= 1) {
        state.addCommandLog('GREŠKA: Ne možete obrisati jedinu prostoriju u projektu.', 'error');
        return;
      }
      const filtered = state.rooms.filter((r) => r.id !== roomId);
      const nextRoom = filtered[0];
      set({ rooms: filtered, drawingTabs: filtered.map((r) => r.name) });
      state.switchRoom(nextRoom.id);
      state.addCommandLog('TAB: Prostorija obrisana.', 'info');
    },

    renameRoom: (roomId: string, newName: string) => {
      const state = get();
      const updated = state.rooms.map((r) => (r.id === roomId ? { ...r, name: newName } : r));
      set({
        rooms: updated,
        drawingTabs: updated.map((r) => r.name),
        activeDrawingTab: state.activeRoomId === roomId ? newName : state.activeDrawingTab,
      });
      state.addCommandLog(`TAB: Prostorija preimenovana u "${newName}".`, 'info');
    },

    setActiveDrawingTab: (tab: string) => {
      const state = get();
      const foundRoom = state.rooms.find((r) => r.name === tab);
      if (foundRoom) {
        state.switchRoom(foundRoom.id);
      } else {
        set({ activeDrawingTab: tab });
      }
    },

    addDrawingTab: (title: string) => {
      get().addRoom(title);
    },

    initializeFloor: (restaurantId, floor, layout, tables, initialStates) => {
      const state = get();
      const initialStatesMap: Record<string, TableLiveState> = {};
      initialStates.forEach((st) => {
        initialStatesMap[st.tableId] = st;
      });

      tables.forEach((t) => {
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
        activeFloor: floor,
        venueName: MOCK_RESTAURANT.name,
        currency: 'KM',
      });
    },

    setVenueInfo: (name, type, currency) => {
      set({ venueName: name, venueType: type, currency });
    },

    setIsOnboardingOpen: (open) => set({ isOnboardingOpen: open }),
    setIsFullscreenCAD: (enabled) => set({ isFullscreenCAD: enabled }),

    setupNewVenue: (name, type, currency, startFromScratch) => {
      const state = get();
      state.setVenueInfo(name, type, currency);
      if (startFromScratch) {
        state.clearEntireCanvas();
        set({ isEditorMode: true, activeEditorTool: 'select', isOnboardingOpen: false });
      } else {
        set({ isEditorMode: false, isOnboardingOpen: false });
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
        selectedDimensionId: null,
        selectedStickyNoteId: null,
      });
    },

    setSelectedWall: (wallId) => {
      set({
        selectedWallId: wallId,
        selectedTableId: null,
        selectedElementId: null,
        selectedAnnotationId: null,
        selectedDimensionId: null,
        selectedStickyNoteId: null,
      });
    },

    setSelectedElement: (elementId) => {
      set({
        selectedElementId: elementId,
        selectedTableId: null,
        selectedWallId: null,
        selectedAnnotationId: null,
        selectedDimensionId: null,
        selectedStickyNoteId: null,
      });
    },

    setSelectedAnnotation: (id) => {
      set({
        selectedAnnotationId: id,
        selectedTableId: null,
        selectedWallId: null,
        selectedElementId: null,
        selectedDimensionId: null,
        selectedStickyNoteId: null,
      });
    },

    setSelectedDimension: (id) => {
      set({
        selectedDimensionId: id,
        selectedTableId: null,
        selectedWallId: null,
        selectedElementId: null,
        selectedAnnotationId: null,
        selectedStickyNoteId: null,
      });
    },

    setSelectedStickyNote: (id) => {
      set({
        selectedStickyNoteId: id,
        selectedTableId: null,
        selectedWallId: null,
        selectedElementId: null,
        selectedAnnotationId: null,
        selectedDimensionId: null,
      });
    },

    setZoomLevel: (zoom) => set({ zoomLevel: Math.max(0.3, Math.min(3, zoom)) }),
    setPanOffset: (offset) => set({ panOffset: offset }),
    setEditorMode: (enabled) => set({ isEditorMode: enabled }),

    // Integration from Editor to Live Operations
    activateLiveMode: () => {
      const state = get();
      state.saveHistorySnapshot();

      // Ensure all tables in current room have live states
      const updatedStates = { ...state.tableStates };
      state.tables.forEach((t) => {
        if (!updatedStates[t.id]) {
          updatedStates[t.id] = {
            tableId: t.id,
            restaurantId: state.restaurantId || 'rest-001',
            status: 'FREE',
            guestCount: 0,
            lastStatusChange: new Date().toISOString(),
          };
        }
      });

      set({
        isEditorMode: false,
        activeEditorTool: 'select',
        cadToolState: 'IDLE_SELECT',
        selectedTableId: null,
        selectedWallId: null,
        selectedElementId: null,
        selectedAnnotationId: null,
        tableStates: updatedStates,
      });

      state.addCommandLog('LIVE REŽIM: Tlocrt sačuvan i aktiviran! Interaktivni nadzor stolova je uključen.', 'info');
    },

    activateEditorMode: () => {
      set({ isEditorMode: true, activeEditorTool: 'select' });
      get().addCommandLog('EDITOR REŽIM: Alati za dizajn i modifikaciju tlocrta su aktivirani.', 'info');
    },

    setActiveEditorTool: (tool) => set({ activeEditorTool: tool }),
    setStatusFilter: (status) => set({ activeFilterStatus: status }),
    setPendingTableTemplate: (shape, capacity, rotation = 0) =>
      set({ pendingTableShape: shape, pendingTableCapacity: capacity, pendingTableRotation: rotation }),
    setPendingTableRotation: (rotation) => set({ pendingTableRotation: rotation }),

    onRemoteStateReceived: (updatedState) => {
      set((s) => ({
        tableStates: { ...s.tableStates, [updatedState.tableId]: updatedState },
      }));
    },

    updateTableStatusOptimistic: async (tableId, newStatus, metadata, syncCallback) => {
      const state = get();
      const prev = state.tableStates[tableId];
      const next: TableLiveState = {
        ...(prev || {
          tableId,
          restaurantId: state.restaurantId || 'rest-001',
          guestCount: 0,
          lastStatusChange: new Date().toISOString(),
        }),
        ...metadata,
        status: newStatus,
        lastStatusChange: new Date().toISOString(),
      };

      set((s) => ({
        tableStates: { ...s.tableStates, [tableId]: next },
      }));

      if (syncCallback) {
        try {
          await syncCallback(next);
        } catch (e) {
          console.error(e);
        }
      }
    },

    addOrderForTable: (tableId, order) => {
      const state = get();
      const cur = state.activeOrders[tableId] || [];
      const updated = [...cur, order];
      const prevTotal = state.tableStates[tableId]?.totalAmountPending || 0;
      const nextTotal = prevTotal + order.totalAmount;

      const nextState: TableLiveState = {
        ...(state.tableStates[tableId] || {
          tableId,
          restaurantId: state.restaurantId || 'rest-001',
          lastStatusChange: new Date().toISOString(),
        }),
        status: 'OCCUPIED',
        guestCount: state.tableStates[tableId]?.guestCount || 2,
        totalAmountPending: nextTotal,
        posTicketId: `ORD-${Date.now().toString().slice(-4)}`,
        lastStatusChange: new Date().toISOString(),
      };

      set({
        activeOrders: { ...state.activeOrders, [tableId]: updated },
        tableStates: { ...state.tableStates, [tableId]: nextState },
      });
    },

    addOrderItemQuick: (tableId, name, price, category) => {
      const state = get();
      const table = state.tables.find((t) => t.id === tableId);
      const tableNum = table ? table.tableNumber : tableId;
      const newOrder: TableOrder = {
        id: `ord-${Date.now().toString(36)}`,
        tableId,
        tableNumber: tableNum,
        items: [
          {
            item: {
              id: `item-${Date.now()}`,
              name,
              price,
              category,
              description: '',
              imageUrl: '',
              isAvailable: true,
            },
            quantity: 1,
          },
        ],
        totalAmount: price,
        status: 'RECEIVED',
        createdAt: new Date().toISOString(),
      };

      state.addOrderForTable(tableId, newOrder);
      state.addCommandLog(`NARUDŽBA: Dodato "${name}" (${price.toFixed(2)} KM) na sto ${tableNum}.`, 'info');
    },

    settleTableBill: (tableId) => {
      const state = get();
      const current = state.tableStates[tableId];
      if (!current) return;

      const nextState: TableLiveState = {
        ...current,
        status: 'FREE',
        guestCount: 0,
        totalAmountPending: 0,
        posTicketId: null,
        lastStatusChange: new Date().toISOString(),
      };

      const updatedOrders = { ...state.activeOrders };
      delete updatedOrders[tableId];

      set({
        tableStates: { ...state.tableStates, [tableId]: nextState },
        activeOrders: updatedOrders,
      });

      state.addCommandLog(`RAČUN: Sto ${tableId} je naplaćen i oslobođen.`, 'info');
    },

    updateOrderStatus: (tableId, orderId, status) => {
      const state = get();
      const list = state.activeOrders[tableId] || [];
      const updated = list.map((o) => (o.id === orderId ? { ...o, status } : o));
      set({ activeOrders: { ...state.activeOrders, [tableId]: updated } });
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
        activityEvents: s.activityEvents.map((e) => (e.id === eventId ? { ...e, status: 'RESOLVED' } : e)),
      }));
    },

    clearActivityEvents: () => set({ activityEvents: [] }),

    // Owner Table Operations
    addNewTable: (x, y, customShape, customCapacity, customRotation) => {
      const state = get();
      state.saveHistorySnapshot();

      const shape = customShape || state.pendingTableShape;
      const capacity = customCapacity !== undefined ? customCapacity : state.pendingTableCapacity;
      const rotation = customRotation !== undefined ? customRotation : state.pendingTableRotation;

      let width = 80;
      let height = 80;
      if (shape === 'round') {
        width = capacity >= 6 ? 110 : 85;
        height = width;
      } else if (shape === 'rect') {
        width = capacity >= 6 ? 130 : 100;
        height = 75;
      } else if (shape === 'square') {
        width = 70;
        height = 70;
      } else if (shape === 'booth') {
        width = 120;
        height = 80;
      } else if (shape === 'bar_stool') {
        width = 45;
        height = 45;
      }

      const tableNumber = `T-${state.tables.length + 1 < 10 ? '0' : ''}${state.tables.length + 1}`;
      const newTable: CanvasTable = {
        id: `tbl-${Date.now().toString(36)}`,
        tableNumber,
        shape,
        capacity,
        x: Math.round(x - width / 2),
        y: Math.round(y - height / 2),
        width,
        height,
        rotation,
        radius: shape === 'round' ? width / 2 : undefined,
      };

      const newTableState: TableLiveState = {
        tableId: newTable.id,
        restaurantId: state.restaurantId || 'rest-001',
        status: 'FREE',
        guestCount: 0,
        lastStatusChange: new Date().toISOString(),
      };

      set({
        tables: [...state.tables, newTable],
        tableStates: { ...state.tableStates, [newTable.id]: newTableState },
        selectedTableId: newTable.id,
      });

      state.addCommandLog(`TABLE: Dodat sto ${tableNumber} (${shape}, ${capacity}p).`, 'info');
      return newTable.id;
    },

    updateTablePosition: (tableId, x, y) => {
      set((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? { ...t, x, y } : t)),
      }));
    },

    updateTableRotation: (tableId, deltaAngle) => {
      get().saveHistorySnapshot();
      set((s) => ({
        tables: s.tables.map((t) =>
          t.id === tableId ? { ...t, rotation: (t.rotation + deltaAngle + 360) % 360 } : t
        ),
      }));
    },

    setTableExactRotation: (tableId, angle) => {
      get().saveHistorySnapshot();
      set((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? { ...t, rotation: (angle + 360) % 360 } : t)),
      }));
    },

    updateTableDimensions: (tableId, width, height) => {
      set((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? { ...t, width, height } : t)),
      }));
    },

    updateTableCapacity: (tableId, capacity) => {
      set((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? { ...t, capacity } : t)),
      }));
    },

    updateTableRadius: (tableId, radius) => {
      const diameter = radius * 2;
      set((s) => ({
        tables: s.tables.map((t) =>
          t.id === tableId ? { ...t, width: diameter, height: diameter, radius } : t
        ),
      }));
    },

    updateTableShape: (tableId, shape) => {
      set((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? { ...t, shape } : t)),
      }));
    },

    updateTableDetails: (tableId, updates) => {
      set((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? { ...t, ...updates } : t)),
      }));
    },

    toggleTableLock: (tableId) => {
      set((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? { ...t, isLocked: !t.isLocked } : t)),
      }));
    },

    duplicateTable: (tableId) => {
      const state = get();
      const target = state.tables.find((t) => t.id === tableId);
      if (!target) return null;

      const dupId = state.addNewTable(
        target.x + 30,
        target.y + 30,
        target.shape,
        target.capacity,
        target.rotation
      );
      return dupId;
    },

    copySelectedTable: () => {
      const state = get();
      if (!state.selectedTableId) return;
      const target = state.tables.find((t) => t.id === state.selectedTableId);
      if (target) set({ clipboardTable: target });
    },

    pasteTable: (targetPosition) => {
      const state = get();
      if (!state.clipboardTable) return null;
      const posX = targetPosition ? targetPosition.x : state.clipboardTable.x + 40;
      const posY = targetPosition ? targetPosition.y : state.clipboardTable.y + 40;
      return state.addNewTable(posX, posY, state.clipboardTable.shape, state.clipboardTable.capacity, state.clipboardTable.rotation);
    },

    deleteTable: (tableId) => {
      const state = get();
      state.saveHistorySnapshot();
      set({
        tables: state.tables.filter((t) => t.id !== tableId),
        selectedTableId: null,
      });
    },

    // Wall Operations
    addNewWall: (start, end, isPartition = false) => {
      const state = get();
      state.saveHistorySnapshot();
      const newWall: WallSegment = {
        id: `w-${Date.now().toString(36)}`,
        start,
        end,
        thickness: isPartition ? 8 : 14,
        isPartition,
      };

      const curWalls = state.activeLayout?.canvasData?.walls || [];
      const updatedLayout: LayoutPreset = {
        ...(state.activeLayout || MOCK_LAYOUT_STANDARD),
        canvasData: {
          ...(state.activeLayout?.canvasData || MOCK_LAYOUT_STANDARD.canvasData),
          walls: [...curWalls, newWall],
        },
      };

      set({ activeLayout: updatedLayout, selectedWallId: newWall.id });
      state.addCommandLog(`WALL: Zid iscrtan (${Math.round(Math.hypot(end.x - start.x, end.y - start.y))}px).`, 'info');
    },

    updateWallEndpoints: (wallId, start, end) => {
      const state = get();
      if (!state.activeLayout) return;
      const walls = state.activeLayout.canvasData.walls.map((w) =>
        w.id === wallId ? { ...w, start, end } : w
      );
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, walls },
        },
      });
    },

    updateWallThickness: (wallId, thickness) => {
      const state = get();
      if (!state.activeLayout) return;
      const walls = state.activeLayout.canvasData.walls.map((w) =>
        w.id === wallId ? { ...w, thickness } : w
      );
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, walls },
        },
      });
    },

    updateWallDetails: (wallId, updates) => {
      const state = get();
      if (!state.activeLayout) return;
      const walls = state.activeLayout.canvasData.walls.map((w) =>
        w.id === wallId ? { ...w, ...updates } : w
      );
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, walls },
        },
      });
    },

    deleteWall: (wallId) => {
      const state = get();
      state.saveHistorySnapshot();
      if (!state.activeLayout) return;
      const walls = state.activeLayout.canvasData.walls.filter((w) => w.id !== wallId);
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, walls },
        },
        selectedWallId: null,
      });
    },

    // Static Elements
    addNewStaticElement: (type, label, x = 300, y = 300, width = 120, height = 80) => {
      const state = get();
      state.saveHistorySnapshot();

      // Reasonable default dimensions depending on element type
      let elemW = width;
      let elemH = height;
      if (type === 'bar_straight') { elemW = 280; elemH = 80; }
      else if (type === 'bar_corner') { elemW = 220; elemH = 160; }
      else if (type === 'pos_counter') { elemW = 75; elemH = 75; }
      else if (type === 'kitchen_pass') { elemW = 240; elemH = 70; }
      else if (type === 'drink_showcase') { elemW = 120; elemH = 60; }
      else if (type === 'storage_room') { elemW = 160; elemH = 120; }
      else if (type === 'wc_male' || type === 'wc_female' || type === 'wc_accessible') { elemW = 90; elemH = 90; }
      else if (type === 'entrance_main') { elemW = 140; elemH = 50; }
      else if (type === 'emergency_exit') { elemW = 100; elemH = 40; }
      else if (type === 'kids_corner') { elemW = 180; elemH = 140; }
      else if (type === 'stage') { elemW = 240; elemH = 140; }
      else if (type === 'billiard_table') { elemW = 200; elemH = 110; }
      else if (type === 'plant_planter') { elemW = 60; elemH = 60; }
      else if (type === 'partition_screen') { elemW = 160; elemH = 25; }
      else if (type === 'tv_display') { elemW = 110; elemH = 20; }
      else if (type === 'door_single') { elemW = 80; elemH = 80; }
      else if (type === 'door_double') { elemW = 140; elemH = 80; }
      else if (type === 'door_sliding') { elemW = 100; elemH = 30; }
      else if (type === 'door_glass_patio') { elemW = 160; elemH = 35; }
      else if (type === 'window_standard') { elemW = 90; elemH = 25; }
      else if (type === 'window_panoramic') { elemW = 180; elemH = 25; }
      else if (type === 'window_corner') { elemW = 90; elemH = 90; }

      const newElement: StaticElement = {
        id: `elem-${Date.now().toString(36)}`,
        type,
        x,
        y,
        width: elemW,
        height: elemH,
        rotation: 0,
        label,
      };

      const curElements = state.activeLayout?.canvasData?.staticElements || [];
      const updatedLayout: LayoutPreset = {
        ...(state.activeLayout || MOCK_LAYOUT_STANDARD),
        canvasData: {
          ...(state.activeLayout?.canvasData || MOCK_LAYOUT_STANDARD.canvasData),
          staticElements: [...curElements, newElement],
        },
      };

      set({ activeLayout: updatedLayout, selectedElementId: newElement.id });
      state.addCommandLog(`INSERT: Dodat element "${label}".`, 'info');
    },

    updateStaticElementPosition: (elementId, x, y) => {
      const state = get();
      if (!state.activeLayout) return;
      const staticElements = state.activeLayout.canvasData.staticElements.map((e) =>
        e.id === elementId ? { ...e, x, y } : e
      );
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, staticElements },
        },
      });
    },

    updateStaticElementDimensions: (elementId, width, height) => {
      const state = get();
      if (!state.activeLayout) return;
      const staticElements = state.activeLayout.canvasData.staticElements.map((e) =>
        e.id === elementId ? { ...e, width, height } : e
      );
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, staticElements },
        },
      });
    },

    updateStaticElementRotation: (elementId, deltaAngle) => {
      const state = get();
      if (!state.activeLayout) return;
      const staticElements = state.activeLayout.canvasData.staticElements.map((e) =>
        e.id === elementId ? { ...e, rotation: (e.rotation + deltaAngle + 360) % 360 } : e
      );
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, staticElements },
        },
      });
    },

    setStaticElementExactRotation: (elementId, angle) => {
      const state = get();
      if (!state.activeLayout) return;
      const staticElements = state.activeLayout.canvasData.staticElements.map((e) =>
        e.id === elementId ? { ...e, rotation: (angle + 360) % 360 } : e
      );
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, staticElements },
        },
      });
    },

    updateStaticElementDetails: (elementId, updates) => {
      const state = get();
      if (!state.activeLayout) return;
      const staticElements = state.activeLayout.canvasData.staticElements.map((e) =>
        e.id === elementId ? { ...e, ...updates } : e
      );
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, staticElements },
        },
      });
    },

    deleteStaticElement: (elementId) => {
      const state = get();
      state.saveHistorySnapshot();
      if (!state.activeLayout) return;
      const staticElements = state.activeLayout.canvasData.staticElements.filter((e) => e.id !== elementId);
      set({
        activeLayout: {
          ...state.activeLayout,
          canvasData: { ...state.activeLayout.canvasData, staticElements },
        },
        selectedElementId: null,
      });
    },

    // Annotations
    addNewAnnotation: (x, y, text = 'OZNAKA', fontSize = 13) => {
      const state = get();
      state.saveHistorySnapshot();
      const newAnn: TextAnnotation = {
        id: `ann-${Date.now().toString(36)}`,
        x,
        y,
        text,
        fontSize,
        rotation: 0,
      };
      set({ annotations: [...state.annotations, newAnn], selectedAnnotationId: newAnn.id });
      state.addCommandLog(`ANNOTATE: Dodata oznaka "${text}".`, 'info');
      return newAnn.id;
    },

    updateAnnotation: (id, updates) => {
      set((s) => ({
        annotations: s.annotations.map((a) => (a.id === id ? { ...a, ...updates } : a)),
      }));
    },

    deleteAnnotation: (id) => {
      set((s) => ({
        annotations: s.annotations.filter((a) => a.id !== id),
        selectedAnnotationId: null,
      }));
    },

    // Dimensions
    addNewDimension: (start, end, valueCm, label) => {
      const state = get();
      state.saveHistorySnapshot();
      const computedCm = valueCm || Math.round(Math.hypot(end.x - start.x, end.y - start.y) * 1.5);
      const computedLabel = label || `${(computedCm / 100).toFixed(2)} m`;
      const newDim: DimensionLine = {
        id: `dim-${Date.now().toString(36)}`,
        start,
        end,
        valueCm: computedCm,
        label: computedLabel,
      };
      set({ dimensions: [...state.dimensions, newDim], selectedDimensionId: newDim.id });
      state.addCommandLog(`ANNOTATE: Dodata kotna linija ${computedLabel}.`, 'info');
      return newDim.id;
    },

    updateDimension: (id, updates) => {
      set((s) => ({
        dimensions: s.dimensions.map((d) => (d.id === id ? { ...d, ...updates } : d)),
      }));
    },

    deleteDimension: (id) => {
      set((s) => ({
        dimensions: s.dimensions.filter((d) => d.id !== id),
        selectedDimensionId: null,
      }));
    },

    // Sticky Notes
    addNewStickyNote: (x, y, text, color = 'yellow') => {
      const state = get();
      state.saveHistorySnapshot();
      const newNote: StickyNote = {
        id: `sn-${Date.now().toString(36)}`,
        x,
        y,
        width: 140,
        height: 80,
        text,
        color,
      };
      set({ stickyNotes: [...state.stickyNotes, newNote], selectedStickyNoteId: newNote.id });
      state.addCommandLog(`ANNOTATE: Dodata bilješka.`, 'info');
      return newNote.id;
    },

    updateStickyNote: (id, updates) => {
      set((s) => ({
        stickyNotes: s.stickyNotes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
      }));
    },

    deleteStickyNote: (id) => {
      set((s) => ({
        stickyNotes: s.stickyNotes.filter((n) => n.id !== id),
        selectedStickyNoteId: null,
      }));
    },

    // Canvas Clear & Reset
    clearEntireCanvas: () => {
      const state = get();
      state.saveHistorySnapshot();
      const emptyLayout: LayoutPreset = {
        ...(state.activeLayout || MOCK_LAYOUT_STANDARD),
        canvasData: {
          ...(state.activeLayout?.canvasData || MOCK_LAYOUT_STANDARD.canvasData),
          walls: [],
          doors: [],
          staticElements: [],
          zones: [],
        },
      };
      set({
        tables: [],
        tableStates: {},
        annotations: [],
        dimensions: [],
        stickyNotes: [],
        activeLayout: emptyLayout,
        selectedTableId: null,
        selectedWallId: null,
        selectedElementId: null,
      });
      state.addCommandLog('CLEAR: Platno očišćeno.', 'info');
    },

    resetToDefaultLayout: () => {
      const initialRooms = createInitialRooms();
      const main = initialRooms[0];
      set({
        rooms: initialRooms,
        activeRoomId: main.id,
        drawingTabs: initialRooms.map((r) => r.name),
        activeDrawingTab: main.name,
        tables: main.tables,
        tableStates: main.tableStates,
        annotations: main.annotations,
        dimensions: main.dimensions,
        stickyNotes: main.stickyNotes,
        activeLayout: MOCK_LAYOUT_STANDARD,
      });
      get().addCommandLog('RESET: Vraćeno na početni restoranski šablon.', 'info');
    },

    // Import / Export System
    exportLayoutToJson: () => {
      const state = get();
      // Ensure active room is up to date in rooms array
      const currentRoomIndex = state.rooms.findIndex((r) => r.id === state.activeRoomId);
      const updatedRooms = [...state.rooms];
      if (currentRoomIndex !== -1 && state.activeLayout) {
        updatedRooms[currentRoomIndex] = {
          ...updatedRooms[currentRoomIndex],
          walls: state.activeLayout.canvasData.walls || [],
          doors: state.activeLayout.canvasData.doors || [],
          staticElements: state.activeLayout.canvasData.staticElements || [],
          zones: state.activeLayout.canvasData.zones || [],
          tables: state.tables,
          annotations: state.annotations,
          dimensions: state.dimensions,
          stickyNotes: state.stickyNotes,
          tableStates: state.tableStates,
        };
      }

      const projectData = {
        app: 'RestoPlan Architect Studio',
        version: '2.4.0',
        exportedAt: new Date().toISOString(),
        venueName: state.venueName,
        venueType: state.venueType,
        currency: state.currency,
        activeRoomId: state.activeRoomId,
        rooms: updatedRooms,
      };

      const jsonString = JSON.stringify(projectData, null, 2);

      // Trigger file download
      if (typeof window !== 'undefined') {
        try {
          const blob = new Blob([jsonString], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          const safeName = (state.venueName || 'restoran').toLowerCase().replace(/[^a-z0-9]/g, '_');
          link.href = url;
          link.download = `${safeName}_floorplan_${Date.now()}.json`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);

          // Save to LocalStorage as well
          localStorage.setItem('restoplan_last_export', jsonString);
        } catch (e) {
          console.error('Download error:', e);
        }
      }

      state.addCommandLog('EXPORT: Tlocrt restorana uspešno eksportovan u JSON datoteku.', 'info');
      return jsonString;
    },

    importLayoutFromJson: (jsonStr: string) => {
      const state = get();
      try {
        const parsed = JSON.parse(jsonStr);
        if (!parsed.rooms || !Array.isArray(parsed.rooms) || parsed.rooms.length === 0) {
          state.addCommandLog('GREŠKA: Neispravna struktura JSON datoteke tlocrta.', 'error');
          return false;
        }

        const rooms: FloorRoom[] = parsed.rooms;
        const targetRoom = rooms.find((r) => r.id === parsed.activeRoomId) || rooms[0];

        const targetLayout: LayoutPreset = {
          id: `layout-${targetRoom.id}`,
          restaurantId: state.restaurantId || 'rest-001',
          floorId: 'floor-01',
          name: targetRoom.name,
          isActive: true,
          calculatedCapacity: targetRoom.tables.reduce((sum, t) => sum + (t.capacity || 0), 0),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          canvasData: {
            version: '2.0.0',
            gridSize: 20,
            snapToGrid: true,
            canvasWidth: targetRoom.canvasWidth || 1400,
            canvasHeight: targetRoom.canvasHeight || 850,
            walls: targetRoom.walls || [],
            doors: targetRoom.doors || [],
            staticElements: targetRoom.staticElements || [],
            zones: targetRoom.zones || [],
          },
        };

        set({
          rooms,
          activeRoomId: targetRoom.id,
          drawingTabs: rooms.map((r) => r.name),
          activeDrawingTab: targetRoom.name,
          activeLayout: targetLayout,
          tables: targetRoom.tables || [],
          tableStates: targetRoom.tableStates || {},
          annotations: targetRoom.annotations || [],
          dimensions: targetRoom.dimensions || [],
          stickyNotes: targetRoom.stickyNotes || [],
          venueName: parsed.venueName || state.venueName,
          currency: parsed.currency || state.currency,
          selectedTableId: null,
          selectedWallId: null,
          selectedElementId: null,
        });

        state.addCommandLog(`IMPORT: Uspešno uvezen projekat sa ${rooms.length} prostorija!`, 'info');
        return true;
      } catch (err) {
        state.addCommandLog('GREŠKA: Nije moguće pročitati JSON datoteku.', 'error');
        return false;
      }
    },

    saveToLocalStorage: (name) => {
      const state = get();
      const key = name ? `restoplan_project_${name}` : 'restoplan_saved_project';
      const projectData = {
        app: 'RestoPlan Architect Studio',
        savedAt: new Date().toISOString(),
        venueName: state.venueName,
        currency: state.currency,
        activeRoomId: state.activeRoomId,
        rooms: state.rooms,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(projectData));
      }
      state.addCommandLog(`SAVE: Projekat sačuvan u LocalStorage (${key}).`, 'info');
    },

    loadFromLocalStorage: (name) => {
      const state = get();
      const key = name ? `restoplan_project_${name}` : 'restoplan_saved_project';
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(key);
        if (raw) {
          return state.importLayoutFromJson(raw);
        }
      }
      state.addCommandLog(`LOAD: Nema sačuvanog projekta pod nazivom ${key}.`, 'error');
      return false;
    },

    // Studio Navigation State Machine
    cadToolState: 'IDLE_SELECT',
    setCadToolState: (cadToolState) => set({ cadToolState }),
    abortActiveTool: () => {
      set({
        cadToolState: 'IDLE_SELECT',
        activeEditorTool: 'select',
      });
      get().addCommandLog('*Cancel*', 'prompt');
    },

    // Studio Layers
    cadLayers: DEFAULT_CAD_LAYERS,
    activeCadLayerId: 'walls',
    setActiveCadLayerId: (id) => set({ activeCadLayerId: id }),
    toggleLayerLock: (id) => {
      set((s) => ({
        cadLayers: s.cadLayers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
      }));
    },
    toggleLayerVisibility: (id) => {
      set((s) => ({
        cadLayers: s.cadLayers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
      }));
    },

    // Studio Toggles
    cadToggles: DEFAULT_CAD_TOGGLES,
    toggleCadSetting: (key) => {
      set((s) => ({
        cadToggles: { ...s.cadToggles, [key]: !s.cadToggles[key] },
      }));
    },
    cadScale: '1:50',
    setCadScale: (scale) => set({ cadScale: scale }),

    // Ribbon Tabs
    activeRibbonTab: 'Home',
    setActiveRibbonTab: (activeRibbonTab) => set({ activeRibbonTab }),
    cadWorkspace: 'Restaurant Layout',
    setCadWorkspace: (cadWorkspace) => set({ cadWorkspace }),

    // Command Window
    commandHistory: DEFAULT_COMMAND_LOGS,
    lastExecutedCommand: 'POLYLINE',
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

      state.addCommandLog(`Komanda: ${cleanCmd}`, 'command');
      set({ lastExecutedCommand: cleanCmd });

      switch (cleanCmd) {
        case 'W':
        case 'WALL':
        case 'LINE':
        case 'ZID':
          set({ activeEditorTool: 'draw_wall', cadToolState: 'DRAWING_WALL_ACTIVE' });
          state.addCommandLog('POLYLINE: Kliknite početnu tačku zida.', 'prompt');
          break;
        case 'T':
        case 'TABLE':
        case 'STO':
          set({ activeEditorTool: 'add_table', cadToolState: 'PLACING_TABLE' });
          state.addCommandLog('TABLE: Kliknite na platno da postavite sto.', 'prompt');
          break;
        case 'LIVE':
          state.activateLiveMode();
          break;
        case 'EDIT':
          state.activateEditorMode();
          break;
        case 'EXP':
        case 'EXPORT':
        case 'SAVE':
          state.exportLayoutToJson();
          break;
        case 'RESET':
          state.resetToDefaultLayout();
          break;
        case 'ESC':
        case 'CANCEL':
          state.abortActiveTool();
          break;
        default:
          state.addCommandLog(`Nepoznata komanda: "${cleanCmd}". Pokušajte: W, T, LIVE, EDIT, EXPORT, ESC.`, 'error');
          break;
      }
    },

    // Undo / Redo
    undoStack: [],
    redoStack: [],
    saveHistorySnapshot: () => {
      const state = get();
      const snapshot: LayoutHistorySnapshot = {
        tables: [...state.tables],
        walls: state.activeLayout ? [...state.activeLayout.canvasData.walls] : [],
        staticElements: state.activeLayout ? [...state.activeLayout.canvasData.staticElements] : [],
        annotations: [...state.annotations],
        dimensions: [...state.dimensions],
        stickyNotes: [...state.stickyNotes],
      };
      set((s) => ({
        undoStack: [...s.undoStack.slice(-25), snapshot],
        redoStack: [],
      }));
    },

    undo: () => {
      const state = get();
      if (state.undoStack.length === 0) return;
      const lastSnap = state.undoStack[state.undoStack.length - 1];
      const newUndoStack = state.undoStack.slice(0, -1);

      const currentSnap: LayoutHistorySnapshot = {
        tables: [...state.tables],
        walls: state.activeLayout ? [...state.activeLayout.canvasData.walls] : [],
        staticElements: state.activeLayout ? [...state.activeLayout.canvasData.staticElements] : [],
        annotations: [...state.annotations],
        dimensions: [...state.dimensions],
        stickyNotes: [...state.stickyNotes],
      };

      set({
        undoStack: newUndoStack,
        redoStack: [...state.redoStack, currentSnap],
        tables: lastSnap.tables,
        annotations: lastSnap.annotations,
        dimensions: lastSnap.dimensions || [],
        stickyNotes: lastSnap.stickyNotes || [],
        activeLayout: state.activeLayout
          ? {
              ...state.activeLayout,
              canvasData: {
                ...state.activeLayout.canvasData,
                walls: lastSnap.walls,
                staticElements: lastSnap.staticElements,
              },
            }
          : null,
      });

      state.addCommandLog('UNDO: Vraćeno prethodno stanje.', 'info');
    },

    redo: () => {
      const state = get();
      if (state.redoStack.length === 0) return;
      const nextSnap = state.redoStack[state.redoStack.length - 1];
      const newRedoStack = state.redoStack.slice(0, -1);

      const currentSnap: LayoutHistorySnapshot = {
        tables: [...state.tables],
        walls: state.activeLayout ? [...state.activeLayout.canvasData.walls] : [],
        staticElements: state.activeLayout ? [...state.activeLayout.canvasData.staticElements] : [],
        annotations: [...state.annotations],
        dimensions: [...state.dimensions],
        stickyNotes: [...state.stickyNotes],
      };

      set({
        redoStack: newRedoStack,
        undoStack: [...state.undoStack, currentSnap],
        tables: nextSnap.tables,
        annotations: nextSnap.annotations,
        dimensions: nextSnap.dimensions || [],
        stickyNotes: nextSnap.stickyNotes || [],
        activeLayout: state.activeLayout
          ? {
              ...state.activeLayout,
              canvasData: {
                ...state.activeLayout.canvasData,
                walls: nextSnap.walls,
                staticElements: nextSnap.staticElements,
              },
            }
          : null,
      });

      state.addCommandLog('REDO: Ponovljena akcija.', 'info');
    },
  };
});

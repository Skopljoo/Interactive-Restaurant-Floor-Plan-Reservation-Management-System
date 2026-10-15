/**
 * RestoLayout & Live Floor Management System - Core Type Definitions
 * Professional Layout Builder & Plan Editor Engine
 */

export type UserRole = 'SUPERADMIN' | 'MANAGER' | 'WAITER' | 'HOST';

export type TableStatus = 'FREE' | 'RESERVED' | 'OCCUPIED' | 'BILL_PENDING' | 'PAID';

export type TableShape = 'round' | 'square' | 'rect' | 'booth' | 'bar_stool' | 'custom';

export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'SEATED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export type StaticElementType = 
  // Sanitarije i Ulazi
  | 'wc_male'
  | 'wc_female'
  | 'wc_accessible'
  | 'entrance_main'
  | 'emergency_exit'
  // Šank i Kuhinja
  | 'bar_straight'
  | 'bar_corner'
  | 'pos_counter'
  | 'kitchen_pass'
  | 'drink_showcase'
  | 'storage_room'
  // Dekoracija i Ugostiteljstvo
  | 'kids_corner'
  | 'stage'
  | 'billiard_table'
  | 'plant_planter'
  | 'partition_screen'
  | 'tv_display'
  // Vrata & Prozori
  | 'door_single'

  | 'door_double'
  | 'door_sliding'
  | 'door_glass_patio'
  | 'window_standard'
  | 'window_panoramic'
  | 'window_corner'
  // Legacy / compatibility aliases
  | 'bar' 
  | 'restroom' 
  | 'stairs' 
  | 'pillar' 
  | 'plant' 
  | 'entrance'
  | 'door'
  | 'window';

export interface TextAnnotation {
  id: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
  rotation?: number;
  color?: string;
}

export interface DimensionLine {
  id: string;
  start: Point2D;
  end: Point2D;
  valueCm: number;
  label?: string;
  color?: string;
}

export interface StickyNote {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: 'yellow' | 'blue' | 'green' | 'pink';
}

export interface LiveActivityEvent {
  id: string;
  tableId: string;
  tableNumber: string;
  type: 'ORDER_PLACED' | 'BILL_REQUESTED' | 'WAITER_CALLED' | 'STATUS_CHANGED';
  title: string;
  description: string;
  amount?: number;
  timestamp: string;
  status: 'PENDING' | 'RESOLVED';
}

export interface Point2D {
  x: number;
  y: number;
}

export interface WallSegment {
  id: string;
  start: Point2D;
  end: Point2D;
  thickness: number; // e.g. 10px or 15px
  isPartition?: boolean; // True for glass/low partition, false for structural wall
  isLocked?: boolean;
}

export interface DoorOpening {
  id: string;
  wallId?: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  swingDirection?: 'left' | 'right' | 'double' | 'sliding';
}

export interface StaticElement {
  id: string;
  type: StaticElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  label: string;
  icon?: string;
  isLocked?: boolean;
}

export interface ZoneArea {
  id: string;
  name: string; // e.g. "VIP Salon", "Bašta - Zona A", "Glavna Sala"
  color: string;
  points: Point2D[]; // Polygon bounding points
  smokingAllowed: boolean;
}

export interface CanvasTable {
  id: string;
  tableNumber: string;
  label?: string;
  capacity: number;
  minCapacity?: number;
  shape: TableShape;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  radius?: number; // Prečnik/radijus za okrugle stolove
  zoneId?: string;
  isLocked?: boolean;
  mergedIntoId?: string | null;
  mergedChildrenIds?: string[];
  metadata?: Record<string, unknown>;
}

export interface FloorRoom {
  id: string;
  name: string;
  canvasWidth: number;
  canvasHeight: number;
  walls: WallSegment[];
  doors: DoorOpening[];
  staticElements: StaticElement[];
  zones: ZoneArea[];
  tables: CanvasTable[];
  annotations: TextAnnotation[];
  dimensions: DimensionLine[];
  stickyNotes: StickyNote[];
  tableStates: Record<string, TableLiveState>;
}

/**
 * Persisted Architecture Document inside PostgreSQL `layouts.canvas_data`
 */
export interface LayoutCanvasData {
  version: string;
  gridSize: number; // e.g. 20 (px)
  snapToGrid: boolean;
  canvasWidth: number;
  canvasHeight: number;
  walls: WallSegment[];
  doors: DoorOpening[];
  staticElements: StaticElement[];
  zones: ZoneArea[];
  tables?: CanvasTable[];
  annotations?: TextAnnotation[];
  dimensions?: DimensionLine[];
  stickyNotes?: StickyNote[];
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  currency: string;
  timezone: string;
  hmacSecret?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Floor {
  id: string;
  restaurantId: string;
  name: string;
  levelOrder: number;
  widthUnits: number;
  heightUnits: number;
  gridSize: number;
  isActive: boolean;
}

export interface LayoutPreset {
  id: string;
  restaurantId: string;
  floorId: string;
  name: string; // e.g. "Standardni Radni Dan", "Svadba 150", "Konferencija"
  description?: string;
  isActive: boolean;
  canvasData: LayoutCanvasData;
  calculatedCapacity: number;
  createdAt: string;
  updatedAt: string;
}

export interface TableLiveState {
  tableId: string;
  restaurantId: string;
  status: TableStatus;
  guestCount: number;
  assignedWaiterId?: string | null;
  activeReservationId?: string | null;
  posTicketId?: string | null;
  totalAmountPending?: number;
  notes?: string | null;
  lastStatusChange: string;
  seatedAt?: string;
}

export interface LiveTableComposite extends CanvasTable {
  liveState: TableLiveState;
}

export interface Reservation {
  id: string;
  restaurantId: string;
  tableId?: string;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  partySize: number;
  startTime: string;
  endTime: string;
  status: ReservationStatus;
  specialRequests?: string;
  createdAt: string;
}

export interface QrTokenPayload {
  tableId: string;
  restaurantId: string;
  tableNumber: string;
  nonce: string;
  issuedAt: number;
  expiresAt?: number | null;
}

export interface VerifiedGuestSession {
  success: boolean;
  error?: string;
  restaurant?: {
    name: string;
    slug: string;
    currency: string;
  };
  table?: {
    id: string;
    number: string;
    label?: string;
    capacity: number;
    status: TableStatus;
  };
}

// Professional Layout Builder Tool States
export type StudioToolState = 
  | 'IDLE_SELECT' 
  | 'DRAWING_WALL_ACTIVE' 
  | 'PLACING_TABLE' 
  | 'PLACING_ELEMENT' 
  | 'PLACING_DIMENSION'
  | 'PANNING';

// Compatibility alias
export type CadToolState = StudioToolState;

export interface StudioLayer {
  id: string;
  name: string;
  color: string;
  locked: boolean;
  visible: boolean;
}

// Compatibility alias
export type CadLayer = StudioLayer;

export interface CommandLogEntry {
  id: string;
  text: string;
  type?: 'info' | 'command' | 'prompt' | 'error';
  timestamp?: string;
}

export interface StudioViewportToggles {
  grid: boolean;
  snap: boolean;
  ortho: boolean;
  osnap: boolean;
  polar: boolean;
  dynamicInput: boolean;
}

// Compatibility alias
export type CadViewportToggles = StudioViewportToggles;

export interface LayoutHistorySnapshot {
  tables: CanvasTable[];
  walls: WallSegment[];
  staticElements: StaticElement[];
  annotations: TextAnnotation[];
  dimensions?: DimensionLine[];
  stickyNotes?: StickyNote[];
}

// Compatibility alias
export type CadHistorySnapshot = LayoutHistorySnapshot;

// Analytics & Statistics Types
export interface TableAnalytics {
  tableId: string;
  tableNumber: string;
  roomName: string;
  totalGuests: number;
  occupancyRatePercent: number;
  turnoverRate: number; // smjena gostiju dnevno
  totalRevenue: number;
  averageCheck: number;
  topItem: string;
  topItemCategory: string;
  hourlyOccupancy: number[]; // 10h to 23h
}

export interface RestaurantAnalytics {
  totalRevenue: number;
  averageCheckSize: number;
  averageSeatingDurationMinutes: number;
  overallCapacityUtilizationPercent: number;
  totalGuestsServed: number;
  hourlyUtilization: { hour: string; percentage: number }[];
  weeklyUtilization: { day: string; percentage: number }[];
  topSellingItems: { name: string; category: string; count: number; revenue: number }[];
  sectorProfitability: { roomName: string; revenue: number; percentage: number; tableCount: number }[];
  tablesAnalytics: TableAnalytics[];
}

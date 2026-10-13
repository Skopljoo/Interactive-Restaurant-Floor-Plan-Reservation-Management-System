/**
 * RestoLayout & Live Floor Management System - Core Type Definitions
 * Covers Floor Canvas Engine, Realtime States, Security, and RBAC
 */

export type UserRole = 'SUPERADMIN' | 'MANAGER' | 'WAITER' | 'HOST';

export type TableStatus = 'FREE' | 'RESERVED' | 'OCCUPIED' | 'BILL_PENDING' | 'PAID';

export type TableShape = 'round' | 'square' | 'rect' | 'booth' | 'custom';

export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'SEATED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export type StaticElementType = 
  | 'bar' 
  | 'pos_counter' 
  | 'restroom' 
  | 'stage' 
  | 'stairs' 
  | 'pillar' 
  | 'plant' 
  | 'entrance';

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
  zoneId?: string;
  mergedIntoId?: string | null;
  mergedChildrenIds?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Persisted Canvas Architecture Document inside PostgreSQL `layouts.canvas_data`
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

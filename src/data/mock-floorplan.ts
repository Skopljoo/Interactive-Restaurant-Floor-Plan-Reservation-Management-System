import type { Floor, LayoutPreset, CanvasTable, TableLiveState } from '../types/floorplan.ts';

export const MOCK_RESTAURANT = {
  id: 'rest-001',
  name: 'Gourmet Resto & Lounge',
  slug: 'gourmet-lounge',
  currency: 'EUR',
  timezone: 'Europe/Sarajevo',
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
};

export const MOCK_FLOOR: Floor = {
  id: 'floor-01',
  restaurantId: 'rest-001',
  name: 'Prizemlje - Glavna Sala & Terasa',
  levelOrder: 0,
  widthUnits: 1400,
  heightUnits: 850,
  gridSize: 20,
  isActive: true,
};

export const MOCK_LAYOUT_STANDARD: LayoutPreset = {
  id: 'layout-std-01',
  restaurantId: 'rest-001',
  floorId: 'floor-01',
  name: 'Standardni Radni Dan',
  description: 'Optimalan raspored sa 14 stolova i 54 sjedeća mjesta',
  isActive: true,
  calculatedCapacity: 54,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  canvasData: {
    version: '1.0.0',
    gridSize: 20,
    snapToGrid: true,
    canvasWidth: 1400,
    canvasHeight: 850,
    walls: [
      { id: 'w-top', start: { x: 40, y: 40 }, end: { x: 1360, y: 40 }, thickness: 12 },
      { id: 'w-right', start: { x: 1360, y: 40 }, end: { x: 1360, y: 810 }, thickness: 12 },
      { id: 'w-bottom', start: { x: 1360, y: 810 }, end: { x: 40, y: 810 }, thickness: 12 },
      { id: 'w-left', start: { x: 40, y: 810 }, end: { x: 40, y: 40 }, thickness: 12 },
      // Terrace partition wall
      { id: 'w-part', start: { x: 920, y: 40 }, end: { x: 920, y: 600 }, thickness: 8, isPartition: true },
    ],
    doors: [
      { id: 'd-main', x: 650, y: 810, width: 80, rotation: 0, swingDirection: 'double' },
      { id: 'd-terrace', x: 920, y: 640, width: 70, rotation: 90, swingDirection: 'sliding' },
    ],
    staticElements: [
      {
        id: 'elem-bar',
        type: 'bar',
        x: 80,
        y: 80,
        width: 340,
        height: 100,
        rotation: 0,
        label: 'Centralni Šank & Bar',
      },
      {
        id: 'elem-pos',
        type: 'pos_counter',
        x: 440,
        y: 80,
        width: 90,
        height: 90,
        rotation: 0,
        label: 'POS Kasa',
      },
      {
        id: 'elem-wc',
        type: 'restroom',
        x: 1180,
        y: 60,
        width: 140,
        height: 110,
        rotation: 0,
        label: 'Toaleti M/Ž',
      },
    ],
    zones: [
      {
        id: 'zone-indoor',
        name: 'Unutrašnja Sala',
        color: 'rgba(59, 130, 246, 0.05)',
        points: [{ x: 50, y: 50 }, { x: 910, y: 50 }, { x: 910, y: 800 }, { x: 50, y: 800 }],
        smokingAllowed: false,
      },
      {
        id: 'zone-terrace',
        name: 'Zastakljena Terasa',
        color: 'rgba(16, 185, 129, 0.05)',
        points: [{ x: 930, y: 50 }, { x: 1350, y: 50 }, { x: 1350, y: 800 }, { x: 930, y: 800 }],
        smokingAllowed: true,
      },
    ],
  },
};

export const MOCK_TABLES: CanvasTable[] = [
  // Indoor Main Hall Tables
  { id: 'tbl-1', tableNumber: 'T-01', capacity: 2, shape: 'square', x: 100, y: 260, width: 70, height: 70, rotation: 0 },
  { id: 'tbl-2', tableNumber: 'T-02', capacity: 2, shape: 'square', x: 220, y: 260, width: 70, height: 70, rotation: 0 },
  { id: 'tbl-3', tableNumber: 'T-03', capacity: 4, shape: 'rect', x: 340, y: 250, width: 110, height: 80, rotation: 0 },
  { id: 'tbl-4', tableNumber: 'T-04', capacity: 4, shape: 'rect', x: 480, y: 250, width: 110, height: 80, rotation: 0 },
  { id: 'tbl-5', tableNumber: 'T-05', capacity: 6, shape: 'round', x: 680, y: 240, width: 110, height: 110, rotation: 0 },
  
  // Center & Booth Area
  { id: 'tbl-6', tableNumber: 'B-01', capacity: 4, shape: 'booth', x: 100, y: 440, width: 120, height: 80, rotation: 0 },
  { id: 'tbl-7', tableNumber: 'B-02', capacity: 4, shape: 'booth', x: 260, y: 440, width: 120, height: 80, rotation: 0 },
  { id: 'tbl-8', tableNumber: 'T-06', capacity: 4, shape: 'rect', x: 440, y: 440, width: 110, height: 80, rotation: 0 },
  { id: 'tbl-9', tableNumber: 'VIP-1', capacity: 8, shape: 'round', x: 660, y: 440, width: 130, height: 130, rotation: 0 },
  
  // Near Window / Entrance
  { id: 'tbl-10', tableNumber: 'T-07', capacity: 2, shape: 'square', x: 100, y: 640, width: 70, height: 70, rotation: 0 },
  { id: 'tbl-11', tableNumber: 'T-08', capacity: 2, shape: 'square', x: 220, y: 640, width: 70, height: 70, rotation: 0 },
  { id: 'tbl-12', tableNumber: 'T-09', capacity: 4, shape: 'rect', x: 360, y: 630, width: 110, height: 80, rotation: 0 },

  // Terrace Tables
  { id: 'tbl-13', tableNumber: 'TR-1', capacity: 4, shape: 'round', x: 1000, y: 250, width: 90, height: 90, rotation: 0 },
  { id: 'tbl-14', tableNumber: 'TR-2', capacity: 4, shape: 'round', x: 1160, y: 250, width: 90, height: 90, rotation: 0 },
  { id: 'tbl-15', tableNumber: 'TR-3', capacity: 6, shape: 'rect', x: 1000, y: 440, width: 130, height: 85, rotation: 0 },
  { id: 'tbl-16', tableNumber: 'TR-4', capacity: 4, shape: 'square', x: 1180, y: 440, width: 80, height: 80, rotation: 0 },
];

export const MOCK_TABLE_STATES: TableLiveState[] = [
  { tableId: 'tbl-1', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: '2026-10-13T20:00:00Z' },
  { tableId: 'tbl-2', restaurantId: 'rest-001', status: 'OCCUPIED', guestCount: 2, lastStatusChange: '2026-10-13T21:15:00Z' },
  { tableId: 'tbl-3', restaurantId: 'rest-001', status: 'RESERVED', guestCount: 4, lastStatusChange: '2026-10-13T21:30:00Z' },
  { tableId: 'tbl-4', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: '2026-10-13T20:00:00Z' },
  { tableId: 'tbl-5', restaurantId: 'rest-001', status: 'OCCUPIED', guestCount: 5, lastStatusChange: '2026-10-13T21:00:00Z' },
  { tableId: 'tbl-6', restaurantId: 'rest-001', status: 'BILL_PENDING', guestCount: 4, lastStatusChange: '2026-10-13T22:10:00Z' },
  { tableId: 'tbl-7', restaurantId: 'rest-001', status: 'PAID', guestCount: 0, lastStatusChange: '2026-10-13T22:25:00Z' },
  { tableId: 'tbl-8', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: '2026-10-13T20:00:00Z' },
  { tableId: 'tbl-9', restaurantId: 'rest-001', status: 'RESERVED', guestCount: 8, lastStatusChange: '2026-10-13T21:00:00Z' },
  { tableId: 'tbl-10', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: '2026-10-13T20:00:00Z' },
  { tableId: 'tbl-11', restaurantId: 'rest-001', status: 'OCCUPIED', guestCount: 2, lastStatusChange: '2026-10-13T21:45:00Z' },
  { tableId: 'tbl-12', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: '2026-10-13T20:00:00Z' },
  { tableId: 'tbl-13', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: '2026-10-13T20:00:00Z' },
  { tableId: 'tbl-14', restaurantId: 'rest-001', status: 'RESERVED', guestCount: 4, lastStatusChange: '2026-10-13T22:00:00Z' },
  { tableId: 'tbl-15', restaurantId: 'rest-001', status: 'OCCUPIED', guestCount: 6, lastStatusChange: '2026-10-13T21:20:00Z' },
  { tableId: 'tbl-16', restaurantId: 'rest-001', status: 'FREE', guestCount: 0, lastStatusChange: '2026-10-13T20:00:00Z' },
];

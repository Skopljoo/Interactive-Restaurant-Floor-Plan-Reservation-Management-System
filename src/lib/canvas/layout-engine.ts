/**
 * RestoLayout - Canvas Layout Engine & Spatial Math Utilities
 * Handles Grid snapping, table merging (banquet mode), and dynamic capacity calculation.
 */

import type { CanvasTable, LayoutCanvasData, WallSegment } from '../../types/floorplan.ts';

export class LayoutEngine {
  /**
   * Snaps a coordinate value to nearest grid multiple
   */
  public static snap(val: number, gridSize: number): number {
    if (gridSize <= 0) return val;
    return Math.round(val / gridSize) * gridSize;
  }

  /**
   * Snaps a 2D point to the grid
   */
  public static snapPoint(p: { x: number; y: number }, gridSize: number): { x: number; y: number } {
    return {
      x: this.snap(p.x, gridSize),
      y: this.snap(p.y, gridSize),
    };
  }

  /**
   * Computes the total seating capacity for a layout preset,
   * properly accounting for merged banquet tables.
   */
  public static calculateTotalCapacity(tables: CanvasTable[]): {
    totalSeats: number;
    totalTables: number;
    mergedGroupsCount: number;
  } {
    let totalSeats = 0;
    let totalTables = 0;
    let mergedGroupsCount = 0;

    const parentMap = new Map<string, CanvasTable[]>();

    tables.forEach((t) => {
      // If table is a merged child, attach to parent group
      if (t.mergedIntoId) {
        const list = parentMap.get(t.mergedIntoId) || [];
        list.push(t);
        parentMap.set(t.mergedIntoId, list);
      } else {
        totalSeats += t.capacity;
        totalTables += 1;
      }
    });

    // Add capacity bonuses or recalculations for merged clusters if customized
    parentMap.forEach((children) => {
      mergedGroupsCount += 1;
      // Child capacities are added to the parent banquet cluster
      children.forEach((child) => {
        totalSeats += child.capacity;
        totalTables += 1;
      });
    });

    return {
      totalSeats,
      totalTables,
      mergedGroupsCount,
    };
  }

  /**
   * Merges two or more tables into a single banquet/party arrangement
   */
  public static mergeTables(
    primaryTableId: string,
    tablesToMerge: string[],
    currentTables: CanvasTable[]
  ): CanvasTable[] {
    return currentTables.map((tbl) => {
      if (tablesToMerge.includes(tbl.id) && tbl.id !== primaryTableId) {
        return {
          ...tbl,
          mergedIntoId: primaryTableId,
        };
      }
      if (tbl.id === primaryTableId) {
        const existingChildren = tbl.mergedChildrenIds || [];
        const newChildren = Array.from(new Set([...existingChildren, ...tablesToMerge.filter((id) => id !== primaryTableId)]));
        return {
          ...tbl,
          mergedIntoId: null,
          mergedChildrenIds: newChildren,
        };
      }
      return tbl;
    });
  }

  /**
   * Unmerges/detaches a table from a banquet cluster
   */
  public static unmergeTable(tableId: string, currentTables: CanvasTable[]): CanvasTable[] {
    const target = currentTables.find((t) => t.id === tableId);
    if (!target) return currentTables;

    const parentId = target.mergedIntoId;

    return currentTables.map((tbl) => {
      if (tbl.id === tableId) {
        return {
          ...tbl,
          mergedIntoId: null,
        };
      }
      if (parentId && tbl.id === parentId) {
        return {
          ...tbl,
          mergedChildrenIds: (tbl.mergedChildrenIds || []).filter((id) => id !== tableId),
        };
      }
      // If table being unmerged was the parent itself:
      if (tbl.mergedIntoId === tableId) {
        return {
          ...tbl,
          mergedIntoId: null,
        };
      }
      return tbl;
    });
  }

  /**
   * Validates and returns default fallback canvas document
   */
  public static createDefaultCanvasData(width = 1600, height = 1000, gridSize = 20): LayoutCanvasData {
    const outerWalls: WallSegment[] = [
      { id: 'w-top', start: { x: 50, y: 50 }, end: { x: width - 50, y: 50 }, thickness: 12 },
      { id: 'w-right', start: { x: width - 50, y: 50 }, end: { x: width - 50, y: height - 50 }, thickness: 12 },
      { id: 'w-bottom', start: { x: width - 50, y: height - 50 }, end: { x: 50, y: height - 50 }, thickness: 12 },
      { id: 'w-left', start: { x: 50, y: height - 50 }, end: { x: 50, y: 50 }, thickness: 12 },
    ];

    return {
      version: '1.0.0',
      gridSize,
      snapToGrid: true,
      canvasWidth: width,
      canvasHeight: height,
      walls: outerWalls,
      doors: [
        { id: 'door-main', x: width / 2 - 40, y: height - 50, width: 80, rotation: 0, swingDirection: 'double' },
      ],
      staticElements: [
        {
          id: 'elem-bar-1',
          type: 'bar',
          x: 100,
          y: 100,
          width: 320,
          height: 90,
          rotation: 0,
          label: 'Glavni Šank & Bar',
        },
        {
          id: 'elem-pos-1',
          type: 'pos_counter',
          x: 440,
          y: 100,
          width: 80,
          height: 80,
          rotation: 0,
          label: 'POS Kasa #1',
        },
        {
          id: 'elem-restroom',
          type: 'restroom',
          x: width - 220,
          y: 80,
          width: 140,
          height: 120,
          rotation: 0,
          label: 'Toaleti (M/Ž)',
        },
      ],
      zones: [
        {
          id: 'zone-main',
          name: 'Glavna Sala',
          color: 'rgba(59, 130, 246, 0.08)',
          points: [
            { x: 60, y: 60 },
            { x: width - 60, y: 60 },
            { x: width - 60, y: height - 60 },
            { x: 60, y: height - 60 },
          ],
          smokingAllowed: false,
        },
      ],
      tables: [],
    };
  }
}

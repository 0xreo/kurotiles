import { Tile, TileType, ViewportMode } from '../types/kurotiles';
import { getEffectiveSize } from './layout';

export const DESKTOP_COLS = 4;
export const DESKTOP_GAP = 20;
export const MOBILE_COLS = 2;
export const MOBILE_GAP = 16;
export const SECTION_ROW_HEIGHT = 52;

export interface GridRect {
  id: string;
  type: TileType;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PixelPosition {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface RowMetrics {
  rowHeights: number[];
  rowTops: number[];
  totalHeight: number;
  positions: Record<string, PixelPosition>;
  pointerYToRow: (relY: number) => number;
}

export function getGridConfig(mode: ViewportMode): { cols: number; gap: number } {
  return mode === 'mobile'
    ? { cols: MOBILE_COLS, gap: MOBILE_GAP }
    : { cols: DESKTOP_COLS, gap: DESKTOP_GAP };
}

export function getTileDimensions(tile: Tile, mode: ViewportMode, cols: number): { w: number; h: number } {
  if (tile.type === 'section') {
    return { w: cols, h: 1 };
  }
  const size = getEffectiveSize(tile, mode);
  switch (size) {
    case '4x1':
      return { w: cols, h: 1 };
    case '2x2':
      return { w: Math.min(2, cols), h: 2 };
    case '2x1':
      return { w: Math.min(2, cols), h: 1 };
    case '1x2':
      return { w: 1, h: 2 };
    case '1x1':
    default:
      return { w: 1, h: 1 };
  }
}

export function collides(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function clampX(x: number, w: number, cols: number): number {
  return Math.max(0, Math.min(x, Math.max(0, cols - w)));
}

function findFirstAvailableSlot(
  w: number,
  h: number,
  cols: number,
  placed: GridRect[]
): { x: number; y: number } {
  const maxX = Math.max(0, cols - w);
  let y = 0;
  while (y < 1000) {
    for (let x = 0; x <= maxX; x += 1) {
      const candidate = { x, y, w, h };
      if (!placed.some((other) => collides(candidate, other))) {
        return { x, y };
      }
    }
    y += 1;
  }
  return { x: 0, y };
}

function resolveCollisionsFromAnchor(rects: GridRect[], anchorId: string): GridRect[] {
  const next = rects.map((r) => ({ ...r }));
  const queue: string[] = [anchorId];
  let iterations = 0;
  const maxIterations = next.length * next.length * 4 + 32;

  while (queue.length > 0 && iterations < maxIterations) {
    iterations += 1;
    const blockerId = queue.shift()!;
    const blocker = next.find((r) => r.id === blockerId);
    if (!blocker) {
      continue;
    }

    for (const item of next) {
      if (item.id === blocker.id || item.id === anchorId) {
        continue;
      }
      if (collides(blocker, item)) {
        item.y = blocker.y + blocker.h;
        if (!queue.includes(item.id)) {
          queue.push(item.id);
        }
      }
    }
  }

  return next;
}

function compactLayout(rects: GridRect[], lockedId?: string): GridRect[] {
  const placed: GridRect[] = [];
  const locked = lockedId ? rects.find((r) => r.id === lockedId) : undefined;
  if (locked) {
    placed.push({ ...locked });
  }

  const others = rects
    .filter((r) => r.id !== lockedId)
    .sort((a, b) => a.y - b.y || a.x - b.x);

  for (const item of others) {
    let targetY = 0;
    while (targetY < item.y) {
      const candidate = { ...item, y: targetY };
      if (!placed.some((other) => collides(candidate, other))) {
        break;
      }
      targetY += 1;
    }
    placed.push({ ...item, y: targetY });
  }

  return placed;
}

export function normalizeLayout(
  tiles: Tile[],
  mode: ViewportMode,
  cols: number
): Record<string, GridRect> {
  const sorted = [...tiles].sort((a, b) => a.layouts[mode].order - b.layouts[mode].order);
  const placed: GridRect[] = [];

  for (const tile of sorted) {
    const state = tile.layouts[mode];
    const { w, h } = getTileDimensions(tile, mode, cols);

    if (typeof state.x === 'number' && typeof state.y === 'number') {
      const candidate: GridRect = {
        id: tile.id,
        type: tile.type,
        x: clampX(Math.round(state.x), w, cols),
        y: Math.max(0, Math.round(state.y)),
        w,
        h,
      };
      while (placed.some((other) => collides(candidate, other))) {
        candidate.y += 1;
      }
      placed.push(candidate);
    } else {
      const slot = findFirstAvailableSlot(w, h, cols, placed);
      placed.push({
        id: tile.id,
        type: tile.type,
        x: slot.x,
        y: slot.y,
        w,
        h,
      });
    }
  }

  const compacted = compactLayout(placed);
  const map: Record<string, GridRect> = {};
  for (const rect of compacted) {
    map[rect.id] = rect;
  }
  return map;
}

export function moveTile(
  tiles: Tile[],
  activeId: string,
  targetX: number,
  targetY: number,
  mode: ViewportMode,
  cols: number
): Record<string, GridRect> {
  const normalized = normalizeLayout(tiles, mode, cols);
  const rects = Object.values(normalized).map((r) => ({ ...r }));
  const active = rects.find((r) => r.id === activeId);
  if (!active) {
    return normalized;
  }

  active.x = clampX(targetX, active.w, cols);
  active.y = Math.max(0, targetY);

  const resolved = resolveCollisionsFromAnchor(rects, activeId);
  const compacted = compactLayout(resolved, activeId);

  const map: Record<string, GridRect> = {};
  for (const rect of compacted) {
    map[rect.id] = rect;
  }
  return map;
}

export function computeRowMetrics(
  layout: Record<string, GridRect>,
  cellSize: number,
  gap: number
): RowMetrics {
  const rects = Object.values(layout);
  const maxRow = rects.reduce((max, rect) => Math.max(max, rect.y + rect.h), 0);

  const rowHeights: number[] = [];
  const rowTops: number[] = [];
  let runningTop = 0;

  for (let row = 0; row < maxRow; row += 1) {
    const overlapping = rects.filter((r) => r.y <= row && row < r.y + r.h);
    const isSectionOnly =
      overlapping.length > 0 && overlapping.every((r) => r.type === 'section');
    const height = isSectionOnly ? SECTION_ROW_HEIGHT : cellSize;
    rowHeights.push(height);
    rowTops.push(runningTop);
    runningTop += height + gap;
  }

  const totalHeight = maxRow > 0 ? runningTop - gap : 0;

  const positions: Record<string, PixelPosition> = {};
  for (const rect of rects) {
    let height = 0;
    for (let r = rect.y; r < rect.y + rect.h; r += 1) {
      height += rowHeights[r] ?? cellSize;
    }
    height += Math.max(0, rect.h - 1) * gap;

    positions[rect.id] = {
      left: rect.x * (cellSize + gap),
      top: rowTops[rect.y] ?? 0,
      width: rect.w * cellSize + Math.max(0, rect.w - 1) * gap,
      height,
    };
  }

  const pointerYToRow = (relY: number): number => {
    if (relY <= 0 || rowTops.length === 0) {
      return 0;
    }
    for (let r = 0; r < rowTops.length; r += 1) {
      const mid = rowTops[r] + rowHeights[r] / 2;
      if (relY < mid + gap / 2) {
        return r;
      }
    }
    const lastEnd = rowTops[rowTops.length - 1] + rowHeights[rowHeights.length - 1] + gap;
    const extra = Math.max(0, Math.floor((relY - lastEnd) / (cellSize + gap)));
    return rowTops.length + extra;
  };

  return {
    rowHeights,
    rowTops,
    totalHeight,
    positions,
    pointerYToRow,
  };
}

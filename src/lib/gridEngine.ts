import { Tile, TileSize, TileType, ViewportMode } from '../types/kurotiles';
import { getEffectiveSize } from './layout';

export const DESKTOP_COLS = 4;
export const DESKTOP_GAP = 20;
export const MOBILE_COLS = 2;
export const MOBILE_GAP = 16;
export const SECTION_ROW_HEIGHT = 52;

export interface SectionItem {
  id: string;
  type: TileType;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GridSection {
  headerTile: Tile | null;
  items: SectionItem[];
}

export interface PixelPosition {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SectionBand {
  sectionIndex: number;
  headerTopPx: number;
  contentTopPx: number;
  bandTopPx: number;
  bandBottomPx: number;
  rowCount: number;
}

export interface SectionsMetrics {
  positions: Record<string, PixelPosition>;
  totalHeight: number;
  bands: SectionBand[];
  rowTops: number[];
  rowHeights: number[];
  pointerYToRow: (relY: number) => number;
}

export function clampX(x: number, w: number, cols: number): number {
  return Math.max(0, Math.min(x, Math.max(0, cols - w)));
}

export function collides(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function getTileDimensions(
  tile: Tile,
  mode: ViewportMode,
  cols: number
): { w: number; h: number } {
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

export function collapseEmptyRows(items: SectionItem[]): SectionItem[] {
  if (items.length === 0) {
    return [];
  }
  const maxRow = items.reduce((max, item) => Math.max(max, item.y + item.h), 0);
  const occupiedRows = new Set<number>();
  for (const item of items) {
    for (let r = item.y; r < item.y + item.h; r += 1) {
      occupiedRows.add(r);
    }
  }

  const rowShift = new Map<number, number>();
  let emptyCount = 0;
  for (let r = 0; r < maxRow; r += 1) {
    rowShift.set(r, emptyCount);
    if (!occupiedRows.has(r)) {
      emptyCount += 1;
    }
  }

  return items.map((item) => ({
    ...item,
    y: item.y - (rowShift.get(item.y) ?? 0),
  }));
}

function resolveVerticalCollisions(
  items: SectionItem[],
  lockedId?: string
): SectionItem[] {
  const next = items.map((item) => ({ ...item }));
  const maxIterations = next.length * next.length * 4 + 32;

  for (let iter = 0; iter < maxIterations; iter += 1) {
    let moved = false;

    const ordered = [...next].sort((a, b) => {
      if (a.id === lockedId) {
        return -1;
      }
      if (b.id === lockedId) {
        return 1;
      }
      return a.y - b.y || a.x - b.x;
    });

    for (let i = 0; i < ordered.length; i += 1) {
      const upper = ordered[i];
      for (let j = i + 1; j < ordered.length; j += 1) {
        const lower = ordered[j];
        if (lower.id === lockedId) {
          continue;
        }
        if (collides(upper, lower)) {
          lower.y = upper.y + upper.h;
          moved = true;
        }
      }
    }

    if (!moved) {
      break;
    }
  }

  return collapseEmptyRows(next);
}

function sanitizeLegacySectionItems(
  tiles: Tile[],
  viewport: ViewportMode,
  cols: number
): SectionItem[] {
  const occupied: boolean[][] = [];
  const items: SectionItem[] = [];

  const ensureRow = (r: number) => {
    while (occupied.length <= r) {
      occupied.push(new Array<boolean>(cols).fill(false));
    }
  };

  const canPlace = (x: number, y: number, w: number, h: number): boolean => {
    for (let r = y; r < y + h; r += 1) {
      ensureRow(r);
      for (let c = x; c < x + w; c += 1) {
        if (occupied[r][c]) {
          return false;
        }
      }
    }
    return true;
  };

  const mark = (x: number, y: number, w: number, h: number) => {
    for (let r = y; r < y + h; r += 1) {
      ensureRow(r);
      for (let c = x; c < x + w; c += 1) {
        occupied[r][c] = true;
      }
    }
  };

  for (const tile of tiles) {
    const { w, h } = getTileDimensions(tile, viewport, cols);
    const maxX = Math.max(0, cols - w);
    let placedX = 0;
    let placedY = 0;
    let found = false;

    for (let y = 0; !found; y += 1) {
      for (let x = 0; x <= maxX; x += 1) {
        if (canPlace(x, y, w, h)) {
          placedX = x;
          placedY = y;
          found = true;
          break;
        }
      }
    }

    mark(placedX, placedY, w, h);
    items.push({
      id: tile.id,
      type: tile.type,
      x: placedX,
      y: placedY,
      w,
      h,
    });
  }

  return items;
}

export function partitionIntoSections(
  tiles: Tile[],
  viewport: ViewportMode,
  cols: number
): GridSection[] {
  const hasExplicitCoords = tiles.every(
    (tile) =>
      typeof tile.layouts[viewport].x === 'number' &&
      typeof tile.layouts[viewport].y === 'number'
  );

  if (!hasExplicitCoords) {
    const sorted = [...tiles].sort(
      (a, b) => (a.layouts[viewport].order ?? 0) - (b.layouts[viewport].order ?? 0)
    );
    const sections: GridSection[] = [];
    let currentHeader: Tile | null = null;
    let bucket: Tile[] = [];

    for (const tile of sorted) {
      if (tile.type === 'section') {
        if (currentHeader !== null || bucket.length > 0) {
          sections.push({
            headerTile: currentHeader,
            items: sanitizeLegacySectionItems(bucket, viewport, cols),
          });
        }
        currentHeader = tile;
        bucket = [];
      } else {
        bucket.push(tile);
      }
    }

    if (currentHeader !== null || bucket.length > 0 || sections.length === 0) {
      sections.push({
        headerTile: currentHeader,
        items: sanitizeLegacySectionItems(bucket, viewport, cols),
      });
    }

    return sections;
  }

  const headers = tiles
    .map((tile, index) => ({ tile, index }))
    .filter((entry) => entry.tile.type === 'section')
    .sort((a, b) => {
      const ay = a.tile.layouts[viewport].y ?? 0;
      const by = b.tile.layouts[viewport].y ?? 0;
      if (ay !== by) {
        return ay - by;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.tile);

  const nonSections = tiles.filter((tile) => tile.type !== 'section');

  const sections: GridSection[] = [{ headerTile: null, items: [] }];
  for (const header of headers) {
    sections.push({ headerTile: header, items: [] });
  }

  for (const tile of nonSections) {
    const state = tile.layouts[viewport];
    const tileY = state.y ?? 0;
    const { w, h } = getTileDimensions(tile, viewport, cols);
    const clampedX = clampX(state.x ?? 0, w, cols);

    let targetSectionIdx = 0;
    for (let i = 0; i < headers.length; i += 1) {
      const headerY = headers[i].layouts[viewport].y ?? 0;
      if (tileY >= headerY) {
        targetSectionIdx = i + 1;
      } else {
        break;
      }
    }

    const headerY =
      targetSectionIdx > 0
        ? (headers[targetSectionIdx - 1].layouts[viewport].y ?? 0) + 1
        : 0;
    const localY = Math.max(0, tileY - headerY);

    sections[targetSectionIdx].items.push({
      id: tile.id,
      type: tile.type,
      x: clampedX,
      y: localY,
      w,
      h,
    });
  }

  const trimmed =
    sections.length > 1 && sections[0].items.length === 0 ? sections.slice(1) : sections;

  return trimmed.map((section) => ({
    headerTile: section.headerTile,
    items: resolveVerticalCollisions(section.items),
  }));
}

export function flattenSections(
  sections: GridSection[],
  tiles: Tile[],
  viewport: ViewportMode,
  cols: number
): Tile[] {
  const globalCoords = new Map<string, { x: number; y: number; order: number }>();
  let globalY = 0;
  let runningOrder = 0;

  for (const section of sections) {
    if (!section.headerTile && section.items.length === 0) {
      continue;
    }
    if (section.headerTile) {
      globalCoords.set(section.headerTile.id, {
        x: 0,
        y: globalY,
        order: runningOrder,
      });
      runningOrder += 1;
      globalY += 1;
    }

    const sortedItems = [...section.items].sort((a, b) => a.y - b.y || a.x - b.x);
    let sectionRowCount = 0;
    for (const item of sortedItems) {
      const clampedX = clampX(item.x, item.w, cols);
      globalCoords.set(item.id, {
        x: clampedX,
        y: globalY + item.y,
        order: runningOrder,
      });
      runningOrder += 1;
      sectionRowCount = Math.max(sectionRowCount, item.y + item.h);
    }

    globalY += sectionRowCount;
  }

  return tiles.map((tile) => {
    const coord = globalCoords.get(tile.id);
    if (!coord) {
      return tile;
    }
    return {
      ...tile,
      layouts: {
        ...tile.layouts,
        [viewport]: {
          ...tile.layouts[viewport],
          x: coord.x,
          y: coord.y,
          order: coord.order,
        },
      },
    };
  });
}

export function solveSectionMove(
  startItems: SectionItem[],
  activeId: string,
  targetX: number,
  targetY: number,
  cols: number
): SectionItem[] {
  const active = startItems.find((item) => item.id === activeId);
  if (!active) {
    return startItems;
  }

  const origX = active.x;
  const origY = active.y;
  const tx = clampX(targetX, active.w, cols);
  const ty = Math.max(0, targetY);

  if (tx === origX && ty === origY) {
    return startItems;
  }

  const targetRect = { x: tx, y: ty, w: active.w, h: active.h };
  const overlaps = startItems.filter(
    (item) => item.id !== activeId && collides(targetRect, item)
  );

  if (
    overlaps.length === 1 &&
    overlaps[0].w === active.w &&
    overlaps[0].h === active.h
  ) {
    const partner = overlaps[0];
    return startItems.map((item) => {
      if (item.id === activeId) {
        return { ...item, x: tx, y: ty };
      }
      if (item.id === partner.id) {
        return { ...item, x: origX, y: origY };
      }
      return { ...item };
    });
  }

  if (
    overlaps.length >= 1 &&
    overlaps.every(
      (b) =>
        b.x >= tx &&
        b.x + b.w <= tx + active.w &&
        b.y >= ty &&
        b.y + b.h <= ty + active.h
    )
  ) {
    const isPureVertical =
      tx === origX &&
      Math.abs(ty - origY) >= 1 &&
      Math.abs(ty - origY) <= active.h;
    const isPureHorizontal =
      ty === origY &&
      Math.abs(tx - origX) >= 1 &&
      Math.abs(tx - origX) <= active.w;

    if (isPureVertical || isPureHorizontal) {
      const dx = isPureHorizontal ? (tx > origX ? -active.w : active.w) : 0;
      const dy = isPureVertical ? (ty > origY ? -active.h : active.h) : 0;
      const overlapIds = new Set(overlaps.map((b) => b.id));
      const shiftedMap = new Map<string, SectionItem>();

      for (const b of overlaps) {
        shiftedMap.set(b.id, { ...b, x: b.x + dx, y: b.y + dy });
      }

      const shiftedList = Array.from(shiftedMap.values());
      const nonOverlapping = startItems.filter(
        (item) => item.id !== activeId && !overlapIds.has(item.id)
      );

      let valid = true;
      for (let i = 0; i < shiftedList.length; i += 1) {
        const s = shiftedList[i];
        if (s.x < 0 || s.x + s.w > cols || s.y < 0) {
          valid = false;
          break;
        }
        if (collides(s, targetRect)) {
          valid = false;
          break;
        }
        if (nonOverlapping.some((other) => collides(s, other))) {
          valid = false;
          break;
        }
        for (let j = i + 1; j < shiftedList.length; j += 1) {
          if (collides(s, shiftedList[j])) {
            valid = false;
            break;
          }
        }
        if (!valid) {
          break;
        }
      }

      if (valid) {
        const nextItems = startItems.map((item) => {
          if (item.id === activeId) {
            return { ...item, x: tx, y: ty };
          }
          const shifted = shiftedMap.get(item.id);
          return shifted ?? { ...item };
        });
        return collapseEmptyRows(nextItems);
      }
    }
  }

  const fallback = startItems.map((item) =>
    item.id === activeId ? { ...item, x: tx, y: ty } : { ...item }
  );
  return resolveVerticalCollisions(fallback, activeId);
}

export function solveCrossSectionMove(
  startSections: GridSection[],
  activeId: string,
  targetSectionIdx: number,
  targetX: number,
  targetLocalY: number,
  cols: number
): GridSection[] {
  let originSectionIdx = -1;
  let activeItem: SectionItem | null = null;

  for (let i = 0; i < startSections.length; i += 1) {
    const found = startSections[i].items.find((item) => item.id === activeId);
    if (found) {
      originSectionIdx = i;
      activeItem = found;
      break;
    }
  }

  if (originSectionIdx === -1 || !activeItem) {
    return startSections;
  }

  const clampedTargetIdx = Math.max(0, Math.min(targetSectionIdx, startSections.length - 1));

  if (originSectionIdx === clampedTargetIdx) {
    return startSections.map((section, idx) =>
      idx === originSectionIdx
        ? {
            headerTile: section.headerTile,
            items: solveSectionMove(section.items, activeId, targetX, targetLocalY, cols),
          }
        : {
            headerTile: section.headerTile,
            items: section.items.map((item) => ({ ...item })),
          }
    );
  }

  const tx = clampX(targetX, activeItem.w, cols);
  const ty = Math.max(0, targetLocalY);

  return startSections.map((section, idx) => {
    if (idx === originSectionIdx) {
      const remaining = section.items
        .filter((item) => item.id !== activeId)
        .map((item) => ({ ...item }));
      return {
        headerTile: section.headerTile,
        items: collapseEmptyRows(remaining),
      };
    }

    if (idx === clampedTargetIdx) {
      const inserted: SectionItem = { ...activeItem, x: tx, y: ty };
      const combined = [...section.items.map((item) => ({ ...item })), inserted];
      return {
        headerTile: section.headerTile,
        items: resolveVerticalCollisions(combined, activeId),
      };
    }

    return {
      headerTile: section.headerTile,
      items: section.items.map((item) => ({ ...item })),
    };
  });
}

export function solveSectionHeaderMove(
  startSections: GridSection[],
  headerId: string,
  targetGlobalRowY: number,
  cols: number
): GridSection[] {
  const draggedHeader = startSections.find((s) => s.headerTile?.id === headerId)?.headerTile;
  if (!draggedHeader) {
    return startSections;
  }

  const globalItems: SectionItem[] = [];
  const otherHeaders: Array<{ tile: Tile; y: number }> = [];
  let runningY = 0;

  for (const section of startSections) {
    if (section.headerTile) {
      if (section.headerTile.id !== headerId) {
        otherHeaders.push({ tile: section.headerTile, y: runningY });
      }
      runningY += 1;
    }

    let rowCount = 0;
    for (const item of section.items) {
      globalItems.push({ ...item, y: runningY + item.y });
      rowCount = Math.max(rowCount, item.y + item.h);
    }
    runningY += rowCount;
  }

  const clampedTargetY = Math.max(0, Math.min(targetGlobalRowY, runningY));
  const usedHeaderRows = new Set(otherHeaders.map((h) => h.y));
  let resolvedHeaderY = clampedTargetY;
  while (usedHeaderRows.has(resolvedHeaderY)) {
    resolvedHeaderY += 1;
  }

  const allHeaders = [...otherHeaders, { tile: draggedHeader, y: resolvedHeaderY }].sort(
    (a, b) => a.y - b.y
  );

  const nextSections: GridSection[] = [{ headerTile: null, items: [] }];
  for (const h of allHeaders) {
    nextSections.push({ headerTile: h.tile, items: [] });
  }

  for (const item of globalItems) {
    let targetIdx = 0;
    for (let i = 0; i < allHeaders.length; i += 1) {
      if (item.y >= allHeaders[i].y) {
        targetIdx = i + 1;
      } else {
        break;
      }
    }
    const baseHeaderY = targetIdx > 0 ? allHeaders[targetIdx - 1].y + 1 : 0;
    nextSections[targetIdx].items.push({
      ...item,
      x: clampX(item.x, item.w, cols),
      y: Math.max(0, item.y - baseHeaderY),
    });
  }

  const trimmed =
    nextSections.length > 1 && nextSections[0].items.length === 0
      ? nextSections.slice(1)
      : nextSections;

  return trimmed.map((section) => ({
    headerTile: section.headerTile,
    items: resolveVerticalCollisions(section.items),
  }));
}

export function resizeTileInSections(
  tiles: Tile[],
  tileId: string,
  nextSize: TileSize,
  viewport: ViewportMode,
  cols: number
): Tile[] {
  const updated = tiles.map((tile) => {
    if (tile.id !== tileId || tile.type === 'section') {
      return tile;
    }
    return {
      ...tile,
      layouts: {
        ...tile.layouts,
        [viewport]: {
          ...tile.layouts[viewport],
          size: nextSize,
        },
      },
    };
  });

  const sections = partitionIntoSections(updated, viewport, cols).map((section) => {
    const hasTarget = section.items.some((item) => item.id === tileId);
    if (!hasTarget) {
      return section;
    }
    const targetTile = updated.find((t) => t.id === tileId);
    if (!targetTile) {
      return section;
    }
    const { w, h } = getTileDimensions(targetTile, viewport, cols);
    const resizedItems = section.items.map((item) => {
      if (item.id !== tileId) {
        return item;
      }
      return {
        ...item,
        w,
        h,
        x: clampX(item.x, w, cols),
      };
    });
    return {
      headerTile: section.headerTile,
      items: resolveVerticalCollisions(resizedItems, tileId),
    };
  });

  return flattenSections(sections, updated, viewport, cols);
}

export function appendTileToViewport(
  tiles: Tile[],
  newTile: Tile,
  viewport: ViewportMode,
  cols: number
): Tile[] {
  const sections = partitionIntoSections(
    tiles.filter((t) => t.id !== newTile.id),
    viewport,
    cols
  );

  if (newTile.type === 'section') {
    sections.push({ headerTile: newTile, items: [] });
  } else {
    const lastSection = sections[sections.length - 1];
    const { w, h } = getTileDimensions(newTile, viewport, cols);
    const maxY = lastSection.items.reduce((max, item) => Math.max(max, item.y + item.h), 0);

    let placedX = 0;
    let placedY = maxY;
    let found = false;
    const scanStart = Math.max(0, maxY - 2);
    const maxX = Math.max(0, cols - w);

    for (let y = scanStart; !found && y <= maxY + 1; y += 1) {
      for (let x = 0; x <= maxX; x += 1) {
        const candidate = { x, y, w, h };
        if (!lastSection.items.some((other) => collides(candidate, other))) {
          placedX = x;
          placedY = y;
          found = true;
          break;
        }
      }
    }

    lastSection.items.push({
      id: newTile.id,
      type: newTile.type,
      x: placedX,
      y: placedY,
      w,
      h,
    });
  }

  const allTiles = tiles.some((t) => t.id === newTile.id) ? tiles : [...tiles, newTile];
  return flattenSections(sections, allTiles, viewport, cols);
}

export function computeSectionsMetrics(
  sections: GridSection[],
  cellSize: number,
  gap: number,
  cols: number
): SectionsMetrics {
  const positions: Record<string, PixelPosition> = {};
  const bands: SectionBand[] = [];
  const rowHeights: number[] = [];
  const rowTops: number[] = [];
  const gridWidth = cols * cellSize + Math.max(0, cols - 1) * gap;
  let runningTop = 0;

  sections.forEach((section, sectionIndex) => {
    const headerTopPx = runningTop;

    if (section.headerTile) {
      positions[section.headerTile.id] = {
        left: 0,
        top: headerTopPx,
        width: gridWidth,
        height: SECTION_ROW_HEIGHT,
      };
      rowHeights.push(SECTION_ROW_HEIGHT);
      rowTops.push(runningTop);
      runningTop += SECTION_ROW_HEIGHT + gap;
    }

    const contentTopPx = runningTop;
    const rowCount = section.items.reduce((max, item) => Math.max(max, item.y + item.h), 0);

    for (let r = 0; r < rowCount; r += 1) {
      rowHeights.push(cellSize);
      rowTops.push(runningTop);
      runningTop += cellSize + gap;
    }

    for (const item of section.items) {
      const left = item.x * (cellSize + gap);
      const top = contentTopPx + item.y * (cellSize + gap);
      const width = item.w * cellSize + Math.max(0, item.w - 1) * gap;
      const height = item.h * cellSize + Math.max(0, item.h - 1) * gap;
      positions[item.id] = { left, top, width, height };
    }

    bands.push({
      sectionIndex,
      headerTopPx,
      contentTopPx,
      bandTopPx: Number.NEGATIVE_INFINITY,
      bandBottomPx: Number.POSITIVE_INFINITY,
      rowCount,
    });
  });

  for (let i = 0; i < bands.length - 1; i += 1) {
    const nextHeaderMid = bands[i + 1].headerTopPx + SECTION_ROW_HEIGHT / 2;
    bands[i].bandBottomPx = nextHeaderMid;
    bands[i + 1].bandTopPx = nextHeaderMid;
  }

  const totalHeight = rowHeights.length > 0 ? runningTop - gap : 0;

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
    positions,
    totalHeight,
    bands,
    rowTops,
    rowHeights,
    pointerYToRow,
  };
}

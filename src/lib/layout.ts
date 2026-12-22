import { Tile, TileSize, ViewportMode } from '../types/kurotiles';

export const RESIZE_OPTIONS: TileSize[] = ['1x1', '2x1', '1x2', '2x2'];

export function getSortedTiles(tiles: Tile[], viewport: ViewportMode): Tile[] {
  return [...tiles].sort(
    (a, b) => (a.layouts[viewport].order ?? 0) - (b.layouts[viewport].order ?? 0)
  );
}

export function getEffectiveSize(tile: Tile, viewport: ViewportMode): TileSize {
  if (tile.type === 'section') {
    return viewport === 'desktop' ? '4x1' : '2x1';
  }
  const size = tile.layouts[viewport].size;
  if (viewport === 'mobile' && size === '4x1') {
    return '2x1';
  }
  return size;
}

export function getGridSpanClasses(tile: Tile, viewport: ViewportMode): string {
  const size = getEffectiveSize(tile, viewport);
  if (tile.type === 'section') {
    return viewport === 'desktop' ? 'col-span-2 lg:col-span-4 row-span-1' : 'col-span-2 row-span-1';
  }
  switch (size) {
    case '4x1':
      return viewport === 'desktop' ? 'col-span-2 lg:col-span-4 row-span-2' : 'col-span-2 row-span-2';
    case '2x2':
      return 'col-span-2 row-span-4';
    case '2x1':
      return 'col-span-2 row-span-2';
    case '1x2':
      return 'col-span-1 row-span-4';
    case '1x1':
    default:
      return 'col-span-1 row-span-2';
  }
}

export function reorderTilesForViewport(
  tiles: Tile[],
  activeId: string,
  overId: string,
  viewport: ViewportMode
): Tile[] {
  if (activeId === overId) {
    return tiles;
  }
  const sorted = getSortedTiles(tiles, viewport);
  const oldIndex = sorted.findIndex((item) => item.id === activeId);
  const newIndex = sorted.findIndex((item) => item.id === overId);
  if (oldIndex === -1 || newIndex === -1) {
    return tiles;
  }

  const reordered = [...sorted];
  const [moved] = reordered.splice(oldIndex, 1);
  reordered.splice(newIndex, 0, moved);

  const orderMap = new Map<string, number>();
  reordered.forEach((item, index) => {
    orderMap.set(item.id, index);
  });

  return tiles.map((tile) => {
    const nextOrder = orderMap.get(tile.id);
    if (nextOrder === undefined) {
      return tile;
    }
    return {
      ...tile,
      layouts: {
        ...tile.layouts,
        [viewport]: {
          ...tile.layouts[viewport],
          order: nextOrder,
        },
      },
    };
  });
}

export function resizeTileForViewport(
  tiles: Tile[],
  tileId: string,
  nextSize: TileSize,
  viewport: ViewportMode
): Tile[] {
  return tiles.map((tile) => {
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
}

export function appendTile(tiles: Tile[], newTile: Tile): Tile[] {
  const maxDesktop = tiles.reduce(
    (max, tile) => Math.max(max, tile.layouts.desktop.order ?? -1),
    -1
  );
  const maxMobile = tiles.reduce(
    (max, tile) => Math.max(max, tile.layouts.mobile.order ?? -1),
    -1
  );

  return [
    ...tiles,
    {
      ...newTile,
      layouts: {
        desktop: { ...newTile.layouts.desktop, order: maxDesktop + 1 },
        mobile: { ...newTile.layouts.mobile, order: maxMobile + 1 },
      },
    },
  ];
}

export function removeTile(tiles: Tile[], tileId: string): Tile[] {
  const filtered = tiles.filter((tile) => tile.id !== tileId);
  const desktopSorted = getSortedTiles(filtered, 'desktop');
  const mobileSorted = getSortedTiles(filtered, 'mobile');

  const desktopOrder = new Map<string, number>();
  const mobileOrder = new Map<string, number>();
  desktopSorted.forEach((tile, index) => desktopOrder.set(tile.id, index));
  mobileSorted.forEach((tile, index) => mobileOrder.set(tile.id, index));

  return filtered.map((tile) => ({
    ...tile,
    layouts: {
      desktop: {
        ...tile.layouts.desktop,
        order: desktopOrder.get(tile.id) ?? tile.layouts.desktop.order,
      },
      mobile: {
        ...tile.layouts.mobile,
        order: mobileOrder.get(tile.id) ?? tile.layouts.mobile.order,
      },
    },
  }));
}

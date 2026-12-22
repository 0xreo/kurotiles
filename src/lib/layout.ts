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

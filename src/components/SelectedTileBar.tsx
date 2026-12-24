'use client';

import { Pencil, Trash2, X } from 'lucide-react';
import { Tile, TileSize } from '../types/kurotiles';
import { getEffectiveSize, RESIZE_OPTIONS } from '../lib/layout';

interface SelectedTileBarProps {
  tile: Tile;
  cols: number;
  isDark?: boolean;
  onResize: (tileId: string, size: TileSize, cols: number) => void;
  onEdit: (tile: Tile) => void;
  onDelete: (tileId: string) => void;
  onClose: () => void;
}

function BarSizeIcon({ size }: { size: TileSize }) {
  switch (size) {
    case '1x1':
      return <span className="block w-2.5 h-2.5 rounded-[2px] border-[1.75px] border-current" aria-hidden="true" />;
    case '2x1':
      return <span className="block w-4 h-2 rounded-[2px] border-[1.75px] border-current" aria-hidden="true" />;
    case '1x2':
      return <span className="block w-2 h-4 rounded-[2px] border-[1.75px] border-current" aria-hidden="true" />;
    case '2x2':
    default:
      return <span className="block w-3.5 h-3.5 rounded-[2px] border-[1.75px] border-current" aria-hidden="true" />;
  }
}

export function SelectedTileBar({
  tile,
  cols,
  isDark = false,
  onResize,
  onEdit,
  onDelete,
  onClose,
}: SelectedTileBarProps) {
  const currentSize = getEffectiveSize(tile, 'mobile');

  return (
    <div
      role="toolbar"
      aria-label="Selected tile actions"
      data-no-drag="true"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      className="fixed bottom-[72px] left-1/2 -translate-x-1/2 z-40 max-w-[min(340px,calc(100vw-16px))]"
    >
      <div className={`${isDark ? 'kuro-dock-dark' : 'kuro-dock'} rounded-2xl px-2 py-1.5 flex items-center gap-1`}>
        {tile.type !== 'section' ? (
          <>
            <div className="flex items-center gap-0.5">
              {RESIZE_OPTIONS.map((size) => {
                const active = currentSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onResize(tile.id, size, cols)}
                    aria-label={`Resize tile to ${size}`}
                    aria-pressed={active}
                    title={size}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      active
                        ? isDark
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'bg-zinc-900 text-white shadow-xs'
                        : isDark
                          ? 'text-zinc-300 hover:bg-white/10 hover:text-white'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                    }`}
                  >
                    <BarSizeIcon size={size} />
                  </button>
                );
              })}
            </div>
            <span className={`w-px h-5 mx-0.5 shrink-0 ${isDark ? 'bg-white/12' : 'bg-black/10'}`} aria-hidden="true" />
          </>
        ) : null}

        <button
          type="button"
          onClick={() => onEdit(tile)}
          aria-label="Edit selected tile"
          title="Edit"
          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
            isDark
              ? 'text-zinc-300 hover:bg-white/10 hover:text-white'
              : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
          }`}
        >
          <Pencil className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(tile.id)}
          aria-label="Delete selected tile"
          title="Delete"
          className={`w-8 h-8 rounded-xl flex items-center justify-center hover:bg-rose-500 hover:text-white transition-colors cursor-pointer ${
            isDark ? 'text-zinc-300' : 'text-zinc-700'
          }`}
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Done editing tile"
          title="Done"
          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
            isDark
              ? 'bg-white/10 text-zinc-200 hover:bg-white/20 hover:text-white'
              : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

'use client';

import { Pencil, Trash2, X } from 'lucide-react';
import { Tile, TileSize } from '../types/kurotiles';
import { getEffectiveSize, RESIZE_OPTIONS } from '../lib/layout';

interface SelectedTileBarProps {
  tile: Tile;
  cols: number;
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
      <div className="kuro-dock rounded-2xl px-2 py-1.5 flex items-center gap-1">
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
                        ? 'bg-zinc-900 text-white shadow-xs'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                    }`}
                  >
                    <BarSizeIcon size={size} />
                  </button>
                );
              })}
            </div>
            <span className="w-px h-5 bg-black/10 mx-0.5 shrink-0" aria-hidden="true" />
          </>
        ) : null}

        <button
          type="button"
          onClick={() => onEdit(tile)}
          aria-label="Edit selected tile"
          title="Edit"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors cursor-pointer"
        >
          <Pencil className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(tile.id)}
          aria-label="Delete selected tile"
          title="Delete"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-700 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Done editing tile"
          title="Done"
          className="w-8 h-8 rounded-xl flex items-center justify-center bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

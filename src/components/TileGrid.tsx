'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Tile, TileSize, ViewportMode } from '../types/kurotiles';
import {
  clampX,
  computeRowMetrics,
  DESKTOP_COLS,
  DESKTOP_GAP,
  GridRect,
  MOBILE_COLS,
  MOBILE_GAP,
  moveTile,
  normalizeLayout,
} from '../lib/gridEngine';
import { TileCard } from './TileCard';

interface TileGridProps {
  tiles: Tile[];
  viewport: ViewportMode;
  viewportReady?: boolean;
  isEditMode: boolean;
  onLayoutCommit: (layout: Record<string, GridRect>) => void;
  onResize: (tileId: string, size: TileSize, cols: number) => void;
  onEdit: (tile: Tile) => void;
  onDelete: (tileId: string) => void;
  onInlineTitleChange: (tileId: string, title: string) => void;
  onQuickAddLink: () => void;
}

interface PendingDrag {
  tileId: string;
  startX: number;
  startY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  width: number;
  height: number;
}

interface ActiveDrag {
  tileId: string;
  pointerX: number;
  pointerY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  width: number;
  height: number;
  targetX: number;
  targetY: number;
  previewLayout: Record<string, GridRect>;
}

export function TileGrid({
  tiles,
  viewport,
  viewportReady = true,
  isEditMode,
  onLayoutCommit,
  onResize,
  onEdit,
  onDelete,
  onInlineTitleChange,
  onQuickAddLink,
}: TileGridProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(840);
  const [pendingDrag, setPendingDrag] = useState<PendingDrag | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);

  useEffect(() => {
    const element = gridRef.current;
    if (!element) {
      return;
    }
    const updateWidth = () => {
      const nextWidth = element.clientWidth;
      if (nextWidth > 0) {
        setContainerWidth(nextWidth);
      }
    };
    updateWidth();
    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(element);
    return () => observer.disconnect();
  }, [tiles.length]);

  const { cols, gap } = useMemo(() => {
    if (viewport === 'mobile') {
      return { cols: MOBILE_COLS, gap: MOBILE_GAP };
    }
    return { cols: DESKTOP_COLS, gap: DESKTOP_GAP };
  }, [viewport]);

  const cellSize = useMemo(() => {
    return Math.max(80, (containerWidth - (cols - 1) * gap) / cols);
  }, [containerWidth, cols, gap]);

  const baseLayout = useMemo(() => normalizeLayout(tiles, viewport, cols), [tiles, viewport, cols]);
  const activeLayout = activeDrag ? activeDrag.previewLayout : baseLayout;

  const metrics = useMemo(
    () => computeRowMetrics(activeLayout, cellSize, gap),
    [activeLayout, cellSize, gap]
  );

  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;

  const handleTilePointerDown = useCallback(
    (tileId: string, event: React.PointerEvent<HTMLDivElement>) => {
      if (!isEditMode || event.button !== 0) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, input, textarea, select, a, [data-no-drag="true"]')) {
        return;
      }
      const pos = metricsRef.current.positions[tileId];
      const gridEl = gridRef.current;
      if (!pos || !gridEl) {
        return;
      }
      const gridRect = gridEl.getBoundingClientRect();
      const grabOffsetX = event.clientX - (gridRect.left + pos.left);
      const grabOffsetY = event.clientY - (gridRect.top + pos.top);

      setPendingDrag({
        tileId,
        startX: event.clientX,
        startY: event.clientY,
        grabOffsetX,
        grabOffsetY,
        width: pos.width,
        height: pos.height,
      });
    },
    [isEditMode]
  );

  useEffect(() => {
    if (!pendingDrag && !activeDrag) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const gridEl = gridRef.current;
      if (!gridEl) {
        return;
      }

      if (pendingDrag && !activeDrag) {
        const dist = Math.hypot(
          event.clientX - pendingDrag.startX,
          event.clientY - pendingDrag.startY
        );
        if (dist <= 6) {
          return;
        }
        const initialRect = baseLayout[pendingDrag.tileId];
        if (!initialRect) {
          setPendingDrag(null);
          return;
        }
        setActiveDrag({
          tileId: pendingDrag.tileId,
          pointerX: event.clientX,
          pointerY: event.clientY,
          grabOffsetX: pendingDrag.grabOffsetX,
          grabOffsetY: pendingDrag.grabOffsetY,
          width: pendingDrag.width,
          height: pendingDrag.height,
          targetX: initialRect.x,
          targetY: initialRect.y,
          previewLayout: baseLayout,
        });
        setPendingDrag(null);
        return;
      }

      if (activeDrag) {
        const rect = gridEl.getBoundingClientRect();
        const relLeft = event.clientX - rect.left - activeDrag.grabOffsetX;
        const relTop = event.clientY - rect.top - activeDrag.grabOffsetY;
        const currentRect = activeDrag.previewLayout[activeDrag.tileId];
        const w = currentRect?.w ?? 1;
        const rawX = Math.round(relLeft / (cellSize + gap));
        const nextX = clampX(rawX, w, cols);
        const nextY = Math.max(0, metricsRef.current.pointerYToRow(relTop));

        if (nextX !== activeDrag.targetX || nextY !== activeDrag.targetY) {
          const nextPreview = moveTile(
            tiles,
            activeDrag.tileId,
            nextX,
            nextY,
            viewport,
            cols
          );
          setActiveDrag((prev) =>
            prev
              ? {
                  ...prev,
                  pointerX: event.clientX,
                  pointerY: event.clientY,
                  targetX: nextX,
                  targetY: nextY,
                  previewLayout: nextPreview,
                }
              : null
          );
        } else {
          setActiveDrag((prev) =>
            prev
              ? {
                  ...prev,
                  pointerX: event.clientX,
                  pointerY: event.clientY,
                }
              : null
          );
        }
      }
    };

    const handlePointerEnd = () => {
      if (activeDrag) {
        onLayoutCommit(activeDrag.previewLayout);
      }
      setPendingDrag(null);
      setActiveDrag(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
    };
  }, [pendingDrag, activeDrag, baseLayout, cellSize, gap, cols, tiles, viewport, onLayoutCommit]);

  if (tiles.length === 0) {
    return (
      <div className="w-full min-h-[360px] rounded-[24px] border border-dashed border-zinc-200 bg-zinc-50/40 flex flex-col items-center justify-center p-10 text-center">
        <p className="text-[16px] font-semibold text-zinc-900">Your page is ready</p>
        <p className="mt-1.5 text-[14px] text-zinc-500 max-w-xs">
          {isEditMode
            ? 'Add your first tile from the dock below'
            : 'No tiles have been added to this profile yet.'}
        </p>
        {isEditMode ? (
          <button
            type="button"
            onClick={onQuickAddLink}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-900 text-white text-[13px] font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add first tile</span>
          </button>
        ) : null}
      </div>
    );
  }

  const draggedTile = activeDrag ? tiles.find((t) => t.id === activeDrag.tileId) : null;

  return (
    <>
      <div
        ref={gridRef}
        style={{
          height: `${Math.max(metrics.totalHeight, 120)}px`,
          opacity: viewportReady ? 1 : 0,
        }}
        className="relative w-full overflow-visible transition-opacity duration-100"
        data-testid="tile-grid"
        data-viewport={viewport}
      >
        {tiles.map((tile) => (
          <TileCard
            key={tile.id}
            tile={tile}
            viewport={viewport}
            isEditMode={isEditMode}
            isAnyDragging={activeDrag !== null}
            isDraggedSlot={activeDrag?.tileId === tile.id}
            position={metrics.positions[tile.id]}
            onTilePointerDown={handleTilePointerDown}
            onResize={(tileId, size) => onResize(tileId, size, cols)}
            onEdit={onEdit}
            onDelete={onDelete}
            onInlineTitleChange={onInlineTitleChange}
          />
        ))}
      </div>

      {activeDrag && draggedTile ? (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: `${activeDrag.width}px`,
            height: `${activeDrag.height}px`,
            transform: `translate3d(${activeDrag.pointerX - activeDrag.grabOffsetX}px, ${
              activeDrag.pointerY - activeDrag.grabOffsetY
            }px, 0) scale(1.03)`,
            zIndex: 50,
            pointerEvents: 'none',
          }}
          className="shadow-2xl rounded-[24px]"
        >
          <TileCard
            tile={draggedTile}
            viewport={viewport}
            isEditMode={false}
            isOverlay
            onResize={(tileId, size) => onResize(tileId, size, cols)}
            onEdit={onEdit}
            onDelete={onDelete}
            onInlineTitleChange={onInlineTitleChange}
          />
        </div>
      ) : null}
    </>
  );
}

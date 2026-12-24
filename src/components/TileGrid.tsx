'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Tile, TileSize, ViewportMode } from '../types/kurotiles';
import {
  clampX,
  computeSectionsMetrics,
  DESKTOP_COLS,
  DESKTOP_GAP,
  getTileDimensions,
  GridSection,
  MOBILE_COLS,
  MOBILE_GAP,
  partitionIntoSections,
  SectionsMetrics,
  solveCrossSectionMove,
  solveSectionHeaderMove,
} from '../lib/gridEngine';
import { TileCard } from './TileCard';

interface TileGridProps {
  tiles: Tile[];
  viewport: ViewportMode;
  isDark?: boolean;
  viewportReady?: boolean;
  isMobileViewport?: boolean;
  isEditMode: boolean;
  selectedTileId?: string | null;
  onSelectTile?: (tileId: string | null) => void;
  onSectionsCommit: (sections: GridSection[], cols: number) => void;
  onResize: (tileId: string, size: TileSize, cols: number) => void;
  onEdit: (tile: Tile) => void;
  onDelete: (tileId: string) => void;
  onInlineTitleChange: (tileId: string, title: string) => void;
  onQuickAddLink: () => void;
}

interface PendingMouseDrag {
  tileId: string;
  startX: number;
  startY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  width: number;
  height: number;
}

interface PendingTouchHold {
  tileId: string;
  startX: number;
  startY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  width: number;
  height: number;
  timerId: number;
}

interface ActiveDrag {
  tileId: string;
  isHeader: boolean;
  isTouch: boolean;
  pointerX: number;
  pointerY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  width: number;
  height: number;
  activeW: number;
  lastKey: string;
  previewSections: GridSection[];
}

interface FrozenDragMetrics {
  metrics: SectionsMetrics;
  stepX: number;
  stepY: number;
}

const EDGE_SCROLL_ZONE = 72;

export function TileGrid({
  tiles,
  viewport,
  isDark = false,
  viewportReady = true,
  isMobileViewport = false,
  isEditMode,
  selectedTileId = null,
  onSelectTile,
  onSectionsCommit,
  onResize,
  onEdit,
  onDelete,
  onInlineTitleChange,
  onQuickAddLink,
}: TileGridProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(840);
  const [hasPendingMouse, setHasPendingMouse] = useState(false);
  const [hasPendingTouch, setHasPendingTouch] = useState(false);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);

  const pendingMouseRef = useRef<PendingMouseDrag | null>(null);
  const pendingTouchRef = useRef<PendingTouchHold | null>(null);
  const activeDragRef = useRef<ActiveDrag | null>(null);
  const latestPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartSectionsRef = useRef<GridSection[]>([]);
  const dragStartMetricsRef = useRef<FrozenDragMetrics | null>(null);
  const previewSectionsRef = useRef<GridSection[]>([]);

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

  const baseSections = useMemo(
    () => partitionIntoSections(tiles, viewport, cols),
    [tiles, viewport, cols]
  );

  const activeSections = activeDrag ? activeDrag.previewSections : baseSections;

  const metrics = useMemo(
    () => computeSectionsMetrics(activeSections, cellSize, gap, cols),
    [activeSections, cellSize, gap, cols]
  );

  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;

  const baseSectionsRef = useRef(baseSections);
  baseSectionsRef.current = baseSections;

  const updateDragPosition = useCallback(
    (clientX: number, clientY: number) => {
      const gridEl = gridRef.current;
      const frozen = dragStartMetricsRef.current;
      const prev = activeDragRef.current;
      if (!gridEl || !frozen || !prev) {
        return;
      }

      const rect = gridEl.getBoundingClientRect();
      const pointerGridX = clientX - rect.left;
      const pointerGridY = clientY - rect.top;

      const cardLeft = pointerGridX - prev.grabOffsetX;
      const cardTop = pointerGridY - prev.grabOffsetY;
      const cardCenterY = cardTop + prev.height / 2;

      if (prev.isHeader) {
        const targetGlobalRow = Math.max(0, frozen.metrics.pointerYToRow(cardCenterY));
        const key = `H:${targetGlobalRow}`;
        if (key === prev.lastKey) {
          const updated = { ...prev, pointerX: clientX, pointerY: clientY };
          activeDragRef.current = updated;
          setActiveDrag(updated);
          return;
        }
        const nextSections = solveSectionHeaderMove(
          dragStartSectionsRef.current,
          prev.tileId,
          targetGlobalRow,
          cols
        );
        previewSectionsRef.current = nextSections;
        const updated = {
          ...prev,
          pointerX: clientX,
          pointerY: clientY,
          lastKey: key,
          previewSections: nextSections,
        };
        activeDragRef.current = updated;
        setActiveDrag(updated);
        return;
      }

      const bands = frozen.metrics.bands;
      let targetBand = bands[bands.length - 1];
      for (const band of bands) {
        if (cardCenterY >= band.bandTopPx && cardCenterY < band.bandBottomPx) {
          targetBand = band;
          break;
        }
      }
      if (!targetBand) {
        const updated = { ...prev, pointerX: clientX, pointerY: clientY };
        activeDragRef.current = updated;
        setActiveDrag(updated);
        return;
      }

      const targetSectionIdx = targetBand.sectionIndex;
      const targetX = clampX(Math.round(cardLeft / frozen.stepX), prev.activeW, cols);
      const targetLocalY = Math.max(
        0,
        Math.round((cardTop - targetBand.contentTopPx) / frozen.stepY)
      );
      const key = `${targetSectionIdx}:${targetX}:${targetLocalY}`;

      if (key === prev.lastKey) {
        const updated = { ...prev, pointerX: clientX, pointerY: clientY };
        activeDragRef.current = updated;
        setActiveDrag(updated);
        return;
      }

      const nextSections = solveCrossSectionMove(
        dragStartSectionsRef.current,
        prev.tileId,
        targetSectionIdx,
        targetX,
        targetLocalY,
        cols
      );
      previewSectionsRef.current = nextSections;

      const updated = {
        ...prev,
        pointerX: clientX,
        pointerY: clientY,
        lastKey: key,
        previewSections: nextSections,
      };
      activeDragRef.current = updated;
      setActiveDrag(updated);
    },
    [cols]
  );

  const startActiveDrag = useCallback(
    (
      tileId: string,
      isTouch: boolean,
      clientX: number,
      clientY: number,
      grabOffsetX: number,
      grabOffsetY: number,
      width: number,
      height: number
    ) => {
      const tile = tiles.find((t) => t.id === tileId);
      if (!tile) {
        return;
      }

      const rawSections = baseSectionsRef.current;
      const isHeader = tile.type === 'section';
      const frozenSections: GridSection[] =
        !isHeader && rawSections[0]?.headerTile !== null
          ? [{ headerTile: null, items: [] }, ...rawSections]
          : rawSections.map((section) => ({
              headerTile: section.headerTile,
              items: section.items.map((item) => ({ ...item })),
            }));

      const frozenMetrics = computeSectionsMetrics(frozenSections, cellSize, gap, cols);
      dragStartSectionsRef.current = frozenSections;
      previewSectionsRef.current = frozenSections;
      dragStartMetricsRef.current = {
        metrics: frozenMetrics,
        stepX: cellSize + gap,
        stepY: cellSize + gap,
      };
      latestPointerRef.current = { x: clientX, y: clientY };

      const { w } = getTileDimensions(tile, viewport, cols);

      if (isTouch) {
        try {
          navigator.vibrate?.(12);
        } catch {
          void 0;
        }
      }
      onSelectTile?.(tileId);
      const nextDrag: ActiveDrag = {
        tileId,
        isHeader,
        isTouch,
        pointerX: clientX,
        pointerY: clientY,
        grabOffsetX,
        grabOffsetY,
        width,
        height,
        activeW: w,
        lastKey: '',
        previewSections: frozenSections,
      };
      activeDragRef.current = nextDrag;
      setActiveDrag(nextDrag);
    },
    [tiles, cellSize, gap, cols, viewport, onSelectTile]
  );

  const handleTilePointerDown = useCallback(
    (tileId: string, event: React.PointerEvent<HTMLDivElement>) => {
      if (!isEditMode || event.button !== 0) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, input, textarea, select, a, [data-no-drag="true"], [data-drag-handle="true"]')) {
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
      latestPointerRef.current = { x: event.clientX, y: event.clientY };

      if (event.pointerType === 'mouse') {
        pendingMouseRef.current = {
          tileId,
          startX: event.clientX,
          startY: event.clientY,
          grabOffsetX,
          grabOffsetY,
          width: pos.width,
          height: pos.height,
        };
        setHasPendingMouse(true);
        return;
      }

      if (pendingTouchRef.current) {
        window.clearTimeout(pendingTouchRef.current.timerId);
      }

      const startX = event.clientX;
      const startY = event.clientY;
      const width = pos.width;
      const height = pos.height;
      const timerId = window.setTimeout(() => {
        pendingTouchRef.current = null;
        setHasPendingTouch(false);
        startActiveDrag(tileId, true, startX, startY, grabOffsetX, grabOffsetY, width, height);
      }, 250);

      pendingTouchRef.current = {
        tileId,
        startX,
        startY,
        grabOffsetX,
        grabOffsetY,
        width,
        height,
        timerId,
      };
      setHasPendingTouch(true);
    },
    [isEditMode, startActiveDrag]
  );

  const handleDragHandlePointerDown = useCallback(
    (tileId: string, event: React.PointerEvent<HTMLButtonElement>) => {
      if (!isEditMode || event.button !== 0) {
        return;
      }
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        void 0;
      }
      if (pendingTouchRef.current) {
        window.clearTimeout(pendingTouchRef.current.timerId);
        pendingTouchRef.current = null;
        setHasPendingTouch(false);
      }
      const pos = metricsRef.current.positions[tileId];
      const gridEl = gridRef.current;
      if (!pos || !gridEl) {
        return;
      }
      const gridRect = gridEl.getBoundingClientRect();
      const grabOffsetX = event.clientX - (gridRect.left + pos.left);
      const grabOffsetY = event.clientY - (gridRect.top + pos.top);
      const isTouch = event.pointerType !== 'mouse';
      startActiveDrag(
        tileId,
        isTouch,
        event.clientX,
        event.clientY,
        grabOffsetX,
        grabOffsetY,
        pos.width,
        pos.height
      );
    },
    [isEditMode, startActiveDrag]
  );

  const isDragActive = activeDrag !== null;

  useEffect(() => {
    if (!hasPendingMouse && !hasPendingTouch && !isDragActive) {
      return;
    }

    const preventTouchScroll = (event: TouchEvent) => {
      if (activeDragRef.current?.isTouch) {
        event.preventDefault();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activeDragRef.current) {
        activeDragRef.current = null;
        previewSectionsRef.current = dragStartSectionsRef.current;
        setActiveDrag(null);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      latestPointerRef.current = { x: event.clientX, y: event.clientY };

      const currentPendingMouse = pendingMouseRef.current;
      if (currentPendingMouse && !activeDragRef.current) {
        const dist = Math.hypot(
          event.clientX - currentPendingMouse.startX,
          event.clientY - currentPendingMouse.startY
        );
        if (dist <= 6) {
          return;
        }
        pendingMouseRef.current = null;
        setHasPendingMouse(false);
        startActiveDrag(
          currentPendingMouse.tileId,
          false,
          event.clientX,
          event.clientY,
          currentPendingMouse.grabOffsetX,
          currentPendingMouse.grabOffsetY,
          currentPendingMouse.width,
          currentPendingMouse.height
        );
        return;
      }

      const currentPendingTouch = pendingTouchRef.current;
      if (currentPendingTouch && !activeDragRef.current) {
        const dist = Math.hypot(
          event.clientX - currentPendingTouch.startX,
          event.clientY - currentPendingTouch.startY
        );
        if (dist > 8) {
          window.clearTimeout(currentPendingTouch.timerId);
          pendingTouchRef.current = null;
          setHasPendingTouch(false);
        }
        return;
      }

      if (activeDragRef.current) {
        updateDragPosition(event.clientX, event.clientY);
      }
    };

    const handlePointerEnd = (event: PointerEvent | TouchEvent) => {
      const isCancel = event.type === 'pointercancel' || event.type === 'touchcancel';

      const currentPendingTouch = pendingTouchRef.current;
      if (currentPendingTouch) {
        pendingTouchRef.current = null;
        setHasPendingTouch(false);
        window.clearTimeout(currentPendingTouch.timerId);
        if (event.type === 'pointerup') {
          onSelectTile?.(currentPendingTouch.tileId);
        }
      }

      const currentPendingMouse = pendingMouseRef.current;
      if (currentPendingMouse) {
        pendingMouseRef.current = null;
        setHasPendingMouse(false);
        if (event.type === 'pointerup') {
          onSelectTile?.(currentPendingMouse.tileId);
        }
      }

      const currentDrag = activeDragRef.current;
      if (!currentDrag) {
        return;
      }
      activeDragRef.current = null;
      setActiveDrag(null);

      if (!isCancel) {
        onSectionsCommit(previewSectionsRef.current, cols);
      } else {
        previewSectionsRef.current = dragStartSectionsRef.current;
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);
    window.addEventListener('keydown', handleKeyDown);
    if (activeDragRef.current?.isTouch) {
      window.addEventListener('touchmove', preventTouchScroll, { passive: false });
      window.addEventListener('touchend', handlePointerEnd);
      window.addEventListener('touchcancel', handlePointerEnd);
    }

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchmove', preventTouchScroll);
      window.removeEventListener('touchend', handlePointerEnd);
      window.removeEventListener('touchcancel', handlePointerEnd);
    };
  }, [
    hasPendingMouse,
    hasPendingTouch,
    isDragActive,
    cols,
    startActiveDrag,
    updateDragPosition,
    onSectionsCommit,
    onSelectTile,
  ]);

  useEffect(() => {
    if (!isDragActive) {
      return;
    }
    let rafId = 0;

    const tick = () => {
      const { x, y } = latestPointerRef.current;
      const viewportHeight = window.innerHeight;
      let scrollDelta = 0;

      if (y < EDGE_SCROLL_ZONE) {
        scrollDelta = -Math.max(4, Math.round(((EDGE_SCROLL_ZONE - y) / EDGE_SCROLL_ZONE) * 12));
      } else if (y > viewportHeight - EDGE_SCROLL_ZONE) {
        scrollDelta = Math.max(
          4,
          Math.round(((y - (viewportHeight - EDGE_SCROLL_ZONE)) / EDGE_SCROLL_ZONE) * 12)
        );
      }

      if (scrollDelta !== 0) {
        window.scrollBy(0, scrollDelta);
        updateDragPosition(x, y);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isDragActive, updateDragPosition]);

  useEffect(() => {
    return () => {
      if (pendingTouchRef.current) {
        window.clearTimeout(pendingTouchRef.current.timerId);
        pendingTouchRef.current = null;
      }
    };
  }, []);

  if (tiles.length === 0) {
    return (
      <div
        className={`w-full min-h-[360px] rounded-[24px] border border-dashed flex flex-col items-center justify-center p-10 text-center ${
          isDark
            ? 'border-white/15 bg-white/[0.02]'
            : 'border-zinc-200 bg-zinc-50/40'
        }`}
      >
        <p
          className={`text-[16px] font-semibold ${
            isDark ? 'text-[#FAFAFA]' : 'text-zinc-900'
          }`}
        >
          Your page is ready
        </p>
        <p
          className={`mt-1.5 text-[14px] max-w-xs ${
            isDark ? 'text-[#A1A1AA]' : 'text-zinc-500'
          }`}
        >
          {isEditMode
            ? 'Add your first tile from the dock below'
            : 'No tiles have been added to this profile yet.'}
        </p>
        {isEditMode ? (
          <button
            type="button"
            onClick={onQuickAddLink}
            className={`mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
              isDark
                ? 'bg-white text-zinc-900 hover:bg-zinc-200'
                : 'bg-zinc-900 text-white hover:bg-zinc-800'
            }`}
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
            isDark={isDark}
            isEditMode={isEditMode}
            isMobileViewport={isMobileViewport}
            isSelected={selectedTileId === tile.id}
            isAnyDragging={activeDrag !== null}
            isDraggedSlot={activeDrag?.tileId === tile.id}
            position={metrics.positions[tile.id]}
            onTilePointerDown={handleTilePointerDown}
            onDragHandlePointerDown={handleDragHandlePointerDown}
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
            isDark={isDark}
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

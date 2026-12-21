'use client';

import { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { Tile, TileSize, ViewportMode } from '../types/kurotiles';
import { getSortedTiles } from '../lib/layout';
import { TileCard } from './TileCard';

interface TileGridProps {
  tiles: Tile[];
  viewport: ViewportMode;
  isEditMode: boolean;
  onReorder: (activeId: string, overId: string) => void;
  onResize: (tileId: string, size: TileSize) => void;
  onEdit: (tile: Tile) => void;
  onDelete: (tileId: string) => void;
  onInlineTitleChange: (tileId: string, title: string) => void;
  onQuickAddLink: () => void;
}

export function TileGrid({
  tiles,
  viewport,
  isEditMode,
  onReorder,
  onResize,
  onEdit,
  onDelete,
  onInlineTitleChange,
  onQuickAddLink,
}: TileGridProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const sortedTiles = getSortedTiles(tiles, viewport);
  const activeTile = activeId ? sortedTiles.find((item) => item.id === activeId) : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  }

  if (sortedTiles.length === 0) {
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

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <SortableContext items={sortedTiles.map((item) => item.id)} strategy={rectSortingStrategy}>
        <div
          className={viewport === 'mobile' ? 'kuro-grid-mobile' : 'kuro-grid-desktop'}
          data-testid="tile-grid"
          data-viewport={viewport}
        >
          {sortedTiles.map((tile) => (
            <TileCard
              key={tile.id}
              tile={tile}
              viewport={viewport}
              isEditMode={isEditMode}
              onResize={onResize}
              onEdit={onEdit}
              onDelete={onDelete}
              onInlineTitleChange={onInlineTitleChange}
            />
          ))}
        </div>
      </SortableContext>

      <DragOverlay adjustScale={false} dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>
        {activeTile ? (
          <div className="rounded-[24px] px-5 py-4 bg-white border border-black/10 shadow-2xl opacity-95 min-w-[160px]">
            <p className="text-[14px] font-bold text-zinc-900 truncate">
              {activeTile.content.title || 'Moving tile'}
            </p>
            <p className="text-[12px] text-zinc-500 capitalize mt-0.5">{activeTile.type}</p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

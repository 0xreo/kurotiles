'use client';

import { useState } from 'react';
import { ArrowUpRight, Pencil, Trash2, Image as ImageIcon, GripVertical } from 'lucide-react';
import { NoteTone, Tile, TileSize, ViewportMode } from '../types/kurotiles';
import { PLATFORM_REGISTRY } from '../lib/platforms';
import { PixelPosition } from '../lib/gridEngine';
import { getEffectiveSize, RESIZE_OPTIONS } from '../lib/layout';
import { sanitizeUrl } from '../lib/validation';
import { BrandIcon } from './BrandIcon';
import { MapTileContent } from './MapTileContent';

interface TileCardProps {
  tile: Tile;
  viewport: ViewportMode;
  isEditMode: boolean;
  isMobileViewport?: boolean;
  isSelected?: boolean;
  isAnyDragging?: boolean;
  isDraggedSlot?: boolean;
  isOverlay?: boolean;
  position?: PixelPosition;
  onTilePointerDown?: (tileId: string, event: React.PointerEvent<HTMLDivElement>) => void;
  onDragHandlePointerDown?: (tileId: string, event: React.PointerEvent<HTMLButtonElement>) => void;
  onResize: (tileId: string, size: TileSize) => void;
  onEdit: (tile: Tile) => void;
  onDelete: (tileId: string) => void;
  onInlineTitleChange: (tileId: string, title: string) => void;
}

const NOTE_TONE_STYLES: Record<NoteTone, { bg: string; text: string; muted: string; border: string; isDark: boolean }> = {
  white: { bg: '#FFFFFF', text: '#0F0F11', muted: '#52525B', border: '#E4E4E7', isDark: false },
  blue: { bg: '#F0F7FF', text: '#0F172A', muted: '#475569', border: 'rgba(0,0,0,0.06)', isDark: false },
  pink: { bg: '#FFF0F5', text: '#18181B', muted: '#52525B', border: 'rgba(0,0,0,0.06)', isDark: false },
  mint: { bg: '#F0FDF4', text: '#052E16', muted: '#166534', border: 'rgba(0,0,0,0.06)', isDark: false },
  cream: { bg: '#FDF9E7', text: '#1C1917', muted: '#78716C', border: '#EFE6C4', isDark: false },
  black: { bg: '#09090B', text: '#FFFFFF', muted: '#A1A1AA', border: '#27272A', isDark: true },
};

function resolveNoteTone(tile: Tile): NoteTone {
  if (tile.content.tone === 'dark') {
    return 'black';
  }
  if (tile.content.tone === 'cream' || tile.content.tone === 'white') {
    return tile.content.tone;
  }
  return tile.content.noteTone || 'white';
}

function QuoteMarkSvg({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M9.983 3v7.391c0 5.704-3.731 9.57-8.983 10.609l-.995-2.151c2.432-.917 3.995-3.638 3.995-5.849h-4v-10h9.983zm14.017 0v7.391c0 5.704-3.748 9.571-9 10.609l-.996-2.151c2.433-.917 3.996-3.638 3.996-5.849h-3.983v-10h9.983z" />
    </svg>
  );
}

const TILE_TRANSITION =
  'transform 220ms cubic-bezier(0.2, 0, 0, 1), width 220ms cubic-bezier(0.2, 0, 0, 1), height 220ms cubic-bezier(0.2, 0, 0, 1)';

function SizeIcon({ size }: { size: TileSize }) {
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

function SafeImage({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`${className} flex items-center justify-center bg-zinc-100 text-zinc-400`}>
        <ImageIcon className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="eager"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      draggable={false}
    />
  );
}

function FaviconBadge({
  faviconUrl,
  platform,
  iconBg,
  iconColor,
}: {
  faviconUrl?: string;
  platform: NonNullable<Tile['content']['platform']>;
  iconBg: string;
  iconColor: string;
}) {
  const [failed, setFailed] = useState(false);

  if (platform === 'website' && faviconUrl && !failed) {
    return (
      <span className="w-10 h-10 rounded-[12px] bg-white border border-black/8 inline-flex items-center justify-center shadow-xs shrink-0 overflow-hidden">
        <img
          src={faviconUrl}
          alt=""
          loading="eager"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-5 h-5 object-contain"
          draggable={false}
        />
      </span>
    );
  }

  return (
    <span
      style={{ backgroundColor: iconBg, color: iconColor }}
      className="w-10 h-10 rounded-[12px] inline-flex items-center justify-center shadow-xs shrink-0"
    >
      <BrandIcon platform={platform} className="w-5 h-5" />
    </span>
  );
}

export function TileCard({
  tile,
  viewport,
  isEditMode,
  isMobileViewport = false,
  isSelected = false,
  isAnyDragging = false,
  isDraggedSlot = false,
  isOverlay = false,
  position,
  onTilePointerDown,
  onDragHandlePointerDown,
  onResize,
  onEdit,
  onDelete,
  onInlineTitleChange,
}: TileCardProps) {
  const effectiveSize = getEffectiveSize(tile, viewport);
  const safeHref = tile.content.url ? sanitizeUrl(tile.content.url) : null;

  const containerStyle: React.CSSProperties = isOverlay
    ? {
        width: '100%',
        height: '100%',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
      }
    : position
      ? {
          position: 'absolute',
          top: 0,
          left: 0,
          width: `${position.width}px`,
          height: `${position.height}px`,
          transform: `translate3d(${position.left}px, ${position.top}px, 0)`,
          transition: TILE_TRANSITION,
          zIndex: isDraggedSlot ? 1 : isSelected ? 20 : undefined,
          WebkitTouchCallout: isEditMode ? 'none' : undefined,
          WebkitUserSelect: isEditMode ? 'none' : undefined,
        }
      : {};

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isEditMode || isOverlay || !onTilePointerDown) {
      return;
    }
    onTilePointerDown(tile.id, event);
  };

  const handleTileClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isEditMode && !isOverlay) {
      event.stopPropagation();
    }
  };

  const renderMobileDragHandle = () => {
    if (!isEditMode || !isMobileViewport || isOverlay || isAnyDragging) {
      return null;
    }
    return (
      <button
        type="button"
        data-drag-handle="true"
        onPointerDown={(event) => {
          event.stopPropagation();
          onDragHandlePointerDown?.(tile.id, event);
        }}
        onClick={(event) => event.stopPropagation()}
        style={{ touchAction: 'none' }}
        aria-label={`Drag ${tile.content.title || 'tile'}`}
        className={`w-8 h-8 rounded-full bg-white/90 backdrop-blur-md border border-black/10 shadow-sm text-zinc-600 flex items-center justify-center cursor-grab active:cursor-grabbing transition-opacity ${
          tile.type === 'section'
            ? 'shrink-0 ml-2'
            : 'absolute top-2.5 right-2.5 z-30'
        } ${isSelected ? 'opacity-100 ring-1 ring-indigo-500/30' : 'opacity-80'}`}
      >
        <GripVertical className="w-4 h-4" />
      </button>
    );
  };

  const renderToolbar = () => {
    if (!isEditMode || isMobileViewport || isAnyDragging || isOverlay) {
      return null;
    }

    return (
      <div
        data-no-drag="true"
        className={`${
          isSelected
            ? 'opacity-100'
            : 'opacity-0 group-hover/tile:opacity-100 group-focus-within/tile:opacity-100'
        } transition-all duration-150 absolute -bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-0.5 p-0.5 rounded-xl bg-zinc-900 text-white shadow-xl border border-white/10`}
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {tile.type !== 'section' ? (
          <div className="flex items-center gap-0.5 pr-1 mr-0.5 border-r border-white/15">
            {RESIZE_OPTIONS.map((size) => {
              const active = effectiveSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => onResize(tile.id, size)}
                  aria-label={`Resize ${tile.content.title || 'tile'} to ${size}`}
                  aria-pressed={active}
                  title={size}
                  className={`w-[26px] h-[26px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    active ? 'bg-white text-zinc-900' : 'text-zinc-300 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <SizeIcon size={size} />
                </button>
              );
            })}
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => onEdit(tile)}
          aria-label={`Edit ${tile.content.title || 'tile'}`}
          title="Edit"
          className="w-[26px] h-[26px] flex items-center justify-center rounded-lg text-zinc-300 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(tile.id)}
          aria-label={`Delete ${tile.content.title || 'tile'}`}
          title="Delete"
          className="w-[26px] h-[26px] flex items-center justify-center rounded-lg text-zinc-300 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  if (!isOverlay && isDraggedSlot) {
    return (
      <div
        style={containerStyle}
        data-testid={`tile-${tile.id}`}
        data-size={effectiveSize}
      >
        <div
          className={`w-full h-full ${
            tile.type === 'section' ? 'rounded-2xl' : 'rounded-3xl'
          } bg-zinc-100/80 border-2 border-dashed border-zinc-300/80`}
          aria-hidden="true"
        />
      </div>
    );
  }

  if (tile.type === 'section') {
    return (
      <div
        style={containerStyle}
        onPointerDown={handlePointerDown}
        onClick={handleTileClick}
        className={`group/tile flex items-end pb-1.5 hover:z-30 focus-within:z-30 ${
          isEditMode ? 'select-none' : ''
        } ${
          isOverlay ? 'cursor-grabbing bg-white/95 rounded-2xl px-3' : isEditMode ? 'cursor-grab active:cursor-grabbing' : ''
        } ${isEditMode && !isOverlay && isSelected ? 'ring-2 ring-indigo-500/40 rounded-2xl px-2' : ''}`}
        data-testid={`tile-${tile.id}`}
      >
        <div className="relative flex items-center w-full">
          {isEditMode && !isMobileViewport && !isOverlay ? (
            <span
              className="hidden sm:flex absolute -left-6 top-1/2 -translate-y-1/2 p-1 rounded-md text-zinc-300 hover:text-zinc-700 opacity-0 group-hover/tile:opacity-100 transition-opacity shrink-0"
              aria-hidden="true"
            >
              <GripVertical className="w-4 h-4" />
            </span>
          ) : null}

          {isEditMode && !isOverlay ? (
            <input
              type="text"
              value={tile.content.title}
              onChange={(event) => onInlineTitleChange(tile.id, event.target.value)}
              onPointerDown={(event) => event.stopPropagation()}
              aria-label={`Section title ${tile.content.title}`}
              placeholder="Section title"
              className="w-full bg-transparent text-[19px] font-bold tracking-[-0.025em] text-[#0F0F11] rounded-lg px-1.5 py-0.5 -mx-1.5 border border-transparent hover:border-zinc-200 focus:border-zinc-300 focus:bg-zinc-50 focus:outline-none transition-colors"
            />
          ) : (
            <h2 className="text-[19px] font-bold tracking-[-0.025em] text-[#0F0F11] truncate">
              {tile.content.title}
            </h2>
          )}

          {renderMobileDragHandle()}
        </div>

        {isEditMode && !isMobileViewport && !isAnyDragging && !isOverlay ? (
          <div
            data-no-drag="true"
            className="opacity-0 group-hover/tile:opacity-100 group-focus-within/tile:opacity-100 transition-opacity absolute right-0 bottom-1.5 flex items-center gap-0.5 p-1 rounded-xl bg-zinc-900 text-white shadow-lg"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onDelete(tile.id)}
              aria-label={`Delete section ${tile.content.title}`}
              title="Delete section"
              className="w-6 h-6 flex items-center justify-center rounded-lg text-zinc-300 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  const wrapInteractiveCard = (body: React.ReactNode, customBg?: string, isDarkCard = false) => {
    const className = `w-full h-full rounded-[24px] overflow-hidden relative ${
      isDarkCard ? 'kuro-tile-dark' : 'kuro-tile'
    } ${
      isEditMode && !isOverlay && isSelected ? 'ring-2 ring-indigo-500/40' : ''
    } ${
      isOverlay
        ? 'cursor-grabbing select-none'
        : isEditMode
          ? 'cursor-grab active:cursor-grabbing select-none'
          : safeHref
            ? 'cursor-pointer'
            : ''
    }`;

    if (!isEditMode && !isOverlay && safeHref) {
      return (
        <a
          href={safeHref}
          target={safeHref.startsWith('mailto:') ? undefined : '_blank'}
          rel={safeHref.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
          style={customBg ? { backgroundColor: customBg } : undefined}
          className={`${className} block focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2`}
        >
          {body}
        </a>
      );
    }

    return (
      <div
        style={customBg ? { backgroundColor: customBg } : undefined}
        className={className}
      >
        {body}
      </div>
    );
  };

  if (tile.type === 'photo') {
    const body = (
      <>
        <SafeImage
          src={tile.content.imageUrl || ''}
          alt={tile.content.caption || tile.content.title || 'Photo tile'}
          className="w-full h-full object-cover"
        />
        {tile.content.caption ? (
          <div className="absolute bottom-3 left-3 right-3 pointer-events-none flex">
            <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/88 backdrop-blur-md text-[12px] font-semibold text-zinc-900 shadow-sm border border-black/5 truncate max-w-full">
              {tile.content.caption}
            </span>
          </div>
        ) : null}
      </>
    );

    return (
      <div
        style={containerStyle}
        onPointerDown={handlePointerDown}
        onClick={handleTileClick}
        className={`group/tile hover:z-30 focus-within:z-30 ${isEditMode ? 'select-none' : ''}`}
        data-testid={`tile-${tile.id}`}
        data-size={effectiveSize}
      >
        {wrapInteractiveCard(body, '#F4F4F5')}
        {renderMobileDragHandle()}
        {renderToolbar()}
      </div>
    );
  }

  if (tile.type === 'map') {
    const body = (
      <MapTileContent
        label={tile.content.locationLabel || tile.content.title || 'Kolkata, India'}
        latitude={tile.content.latitude ?? 22.5726}
        longitude={tile.content.longitude ?? 88.3639}
        zoom={tile.content.zoom ?? 11}
      />
    );

    return (
      <div
        style={containerStyle}
        onPointerDown={handlePointerDown}
        onClick={handleTileClick}
        className={`group/tile hover:z-30 focus-within:z-30 ${isEditMode ? 'select-none' : ''}`}
        data-testid={`tile-${tile.id}`}
        data-size={effectiveSize}
      >
        {wrapInteractiveCard(body, '#EDF4EA')}
        {renderMobileDragHandle()}
        {renderToolbar()}
      </div>
    );
  }

  if (tile.type === 'text') {
    const tone = resolveNoteTone(tile);
    const palette = NOTE_TONE_STYLES[tone];
    const isWide = effectiveSize === '2x1' || effectiveSize === '4x1';

    if (tile.content.variant === 'quote') {
      const quoteSizeClass =
        effectiveSize === '2x2'
          ? 'text-[22px] line-clamp-6'
          : effectiveSize === '1x2'
            ? 'text-[17px] line-clamp-7'
            : isWide
              ? 'text-[17px] line-clamp-3'
              : 'text-[13.5px] line-clamp-4';

      const quoteBody = (
        <div
          style={{ borderColor: palette.border }}
          className="w-full h-full p-5 flex flex-col justify-between border rounded-[24px]"
        >
          <div className="min-w-0">
            <span style={{ color: palette.muted }} className="inline-flex opacity-70">
              <QuoteMarkSvg
                className={effectiveSize === '1x1' ? 'w-5 h-5' : 'w-6 h-6'}
              />
            </span>
            <p
              style={{ color: palette.text }}
              className={`mt-2.5 italic font-medium leading-snug tracking-[-0.01em] ${quoteSizeClass}`}
            >
              {tile.content.title}
            </p>
          </div>

          {tile.content.author || safeHref ? (
            <div className="flex items-end justify-between gap-2 pt-2">
              {tile.content.author ? (
                <p
                  style={{ color: palette.muted }}
                  className="text-[12px] font-medium truncate"
                >
                  — {tile.content.author}
                </p>
              ) : (
                <span />
              )}
              {safeHref ? (
                <span
                  className={`w-8 h-8 rounded-full inline-flex items-center justify-center border shrink-0 ${
                    palette.isDark
                      ? 'border-white/25 text-white bg-white/5'
                      : 'border-black/10 text-zinc-700 bg-black/[0.03]'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      );

      return (
        <div
          style={containerStyle}
          onPointerDown={handlePointerDown}
          onClick={handleTileClick}
          className={`group/tile hover:z-30 focus-within:z-30 ${isEditMode ? 'select-none' : ''}`}
          data-testid={`tile-${tile.id}`}
          data-size={effectiveSize}
        >
          {wrapInteractiveCard(quoteBody, palette.bg, palette.isDark)}
          {renderMobileDragHandle()}
          {renderToolbar()}
        </div>
      );
    }

    const body = (
      <div
        className={`w-full h-full p-5 flex ${
          isWide && palette.isDark
            ? 'items-center justify-between gap-4'
            : 'flex-col justify-between'
        }`}
      >
        <div className={isWide && palette.isDark ? 'min-w-0 flex-1' : 'min-w-0'}>
          <p
            style={{ color: palette.text }}
            className={`font-bold tracking-[-0.025em] leading-[1.2] text-balance ${
              effectiveSize === '2x2'
                ? 'text-[26px]'
                : isWide
                  ? 'text-[21px]'
                  : 'text-[16px]'
            }`}
          >
            {tile.content.title}
          </p>
          {tile.content.subtitle ? (
            <p
              style={{ color: palette.muted }}
              className={`mt-1.5 leading-[1.45] ${
                effectiveSize === '1x1' ? 'text-[12px] line-clamp-2' : 'text-[13.5px] line-clamp-2'
              }`}
            >
              {tile.content.subtitle}
            </p>
          ) : null}
        </div>

        {safeHref ? (
          <div className={isWide && palette.isDark ? 'shrink-0' : 'flex justify-end'}>
            <span
              className={`w-9 h-9 rounded-full inline-flex items-center justify-center border ${
                palette.isDark
                  ? 'border-white/25 text-white bg-white/5'
                  : 'border-black/10 text-zinc-700 bg-black/[0.03]'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        ) : null}
      </div>
    );

    return (
      <div
        style={containerStyle}
        onPointerDown={handlePointerDown}
        onClick={handleTileClick}
        className={`group/tile hover:z-30 focus-within:z-30 ${isEditMode ? 'select-none' : ''}`}
        data-testid={`tile-${tile.id}`}
        data-size={effectiveSize}
      >
        {wrapInteractiveCard(body, palette.bg, palette.isDark)}
        {renderMobileDragHandle()}
        {renderToolbar()}
      </div>
    );
  }

  const platformId = tile.content.platform || 'website';
  const meta = PLATFORM_REGISTRY[platformId];
  const cardTint = tile.content.backgroundTint || meta.defaultTint;
  const actionLabel = tile.content.actionLabel || meta.actionLabel;
  const previewImages = tile.content.previewImages?.filter(Boolean) || [];
  const coverImage = tile.content.previewImage || tile.content.coverImageUrl;

  const badge = (
    <FaviconBadge
      faviconUrl={tile.content.favicon}
      platform={platformId}
      iconBg={meta.iconBg}
      iconColor={meta.iconColor}
    />
  );

  const actionButton = (
    <span
      style={{ backgroundColor: meta.buttonBg, color: meta.buttonText }}
      className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full text-[12px] font-semibold leading-none whitespace-nowrap shrink-0 shadow-xs"
    >
      {actionLabel}
    </span>
  );

  let linkBody: React.ReactNode;

  if (effectiveSize === '2x2' && coverImage) {
    linkBody = (
      <div className="w-full h-full p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {badge}
            <div className="min-w-0 pt-0.5">
              <p className="text-[17px] font-bold tracking-[-0.02em] text-[#0F0F11] leading-tight truncate">
                {tile.content.title}
              </p>
              <p className="mt-1 text-[13px] text-[#52525B] line-clamp-2 leading-[1.4]">
                {tile.content.subtitle || tile.content.handle || meta.hostLabel}
              </p>
            </div>
          </div>
          {actionButton}
        </div>

        <div className="flex-1 min-h-0 rounded-[16px] overflow-hidden border border-black/5 bg-white">
          <SafeImage src={coverImage} alt={tile.content.title} className="w-full h-full object-cover" />
        </div>
      </div>
    );
  } else if (effectiveSize === '1x2') {
    linkBody = (
      <div className="w-full h-full p-4 flex flex-col justify-between gap-3">
        <div className="flex flex-col items-start gap-2.5 min-w-0">
          {badge}
          <div className="min-w-0 w-full">
            <p className="text-[14px] font-bold tracking-[-0.015em] text-[#0F0F11] leading-snug truncate">
              {tile.content.title}
            </p>
            <p className="mt-0.5 text-[12px] text-[#52525B] truncate">
              {tile.content.handle || tile.content.subtitle || meta.hostLabel}
            </p>
          </div>
          {actionButton}
        </div>

        {previewImages.length > 0 ? (
          <div className="grid grid-cols-2 gap-1.5 w-full mt-auto pt-1">
            {previewImages.slice(0, 4).map((src, index) => (
              <div
                key={`${tile.id}-img-${index}`}
                className="aspect-square rounded-[10px] overflow-hidden bg-white border border-black/5"
              >
                <SafeImage src={src} alt={`${tile.content.title} preview ${index + 1}`} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        ) : coverImage ? (
          <div className="w-full h-36 rounded-[14px] overflow-hidden bg-white border border-black/5 mt-auto">
            <SafeImage src={coverImage} alt={tile.content.title} className="w-full h-full object-cover" />
          </div>
        ) : null}
      </div>
    );
  } else if (effectiveSize === '2x1' || effectiveSize === '4x1') {
    linkBody = coverImage ? (
      <div className="w-full h-full p-4 flex items-center justify-between gap-4">
        <div className="flex flex-col justify-between h-full min-w-0 flex-1">
          <div className="flex items-start gap-3 min-w-0">
            {badge}
            <div className="min-w-0">
              <p className="text-[15px] font-bold tracking-[-0.02em] text-[#0F0F11] truncate">
                {tile.content.title}
              </p>
              <p className="mt-0.5 text-[12.5px] text-[#52525B] line-clamp-2 leading-[1.35]">
                {tile.content.subtitle || tile.content.handle || meta.hostLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center">{actionButton}</div>
        </div>
        <div className="w-[42%] h-full rounded-[14px] overflow-hidden border border-black/5 bg-white shrink-0">
          <SafeImage src={coverImage} alt={tile.content.title} className="w-full h-full object-cover" />
        </div>
      </div>
    ) : (
      <div className="w-full h-full p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {badge}
          <div className="min-w-0">
            <p className="text-[15.5px] font-bold tracking-[-0.02em] text-[#0F0F11] truncate">
              {tile.content.title}
            </p>
            <p className="mt-0.5 text-[13px] text-[#52525B] truncate">
              {tile.content.subtitle || tile.content.handle || meta.hostLabel}
            </p>
          </div>
        </div>
        {actionButton}
      </div>
    );
  } else {
    linkBody = (
      <div className="w-full h-full p-4 flex flex-col justify-between">
        <div className="flex flex-col items-start gap-2.5 min-w-0">
          {badge}
          <div className="min-w-0 w-full">
            <p className="text-[14px] font-bold tracking-[-0.015em] text-[#0F0F11] leading-snug truncate">
              {tile.content.title}
            </p>
            <p className="mt-0.5 text-[12px] text-[#52525B] truncate">
              {tile.content.handle || tile.content.subtitle || meta.hostLabel}
            </p>
          </div>
        </div>
        <div className="flex items-center">{actionButton}</div>
      </div>
    );
  }

  return (
    <div
      style={containerStyle}
      onPointerDown={handlePointerDown}
      className={`group/tile hover:z-30 focus-within:z-30 ${isEditMode ? 'select-none' : ''}`}
      data-testid={`tile-${tile.id}`}
      data-size={effectiveSize}
    >
      {wrapInteractiveCard(linkBody, cardTint)}
      {renderMobileDragHandle()}
      {renderToolbar()}
    </div>
  );
}

import Link from 'next/link';
import { Globe, Mail } from 'lucide-react';
import { DESKTOP_COLS, partitionIntoSections } from '@/lib/gridEngine';
import { TemplateShowcase } from '@/lib/templates';
import { PlatformId, ProfileTheme, Tile } from '@/types/kurotiles';
import { BrandIcon } from './BrandIcon';

export interface ShareCardPreviewProps {
  displayName: string;
  avatarUrl?: string | null;
  tiles: Tile[];
  theme?: ProfileTheme;
  interactive?: boolean;
  className?: string;
}

interface ExploreShareCardProps {
  showcase: TemplateShowcase;
  interactive?: boolean;
}

const STAGE_WIDTH = 644;
const STAGE_HEIGHT = 520;
const GRID_GAP = 18;
const GRID_CELL = Math.floor((STAGE_WIDTH - 3 * GRID_GAP) / DESKTOP_COLS);

interface MiniTileRect {
  tile: Tile;
  w: number;
  h: number;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

function getMiniStageTiles(tiles: Tile[]): MiniTileRect[] {
  const sections = partitionIntoSections(tiles, 'desktop', DESKTOP_COLS);
  const tileById = new Map(tiles.map((tile) => [tile.id, tile]));
  const result: MiniTileRect[] = [];
  let globalY = 0;

  for (const section of sections) {
    if (section.items.length === 0) {
      continue;
    }
    let maxBottom = 0;
    for (const item of section.items) {
      maxBottom = Math.max(maxBottom, item.y + item.h);
    }
    for (const item of section.items) {
      const tile = tileById.get(item.id);
      if (!tile) {
        continue;
      }
      const y = globalY + item.y;
      const left = item.x * (GRID_CELL + GRID_GAP);
      const top = y * (GRID_CELL + GRID_GAP);
      const width = item.w * GRID_CELL + (item.w - 1) * GRID_GAP;
      const height = item.h * GRID_CELL + (item.h - 1) * GRID_GAP;
      if (top < STAGE_HEIGHT) {
        result.push({
          tile,
          w: item.w,
          h: item.h,
          leftPct: (left / STAGE_WIDTH) * 100,
          topPct: (top / STAGE_HEIGHT) * 100,
          widthPct: (width / STAGE_WIDTH) * 100,
          heightPct: (height / STAGE_HEIGHT) * 100,
        });
      }
    }
    globalY += maxBottom;
  }

  return result;
}

function getSocialSurface(
  platform: PlatformId | undefined,
  isDark = false
): {
  backgroundColor?: string;
  backgroundImage?: string;
} | null {
  if (isDark) {
    switch (platform) {
      case 'instagram':
        return {
          backgroundColor: '#131316',
          backgroundImage:
            'linear-gradient(135deg, rgba(217, 46, 139, 0.22) 0%, rgba(199, 44, 148, 0.10) 100%)',
        };
      case 'x':
      case 'tiktok':
        return { backgroundColor: '#18181C' };
      case 'youtube':
        return {
          backgroundColor: '#131316',
          backgroundImage:
            'linear-gradient(135deg, rgba(255, 0, 0, 0.20) 0%, rgba(255, 0, 0, 0.08) 100%)',
        };
      case 'spotify':
        return {
          backgroundColor: '#131316',
          backgroundImage:
            'linear-gradient(180deg, rgba(30, 215, 96, 0.20) 0%, rgba(29, 185, 84, 0.08) 100%)',
        };
      case 'linkedin':
        return {
          backgroundColor: '#131316',
          backgroundImage:
            'linear-gradient(135deg, rgba(10, 102, 194, 0.24) 0%, rgba(10, 102, 194, 0.10) 100%)',
        };
      case 'github':
        return { backgroundColor: '#18181D' };
      case 'discord':
        return {
          backgroundColor: '#131316',
          backgroundImage:
            'linear-gradient(135deg, rgba(88, 101, 242, 0.24) 0%, rgba(88, 101, 242, 0.10) 100%)',
        };
      case 'substack':
        return {
          backgroundColor: '#131316',
          backgroundImage:
            'linear-gradient(135deg, rgba(255, 103, 25, 0.22) 0%, rgba(255, 103, 25, 0.08) 100%)',
        };
      case 'dribbble':
        return {
          backgroundColor: '#131316',
          backgroundImage:
            'linear-gradient(135deg, rgba(234, 76, 137, 0.22) 0%, rgba(234, 76, 137, 0.08) 100%)',
        };
      default:
        return null;
    }
  }

  switch (platform) {
    case 'instagram':
      return { backgroundImage: 'linear-gradient(135deg, #D92E8B 0%, #C72C94 100%)' };
    case 'x':
      return { backgroundColor: '#09090B' };
    case 'youtube':
      return { backgroundColor: '#FF0000' };
    case 'spotify':
      return { backgroundImage: 'linear-gradient(180deg, #1ED760 0%, #1DB954 100%)' };
    case 'linkedin':
      return { backgroundColor: '#0A66C2' };
    case 'github':
      return { backgroundColor: '#181717' };
    case 'tiktok':
      return { backgroundColor: '#09090B' };
    case 'discord':
      return { backgroundColor: '#5865F2' };
    case 'substack':
      return { backgroundColor: '#FF6719' };
    case 'dribbble':
      return { backgroundColor: '#EA4C89' };
    default:
      return null;
  }
}

function getTextNoteClasses(
  tile: Tile,
  isDark = false
): {
  bg: string;
  text: string;
  muted: string;
  border: string;
} {
  const effectiveTone =
    tile.content.tone === 'dark'
      ? 'black'
      : tile.content.tone || tile.content.noteTone || 'white';

  if (isDark) {
    switch (effectiveTone) {
      case 'black':
        return { bg: '#F4F4F5', text: '#09090B', muted: '#52525B', border: '#E4E4E7' };
      case 'cream':
        return { bg: '#1C1811', text: '#FDE68A', muted: '#D4A853', border: 'rgba(253,230,138,0.14)' };
      case 'blue':
        return { bg: '#101A29', text: '#E0F2FE', muted: '#93C5FD', border: 'rgba(147,197,253,0.14)' };
      case 'pink':
        return { bg: '#22121A', text: '#FCE7F3', muted: '#F9A8D4', border: 'rgba(249,168,212,0.14)' };
      case 'mint':
        return { bg: '#102117', text: '#DCFCE7', muted: '#86EFAC', border: 'rgba(134,239,172,0.14)' };
      default:
        return { bg: '#141417', text: '#FAFAFA', muted: '#A1A1AA', border: 'rgba(255,255,255,0.08)' };
    }
  }

  switch (effectiveTone) {
    case 'black':
      return { bg: '#09090B', text: '#FFFFFF', muted: '#A1A1AA', border: '#27272A' };
    case 'cream':
      return { bg: '#FDF9E7', text: '#09090B', muted: '#78716C', border: '#EFE6C4' };
    case 'blue':
      return { bg: '#F0F7FF', text: '#09090B', muted: '#52525B', border: 'rgba(0,0,0,0.06)' };
    case 'pink':
      return { bg: '#FFF0F5', text: '#09090B', muted: '#52525B', border: 'rgba(0,0,0,0.06)' };
    case 'mint':
      return { bg: '#F0FDF4', text: '#09090B', muted: '#166534', border: 'rgba(0,0,0,0.06)' };
    default:
      return { bg: '#FFFFFF', text: '#09090B', muted: '#71717A', border: '#EBEBEF' };
  }
}

function renderMiniTile(item: MiniTileRect, isDark: boolean) {
  const { tile, w, h, leftPct, topPct, widthPct, heightPct } = item;
  const posStyle = {
    left: `${leftPct}%`,
    top: `${topPct}%`,
    width: `${widthPct}%`,
    height: `${heightPct}%`,
  };

  if (tile.type === 'photo') {
    return (
      <div
        key={tile.id}
        style={posStyle}
        className={`absolute rounded-[10px] overflow-hidden border ${
          isDark ? 'bg-[#131316] border-white/[0.08]' : 'bg-zinc-100 border-black/6'
        }`}
      >
        {tile.content.imageUrl ? (
          <img
            src={tile.content.imageUrl}
            alt={tile.content.title || 'Photo preview'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : null}
      </div>
    );
  }

  if (tile.type === 'map') {
    return (
      <div
        key={tile.id}
        style={posStyle}
        className={`absolute rounded-[10px] overflow-hidden border ${
          isDark ? 'bg-[#16171B] border-white/[0.08]' : 'bg-[#F3F4F6] border-black/6'
        }`}
      >
        <svg viewBox="0 0 320 180" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <rect width="320" height="180" fill={isDark ? '#16171B' : '#F3F4F6'} />
          <rect x="20" y="14" width="76" height="48" rx="10" fill={isDark ? '#19261E' : '#CBEAC0'} />
          <rect x="218" y="18" width="84" height="58" rx="12" fill={isDark ? '#19261E' : '#CBEAC0'} />
          <rect x="148" y="114" width="96" height="54" rx="10" fill={isDark ? '#19261E' : '#CBEAC0'} />
          <path
            d="M-20 132 C 60 112, 130 144, 210 100 S 290 66, 350 84"
            fill="none"
            stroke={isDark ? '#132234' : '#A5D8FA'}
            strokeWidth="26"
            strokeLinecap="round"
          />
          <path d="M0 54 L320 44" stroke={isDark ? '#262830' : '#FFFFFF'} strokeWidth="8" />
          <path d="M0 108 L320 118" stroke={isDark ? '#262830' : '#FFFFFF'} strokeWidth="7" />
          <path d="M96 0 L84 180" stroke={isDark ? '#262830' : '#FFFFFF'} strokeWidth="8" />
          <path d="M206 0 L218 180" stroke={isDark ? '#262830' : '#FFFFFF'} strokeWidth="8" />
          <circle cx="160" cy="90" r="24" fill={isDark ? '#6366F1' : '#3B82F6'} fillOpacity="0.22" />
          <circle
            cx="160"
            cy="90"
            r="10"
            fill={isDark ? '#6366F1' : '#3B82F6'}
            stroke={isDark ? '#FAFAFA' : '#FFFFFF'}
            strokeWidth="3.5"
          />
        </svg>
      </div>
    );
  }

  if (tile.type === 'text') {
    const tone = getTextNoteClasses(tile, isDark);
    if (tile.content.variant === 'quote') {
      return (
        <div
          key={tile.id}
          style={{
            ...posStyle,
            backgroundColor: tone.bg,
            color: tone.text,
            borderColor: tone.border,
          }}
          className="absolute rounded-[10px] border p-2 overflow-hidden flex flex-col justify-between"
        >
          <div className="min-w-0">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              style={{ color: tone.muted }}
              className="w-2.5 h-2.5 opacity-70"
              aria-hidden="true"
            >
              <path d="M9.983 3v7.391c0 5.704-3.731 9.57-8.983 10.609l-.995-2.151c2.432-.917 3.995-3.638 3.995-5.849h-4v-10h9.983zm14.017 0v7.391c0 5.704-3.748 9.571-9 10.609l-.996-2.151c2.433-.917 3.996-3.638 3.996-5.849h-3.983v-10h9.983z" />
            </svg>
            <p className="mt-1 text-[7.5px] italic font-medium leading-[1.2] line-clamp-2">
              {tile.content.title}
            </p>
          </div>
          {tile.content.author && (w >= 2 || h >= 2) ? (
            <p style={{ color: tone.muted }} className="text-[6.5px] font-medium truncate">
              — {tile.content.author}
            </p>
          ) : null}
        </div>
      );
    }

    return (
      <div
        key={tile.id}
        style={{
          ...posStyle,
          backgroundColor: tone.bg,
          color: tone.text,
          borderColor: tone.border,
        }}
        className="absolute rounded-[10px] border p-2 overflow-hidden flex flex-col justify-start"
      >
        <span className="text-[8px] font-bold leading-[1.2] line-clamp-3">
          {tile.content.title}
        </span>
      </div>
    );
  }

  const isEmailLink = (tile.content.url ?? '').trim().toLowerCase().startsWith('mailto:');
  if (isEmailLink) {
    const isSquare = w === 1 && h === 1;
    return (
      <div
        key={tile.id}
        style={{ ...posStyle, backgroundColor: '#18181B' }}
        className={`absolute rounded-[10px] overflow-hidden flex text-white ${
          isDark ? 'border border-white/[0.09]' : ''
        } ${isSquare ? 'items-center justify-center' : 'items-start justify-start p-2'}`}
      >
        <Mail className={isSquare ? 'w-[18px] h-[18px]' : 'w-[16px] h-[16px]'} />
      </div>
    );
  }

  const socialSurface = getSocialSurface(tile.content.platform, isDark);
  if (socialSurface && tile.content.platform) {
    const isSquare = w === 1 && h === 1;
    return (
      <div
        key={tile.id}
        style={{
          ...posStyle,
          ...socialSurface,
        }}
        className={`absolute rounded-[10px] overflow-hidden flex text-white ${
          isDark ? 'border border-white/[0.09]' : ''
        } ${isSquare ? 'items-center justify-center' : 'items-start justify-start p-2'}`}
      >
        <BrandIcon
          platform={tile.content.platform}
          className={isSquare ? 'w-[18px] h-[18px]' : 'w-[16px] h-[16px]'}
        />
      </div>
    );
  }

  const coverImage = tile.content.previewImage || tile.content.coverImageUrl;
  if (coverImage) {
    return (
      <div
        key={tile.id}
        style={posStyle}
        className={`absolute rounded-[10px] overflow-hidden border ${
          isDark ? 'bg-[#131316] border-white/[0.08]' : 'bg-zinc-100 border-black/6'
        }`}
      >
        <img
          src={coverImage}
          alt={tile.content.title || 'Preview'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      key={tile.id}
      style={posStyle}
      className={`absolute rounded-[10px] border p-2 overflow-hidden flex flex-col justify-between ${
        isDark ? 'bg-[#131316] border-white/[0.08]' : 'bg-white border-zinc-200/90'
      }`}
    >
      <span
        className={`w-4 h-4 rounded-[5px] inline-flex items-center justify-center shrink-0 ${
          isDark ? 'bg-[#27272A] text-white' : 'bg-[#09090B] text-white'
        }`}
      >
        <Globe className="w-2.5 h-2.5" strokeWidth={2.2} />
      </span>
      <span
        className={`text-[7.5px] font-bold leading-[1.2] line-clamp-2 ${
          isDark ? 'text-[#FAFAFA]' : 'text-[#09090B]'
        }`}
      >
        {tile.content.title}
      </span>
    </div>
  );
}

export function ShareCardPreview({
  displayName,
  avatarUrl,
  tiles,
  theme = 'light',
  interactive = false,
  className = '',
}: ShareCardPreviewProps) {
  const isDark = theme === 'dark';
  const miniTiles = getMiniStageTiles(tiles);
  const safeName = displayName.trim() || 'Kurotiles';

  return (
    <div
      className={`rounded-[28px] overflow-hidden aspect-[1200/630] flex ${
        isDark
          ? 'bg-[#09090B] border border-white/[0.10] shadow-[0_2px_14px_rgba(0,0,0,0.4)]'
          : 'bg-white border border-zinc-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.04)]'
      } ${
        interactive
          ? isDark
            ? 'group-hover:shadow-[0_12px_32px_rgba(0,0,0,0.55)] group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-white transition-all duration-200'
            : 'group-hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)] group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-zinc-900 transition-all duration-200'
          : ''
      } ${className}`}
    >
      <div className="w-[38%] h-full px-[6%] py-[8%] flex flex-col justify-between min-w-0">
        <div
          className={`w-[46%] aspect-square rounded-full overflow-hidden border shrink-0 ${
            isDark ? 'bg-[#18181B] border-white/10' : 'bg-zinc-100 border-black/6'
          }`}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={safeName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#18181B] text-white font-bold text-sm">
              {safeName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>

        <p
          className={`text-[17px] sm:text-[18px] lg:text-[16px] xl:text-[18px] font-extrabold tracking-[-0.03em] leading-[1.08] line-clamp-2 ${
            isDark ? 'text-[#FAFAFA]' : 'text-[#09090B]'
          }`}
        >
          {safeName}
        </p>
      </div>

      <div className="w-[62%] h-full pt-[6.5%] pr-[4.5%] pl-[1%] relative overflow-hidden">
        <div className="relative w-full aspect-[644/520]">
          {miniTiles.map((item) => renderMiniTile(item, isDark))}
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-b ${
            isDark
              ? 'from-[#09090B]/0 via-[#09090B]/85 to-[#09090B]'
              : 'from-white/0 via-white/85 to-white'
          }`}
        />
      </div>
    </div>
  );
}

export function ExploreShareCard({ showcase, interactive = true }: ExploreShareCardProps) {
  if (!interactive) {
    return (
      <ShareCardPreview
        displayName={showcase.sampleName}
        avatarUrl={showcase.sampleAvatar}
        tiles={showcase.tiles}
        interactive={false}
      />
    );
  }

  return (
    <Link href={`/templates/${showcase.slug}`} className="group block focus:outline-none">
      <ShareCardPreview
        displayName={showcase.sampleName}
        avatarUrl={showcase.sampleAvatar}
        tiles={showcase.tiles}
        interactive
        className="dark:ring-1 dark:ring-white/[0.08]"
      />

      <div className="mt-3.5 px-1">
        <p className="text-[13.5px] leading-[1.5] text-zinc-600 dark:text-zinc-400 line-clamp-2">
          {showcase.sampleBio}
        </p>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px]">
          <span className="font-medium text-zinc-400 dark:text-zinc-500">
            {showcase.name} · {showcase.category}
          </span>
          <span className="font-semibold text-zinc-700 group-hover:text-[#6C7CFF] dark:text-zinc-300 dark:group-hover:text-[#6366F1] transition-colors">
            Use template →
          </span>
        </div>
      </div>
    </Link>
  );
}

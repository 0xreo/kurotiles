import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { getProfileByUsername } from '@/lib/profile-server';
import { PLATFORM_REGISTRY } from '@/lib/platforms';
import { createSeedProfile } from '@/lib/seedData';
import { PlatformId, Tile } from '@/types/kurotiles';

export const runtime = 'nodejs';
export const revalidate = 300;
export const alt = 'Kurotiles Profile';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

interface LoadedFont {
  name: string;
  data: Buffer;
  weight: 400 | 500 | 700;
  style: 'normal';
}

async function loadLocalFont(weight: 400 | 500 | 700): Promise<LoadedFont | null> {
  try {
    const filePath = path.join(
      process.cwd(),
      'node_modules',
      '@fontsource',
      'plus-jakarta-sans',
      'files',
      `plus-jakarta-sans-latin-${weight}-normal.woff`
    );
    const data = await readFile(filePath);
    return {
      name: 'Plus Jakarta Sans',
      data,
      weight,
      style: 'normal',
    };
  } catch {
    return null;
  }
}

async function loadFonts(): Promise<LoadedFont[]> {
  const loaded = await Promise.all([
    loadLocalFont(400),
    loadLocalFont(500),
    loadLocalFont(700),
  ]);
  return loaded.filter((item): item is LoadedFont => item !== null);
}

async function fetchImageAsPngDataUri(
  imageUrl: string | null | undefined,
  width: number,
  height: number
): Promise<string | null> {
  if (!imageUrl) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(imageUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(parsed.toString(), { signal: controller.signal });
    if (!response.ok) {
      return null;
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    const pngBuffer = await sharp(buffer)
      .resize(width, height, { fit: 'cover' })
      .png()
      .toBuffer();
    return `data:image/png;base64,${pngBuffer.toString('base64')}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function isWideTile(tile: Tile): boolean {
  const sizeValue = tile.layouts.desktop.size;
  return sizeValue === '2x1' || sizeValue === '2x2' || sizeValue === '4x1';
}

function sortDesktopTiles(tiles: Tile[]): Tile[] {
  return tiles
    .map((tile, index) => ({ tile, index }))
    .filter((entry) => entry.tile.type !== 'section')
    .sort((a, b) => {
      const ay = a.tile.layouts.desktop.y;
      const by = b.tile.layouts.desktop.y;
      if (typeof ay === 'number' && typeof by === 'number' && ay !== by) {
        return ay - by;
      }
      const ax = a.tile.layouts.desktop.x;
      const bx = b.tile.layouts.desktop.x;
      if (typeof ax === 'number' && typeof bx === 'number' && ax !== bx) {
        return ax - bx;
      }
      const ao = a.tile.layouts.desktop.order ?? Number.MAX_SAFE_INTEGER;
      const bo = b.tile.layouts.desktop.order ?? Number.MAX_SAFE_INTEGER;
      if (ao !== bo) {
        return ao - bo;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.tile);
}

function getTileImageCandidate(tile: Tile): string | undefined {
  if (tile.type === 'photo') {
    return tile.content.imageUrl;
  }
  if (tile.type === 'link') {
    return tile.content.previewImage || tile.content.coverImageUrl;
  }
  return undefined;
}

function renderBrandSvg(platform: PlatformId, color: string) {
  switch (platform) {
    case 'x':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill={color}>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill={color}>
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill={color}>
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill={color}>
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill={color}>
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill={color}>
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke={color} strokeWidth="2.2">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19M12 2.5c2.8 2.8 4.2 6 4.2 9.5s-1.4 6.7-4.2 9.5c-2.8-2.8-4.2-6-4.2-9.5s1.4-6.7 4.2-9.5z" />
        </svg>
      );
  }
}

function getTextNoteBg(tile: Tile): { bg: string; isDark: boolean } {
  switch (tile.content.noteTone) {
    case 'black':
      return { bg: '#09090B', isDark: true };
    case 'blue':
      return { bg: '#F0F7FF', isDark: false };
    case 'pink':
      return { bg: '#FFF0F5', isDark: false };
    case 'mint':
      return { bg: '#F0FDF4', isDark: false };
    case 'cream':
      return { bg: '#FEFCE8', isDark: false };
    default:
      return { bg: '#FFFFFF', isDark: false };
  }
}

function renderCard(
  tile: Tile | undefined,
  imageDataUri: string | null,
  width: number,
  height: number,
  fallbackHandle: string,
  fallbackKey: string,
  marginRight: number = 0
) {
  const baseCardStyle = {
    width: `${width}px`,
    height: `${height}px`,
    marginRight: `${marginRight}px`,
    borderRadius: '28px',
    overflow: 'hidden',
    border: '1px solid rgba(0, 0, 0, 0.08)',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
  };

  if (!tile) {
    return (
      <div
        key={fallbackKey}
        style={{
          ...baseCardStyle,
          backgroundColor: '#FFFFFF',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: '#F4F4F5',
            display: 'flex',
            flexDirection: 'row',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexDirection: 'row', fontSize: '18px', fontWeight: 700, color: '#09090B' }}>
            Kurotiles
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              marginTop: '4px',
              fontSize: '14px',
              fontWeight: 500,
              color: '#71717A',
            }}
          >
            {`kurotiles.app/${fallbackHandle}`}
          </div>
        </div>
      </div>
    );
  }

  if (tile.type === 'photo') {
    const label = tile.content.caption || tile.content.title || 'Photo';
    return (
      <div
        key={tile.id}
        style={{
          ...baseCardStyle,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#F4F4F5',
        }}
      >
        {imageDataUri ? (
          <img
            src={imageDataUri}
            alt={label}
            width={width}
            height={height}
            style={{ width: `${width}px`, height: `${height}px`, objectFit: 'cover' }}
          />
        ) : null}
        <div
          style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            padding: '8px 16px',
            borderRadius: '9999px',
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            border: '1px solid rgba(0, 0, 0, 0.08)',
            color: '#09090B',
            fontSize: '15px',
            fontWeight: 700,
            display: 'flex',
            flexDirection: 'row',
          }}
        >
          {label.length > 28 ? `${label.slice(0, 25)}...` : label}
        </div>
      </div>
    );
  }

  if (tile.type === 'text') {
    const tone = getTextNoteBg(tile);
    const title = tile.content.title || 'Note';
    const sub = tile.content.subtitle || '';
    return (
      <div
        key={tile.id}
        style={{
          ...baseCardStyle,
          backgroundColor: tone.bg,
          border: tone.isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0, 0, 0, 0.08)',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            fontSize: '22px',
            fontWeight: 700,
            color: tone.isDark ? '#FFFFFF' : '#09090B',
            lineHeight: 1.25,
          }}
        >
          {title.length > 48 ? `${title.slice(0, 45)}...` : title}
        </div>
        {sub ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              marginTop: '10px',
              fontSize: '15px',
              fontWeight: 500,
              color: tone.isDark ? '#A1A1AA' : '#52525B',
              lineHeight: 1.4,
            }}
          >
            {sub.length > 72 ? `${sub.slice(0, 69)}...` : sub}
          </div>
        ) : null}
      </div>
    );
  }

  if (tile.type === 'map') {
    const location = tile.content.locationLabel || tile.content.title || 'Location';
    return (
      <div
        key={tile.id}
        style={{
          ...baseCardStyle,
          backgroundColor: '#EDF4EA',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
          }}
        >
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '9999px',
              backgroundColor: '#3B82F6',
              border: '4px solid #FFFFFF',
              display: 'flex',
              flexDirection: 'row',
            }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignSelf: 'flex-start',
            padding: '7px 14px',
            borderRadius: '9999px',
            backgroundColor: '#FFFFFF',
            border: '1px solid rgba(0, 0, 0, 0.08)',
            color: '#09090B',
            fontSize: '14px',
            fontWeight: 700,
          }}
        >
          {location.length > 24 ? `${location.slice(0, 21)}...` : location}
        </div>
      </div>
    );
  }

  const platformId = tile.content.platform || 'website';
  const meta = PLATFORM_REGISTRY[platformId];
  const cardBg = tile.content.backgroundTint || meta.defaultTint;
  const title = tile.content.title || meta.label;
  const subText = tile.content.subtitle || tile.content.handle || meta.hostLabel;
  const btnLabel = tile.content.actionLabel || meta.actionLabel;

  if (width > 400 && imageDataUri) {
    return (
      <div
        key={tile.id}
        style={{
          ...baseCardStyle,
          backgroundColor: cardBg,
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            width: '320px',
            height: `${height}px`,
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: meta.iconBg,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {renderBrandSvg(platformId, meta.iconColor)}
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                marginTop: '14px',
                fontSize: '21px',
                fontWeight: 700,
                color: '#09090B',
                lineHeight: 1.2,
              }}
            >
              {title.length > 28 ? `${title.slice(0, 25)}...` : title}
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                marginTop: '6px',
                fontSize: '14px',
                fontWeight: 500,
                color: '#52525B',
                lineHeight: 1.35,
              }}
            >
              {subText.length > 52 ? `${subText.slice(0, 49)}...` : subText}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignSelf: 'flex-start',
              padding: '7px 16px',
              borderRadius: '9999px',
              backgroundColor: meta.buttonBg,
              color: meta.buttonText,
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            {btnLabel}
          </div>
        </div>

        <div
          style={{
            width: '288px',
            height: `${height}px`,
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              width: '256px',
              height: `${height - 32}px`,
              borderRadius: '18px',
              overflow: 'hidden',
              border: '1px solid rgba(0, 0, 0, 0.06)',
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#FFFFFF',
            }}
          >
            <img
              src={imageDataUri}
              alt={title}
              width={256}
              height={height - 32}
              style={{ width: '256px', height: `${height - 32}px`, objectFit: 'cover' }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      key={tile.id}
      style={{
        ...baseCardStyle,
        backgroundColor: cardBg,
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            backgroundColor: meta.iconBg,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {renderBrandSvg(platformId, meta.iconColor)}
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            marginTop: '14px',
            fontSize: '20px',
            fontWeight: 700,
            color: '#09090B',
            lineHeight: 1.2,
          }}
        >
          {title.length > 22 ? `${title.slice(0, 19)}...` : title}
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            marginTop: '5px',
            fontSize: '14px',
            fontWeight: 500,
            color: '#52525B',
          }}
        >
          {subText.length > 28 ? `${subText.slice(0, 25)}...` : subText}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignSelf: 'flex-start',
          padding: '7px 15px',
          borderRadius: '9999px',
          backgroundColor: meta.buttonBg,
          color: meta.buttonText,
          fontSize: '13px',
          fontWeight: 700,
        }}
      >
        {btnLabel}
      </div>
    </div>
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const normalized = username.trim().toLowerCase();
  const isDemo = normalized === 'demo';
  const doc = isDemo ? createSeedProfile() : await getProfileByUsername(normalized);

  const handle = isDemo ? 'demo' : doc?.profile.handle || normalized;
  const displayName = doc?.profile.displayName || handle;
  const rawBio =
    doc?.profile.bio?.trim() || `Explore ${displayName}'s visual grid on Kurotiles.`;
  const bio = rawBio.length > 115 ? `${rawBio.slice(0, 112)}...` : rawBio;
  const initial = displayName.slice(0, 1).toUpperCase() || 'K';

  const sortedTiles = sortDesktopTiles(doc?.tiles ?? []);
  const row1Wide = Boolean(sortedTiles[0] && isWideTile(sortedTiles[0]));
  const row1Tiles = row1Wide ? [sortedTiles[0]] : sortedTiles.slice(0, 2);
  const row2Start = row1Wide ? 1 : 2;
  const row2Wide = Boolean(sortedTiles[row2Start] && isWideTile(sortedTiles[row2Start]));
  const row2Tiles = row2Wide
    ? [sortedTiles[row2Start]]
    : sortedTiles.slice(row2Start, row2Start + 2);

  const visibleTiles = [...row1Tiles, ...row2Tiles].filter(
    (tile): tile is Tile => Boolean(tile)
  );
  const imageTargets = visibleTiles.slice(0, 3);

  const [fonts, avatarDataUri, ...tileImageUris] = await Promise.all([
    loadFonts(),
    fetchImageAsPngDataUri(doc?.profile.avatarUrl, 180, 180),
    ...imageTargets.map((tile) => {
      const candidate = getTileImageCandidate(tile);
      const isWide = isWideTile(tile);
      return fetchImageAsPngDataUri(candidate, isWide ? 608 : 294, 253);
    }),
  ]);

  const tileImageMap = new Map<string, string | null>();
  imageTargets.forEach((tile, index) => {
    tileImageMap.set(tile.id, tileImageUris[index] ?? null);
  });

  const fontFamily = fonts.length > 0 ? 'Plus Jakarta Sans' : 'sans-serif';

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'row',
          padding: '52px',
          backgroundColor: '#F8F9FB',
          fontFamily,
        }}
      >
        <div
          style={{
            width: '440px',
            height: '526px',
            marginRight: '48px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                marginRight: '12px',
                borderRadius: '10px',
                backgroundColor: '#6366F1',
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg viewBox="0 0 24 24" width="22" height="22">
                <rect x="3" y="3" width="8" height="8" rx="2.2" fill="#FFFFFF" />
                <rect x="13" y="3" width="8" height="8" rx="2.2" fill="#C7D2FE" />
                <rect x="3" y="13" width="8" height="8" rx="2.2" fill="#A5F3FC" />
                <rect x="13" y="13" width="8" height="8" rx="2.2" fill="#FDE68A" />
              </svg>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                fontSize: '22px',
                fontWeight: 700,
                color: '#09090B',
                letterSpacing: '-0.02em',
              }}
            >
              Kurotiles
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {avatarDataUri ? (
              <img
                src={avatarDataUri}
                alt={displayName}
                width={124}
                height={124}
                style={{
                  width: '124px',
                  height: '124px',
                  borderRadius: '9999px',
                  objectFit: 'cover',
                  border: '3px solid #FFFFFF',
                }}
              />
            ) : (
              <div
                style={{
                  width: '124px',
                  height: '124px',
                  borderRadius: '9999px',
                  backgroundColor: '#09090B',
                  color: '#FFFFFF',
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '48px',
                  fontWeight: 700,
                }}
              >
                {initial}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                marginTop: '20px',
                fontSize: '46px',
                fontWeight: 700,
                color: '#09090B',
                letterSpacing: '-0.03em',
                lineHeight: 1.1,
              }}
            >
              {displayName}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                marginTop: '12px',
                fontSize: '20px',
                fontWeight: 500,
                color: '#52525B',
                lineHeight: 1.45,
              }}
            >
              {bio}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                border: '1px solid #E4E4E7',
                borderRadius: '999px',
                padding: '10px 20px',
                backgroundColor: '#FFFFFF',
                color: '#18181B',
                fontSize: '18px',
                fontWeight: 700,
              }}
            >
              {`kurotiles.app/${handle}`}
            </div>
          </div>
        </div>

        <div
          style={{
            width: '608px',
            height: '526px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: '608px',
              height: '253px',
              marginBottom: '20px',
              display: 'flex',
              flexDirection: 'row',
            }}
          >
            {row1Wide
              ? renderCard(
                  row1Tiles[0],
                  row1Tiles[0] ? tileImageMap.get(row1Tiles[0].id) ?? null : null,
                  608,
                  253,
                  handle,
                  'row1-wide',
                  0
                )
              : [
                  renderCard(
                    row1Tiles[0],
                    row1Tiles[0] ? tileImageMap.get(row1Tiles[0].id) ?? null : null,
                    294,
                    253,
                    handle,
                    'row1-left',
                    20
                  ),
                  renderCard(
                    row1Tiles[1],
                    row1Tiles[1] ? tileImageMap.get(row1Tiles[1].id) ?? null : null,
                    294,
                    253,
                    handle,
                    'row1-right',
                    0
                  ),
                ]}
          </div>

          <div
            style={{
              width: '608px',
              height: '253px',
              display: 'flex',
              flexDirection: 'row',
            }}
          >
            {row2Wide
              ? renderCard(
                  row2Tiles[0],
                  row2Tiles[0] ? tileImageMap.get(row2Tiles[0].id) ?? null : null,
                  608,
                  253,
                  handle,
                  'row2-wide',
                  0
                )
              : [
                  renderCard(
                    row2Tiles[0],
                    row2Tiles[0] ? tileImageMap.get(row2Tiles[0].id) ?? null : null,
                    294,
                    253,
                    handle,
                    'row2-left',
                    20
                  ),
                  renderCard(
                    row2Tiles[1],
                    row2Tiles[1] ? tileImageMap.get(row2Tiles[1].id) ?? null : null,
                    294,
                    253,
                    handle,
                    'row2-right',
                    0
                  ),
                ]}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fonts.length > 0 ? fonts : undefined,
    }
  );
}

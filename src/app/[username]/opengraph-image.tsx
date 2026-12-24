import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { DESKTOP_COLS, partitionIntoSections } from '@/lib/gridEngine';
import { fetchSafeImageBuffer } from '@/lib/imageFetch';
import { getProfileByUsername } from '@/lib/profile-server';
import { createSeedProfile } from '@/lib/seedData';
import { Tile } from '@/types/kurotiles';

export const runtime = 'nodejs';
export const revalidate = 300;
export const alt = 'Kurotiles Profile';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const STAGE_WIDTH = 644;
const STAGE_HEIGHT = 574;
const GRID_GAP = 18;
const GRID_CELL = Math.floor((STAGE_WIDTH - 3 * GRID_GAP) / DESKTOP_COLS);

type SocialBrandKey =
  | 'instagram'
  | 'twitter'
  | 'x'
  | 'youtube'
  | 'spotify'
  | 'linkedin'
  | 'github'
  | 'tiktok'
  | 'reddit'
  | 'discord'
  | 'substack'
  | 'dribbble'
  | 'twitch'
  | 'bluesky'
  | 'behance'
  | 'threads'
  | 'figma'
  | 'email';

interface LoadedFont {
  name: string;
  data: Buffer;
  weight: 500 | 700 | 800;
  style: 'normal';
}

interface PositionedTile {
  tile: Tile;
  w: number;
  h: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

async function loadLocalFont(weight: 500 | 700 | 800): Promise<LoadedFont | null> {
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
  const [f500, f700, f800] = await Promise.all([
    loadLocalFont(500),
    loadLocalFont(700),
    loadLocalFont(800),
  ]);
  const list: LoadedFont[] = [];
  if (f500) {
    list.push(f500);
  }
  if (f700) {
    list.push(f700);
  }
  if (f800) {
    list.push(f800);
  } else if (f700) {
    list.push({ name: 'Plus Jakarta Sans', data: f700.data, weight: 800, style: 'normal' });
  }
  return list;
}

async function fetchImageAsPngDataUri(
  imageUrl: string | null | undefined,
  width: number,
  height: number
): Promise<string | null> {
  if (!imageUrl) {
    return null;
  }

  try {
    const buffer = await fetchSafeImageBuffer(imageUrl, {
      maxBytes: 3 * 1024 * 1024,
      timeoutMs: 2500,
    });
    if (!buffer) {
      return null;
    }
    const scale = Math.max(width, height) > 380 ? 380 / Math.max(width, height) : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));
    const pngBuffer = await sharp(buffer)
      .resize(targetW, targetH, { fit: 'cover' })
      .png()
      .toBuffer();
    return `data:image/png;base64,${pngBuffer.toString('base64')}`;
  } catch {
    return null;
  }
}

function detectSocialBrand(tile: Tile): SocialBrandKey | null {
  const rawUrl = (tile.content.url ?? '').trim().toLowerCase();
  if (rawUrl.startsWith('mailto:')) {
    return 'email';
  }

  let hostname = '';
  if (rawUrl) {
    try {
      hostname = new URL(rawUrl).hostname.toLowerCase();
    } catch {
      hostname = '';
    }
  }

  const matchesHost = (domain: string) =>
    hostname === domain || hostname.endsWith(`.${domain}`);

  if (matchesHost('twitter.com')) {
    return 'twitter';
  }
  if (matchesHost('x.com')) {
    return 'x';
  }
  if (matchesHost('instagram.com')) {
    return 'instagram';
  }
  if (matchesHost('youtube.com') || matchesHost('youtu.be')) {
    return 'youtube';
  }
  if (matchesHost('spotify.com')) {
    return 'spotify';
  }
  if (matchesHost('linkedin.com')) {
    return 'linkedin';
  }
  if (matchesHost('github.com')) {
    return 'github';
  }
  if (matchesHost('tiktok.com')) {
    return 'tiktok';
  }
  if (matchesHost('reddit.com')) {
    return 'reddit';
  }
  if (matchesHost('discord.gg') || matchesHost('discord.com')) {
    return 'discord';
  }
  if (matchesHost('substack.com')) {
    return 'substack';
  }
  if (matchesHost('dribbble.com')) {
    return 'dribbble';
  }
  if (matchesHost('twitch.tv')) {
    return 'twitch';
  }
  if (matchesHost('bsky.app')) {
    return 'bluesky';
  }
  if (matchesHost('behance.net')) {
    return 'behance';
  }
  if (matchesHost('threads.net')) {
    return 'threads';
  }
  if (matchesHost('figma.com')) {
    return 'figma';
  }

  switch (tile.content.platform) {
    case 'instagram':
    case 'x':
    case 'youtube':
    case 'spotify':
    case 'linkedin':
    case 'github':
    case 'tiktok':
    case 'discord':
    case 'substack':
    case 'dribbble':
      return tile.content.platform;
    default:
      return null;
  }
}

function getBrandStyle(
  brand: SocialBrandKey,
  isDark = false
): {
  backgroundColor?: string;
  backgroundImage?: string;
  border?: string;
} {
  if (isDark) {
    const border = '1px solid rgba(255, 255, 255, 0.09)';
    switch (brand) {
      case 'instagram':
        return {
          backgroundImage: 'linear-gradient(135deg, #321627 0%, #271525 100%)',
          border,
        };
      case 'twitter':
        return { backgroundColor: '#192534', border };
      case 'youtube':
        return { backgroundColor: '#321214', border };
      case 'spotify':
        return {
          backgroundImage: 'linear-gradient(180deg, #132A1B 0%, #122317 100%)',
          border,
        };
      case 'linkedin':
        return { backgroundColor: '#121F2F', border };
      case 'reddit':
        return { backgroundColor: '#311A12', border };
      case 'discord':
        return { backgroundColor: '#1C1E33', border };
      case 'substack':
        return { backgroundColor: '#311D14', border };
      case 'dribbble':
        return { backgroundColor: '#311826', border };
      case 'twitch':
        return { backgroundColor: '#241935', border };
      case 'bluesky':
        return { backgroundColor: '#112337', border };
      case 'behance':
        return { backgroundColor: '#131E37', border };
      case 'x':
      case 'github':
      case 'tiktok':
      case 'threads':
      case 'figma':
      case 'email':
        return { backgroundColor: '#18181C', border };
    }
  }

  switch (brand) {
    case 'instagram':
      return { backgroundImage: 'linear-gradient(135deg, #D92E8B 0%, #C72C94 100%)' };
    case 'twitter':
      return { backgroundColor: '#4EA8F7' };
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
    case 'reddit':
      return { backgroundColor: '#FF5700' };
    case 'discord':
      return { backgroundColor: '#5865F2' };
    case 'substack':
      return { backgroundColor: '#FF6719' };
    case 'dribbble':
      return { backgroundColor: '#EA4C89' };
    case 'twitch':
      return { backgroundColor: '#9146FF' };
    case 'bluesky':
      return { backgroundColor: '#0085FF' };
    case 'behance':
      return { backgroundColor: '#1769FF' };
    case 'threads':
    case 'figma':
      return { backgroundColor: '#09090B' };
    case 'email':
      return { backgroundColor: '#18181B' };
  }
}

function renderBrandIconSvg(brand: SocialBrandKey, iconSize: number) {
  switch (brand) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="none" stroke="#FFFFFF" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.3" cy="6.7" r="1.2" fill="#FFFFFF" stroke="none" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
        </svg>
      );
    case 'substack':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z" />
        </svg>
      );
    case 'dribbble':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="none" stroke="#FFFFFF" strokeWidth="1.9">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M8.5 3.1c3.3 4.3 5.7 9.6 7 17.5" />
          <path d="M3 10.8c6.2.1 11.4-1.3 15.8-4.1" />
          <path d="M5.4 18.9c3.1-3.4 7.7-5.1 15.8-4.3" />
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
        </svg>
      );
    case 'bluesky':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z" />
        </svg>
      );
    case 'behance':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="#FFFFFF">
          <path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14H15.97c.13 3.211 3.483 3.312 4.588 2.029h3.168zm-7.686-4h4.965c-.105-1.547-1.136-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.988H0V5.021h6.953c5.476.081 5.58 5.444 2.72 6.906 3.461 1.26 3.577 8.061-3.207 8.061zM3 11h3.584c2.508 0 2.906-3-.312-3H3v3zm3.391 3H3v3.016h3.341c3.055 0 2.868-3.016.05-3.016z" />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="none" stroke="#FFFFFF" strokeWidth="2">
          <path d="M16.5 11.2c-.3-2.9-2-4.6-4.7-4.6-2.4 0-4.2 1.4-4.5 3.6h2.2c.2-1 .9-1.6 2.1-1.6 1.5 0 2.3.8 2.5 2.2-1-.3-2.2-.4-3.3-.2-2.2.3-3.6 1.6-3.6 3.4 0 2 1.6 3.4 3.9 3.4 1.9 0 3.3-.8 4-2.3.6 1.1 1.4 1.7 2.5 1.7 1.8 0 2.9-1.6 2.9-4.5 0-4.8-3.2-8.2-8-8.2-4.8 0-8.2 3.4-8.2 8.2 0 4.9 3.4 8.2 8.4 8.2 2.4 0 4.5-.6 6-1.8" />
        </svg>
      );
    case 'figma':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="none" stroke="#FFFFFF" strokeWidth="2">
          <path d="M9 2h3v6H9a3 3 0 0 1 0-6z" />
          <path d="M12 2h3a3 3 0 0 1 0 6h-3V2z" />
          <path d="M9 8h3v6H9a3 3 0 0 1 0-6z" />
          <circle cx="15" cy="11" r="3" />
          <path d="M9 14h3v3a3 3 0 1 1-3-3z" />
        </svg>
      );
    case 'email':
      return (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="none" stroke="#FFFFFF" strokeWidth="2">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="M3.5 6.5L12 13l8.5-6.5" />
        </svg>
      );
  }
}

function getTextCardStyle(
  tile: Tile,
  isDark = false
): {
  bg: string;
  titleColor: string;
  subColor: string;
  border: string;
} {
  const effectiveTone =
    tile.content.tone === 'dark'
      ? 'black'
      : tile.content.tone || tile.content.noteTone || 'white';

  if (isDark) {
    switch (effectiveTone) {
      case 'black':
        return {
          bg: '#F4F4F5',
          titleColor: '#09090B',
          subColor: '#52525B',
          border: '1px solid #E4E4E7',
        };
      case 'cream':
        return {
          bg: '#1C1811',
          titleColor: '#FDE68A',
          subColor: '#D4A853',
          border: '1px solid rgba(253, 230, 138, 0.14)',
        };
      case 'blue':
        return {
          bg: '#101A29',
          titleColor: '#E0F2FE',
          subColor: '#93C5FD',
          border: '1px solid rgba(147, 197, 253, 0.14)',
        };
      case 'pink':
        return {
          bg: '#22121A',
          titleColor: '#FCE7F3',
          subColor: '#F9A8D4',
          border: '1px solid rgba(249, 168, 212, 0.14)',
        };
      case 'mint':
        return {
          bg: '#102117',
          titleColor: '#DCFCE7',
          subColor: '#86EFAC',
          border: '1px solid rgba(134, 239, 172, 0.14)',
        };
      default:
        return {
          bg: '#141417',
          titleColor: '#FAFAFA',
          subColor: '#A1A1AA',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        };
    }
  }

  switch (effectiveTone) {
    case 'black':
      return {
        bg: '#09090B',
        titleColor: '#FFFFFF',
        subColor: '#A1A1AA',
        border: '1px solid #27272A',
      };
    case 'cream':
      return {
        bg: '#FDF9E7',
        titleColor: '#09090B',
        subColor: '#78716C',
        border: '1px solid #EFE6C4',
      };
    case 'blue':
      return {
        bg: '#F0F7FF',
        titleColor: '#09090B',
        subColor: '#52525B',
        border: '1px solid rgba(0, 0, 0, 0.06)',
      };
    case 'pink':
      return {
        bg: '#FFF0F5',
        titleColor: '#09090B',
        subColor: '#52525B',
        border: '1px solid rgba(0, 0, 0, 0.06)',
      };
    case 'mint':
      return {
        bg: '#F0FDF4',
        titleColor: '#09090B',
        subColor: '#166534',
        border: '1px solid rgba(0, 0, 0, 0.06)',
      };
    default:
      return {
        bg: '#FFFFFF',
        titleColor: '#09090B',
        subColor: '#71717A',
        border: '1.5px solid #EBEBEF',
      };
  }
}

function extractDomainLabel(rawUrl: string | undefined): string {
  if (!rawUrl) {
    return 'kurotiles.app';
  }
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'kurotiles.app';
  }
}

function getTileImageCandidate(tile: Tile): string | undefined {
  const rawType = tile.type as string;
  if (rawType === 'photo' || rawType === 'media') {
    return tile.content.imageUrl;
  }
  if (tile.type === 'link' && !detectSocialBrand(tile)) {
    return tile.content.previewImage || tile.content.coverImageUrl;
  }
  return undefined;
}

function computeDesktopStageTiles(tiles: Tile[]): PositionedTile[] {
  const sections = partitionIntoSections(tiles, 'desktop', DESKTOP_COLS);
  const tileById = new Map(tiles.map((tile) => [tile.id, tile]));
  const positioned: PositionedTile[] = [];
  let globalY = 0;

  for (const section of sections) {
    if (section.items.length === 0) {
      continue;
    }
    let maxLocalBottom = 0;
    for (const item of section.items) {
      maxLocalBottom = Math.max(maxLocalBottom, item.y + item.h);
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
      if (top < 560) {
        positioned.push({
          tile,
          w: item.w,
          h: item.h,
          left,
          top,
          width,
          height,
        });
      }
    }
    globalY += maxLocalBottom;
  }

  return positioned;
}

function renderTile(item: PositionedTile, imageDataUri: string | null, isDark: boolean) {
  const { tile, w, h, left, top, width, height } = item;
  const rawType = tile.type as string;

  const baseStyle = {
    position: 'absolute' as const,
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    borderRadius: '28px',
    overflow: 'hidden' as const,
    display: 'flex' as const,
  };

  if (rawType === 'photo' || rawType === 'media') {
    return (
      <div
        key={tile.id}
        style={{
          ...baseStyle,
          backgroundColor: isDark ? '#131316' : '#F4F4F5',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)',
        }}
      >
        {imageDataUri ? (
          <img
            src={imageDataUri}
            alt={tile.content.title || 'Photo'}
            width={width}
            height={height}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : null}
      </div>
    );
  }

  if (tile.type === 'map') {
    return (
      <div
        key={tile.id}
        style={{
          ...baseStyle,
          backgroundColor: isDark ? '#16171B' : '#F3F4F6',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)',
        }}
      >
        <svg
          viewBox="0 0 320 180"
          width={width}
          height={height}
          preserveAspectRatio="xMidYMid slice"
        >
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
    const tone = getTextCardStyle(tile, isDark);
    const title = tile.content.title || 'Note';

    if (tile.content.variant === 'quote') {
      const quoteSize = w >= 2 ? 19 : 15;
      const author = tile.content.author || '';
      return (
        <div
          key={tile.id}
          style={{
            ...baseStyle,
            backgroundColor: tone.bg,
            border: tone.border,
            padding: '20px',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', flexDirection: 'row' }}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill={tone.subColor}>
                <path d="M9.983 3v7.391c0 5.704-3.731 9.57-8.983 10.609l-.995-2.151c2.432-.917 3.995-3.638 3.995-5.849h-4v-10h9.983zm14.017 0v7.391c0 5.704-3.748 9.571-9 10.609l-.996-2.151c2.433-.917 3.996-3.638 3.996-5.849h-3.983v-10h9.983z" />
              </svg>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                marginTop: '10px',
                fontSize: `${quoteSize}px`,
                fontWeight: 500,
                fontStyle: 'italic',
                color: tone.titleColor,
                lineHeight: 1.28,
              }}
            >
              {title.length > 78 ? `${title.slice(0, 75)}...` : title}
            </div>
          </div>

          {author ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                fontSize: '12px',
                fontWeight: 500,
                color: tone.subColor,
              }}
            >
              {`— ${author.length > 28 ? `${author.slice(0, 25)}...` : author}`}
            </div>
          ) : null}
        </div>
      );
    }

    const subtitle = tile.content.subtitle || '';
    const showSubtitle = Boolean(subtitle) && (w >= 2 || h >= 2);
    const titleSize = w >= 2 ? 22 : 18;

    return (
      <div
        key={tile.id}
        style={{
          ...baseStyle,
          backgroundColor: tone.bg,
          border: tone.border,
          padding: '20px',
          flexDirection: 'column',
          justifyContent: 'flex-start',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            fontSize: `${titleSize}px`,
            fontWeight: 700,
            color: tone.titleColor,
            lineHeight: 1.25,
          }}
        >
          {title.length > 64 ? `${title.slice(0, 61)}...` : title}
        </div>
        {showSubtitle ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              marginTop: '8px',
              fontSize: '14px',
              fontWeight: 500,
              color: tone.subColor,
              lineHeight: 1.35,
            }}
          >
            {subtitle.length > 76 ? `${subtitle.slice(0, 73)}...` : subtitle}
          </div>
        ) : null}
      </div>
    );
  }

  const brand = detectSocialBrand(tile);
  if (brand) {
    const brandStyle = getBrandStyle(brand, isDark);
    const isSquare = w === 1 && h === 1;
    const iconSize = isSquare ? 64 : 60;

    return (
      <div
        key={tile.id}
        style={{
          ...baseStyle,
          ...brandStyle,
          padding: isSquare ? '0px' : '26px',
          flexDirection: 'row',
          justifyContent: isSquare ? 'center' : 'flex-start',
          alignItems: isSquare ? 'center' : 'flex-start',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {renderBrandIconSvg(brand, iconSize)}
        </div>
      </div>
    );
  }

  if (imageDataUri) {
    return (
      <div
        key={tile.id}
        style={{
          ...baseStyle,
          backgroundColor: isDark ? '#131316' : '#F4F4F5',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)',
        }}
      >
        <img
          src={imageDataUri}
          alt={tile.content.title || 'Preview'}
          width={width}
          height={height}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    );
  }

  const linkTitle = tile.content.title || extractDomainLabel(tile.content.url);
  const linkDomain = extractDomainLabel(tile.content.url);

  return (
    <div
      key={tile.id}
      style={{
        ...baseStyle,
        backgroundColor: isDark ? '#131316' : '#FFFFFF',
        border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1.5px solid #EBEBEF',
        padding: '22px',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: isDark ? '#27272A' : '#09090B',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FFFFFF" strokeWidth="2.1">
            <circle cx="12" cy="12" r="9.5" />
            <path d="M2.5 12h19M12 2.5c2.8 2.8 4.2 6 4.2 9.5s-1.4 6.7-4.2 9.5c-2.8-2.8-4.2-6-4.2-9.5s1.4-6.7 4.2-9.5z" />
          </svg>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            marginTop: '12px',
            fontSize: '18px',
            fontWeight: 700,
            color: isDark ? '#FAFAFA' : '#09090B',
            lineHeight: 1.25,
          }}
        >
          {linkTitle.length > 34 ? `${linkTitle.slice(0, 31)}...` : linkTitle}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          fontSize: '13px',
          fontWeight: 500,
          color: isDark ? '#A1A1AA' : '#71717A',
        }}
      >
        {linkDomain.length > 26 ? `${linkDomain.slice(0, 23)}...` : linkDomain}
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

  if (!doc) {
    return new Response(null, { status: 404 });
  }

  const handle = isDemo ? 'demo' : doc.profile.handle;
  const rawName = (doc.profile.displayName || handle).trim();
  const displayName = rawName.length > 42 ? `${rawName.slice(0, 39)}...` : rawName;
  const nameFontSize =
    displayName.length <= 12 ? '68px' : displayName.length <= 22 ? '58px' : '48px';
  const initial = displayName.slice(0, 1).toUpperCase() || 'K';

  const stageTiles = computeDesktopStageTiles(doc.tiles ?? []);
  const imageTargets = stageTiles
    .filter((entry) => Boolean(getTileImageCandidate(entry.tile)))
    .slice(0, 6);

  const [fonts, avatarDataUri, ...tileImageUris] = await Promise.all([
    loadFonts(),
    fetchImageAsPngDataUri(doc.profile.avatarUrl, 184, 184),
    ...imageTargets.map((entry) =>
      fetchImageAsPngDataUri(
        getTileImageCandidate(entry.tile),
        entry.width,
        entry.height
      )
    ),
  ]);

  const tileImageMap = new Map<string, string | null>();
  imageTargets.forEach((entry, index) => {
    tileImageMap.set(entry.tile.id, tileImageUris[index] ?? null);
  });

  const fontFamily = fonts.length > 0 ? 'Plus Jakarta Sans' : 'sans-serif';
  const isDark = doc.theme === 'dark';

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          backgroundColor: isDark ? '#09090B' : '#FFFFFF',
          display: 'flex',
          flexDirection: 'row',
          position: 'relative',
          overflow: 'hidden',
          fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '72px',
            top: '68px',
            width: '380px',
            height: '494px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              width: '184px',
              height: '184px',
              borderRadius: '999px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: avatarDataUri
                ? isDark
                  ? '#18181B'
                  : '#F4F4F5'
                : '#18181B',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.10)' : 'none',
            }}
          >
            {avatarDataUri ? (
              <img
                src={avatarDataUri}
                alt={displayName}
                width={184}
                height={184}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  fontSize: '72px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}
              >
                {initial}
              </div>
            )}
          </div>

          <div
            style={{
              width: '380px',
              display: 'flex',
              flexDirection: 'row',
              overflow: 'hidden',
              fontSize: nameFontSize,
              fontWeight: 800,
              color: isDark ? '#FAFAFA' : '#09090B',
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            {displayName}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: '500px',
            top: '56px',
            width: `${STAGE_WIDTH}px`,
            height: `${STAGE_HEIGHT}px`,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {stageTiles.map((entry) =>
            renderTile(entry, tileImageMap.get(entry.tile.id) ?? null, isDark)
          )}

          <div
            style={{
              position: 'absolute',
              left: '-8px',
              right: '-8px',
              bottom: '0px',
              height: '175px',
              display: 'flex',
              flexDirection: 'row',
              backgroundImage: isDark
                ? 'linear-gradient(to bottom, rgba(9, 9, 11, 0) 0%, rgba(9, 9, 11, 0.85) 68%, rgba(9, 9, 11, 1) 100%)'
                : 'linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.85) 68%, rgba(255, 255, 255, 1) 100%)',
            }}
          />
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fonts.length > 0 ? fonts : undefined,
    }
  );
}

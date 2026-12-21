import { CityPreset, PlatformId, PlatformMeta } from '../types/kurotiles';
import { sanitizeUrl } from './validation';

export const PLATFORM_REGISTRY: Record<PlatformId, PlatformMeta> = {
  x: {
    id: 'x',
    label: 'X',
    defaultTint: '#F0F7FF',
    iconBg: '#111113',
    iconColor: '#FFFFFF',
    buttonBg: '#55ACEE',
    buttonText: '#FFFFFF',
    actionLabel: 'Follow',
    hostLabel: 'x.com',
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    defaultTint: '#FFF0F5',
    iconBg: '#E1306C',
    iconColor: '#FFFFFF',
    buttonBg: '#3B82F6',
    buttonText: '#FFFFFF',
    actionLabel: 'Follow',
    hostLabel: 'instagram.com',
  },
  github: {
    id: 'github',
    label: 'GitHub',
    defaultTint: '#F4F4F5',
    iconBg: '#18181B',
    iconColor: '#FFFFFF',
    buttonBg: '#18181B',
    buttonText: '#FFFFFF',
    actionLabel: 'Follow',
    hostLabel: 'github.com',
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    defaultTint: '#F0F7FF',
    iconBg: '#0A66C2',
    iconColor: '#FFFFFF',
    buttonBg: '#0A66C2',
    buttonText: '#FFFFFF',
    actionLabel: 'Follow',
    hostLabel: 'linkedin.com',
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    defaultTint: '#FEF2F2',
    iconBg: '#FF0000',
    iconColor: '#FFFFFF',
    buttonBg: '#EF4444',
    buttonText: '#FFFFFF',
    actionLabel: 'Subscribe',
    hostLabel: 'youtube.com',
  },
  spotify: {
    id: 'spotify',
    label: 'Spotify',
    defaultTint: '#F0FDF4',
    iconBg: '#1DB954',
    iconColor: '#FFFFFF',
    buttonBg: '#1DB954',
    buttonText: '#FFFFFF',
    actionLabel: 'Play',
    hostLabel: 'spotify.com',
  },
  dribbble: {
    id: 'dribbble',
    label: 'Dribbble',
    defaultTint: '#FFF0F5',
    iconBg: '#EA4C89',
    iconColor: '#FFFFFF',
    buttonBg: '#EC4899',
    buttonText: '#FFFFFF',
    actionLabel: 'Follow',
    hostLabel: 'dribbble.com',
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    defaultTint: '#F8FAFC',
    iconBg: '#111113',
    iconColor: '#FFFFFF',
    buttonBg: '#FE2C55',
    buttonText: '#FFFFFF',
    actionLabel: 'Follow',
    hostLabel: 'tiktok.com',
  },
  substack: {
    id: 'substack',
    label: 'Substack',
    defaultTint: '#FFF7ED',
    iconBg: '#FF6719',
    iconColor: '#FFFFFF',
    buttonBg: '#FF6719',
    buttonText: '#FFFFFF',
    actionLabel: 'Subscribe',
    hostLabel: 'substack.com',
  },
  discord: {
    id: 'discord',
    label: 'Discord',
    defaultTint: '#EEF2FF',
    iconBg: '#5865F2',
    iconColor: '#FFFFFF',
    buttonBg: '#5865F2',
    buttonText: '#FFFFFF',
    actionLabel: 'Join',
    hostLabel: 'discord.gg',
  },
  website: {
    id: 'website',
    label: 'Website',
    defaultTint: '#FFFFFF',
    iconBg: '#18181B',
    iconColor: '#FFFFFF',
    buttonBg: '#18181B',
    buttonText: '#FFFFFF',
    actionLabel: 'Visit',
    hostLabel: 'website',
  },
};

export interface DetectedLinkInfo {
  platform: PlatformId;
  meta: PlatformMeta;
  cleanUrl: string | null;
  displayHost: string;
  suggestedHandle: string;
  suggestedTitle: string;
}

const DOMAIN_MATCHERS: Array<{ platform: PlatformId; hosts: string[] }> = [
  { platform: 'x', hosts: ['x.com', 'twitter.com', 'mobile.twitter.com'] },
  { platform: 'instagram', hosts: ['instagram.com', 'instagr.am'] },
  { platform: 'github', hosts: ['github.com'] },
  { platform: 'linkedin', hosts: ['linkedin.com'] },
  { platform: 'youtube', hosts: ['youtube.com', 'youtu.be', 'm.youtube.com'] },
  { platform: 'spotify', hosts: ['spotify.com', 'open.spotify.com'] },
  { platform: 'dribbble', hosts: ['dribbble.com'] },
  { platform: 'tiktok', hosts: ['tiktok.com'] },
  { platform: 'substack', hosts: ['substack.com'] },
  { platform: 'discord', hosts: ['discord.gg', 'discord.com'] },
];

export function detectPlatform(rawUrl: string): PlatformId {
  const safeUrl = sanitizeUrl(rawUrl);
  if (!safeUrl || safeUrl.startsWith('mailto:')) {
    return 'website';
  }
  try {
    const hostname = new URL(safeUrl).hostname.toLowerCase().replace(/^www\./, '');
    for (const matcher of DOMAIN_MATCHERS) {
      if (matcher.hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`))) {
        return matcher.platform;
      }
    }
    return 'website';
  } catch {
    return 'website';
  }
}

export function extractHandleFromUrl(rawUrl: string, platform: PlatformId): string {
  const safeUrl = sanitizeUrl(rawUrl);
  if (!safeUrl) {
    return '';
  }
  if (safeUrl.startsWith('mailto:')) {
    return safeUrl.replace(/^mailto:/, '');
  }
  try {
    const parsed = new URL(safeUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (platform === 'linkedin' && segments[0] === 'in' && segments[1]) {
      return `@${segments[1]}`;
    }
    if (platform === 'substack') {
      const sub = parsed.hostname.replace(/^www\./, '').replace(/\.substack\.com$/, '');
      if (sub && sub !== 'substack.com') {
        return `@${sub}`;
      }
    }
    if (platform === 'spotify' && segments[1]) {
      return segments[0] === 'playlist' ? 'Playlist' : segments[1];
    }
    if (platform === 'youtube' && segments[0]) {
      return segments[0].startsWith('@') ? segments[0] : `@${segments[0]}`;
    }
    if (platform === 'discord' && segments[0]) {
      return segments[0] === 'invite' && segments[1] ? `/${segments[1]}` : `/${segments[0]}`;
    }
    if (segments[0]) {
      const first = segments[0].replace(/^@/, '');
      return `@${first}`;
    }
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function inspectLinkUrl(rawUrl: string): DetectedLinkInfo {
  const cleanUrl = sanitizeUrl(rawUrl);
  const platform = detectPlatform(rawUrl);
  const meta = PLATFORM_REGISTRY[platform];
  let displayHost = meta.hostLabel;

  if (cleanUrl && !cleanUrl.startsWith('mailto:')) {
    try {
      displayHost = new URL(cleanUrl).hostname.replace(/^www\./, '');
    } catch {
      displayHost = meta.hostLabel;
    }
  } else if (cleanUrl && cleanUrl.startsWith('mailto:')) {
    displayHost = 'Email';
  }

  const suggestedHandle = extractHandleFromUrl(rawUrl, platform);
  const suggestedTitle =
    platform === 'website'
      ? displayHost !== 'website'
        ? displayHost
        : 'Website'
      : suggestedHandle && platform !== 'spotify'
        ? meta.label
        : meta.label;

  return {
    platform,
    meta,
    cleanUrl,
    displayHost,
    suggestedHandle,
    suggestedTitle,
  };
}

export const TINT_SWATCHES: Array<{ label: string; value: string }> = [
  { label: 'White', value: '#FFFFFF' },
  { label: 'Ice Blue', value: '#F0F7FF' },
  { label: 'Blush', value: '#FFF0F5' },
  { label: 'Mint', value: '#F0FDF4' },
  { label: 'Slate', value: '#F4F4F5' },
  { label: 'Warm Sand', value: '#FFF7ED' },
  { label: 'Butter', value: '#FEFCE8' },
  { label: 'Lavender', value: '#EEF2FF' },
];

export const CITY_PRESETS: CityPreset[] = [
  { label: 'Kolkata, India', latitude: 22.5726, longitude: 88.3639, zoom: 11 },
  { label: 'Tokyo, Japan', latitude: 35.6762, longitude: 139.6503, zoom: 11 },
  { label: 'San Francisco, USA', latitude: 37.7749, longitude: -122.4194, zoom: 11 },
  { label: 'London, UK', latitude: 51.5072, longitude: -0.1276, zoom: 11 },
  { label: 'Berlin, Germany', latitude: 52.52, longitude: 13.405, zoom: 11 },
  { label: 'New York, USA', latitude: 40.7128, longitude: -74.006, zoom: 11 },
];

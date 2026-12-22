import { Tile } from '@/types/kurotiles';

export function extractUploadThingKey(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    const isUploadThingHost =
      hostname === 'utfs.io' ||
      hostname.endsWith('.utfs.io') ||
      (hostname.endsWith('.ufs.sh') && hostname.length > '.ufs.sh'.length);
    if (!isUploadThingHost) {
      return null;
    }
    if (!parsed.pathname.startsWith('/f/')) {
      return null;
    }
    const key = parsed.pathname.slice(3).split('/')[0];
    return key || null;
  } catch {
    return null;
  }
}

export function isValidUploadThingAsset(url: string, fileKey: string): boolean {
  const trimmedKey = fileKey.trim();
  if (!trimmedKey || trimmedKey.includes('/')) {
    return false;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    const isAllowedHost =
      hostname === 'utfs.io' ||
      (hostname.endsWith('.ufs.sh') && hostname.length > '.ufs.sh'.length);
    if (!isAllowedHost) {
      return false;
    }
    if (!parsed.pathname.startsWith('/f/')) {
      return false;
    }
    const key = parsed.pathname.slice(3).split('/')[0];
    return key === trimmedKey;
  } catch {
    return false;
  }
}

export function extractUploadThingKeys(
  avatarUrl: string | null | undefined,
  tiles: Tile[]
): Set<string> {
  const urls: string[] = [];
  if (avatarUrl) {
    urls.push(avatarUrl);
  }
  for (const tile of tiles) {
    if (tile.content.imageUrl) {
      urls.push(tile.content.imageUrl);
    }
    if (tile.content.coverImageUrl) {
      urls.push(tile.content.coverImageUrl);
    }
    if (tile.content.previewImage) {
      urls.push(tile.content.previewImage);
    }
    if (tile.content.previewImages) {
      for (const img of tile.content.previewImages) {
        urls.push(img);
      }
    }
  }

  const keys = new Set<string>();
  for (const raw of urls) {
    const key = extractUploadThingKey(raw);
    if (key) {
      keys.add(key);
    }
  }
  return keys;
}

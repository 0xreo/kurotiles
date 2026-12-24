import { hashFileSha256 } from '../lib/fileHash';
import { compressImageToWebP, compressImageToWebPFile } from '../lib/imageCompression';
import { createSeedProfile } from '../lib/seedData';
import { uploadFiles } from '../lib/uploadthing';
import {
  ProfileDocument,
  ProfileTheme,
  ShowcaseCategory,
  ShowcaseStatus,
} from '../types/kurotiles';

const PROFILES_STORAGE_KEY = 'kurotiles.profiles.v1';
const LEGACY_STORAGE_KEY = 'kurotiles.profile.v1';
export const DEMO_HANDLE = 'demo';

interface ApiProfilePayload {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  tiles: ProfileDocument['tiles'];
  theme?: ProfileTheme;
  showcaseStatus?: ShowcaseStatus;
  showcaseCategory?: ShowcaseCategory | null;
  showcaseTagline?: string | null;
}

function mapApiProfileToDocument(payload: ApiProfilePayload): ProfileDocument {
  return {
    profile: {
      handle: payload.username,
      displayName: payload.displayName,
      bio: payload.bio,
      avatarUrl: payload.avatarUrl ?? '',
      ownerId: payload.userId,
      updatedAt: new Date().toISOString(),
      showcaseStatus: payload.showcaseStatus,
      showcaseCategory: payload.showcaseCategory,
      showcaseTagline: payload.showcaseTagline,
    },
    tiles: payload.tiles,
    theme: payload.theme === 'dark' ? 'dark' : 'light',
  };
}

function isValidProfileDocument(value: unknown): value is ProfileDocument {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<ProfileDocument>;
  return (
    Boolean(candidate.profile) &&
    typeof candidate.profile?.displayName === 'string' &&
    Array.isArray(candidate.tiles)
  );
}

function createDemoDocument(): ProfileDocument {
  const seed = createSeedProfile();
  return {
    ...seed,
    profile: {
      ...seed.profile,
      handle: DEMO_HANDLE,
    },
  };
}

function readDemoDocument(): ProfileDocument {
  try {
    const raw = window.localStorage.getItem(PROFILES_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>;
        const demoCandidate = record[DEMO_HANDLE];
        if (isValidProfileDocument(demoCandidate)) {
          return {
            ...demoCandidate,
            theme: demoCandidate.theme === 'dark' ? 'dark' : 'light',
          };
        }
      }
    }

    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsedLegacy: unknown = JSON.parse(legacyRaw);
      if (isValidProfileDocument(parsedLegacy)) {
        const migrated: ProfileDocument = {
          ...parsedLegacy,
          profile: { ...parsedLegacy.profile, handle: DEMO_HANDLE },
        };
        try {
          writeDemoDocument(migrated);
        } catch {
          void 0;
        }
        return migrated;
      }
    }
  } catch {
    return createDemoDocument();
  }

  const initial = createDemoDocument();
  try {
    writeDemoDocument(initial);
  } catch {
    void 0;
  }
  return initial;
}

function isStorageQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      error.code === 22)
  );
}

function writeDemoDocument(doc: ProfileDocument): void {
  try {
    const raw = window.localStorage.getItem(PROFILES_STORAGE_KEY);
    const parsed: Record<string, unknown> = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    parsed[DEMO_HANDLE] = doc;
    window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(parsed));
  } catch (err) {
    if (isStorageQuotaError(err)) {
      throw new Error('Demo storage limit reached. Remove a photo or reset demo to continue.');
    }
    throw new Error('Unable to save demo changes in browser storage.');
  }
}

export async function getMyProfile(): Promise<ProfileDocument | null> {
  const response = await fetch('/api/profiles/me', { cache: 'no-store' });
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error('Unable to load your profile.');
  }
  const data = (await response.json()) as { profile: ApiProfilePayload | null };
  return data.profile ? mapApiProfileToDocument(data.profile) : null;
}

export async function getProfileByUsername(username: string): Promise<ProfileDocument | null> {
  const normalized = username.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  if (normalized === DEMO_HANDLE) {
    return readDemoDocument();
  }

  const response = await fetch(`/api/profiles/${encodeURIComponent(normalized)}`, {
    cache: 'no-store',
  });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error('Unable to load profile.');
  }
  const data = (await response.json()) as ApiProfilePayload;
  return mapApiProfileToDocument(data);
}

export async function checkHandleAvailability(
  username: string
): Promise<{ available: boolean; reason?: string }> {
  const normalized = username.trim().toLowerCase();
  if (!normalized || normalized === DEMO_HANDLE) {
    return { available: false, reason: 'This username is reserved.' };
  }
  const response = await fetch(
    `/api/profiles/check?username=${encodeURIComponent(normalized)}`,
    { cache: 'no-store' }
  );
  if (!response.ok) {
    return { available: false, reason: 'Unable to check username availability.' };
  }
  return (await response.json()) as { available: boolean; reason?: string };
}

export async function isHandleAvailable(username: string): Promise<boolean> {
  const result = await checkHandleAvailability(username);
  return result.available;
}

export interface CreateProfileSeed {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  tiles?: ProfileDocument['tiles'];
  theme?: ProfileTheme;
}

export async function createProfile(
  username: string,
  seed?: CreateProfileSeed
): Promise<ProfileDocument> {
  const normalized = username.trim().toLowerCase();
  const response = await fetch('/api/profiles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: normalized,
      displayName: seed?.displayName?.trim() || normalized,
      bio: seed?.bio?.trim() || '',
      avatarUrl: seed?.avatarUrl || null,
      tiles: seed?.tiles ?? [],
      theme: seed?.theme ?? 'light',
    }),
  });

  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errorData.error || 'Unable to create profile.');
  }

  const created = (await response.json()) as ApiProfilePayload;
  return mapApiProfileToDocument(created);
}

export async function saveProfile(documentData: ProfileDocument): Promise<ProfileDocument> {
  const normalized = documentData.profile.handle.trim().toLowerCase();
  const updated: ProfileDocument = {
    ...documentData,
    profile: {
      ...documentData.profile,
      handle: normalized,
      updatedAt: new Date().toISOString(),
    },
  };

  if (normalized === DEMO_HANDLE) {
    writeDemoDocument(updated);
    return updated;
  }

  const response = await fetch(`/api/profiles/${encodeURIComponent(normalized)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      displayName: updated.profile.displayName,
      bio: updated.profile.bio,
      avatarUrl: updated.profile.avatarUrl || null,
      tiles: updated.tiles,
      theme: updated.theme === 'dark' ? 'dark' : 'light',
    }),
  });

  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errorData.error || 'Unable to save changes.');
  }

  const saved = (await response.json()) as ApiProfilePayload;
  return mapApiProfileToDocument(saved);
}

export interface ShowcaseUpdateResponse {
  showcaseStatus: ShowcaseStatus;
  showcaseCategory: ShowcaseCategory | null;
  showcaseTagline: string | null;
}

export async function submitShowcase(
  username: string,
  input: { category: ShowcaseCategory; tagline?: string }
): Promise<ShowcaseUpdateResponse> {
  const response = await fetch(
    `/api/profiles/${encodeURIComponent(username.trim().toLowerCase())}/showcase`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }
  );
  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errorData.error || 'Unable to submit to Showcase.');
  }
  return (await response.json()) as ShowcaseUpdateResponse;
}

export async function withdrawShowcase(username: string): Promise<ShowcaseUpdateResponse> {
  const response = await fetch(
    `/api/profiles/${encodeURIComponent(username.trim().toLowerCase())}/showcase`,
    {
      method: 'DELETE',
    }
  );
  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errorData.error || 'Unable to withdraw Showcase submission.');
  }
  return (await response.json()) as ShowcaseUpdateResponse;
}

export async function resetDemoProfile(): Promise<ProfileDocument> {
  const fresh = createDemoDocument();
  writeDemoDocument(fresh);
  return fresh;
}

export function createPreviewUrl(file: File): string {
  return URL.createObjectURL(file);
}

export function revokePreviewUrl(url: string | null | undefined): void {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

export async function uploadImage(
  file: File,
  options?: { isDemo?: boolean; onProgress?: (progress: number) => void }
): Promise<{
  url: string;
  byteSize: number;
  mimeType: string;
  key?: string;
  isNew?: boolean;
}> {
  if (options?.isDemo) {
    options.onProgress?.(40);
    const compressed = await compressImageToWebP(file);
    options.onProgress?.(100);
    return {
      url: compressed.dataUrl,
      byteSize: compressed.byteSize,
      mimeType: compressed.mimeType,
      isNew: false,
    };
  }

  options?.onProgress?.(2);
  const hash = await hashFileSha256(file);

  if (hash) {
    try {
      const lookupResponse = await fetch(
        `/api/media/lookup?hash=${encodeURIComponent(hash)}`,
        { cache: 'no-store' }
      );
      if (lookupResponse.ok) {
        const lookupData = (await lookupResponse.json()) as {
          exists?: boolean;
          url?: string;
          key?: string;
        };
        if (lookupData.exists && lookupData.url) {
          options?.onProgress?.(100);
          return {
            url: lookupData.url,
            byteSize: file.size,
            mimeType: file.type || 'image/webp',
            key: lookupData.key,
            isNew: false,
          };
        }
      }
    } catch {
      void 0;
    }
  }

  options?.onProgress?.(5);
  const webpFile = await compressImageToWebPFile(file);
  options?.onProgress?.(15);
  let uploaded;
  try {
    uploaded = await uploadFiles('imageUploader', {
      files: [webpFile],
      onUploadProgress: ({ progress }) => {
        options?.onProgress?.(Math.max(15, Math.min(100, Math.round(progress))));
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('30-image limit')) {
      throw new Error(
        'You have reached the 30-image limit. Delete an unused image before uploading a new one.'
      );
    }
    throw new Error(message || 'Image upload failed.');
  }
  const first = uploaded[0];
  if (!first?.ufsUrl) {
    throw new Error('Image upload failed.');
  }

  let canonicalUrl = first.ufsUrl;
  let canonicalKey = first.key;
  let isNew = Boolean(first.key);
  if (hash && first.key) {
    try {
      const registerResponse = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hash,
          fileKey: first.key,
          url: first.ufsUrl,
        }),
      });
      if (registerResponse.ok) {
        const registered = (await registerResponse.json()) as { url?: string; key?: string };
        if (registered.url) {
          canonicalUrl = registered.url;
        }
        if (registered.key) {
          canonicalKey = registered.key;
          if (registered.key !== first.key) {
            isNew = false;
          }
        }
      }
    } catch {
      void 0;
    }
  }

  return {
    url: canonicalUrl,
    byteSize: webpFile.size,
    mimeType: webpFile.type,
    key: canonicalKey,
    isNew,
  };
}

import { compressImageToWebP } from '../lib/imageCompression';
import { createSeedProfile } from '../lib/seedData';
import { ProfileDocument } from '../types/kurotiles';

const PROFILES_STORAGE_KEY = 'kurotiles.profiles.v1';
const LEGACY_STORAGE_KEY = 'kurotiles.profile.v1';
export const DEMO_HANDLE = 'demo';

type ProfilesStore = Record<string, ProfileDocument>;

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

function readStore(): ProfilesStore {
  try {
    const raw = window.localStorage.getItem(PROFILES_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>;
        const store: ProfilesStore = {};
        for (const [key, value] of Object.entries(record)) {
          if (isValidProfileDocument(value)) {
            store[key.toLowerCase()] = value;
          }
        }
        if (!store[DEMO_HANDLE]) {
          store[DEMO_HANDLE] = createDemoDocument();
          writeStore(store);
        }
        return store;
      }
    }

    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsedLegacy: unknown = JSON.parse(legacyRaw);
      if (isValidProfileDocument(parsedLegacy)) {
        const migrated: ProfilesStore = {
          [DEMO_HANDLE]: {
            ...parsedLegacy,
            profile: { ...parsedLegacy.profile, handle: DEMO_HANDLE },
          },
        };
        writeStore(migrated);
        return migrated;
      }
    }
  } catch {
    return { [DEMO_HANDLE]: createDemoDocument() };
  }

  const initial: ProfilesStore = { [DEMO_HANDLE]: createDemoDocument() };
  writeStore(initial);
  return initial;
}

function writeStore(store: ProfilesStore): void {
  window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(store));
}

export async function getProfileByUsername(username: string): Promise<ProfileDocument | null> {
  const normalized = username.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  const store = readStore();
  if (normalized === DEMO_HANDLE) {
    return store[DEMO_HANDLE] || createDemoDocument();
  }
  return store[normalized] || null;
}

export async function isHandleAvailable(username: string): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  if (!normalized || normalized === DEMO_HANDLE) {
    return false;
  }
  const store = readStore();
  return !store[normalized];
}

export function getHandleByOwnerId(ownerId: string): string | undefined {
  if (!ownerId) {
    return undefined;
  }
  const store = readStore();
  for (const doc of Object.values(store)) {
    if (doc.profile.ownerId === ownerId && doc.profile.handle !== DEMO_HANDLE) {
      return doc.profile.handle;
    }
  }
  return undefined;
}

export interface CreateProfileSeed {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  tiles?: ProfileDocument['tiles'];
}

export async function createProfile(
  username: string,
  ownerId: string,
  seed?: CreateProfileSeed
): Promise<ProfileDocument> {
  const normalized = username.trim().toLowerCase();
  const store = readStore();
  const doc: ProfileDocument = {
    profile: {
      handle: normalized,
      displayName: seed?.displayName?.trim() || normalized,
      bio: seed?.bio?.trim() || '',
      avatarUrl: seed?.avatarUrl || '',
      ownerId,
      updatedAt: new Date().toISOString(),
    },
    tiles: seed?.tiles ? seed.tiles : [],
  };
  store[normalized] = doc;
  try {
    writeStore(store);
  } catch {
    throw new Error('Storage limit reached. Try clearing unused images.');
  }
  return doc;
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
  const store = readStore();
  store[normalized] = updated;
  try {
    writeStore(store);
  } catch {
    throw new Error('Storage limit reached. Try uploading a smaller image or removing unused photo tiles.');
  }
  return updated;
}

export async function resetDemoProfile(): Promise<ProfileDocument> {
  const fresh = createDemoDocument();
  const store = readStore();
  store[DEMO_HANDLE] = fresh;
  try {
    writeStore(store);
  } catch {
    return fresh;
  }
  return fresh;
}

export async function uploadImage(file: File): Promise<{ url: string; byteSize: number; mimeType: string }> {
  const compressed = await compressImageToWebP(file);
  return {
    url: compressed.dataUrl,
    byteSize: compressed.byteSize,
    mimeType: compressed.mimeType,
  };
}

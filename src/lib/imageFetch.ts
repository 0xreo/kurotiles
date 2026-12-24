import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { safeFetchBuffer } from './safeFetch';

const DEFAULT_MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const DEFAULT_IMAGE_TIMEOUT_MS = 2500;

export async function readLocalTemplateBuffer(imageUrl: string): Promise<Buffer | null> {
  if (!imageUrl.startsWith('/templates/')) {
    return null;
  }
  const templatesDir = path.resolve(process.cwd(), 'public', 'templates');
  const relativePath = imageUrl.slice('/templates/'.length);
  if (!relativePath || relativePath.includes('..') || relativePath.includes('\\')) {
    return null;
  }
  const resolved = path.resolve(templatesDir, relativePath);
  if (!resolved.startsWith(`${templatesDir}${path.sep}`)) {
    return null;
  }
  return readFile(resolved);
}

export async function fetchSafeImageBuffer(
  imageUrl: string | null | undefined,
  options?: { maxBytes?: number; timeoutMs?: number }
): Promise<Buffer | null> {
  if (!imageUrl) {
    return null;
  }

  try {
    const localBuffer = await readLocalTemplateBuffer(imageUrl);
    if (localBuffer) {
      return localBuffer;
    }

    return await safeFetchBuffer(imageUrl, {
      maxBytes: options?.maxBytes ?? DEFAULT_MAX_IMAGE_BYTES,
      timeoutMs: options?.timeoutMs ?? DEFAULT_IMAGE_TIMEOUT_MS,
      requireHttps: true,
    });
  } catch {
    return null;
  }
}

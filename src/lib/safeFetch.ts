import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const DEFAULT_MAX_REDIRECTS = 3;

function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) {
    return true;
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return true;
  }
  if (a === 169 && b === 254) {
    return true;
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return true;
  }
  if (a === 192 && b === 168) {
    return true;
  }
  if (a >= 224) {
    return true;
  }
  return false;
}

function isBlockedIPv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().split('%')[0];
  if (ip === '::1' || ip === '::') {
    return true;
  }
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice(7);
    if (isIP(mapped) === 4) {
      return isBlockedIPv4(mapped);
    }
    const hexParts = mapped.split(':');
    if (hexParts.length === 2) {
      const high = Number.parseInt(hexParts[0], 16);
      const low = Number.parseInt(hexParts[1], 16);
      if (!Number.isNaN(high) && !Number.isNaN(low)) {
        const ipv4 = `${(high >> 8) & 255}.${high & 255}.${(low >> 8) & 255}.${low & 255}`;
        return isBlockedIPv4(ipv4);
      }
    }
    return true;
  }
  const firstSegment = ip.split(':')[0] || '';
  const firstWord = Number.parseInt(firstSegment, 16);
  if (Number.isNaN(firstWord)) {
    return true;
  }
  if ((firstWord & 0xfe00) === 0xfc00) {
    return true;
  }
  if ((firstWord & 0xffc0) === 0xfe80) {
    return true;
  }
  if ((firstWord & 0xff00) === 0xff00) {
    return true;
  }
  return false;
}

function isBlockedIp(ip: string): boolean {
  const family = isIP(ip);
  if (family === 4) {
    return isBlockedIPv4(ip);
  }
  if (family === 6) {
    return isBlockedIPv6(ip);
  }
  return true;
}

export async function assertSafeTargetUrl(
  rawUrl: string,
  options?: { requireHttps?: boolean }
): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (options?.requireHttps) {
    if (parsed.protocol !== 'https:') {
      throw new Error('Invalid protocol');
    }
  } else if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Invalid protocol');
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!hostname || hostname.toLowerCase() === 'localhost') {
    throw new Error('Blocked hostname');
  }
  if (isIP(hostname) !== 0) {
    if (isBlockedIp(hostname)) {
      throw new Error('Blocked IP');
    }
    return parsed;
  }

  const records = await lookup(hostname, { all: true });
  if (records.length === 0) {
    throw new Error('Unresolvable hostname');
  }
  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new Error('Blocked IP');
    }
  }
  return parsed;
}

export interface SafeRedirectFetchOptions {
  signal?: AbortSignal;
  requireHttps?: boolean;
  maxRedirects?: number;
  headers?: Record<string, string>;
}

export async function fetchWithSafeRedirects(
  rawUrl: string,
  options: SafeRedirectFetchOptions = {}
): Promise<{ response: Response; finalUrl: URL }> {
  const maxRedirects = options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  let currentUrl = await assertSafeTargetUrl(rawUrl, {
    requireHttps: options.requireHttps,
  });

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const response = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: options.signal,
      headers: options.headers,
    });

    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel().catch(() => undefined);
      const location = response.headers.get('location');
      if (!location || hop === maxRedirects) {
        throw new Error('Too many redirects.');
      }
      const nextResolved = new URL(location, currentUrl);
      currentUrl = await assertSafeTargetUrl(nextResolved.toString(), {
        requireHttps: options.requireHttps,
      });
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new Error('Too many redirects.');
}

export interface SafeFetchBufferOptions {
  maxBytes: number;
  timeoutMs: number;
  requireHttps?: boolean;
  userAgent?: string;
}

export async function safeFetchBuffer(
  url: string,
  options: SafeFetchBufferOptions
): Promise<Buffer> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs);

  try {
    const { response } = await fetchWithSafeRedirects(url, {
      signal: controller.signal,
      requireHttps: options.requireHttps,
      maxRedirects: DEFAULT_MAX_REDIRECTS,
      headers: options.userAgent ? { 'User-Agent': options.userAgent } : undefined,
    });

    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw new Error(`Upstream status ${response.status}`);
    }

    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader) {
      const expectedBytes = Number(contentLengthHeader);
      if (Number.isFinite(expectedBytes) && expectedBytes > options.maxBytes) {
        await response.body?.cancel().catch(() => undefined);
        controller.abort();
        throw new Error('Response exceeds maxBytes');
      }
    }

    if (!response.body) {
      return Buffer.alloc(0);
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done || !value) {
        break;
      }
      totalBytes += value.byteLength;
      if (totalBytes > options.maxBytes) {
        controller.abort();
        await reader.cancel().catch(() => undefined);
        throw new Error('Response exceeds maxBytes');
      }
      chunks.push(value);
    }

    return Buffer.concat(chunks, totalBytes);
  } finally {
    clearTimeout(timeout);
  }
}

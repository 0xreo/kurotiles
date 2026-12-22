import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { z } from 'zod';
import { auth } from '@/lib/auth';

const MAX_BYTES = 512 * 1024;
const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 3000;

const WALLED_GARDEN_HOSTS = ['x.com', 'twitter.com', 'instagram.com', 'tiktok.com', 'linkedin.com'];

const GITHUB_RESERVED_SEGMENTS = new Set([
  'features',
  'explore',
  'topics',
  'trending',
  'collections',
  'events',
  'sponsors',
  'orgs',
  'settings',
  'login',
  'signup',
  'join',
  'pricing',
  'about',
  'marketplace',
  'search',
  'notifications',
  'new',
  'issues',
  'pulls',
]);

const metadataInputSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(2048)
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    }, 'URL must start with http:// or https://'),
});

interface MetadataPayload {
  title: string | null;
  description: string | null;
  image: string | null;
  favicon: string | null;
}

function matchesDomain(hostname: string, domain: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === domain || lower.endsWith(`.${domain}`);
}

function isWalledGarden(hostname: string): boolean {
  return WALLED_GARDEN_HOSTS.some((domain) => matchesDomain(hostname, domain));
}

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

async function assertSafeTargetUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Invalid protocol');
  }
  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!hostname || hostname === 'localhost') {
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

async function readHeadLimited(response: Response): Promise<string> {
  if (!response.body) {
    return '';
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let html = '';
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done || !value) {
      break;
    }
    const remaining = MAX_BYTES - total;
    if (remaining <= 0) {
      await reader.cancel();
      break;
    }
    const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value;
    html += decoder.decode(slice, { stream: true });
    total += slice.byteLength;

    const headEndIndex = html.search(/<\/head>/i);
    if (headEndIndex !== -1) {
      html = html.slice(0, headEndIndex + 7);
      await reader.cancel();
      break;
    }

    if (total >= MAX_BYTES) {
      await reader.cancel();
      break;
    }
  }

  html += decoder.decode();
  return html;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .trim();
}

function getAttr(tag: string, attrName: string): string | null {
  const pattern = new RegExp(`${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = tag.match(pattern);
  const raw = match?.[1] ?? match?.[2] ?? match?.[3];
  return raw ? decodeHtmlEntities(raw) : null;
}

function extractMetaContent(html: string, keys: string[]): string | null {
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const wanted = new Set(keys.map((key) => key.toLowerCase()));
  for (const tag of metaTags) {
    const property = getAttr(tag, 'property')?.toLowerCase();
    const name = getAttr(tag, 'name')?.toLowerCase();
    if ((property && wanted.has(property)) || (name && wanted.has(name))) {
      const content = getAttr(tag, 'content');
      if (content) {
        return content;
      }
    }
  }
  return null;
}

function extractTitleTag(html: string): string | null {
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!match?.[1]) {
    return null;
  }
  const cleaned = decodeHtmlEntities(match[1].replace(/\s+/g, ' '));
  return cleaned || null;
}

function extractFaviconHref(html: string): string | null {
  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const rel = getAttr(tag, 'rel')?.toLowerCase() ?? '';
    const tokens = rel.split(/\s+/);
    if (tokens.includes('icon') || rel === 'shortcut icon' || rel === 'apple-touch-icon') {
      const href = getAttr(tag, 'href');
      if (href) {
        return href;
      }
    }
  }
  return null;
}

function sanitizeAbsoluteHttpUrl(raw: string | null | undefined, baseUrl: URL): string | null {
  if (!raw) {
    return null;
  }
  try {
    const resolved = new URL(raw, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

async function fetchGitHubMetadata(
  parsedUrl: URL,
  signal: AbortSignal
): Promise<MetadataPayload | null> {
  const segments = parsedUrl.pathname.split('/').filter(Boolean);
  if (segments.length === 0 || GITHUB_RESERVED_SEGMENTS.has(segments[0].toLowerCase())) {
    return null;
  }

  const githubHeaders = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Kurotiles',
  };

  if (segments.length === 1) {
    const username = segments[0];
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}`,
      { headers: githubHeaders, signal }
    );
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as {
      name?: string | null;
      login?: string;
      bio?: string | null;
      public_repos?: number;
      followers?: number;
      avatar_url?: string | null;
    };
    const stats =
      typeof data.public_repos === 'number' && typeof data.followers === 'number'
        ? `${data.public_repos} repos · ${data.followers} followers`
        : null;
    return {
      title: (data.name || data.login || username).slice(0, 160),
      description: (data.bio?.trim() || stats)?.slice(0, 240) ?? null,
      image: sanitizeAbsoluteHttpUrl(data.avatar_url, parsedUrl),
      favicon: 'https://github.githubassets.com/favicons/favicon.svg',
    };
  }

  if (segments.length >= 2) {
    const owner = segments[0];
    const repo = segments[1];
    const response = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      { headers: githubHeaders, signal }
    );
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as {
      full_name?: string;
      description?: string | null;
      stargazers_count?: number;
      owner?: { avatar_url?: string | null };
    };
    const stars =
      typeof data.stargazers_count === 'number'
        ? `★ ${data.stargazers_count.toLocaleString('en-US')}`
        : null;
    const descParts = [data.description?.trim(), stars].filter(Boolean);
    return {
      title: (data.full_name || `${owner}/${repo}`).slice(0, 160),
      description: descParts.length > 0 ? descParts.join(' · ').slice(0, 240) : null,
      image: `https://opengraph.githubassets.com/1/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      favicon: 'https://github.githubassets.com/favicons/favicon.svg',
    };
  }

  return null;
}

async function fetchOEmbedMetadata(
  endpoint: string,
  targetUrl: URL,
  providerLabel: string,
  favicon: string,
  signal: AbortSignal
): Promise<MetadataPayload | null> {
  const response = await fetch(`${endpoint}?format=json&url=${encodeURIComponent(targetUrl.toString())}`, {
    signal,
    headers: { 'User-Agent': 'Kurotiles' },
  });
  if (!response.ok) {
    return null;
  }
  const data = (await response.json()) as {
    title?: string;
    author_name?: string;
    thumbnail_url?: string;
  };
  if (!data.title && !data.thumbnail_url) {
    return null;
  }
  return {
    title: data.title ? data.title.slice(0, 160) : null,
    description: data.author_name ? `${providerLabel} · ${data.author_name}`.slice(0, 240) : providerLabel,
    image: sanitizeAbsoluteHttpUrl(data.thumbnail_url, targetUrl),
    favicon,
  };
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = metadataInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid URL.' },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    let currentUrl = await assertSafeTargetUrl(parsed.data.url);

    if (isWalledGarden(currentUrl.hostname)) {
      return NextResponse.json({
        title: null,
        description: null,
        image: null,
        favicon: null,
      });
    }

    if (matchesDomain(currentUrl.hostname, 'github.com')) {
      const gh = await fetchGitHubMetadata(currentUrl, controller.signal).catch(() => null);
      if (gh) {
        return NextResponse.json(gh);
      }
    } else if (
      matchesDomain(currentUrl.hostname, 'youtube.com') ||
      matchesDomain(currentUrl.hostname, 'youtu.be')
    ) {
      const yt = await fetchOEmbedMetadata(
        'https://www.youtube.com/oembed',
        currentUrl,
        'YouTube',
        'https://www.youtube.com/favicon.ico',
        controller.signal
      ).catch(() => null);
      if (yt) {
        return NextResponse.json(yt);
      }
    } else if (matchesDomain(currentUrl.hostname, 'open.spotify.com')) {
      const sp = await fetchOEmbedMetadata(
        'https://open.spotify.com/oembed',
        currentUrl,
        'Spotify',
        'https://open.spotify.com/favicon.ico',
        controller.signal
      ).catch(() => null);
      if (sp) {
        return NextResponse.json(sp);
      }
    }

    let response: Response | null = null;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; KurotilesBot/1.0; +https://kurotiles.app)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location || hop === MAX_REDIRECTS) {
          return NextResponse.json({ error: 'Too many redirects.' }, { status: 400 });
        }
        const nextResolved = new URL(location, currentUrl);
        currentUrl = await assertSafeTargetUrl(nextResolved.toString());
        continue;
      }
      break;
    }

    if (!response || !response.ok) {
      return NextResponse.json({ error: 'Unable to fetch target URL.' }, { status: 502 });
    }

    const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
    if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      return NextResponse.json({
        title: null,
        description: null,
        image: null,
        favicon: null,
      });
    }

    const html = await readHeadLimited(response);
    const title = extractMetaContent(html, ['og:title', 'twitter:title']) ?? extractTitleTag(html);
    const description = extractMetaContent(html, ['og:description', 'description', 'twitter:description']);
    const rawImage = extractMetaContent(html, ['og:image', 'twitter:image']);
    const rawFavicon = extractFaviconHref(html);

    return NextResponse.json({
      title: title ? title.slice(0, 160) : null,
      description: description ? description.slice(0, 240) : null,
      image: sanitizeAbsoluteHttpUrl(rawImage, currentUrl),
      favicon: sanitizeAbsoluteHttpUrl(rawFavicon, currentUrl),
    });
  } catch (err) {
    const message = err instanceof Error && err.message.startsWith('Blocked')
      ? 'URL target is not allowed.'
      : 'Unable to fetch link metadata.';
    const status = message === 'URL target is not allowed.' ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  } finally {
    clearTimeout(timeout);
  }
}

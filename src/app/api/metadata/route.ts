import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { assertSafeTargetUrl, fetchWithSafeRedirects } from '@/lib/safeFetch';

const MAX_BYTES = 512 * 1024;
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

    const { response, finalUrl } = await fetchWithSafeRedirects(currentUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; KurotilesBot/1.0; +https://kurotiles.app)',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      },
    });
    currentUrl = finalUrl;

    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return NextResponse.json({ error: 'Unable to fetch target URL.' }, { status: 502 });
    }

    const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
    if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      await response.body?.cancel().catch(() => undefined);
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
    if (err instanceof Error && err.message === 'Too many redirects.') {
      return NextResponse.json({ error: 'Too many redirects.' }, { status: 400 });
    }
    const message = err instanceof Error && err.message.startsWith('Blocked')
      ? 'URL target is not allowed.'
      : 'Unable to fetch link metadata.';
    const status = message === 'URL target is not allowed.' ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  } finally {
    clearTimeout(timeout);
  }
}

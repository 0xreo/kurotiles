const ALLOWED_PROTOCOLS = new Set(['https:', 'http:', 'mailto:']);

const HANDLE_PATTERN = /^[a-z0-9_-]{3,24}$/;

export const RESERVED_HANDLES = new Set([
  'admin',
  'api',
  'app',
  'auth',
  'blog',
  'claim',
  'dashboard',
  'demo',
  'docs',
  'explore',
  'help',
  'home',
  'kurotiles',
  'login',
  'logout',
  'onboarding',
  'pricing',
  'privacy',
  'profile',
  'root',
  'settings',
  'share',
  'showcase',
  'signin',
  'signup',
  'static',
  'status',
  'support',
  'template',
  'templates',
  'terms',
  'www',
]);

export function sanitizeUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return null;
  }

  const candidate =
    trimmed.includes('://') || trimmed.toLowerCase().startsWith('mailto:')
      ? trimmed
      : trimmed.includes('@') && !trimmed.includes('/')
        ? `mailto:${trimmed}`
        : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    if (parsed.protocol === 'mailto:') {
      const address = parsed.pathname.trim();
      return address.includes('@') ? `mailto:${address}` : null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isValidSafeUrl(rawInput: string): boolean {
  return sanitizeUrl(rawInput) !== null;
}

export function normalizeHandle(rawHandle: string): string {
  return rawHandle
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\s+/g, '')
    .slice(0, 24);
}

export function validateHandle(rawHandle: string): { valid: boolean; reason?: string } {
  const normalized = normalizeHandle(rawHandle);
  if (!normalized) {
    return { valid: false, reason: 'Enter a username to check availability.' };
  }
  if (normalized.length < 3) {
    return { valid: false, reason: 'Use at least 3 characters.' };
  }
  if (!HANDLE_PATTERN.test(normalized)) {
    return { valid: false, reason: 'Use lowercase letters, numbers, hyphens, or underscores only.' };
  }
  if (RESERVED_HANDLES.has(normalized)) {
    return { valid: false, reason: 'This handle is reserved.' };
  }
  return { valid: true };
}

export function isValidEmail(rawEmail: string): boolean {
  const trimmed = rawEmail.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

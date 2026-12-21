import { AuthProvider, AuthUser } from '../types/kurotiles';

const AUTH_STORAGE_KEY = 'kurotiles.auth.v1';

function isValidAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<AuthUser>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.email === 'string' &&
    typeof candidate.name === 'string' &&
    (candidate.provider === 'google' || candidate.provider === 'github' || candidate.provider === 'email')
  );
}

function buildMockEmail(provider: AuthProvider, email?: string): string {
  const trimmed = email?.trim().toLowerCase();
  if (trimmed) {
    return trimmed;
  }
  if (provider === 'github') {
    return 'creator@github.kurotiles.app';
  }
  return 'creator@gmail.kurotiles.app';
}

function deriveName(email: string, provider: AuthProvider): string {
  if (provider === 'google') {
    return 'Kurotiles Creator';
  }
  if (provider === 'github') {
    return 'GitHub Builder';
  }
  const local = email.split('@')[0] || 'Creator';
  return local.charAt(0).toUpperCase() + local.slice(1);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return isValidAuthUser(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function signIn(provider: AuthProvider, email?: string): Promise<AuthUser> {
  const existing = await getCurrentUser();
  const resolvedEmail = buildMockEmail(provider, email);
  const stableId =
    existing && existing.email === resolvedEmail
      ? existing.id
      : `user-${resolvedEmail.replace(/[^a-z0-9]/g, '').slice(0, 16) || 'demo'}`;

  const user: AuthUser = {
    id: stableId,
    email: resolvedEmail,
    name: deriveName(resolvedEmail, provider),
    provider,
    handle: existing && existing.email === resolvedEmail ? existing.handle : undefined,
    createdAt: existing?.createdAt || new Date().toISOString(),
  };

  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  return user;
}

export async function updateCurrentUserHandle(handle: string): Promise<AuthUser | null> {
  const current = await getCurrentUser();
  if (!current) {
    return null;
  }
  const updated: AuthUser = { ...current, handle: handle.toLowerCase() };
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function signOut(): Promise<void> {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    return;
  }
}

export type AppRoute =
  | { page: 'landing' }
  | { page: 'login'; prefillHandle: string }
  | { page: 'onboarding'; prefillHandle: string }
  | { page: 'claim'; prefillHandle: string }
  | { page: 'profile'; username: string };

const PENDING_HANDLE_STORAGE_KEY = 'kurotiles.pendingHandle.v1';

export function savePendingHandle(handle: string): void {
  try {
    const cleaned = handle.trim().toLowerCase();
    if (cleaned) {
      window.sessionStorage.setItem(PENDING_HANDLE_STORAGE_KEY, cleaned);
    } else {
      window.sessionStorage.removeItem(PENDING_HANDLE_STORAGE_KEY);
    }
  } catch {
    return;
  }
}

export function readPendingHandle(): string {
  try {
    return (window.sessionStorage.getItem(PENDING_HANDLE_STORAGE_KEY) || '').trim().toLowerCase();
  } catch {
    return '';
  }
}

export function clearPendingHandle(): void {
  try {
    window.sessionStorage.removeItem(PENDING_HANDLE_STORAGE_KEY);
  } catch {
    return;
  }
}

export function parseRoute(pathname: string, search: string = ''): AppRoute {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const prefillHandle = (params.get('handle') || '').trim().toLowerCase();

  if (cleanPath === '/') {
    return { page: 'landing' };
  }
  if (cleanPath === '/login' || cleanPath === '/signup') {
    return { page: 'login', prefillHandle };
  }
  if (cleanPath === '/onboarding') {
    return { page: 'onboarding', prefillHandle };
  }
  if (cleanPath === '/claim') {
    return { page: 'claim', prefillHandle };
  }
  const segment = cleanPath.slice(1).split('/')[0].toLowerCase();
  if (!segment) {
    return { page: 'landing' };
  }
  return { page: 'profile', username: segment };
}

export function navigateTo(path: string, replace: boolean = false): void {
  if (replace) {
    window.history.replaceState({}, '', path);
  } else {
    window.history.pushState({}, '', path);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}

import { User } from '../types';

const TOKEN_KEY = 'okulgo_token';
const LEGACY_TOKEN_KEY = 'zekaplan_token';
const USER_CACHE_KEY = 'okulgo_user_cache';
const REMEMBER_FLAG_KEY = 'okulgo_remember_device';
const REMEMBERED_EMAIL_KEY = 'okulgo_remembered_email';

export function getAuthToken(): string | null {
  try {
    return (
      localStorage.getItem(TOKEN_KEY) ||
      localStorage.getItem(LEGACY_TOKEN_KEY) ||
      sessionStorage.getItem(TOKEN_KEY)
    );
  } catch {
    return null;
  }
}

export function isDeviceRemembered(): boolean {
  try {
    return localStorage.getItem(REMEMBER_FLAG_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function getRememberedEmail(): string {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function getCachedUser(): User | null {
  try {
    // Purge deprecated offline users table if present
    localStorage.removeItem('okulgo_offline_users_v1');

    const token = localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
    if (!token) return null;

    if (token.startsWith('offline_token_')) {
      clearAuthSession();
      return null;
    }

    const raw = localStorage.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.id === 'string' && typeof parsed.email === 'string') {
      if (
        parsed.id.startsWith('user_off_') ||
        parsed.id === 'user_guest' ||
        parsed.id === 'user_fallback' ||
        parsed.email === 'misafir@okulgo.com'
      ) {
        clearAuthSession();
        return null;
      }
      return parsed as User;
    }
    return null;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: User, rememberMe = true): void {
  try {
    localStorage.setItem(REMEMBERED_EMAIL_KEY, user.email || '');
    localStorage.removeItem(LEGACY_TOKEN_KEY);

    if (rememberMe) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
      localStorage.setItem(REMEMBER_FLAG_KEY, 'true');
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(REMEMBER_FLAG_KEY, 'false');
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // ignore storage errors in restricted environments
  }
}

export function refreshStoredAuth(token: string | undefined, user: User): void {
  try {
    const useLocal = Boolean(localStorage.getItem(TOKEN_KEY) || isDeviceRemembered());
    if (useLocal) {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
      localStorage.setItem(REMEMBERED_EMAIL_KEY, user.email || '');
    } else if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(USER_CACHE_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

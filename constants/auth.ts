export type AuthUser = {
  email: string;
};

const KEY = 'vigihome_auth_user';

export function getAuthUser(): AuthUser | null {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuthUser(user: AuthUser) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

export function clearAuthUser() {
  try {
    globalThis.localStorage?.removeItem(KEY);
  } catch {
    // ignore
  }
}


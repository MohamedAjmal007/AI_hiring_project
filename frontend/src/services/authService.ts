import type { AuthSession, LoginPayload, RegisterPayload } from '../types';
import { apiRequest, SESSION_STORAGE_KEY } from './client';

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AuthSession;
    if (!session?.token || !session?.user?.id) return null;
    return session;
  } catch {
    return null;
  }
}

function saveSession(session: AuthSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export const authService = {
  async getCurrentSession(): Promise<AuthSession | null> {
    const stored = getStoredSession();
    if (!stored) return null;
    try {
      const refreshed = await apiRequest<AuthSession>('/auth/me');
      saveSession(refreshed);
      return refreshed;
    } catch {
      saveSession(null);
      return null;
    }
  },

  async login(payload: LoginPayload): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    saveSession(session);
    return session;
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    saveSession(session);
    return session;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<void>('/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session even if token already expired
    } finally {
      saveSession(null);
    }
  },
};

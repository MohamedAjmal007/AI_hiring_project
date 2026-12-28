import type { ApiError, AuthSession } from '../types';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8000/api/v1';

export const SESSION_STORAGE_KEY = 'hiresense_ai_session_v1';

export function getStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AuthSession;
    return session?.token ?? null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const networkError: ApiError = {
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the HireSense AI server. Ensure the backend is running.',
      status: 0,
    };
    throw networkError;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const err: ApiError = {
      code: data?.code || 'API_ERROR',
      message: data?.message || data?.detail?.message || `Request failed (${response.status})`,
      status: response.status,
    };
    throw err;
  }

  return data as T;
}

export function resetDemoDatabase(): void {
  // With the live backend, clearing session cleanly resets local client state.
  // Re-seeding is done on the server via `python -m app.seed`.
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access issues
  }
}

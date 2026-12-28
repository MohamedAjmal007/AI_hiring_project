/**
 * Wake-and-login helper for hosting providers that put idle backends to sleep.
 *
 * Security notes:
 * - Reads the backend base URL solely from `VITE_API_BASE_URL`.
 * - Never saves, persists, or logs the user's password.
 * - Never retries on 4xx client/credential errors; surfaces them immediately.
 */

import type { ApiError, AuthSession, LoginPayload } from '../types';
import { SESSION_STORAGE_KEY } from './client';

export const WAKE_WAITING_MESSAGE =
  'Starting the server, please wait. This can take a minute.';

export const WAKE_TIMEOUT_MS = 90_000;
export const WAKE_RETRY_INTERVAL_MS = 3_500; // within 3 to 5 seconds
const HEALTH_REQUEST_TIMEOUT_MS = 8_000;

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'
).replace(/\/$/, '');

function getHealthUrl(): string {
  try {
    const parsed = new URL(API_BASE_URL, window.location.origin);
    return `${parsed.origin}/health`;
  } catch {
    return `${API_BASE_URL.replace(/\/api\/v1$/, '')}/health`;
  }
}

export interface WakeOptions {
  onWaitingChange?: (waiting: boolean) => void;
  signal?: AbortSignal;
  timeoutMs?: number;
  retryIntervalMs?: number;
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function checkHealthOnce(signal?: AbortSignal): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), HEALTH_REQUEST_TIMEOUT_MS);

  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort, { once: true });

  try {
    const res = await fetch(getHealthUrl(), {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

let silentPingInFlight = false;

/**
 * Fires a silent background GET /health call when the app or login page opens
 * so sleeping hosts start booting immediately. Never throws or logs errors.
 */
export function pingHealthSilent(): void {
  if (silentPingInFlight) return;
  silentPingInFlight = true;
  void checkHealthOnce().finally(() => {
    silentPingInFlight = false;
  });
}

/**
 * Checks GET /health immediately. If the server is not ready yet, invokes
 * `onWaitingChange(true)` and retries every 3.5s for up to 90s.
 */
export async function waitForServerReady(options: WakeOptions = {}): Promise<void> {
  const {
    onWaitingChange,
    signal,
    timeoutMs = WAKE_TIMEOUT_MS,
    retryIntervalMs = WAKE_RETRY_INTERVAL_MS,
  } = options;

  const deadline = Date.now() + timeoutMs;

  const firstOk = await checkHealthOnce(signal);
  if (firstOk) {
    onWaitingChange?.(false);
    return;
  }

  onWaitingChange?.(true);

  while (Date.now() < deadline) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const remaining = deadline - Date.now();
    await sleep(Math.min(retryIntervalMs, Math.max(0, remaining)), signal);

    if (Date.now() >= deadline) break;

    const ok = await checkHealthOnce(signal);
    if (ok) {
      onWaitingChange?.(false);
      return;
    }
  }

  onWaitingChange?.(false);
  const timeoutError: ApiError = {
    code: 'SERVER_WAKE_TIMEOUT',
    message:
      'The server took too long to respond after 90 seconds. Please click "Try again".',
    status: 503,
  };
  throw timeoutError;
}

/**
 * Ensures the backend is awake via GET /health, then submits POST /auth/login
 * automatically without requiring another click.
 *
 * - Never retries on 4xx responses (wrong password, validation, etc.).
 * - Never saves or logs the password.
 */
export async function loginWithWake(
  payload: LoginPayload,
  options: WakeOptions = {},
): Promise<AuthSession> {
  const { onWaitingChange, signal, timeoutMs = WAKE_TIMEOUT_MS, retryIntervalMs = WAKE_RETRY_INTERVAL_MS } = options;
  const deadline = Date.now() + timeoutMs;

  try {
    await waitForServerReady({ onWaitingChange, signal, timeoutMs, retryIntervalMs });

    while (true) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      let response: Response;
      try {
        response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: payload.email.trim(),
            password: payload.password,
          }),
          signal,
        });
      } catch (err) {
        if (isAbortError(err)) throw err;
        // Network failure during login — keep waking within remaining 90s budget
        const remaining = deadline - Date.now();
        if (remaining <= 0) {
          const timeoutError: ApiError = {
            code: 'SERVER_WAKE_TIMEOUT',
            message:
              'The server is still starting up. Please click "Try again".',
            status: 503,
          };
          throw timeoutError;
        }
        onWaitingChange?.(true);
        await sleep(Math.min(retryIntervalMs, remaining), signal);
        await waitForServerReady({
          onWaitingChange,
          signal,
          timeoutMs: Math.max(1_000, deadline - Date.now()),
          retryIntervalMs,
        });
        continue;
      }

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await response.json() : null;

      if (response.ok) {
        const session = data as AuthSession;
        // Save ONLY token/user session metadata — never the password
        try {
          localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
        } catch {
          // Ignore storage errors
        }
        onWaitingChange?.(false);
        return session;
      }

      // CRITICAL: Never retry on 4xx client/credential errors — surface immediately
      if (response.status >= 400 && response.status < 500) {
        onWaitingChange?.(false);
        const clientError: ApiError = {
          code: data?.code || 'INVALID_CREDENTIALS',
          message:
            data?.message || data?.detail?.message || 'Invalid email or password.',
          status: response.status,
        };
        throw clientError;
      }

      // Transient 5xx (e.g. cold-start 502/503/504 or DB waking) — retry within 90s budget
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        onWaitingChange?.(false);
        const serverError: ApiError = {
          code: data?.code || 'SERVER_WAKE_TIMEOUT',
          message:
            data?.message ||
            'The server is not ready yet. Please click "Try again".',
          status: response.status,
        };
        throw serverError;
      }

      onWaitingChange?.(true);
      await sleep(Math.min(retryIntervalMs, remaining), signal);
    }
  } finally {
    onWaitingChange?.(false);
  }
}

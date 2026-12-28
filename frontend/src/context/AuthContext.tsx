import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authService, getStoredSession, loginWithWake, resetDemoDatabase, type WakeOptions } from '../services';
import type { AuthSession, LoginPayload, RegisterPayload, User } from '../types';

interface AuthContextValue {
  session: AuthSession | null;
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload, wakeOptions?: WakeOptions) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: (partial: Partial<User>) => void;
  resetDemo: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    authService
      .getCurrentSession()
      .then((current) => {
        if (active) {
          setSession(current);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setSession(null);
          setIsLoading(false);
        }
      });

    // Keep open browser tabs in sync when another tab switches accounts or logs out
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'hiresense_ai_session_v1' || event.key === null) {
        setSession(getStoredSession());
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      active = false;
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload, wakeOptions?: WakeOptions): Promise<User> => {
    const nextSession = await loginWithWake(payload, wakeOptions);
    setSession(nextSession);
    return nextSession.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    const nextSession = await authService.register(payload);
    setSession(nextSession);
    return nextSession.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await authService.logout();
    setSession(null);
  }, []);

  const refreshUser = useCallback((partial: Partial<User>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const updated: AuthSession = { ...prev, user: { ...prev.user, ...partial } };
      try {
        localStorage.setItem('hiresense_ai_session_v1', JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  const resetDemo = useCallback(async () => {
    resetDemoDatabase();
    await authService.logout();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isLoading,
        isAuthenticated: Boolean(session?.user),
        login,
        register,
        logout,
        refreshUser,
        resetDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredAuth, setStoredAuth, setUnauthorizedListener } from '../api/client';
import type { User } from '../types/warehouse';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (username: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => getStoredAuth()?.user ?? null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredAuth()?.access));
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const handleForcedLogout = useCallback(() => {
    setStoredAuth(null);
    setUser(null);
    setSessionNotice('Your session expired or was revoked. Please sign in again.');
  }, []);

  useEffect(() => {
    setUnauthorizedListener(handleForcedLogout);
    return () => setUnauthorizedListener(null);
  }, [handleForcedLogout]);

  useEffect(() => {
    const stored = getStoredAuth();
    if (!stored?.access) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    api
      .getMe()
      .then((freshUser) => {
        if (cancelled) return;
        const current = getStoredAuth();
        if (current) {
          setStoredAuth({ ...current, user: freshUser });
        }
        setUser(freshUser);
      })
      .catch(() => {
        if (cancelled) return;
        setStoredAuth(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const auth = await api.login(username.trim(), password);
    setSessionNotice(null);
    setUser(auth.user);
    return auth.user;
  }, []);

  const logout = useCallback(() => {
    setStoredAuth(null);
    setUser(null);
    setSessionNotice(null);
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        sessionNotice,
        clearSessionNotice,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}

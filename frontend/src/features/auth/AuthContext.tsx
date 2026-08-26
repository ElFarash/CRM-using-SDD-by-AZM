import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import i18n from '../../app/i18n';
import * as authApi from './api';
import type { UserOut } from './api';

interface AuthState {
  token: string | null;
  user: UserOut | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  setPreferredLanguage: (language: 'en' | 'ar') => Promise<void>;
  hasPermission: (code: string) => boolean;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

const TOKEN_STORAGE_KEY = 'access_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<UserOut | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    authApi
      .me(token)
      .then((u) => {
        setUser(u);
        i18n.changeLanguage(u.preferred_language);
      })
      .catch(() => {
        setToken(null);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      })
      .finally(() => setIsLoading(false));
  }, [token]);

  const signIn = async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    i18n.changeLanguage(res.user.preferred_language);
  };

  const signOut = async () => {
    if (token) {
      await authApi.logout(token).catch(() => undefined);
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  const setPreferredLanguage = async (language: 'en' | 'ar') => {
    i18n.changeLanguage(language);
    if (token) {
      const updated = await authApi.updateLanguage(token, language);
      setUser(updated);
    }
  };

  const hasPermission = (code: string): boolean => !!user?.permissions.includes(code);

  const value = useMemo(
    () => ({ token, user, isLoading, signIn, signOut, setPreferredLanguage, hasPermission }),
    [token, user, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

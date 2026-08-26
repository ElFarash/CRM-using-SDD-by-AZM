import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as portalApi from './api';
import type { PortalCustomer } from './api';

interface PortalAuthState {
  token: string | null;
  customer: PortalCustomer | null;
  isLoading: boolean;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const PortalAuthContext = createContext<PortalAuthState | undefined>(undefined);

const TOKEN_STORAGE_KEY = 'portal_access_token';

export function PortalAuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [customer, setCustomer] = useState<PortalCustomer | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    portalApi
      .me(token)
      .then((c) => setCustomer(c))
      .catch(() => {
        setToken(null);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      })
      .finally(() => setIsLoading(false));
  }, [token]);

  const signUp = async (email: string, password: string, name: string) => {
    const res = await portalApi.signup(email, password, name);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setToken(res.access_token);
    setCustomer(res.customer);
  };

  const signIn = async (email: string, password: string) => {
    const res = await portalApi.login(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setToken(res.access_token);
    setCustomer(res.customer);
  };

  const signOut = async () => {
    if (token) {
      await portalApi.logout(token).catch(() => undefined);
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setCustomer(null);
  };

  const value = useMemo(
    () => ({ token, customer, isLoading, signUp, signIn, signOut }),
    [token, customer, isLoading],
  );

  return <PortalAuthContext.Provider value={value}>{children}</PortalAuthContext.Provider>;
}

export function usePortalAuth(): PortalAuthState {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) throw new Error('usePortalAuth must be used within PortalAuthProvider');
  return ctx;
}

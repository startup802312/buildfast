import React, { createContext, useContext, useEffect, useState } from 'react';
import { DeliveryAgent, HardwareShop } from '../types';
import { api } from '../services/api';
import {
  AdminSession,
  AgentSession,
  AuthRole,
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
  ShopSession,
} from '../services/authStorage';

interface AuthContextValue {
  authReady: boolean;
  adminSession: AdminSession | null;
  shopSession: ShopSession | null;
  agentSession: AgentSession | null;
  loginAdmin: (email: string, passcode: string) => Promise<AdminSession>;
  logoutAdmin: () => void;
  loginShop: (identifier: string, pin: string) => Promise<{ token: string; shop: HardwareShop }>;
  setShopAuthSession: (token: string, shop: HardwareShop) => ShopSession;
  logoutShop: () => void;
  loginAgent: (identifier: string, pin: string) => Promise<{ token: string; agent: DeliveryAgent }>;
  logoutAgent: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function validateSessionToken(token: string, expectedRole: AuthRole): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { user?: { role?: AuthRole } };
    return data.user?.role === expectedRole;
  } catch {
    return false;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() => getStoredSession('admin'));
  const [shopSession, setShopSession] = useState<ShopSession | null>(() => getStoredSession('shop'));
  const [agentSession, setAgentSession] = useState<AgentSession | null>(() => getStoredSession('agent'));
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    const verifyAll = async () => {
      const checks: Promise<void>[] = [];

      const storedAdmin = getStoredSession('admin');
      if (storedAdmin) {
        checks.push(
          validateSessionToken(storedAdmin.token, 'admin').then((valid) => {
            if (!valid && active) {
              clearStoredSession('admin');
              setAdminSession(null);
            }
          })
        );
      }

      const storedShop = getStoredSession('shop');
      if (storedShop) {
        checks.push(
          validateSessionToken(storedShop.token, 'shop').then((valid) => {
            if (!valid && active) {
              clearStoredSession('shop');
              setShopSession(null);
            }
          })
        );
      }

      const storedAgent = getStoredSession('agent');
      if (storedAgent) {
        checks.push(
          validateSessionToken(storedAgent.token, 'agent').then((valid) => {
            if (!valid && active) {
              clearStoredSession('agent');
              setAgentSession(null);
            }
          })
        );
      }

      await Promise.all(checks);
      if (active) setAuthReady(true);
    };

    verifyAll();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onUnauthorized = (ev: Event) => {
      const role = (ev as CustomEvent<{ role?: AuthRole }>).detail?.role;
      if (role === 'admin') setAdminSession(null);
      if (role === 'shop') setShopSession(null);
      if (role === 'agent') setAgentSession(null);
    };
    window.addEventListener('bf:unauthorized', onUnauthorized);
    return () => window.removeEventListener('bf:unauthorized', onUnauthorized);
  }, []);

  const loginAdmin = async (email: string, passcode: string): Promise<AdminSession> => {
    const res = await api.loginAdmin(email, passcode);
    const session: AdminSession = {
      role: 'admin',
      token: res.token,
      name: res.user.name,
      email: res.user.email,
    };
    saveStoredSession('admin', session);
    setAdminSession(session);
    return session;
  };

  const logoutAdmin = () => {
    clearStoredSession('admin');
    setAdminSession(null);
  };

  const setShopAuthSession = (token: string, shop: HardwareShop): ShopSession => {
    const session: ShopSession = {
      role: 'shop',
      token,
      shopId: shop.id,
      shopName: shop.name,
      ownerName: shop.ownerName,
    };
    saveStoredSession('shop', session);
    setShopSession(session);
    return session;
  };

  const loginShop = async (identifier: string, pin: string) => {
    const res = await api.loginShopOwner(identifier, pin);
    setShopAuthSession(res.token, res.shop);
    return res;
  };

  const logoutShop = () => {
    clearStoredSession('shop');
    setShopSession(null);
  };

  const loginAgent = async (identifier: string, pin: string) => {
    const res = await api.loginAgent(identifier, pin);
    const session: AgentSession = {
      role: 'agent',
      token: res.token,
      agentId: res.agent.id,
      name: res.agent.name,
      zone: res.agent.zone,
    };
    saveStoredSession('agent', session);
    setAgentSession(session);
    return { token: res.token, agent: res.agent };
  };

  const logoutAgent = () => {
    clearStoredSession('agent');
    setAgentSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        adminSession,
        shopSession,
        agentSession,
        loginAdmin,
        logoutAdmin,
        loginShop,
        setShopAuthSession,
        logoutShop,
        loginAgent,
        logoutAgent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}

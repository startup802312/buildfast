export type AuthRole = 'admin' | 'shop' | 'agent';

export interface AdminSession {
  role: 'admin';
  token: string;
  name: string;
  email: string;
}

export interface ShopSession {
  role: 'shop';
  token: string;
  shopId: string;
  shopName: string;
  ownerName: string;
}

export interface AgentSession {
  role: 'agent';
  token: string;
  agentId: string;
  name: string;
  zone: string;
}

export type RoleSessionMap = {
  admin: AdminSession;
  shop: ShopSession;
  agent: AgentSession;
};

export const AUTH_STORAGE_KEYS: Record<AuthRole, string> = {
  admin: 'buildfast_admin_session_v1',
  shop: 'buildfast_shop_session_v1',
  agent: 'buildfast_agent_session_v1',
};

export function getStoredSession<R extends AuthRole>(role: R): RoleSessionMap[R] | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS[role]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RoleSessionMap[R];
    if (!parsed || typeof parsed.token !== 'string' || !parsed.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getStoredToken(role: AuthRole): string | null {
  const primary = getStoredSession(role)?.token ?? null;
  if (primary) return primary;
  // Admin Global Unlock: admin token grants full permission across shop and agent endpoints
  if (role !== 'admin') {
    const adminToken = getStoredSession('admin')?.token ?? null;
    if (adminToken) return adminToken;
  }
  return null;
}

export function saveStoredSession<R extends AuthRole>(role: R, session: RoleSessionMap[R]): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEYS[role], JSON.stringify(session));
  } catch {
    // Ignore private mode storage failures
  }
}

export function clearStoredSession(role: AuthRole): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEYS[role]);
    if (role === 'shop') {
      localStorage.removeItem('buildfast_owner_shop_v1');
    }
  } catch {
    // Ignore storage errors
  }
}

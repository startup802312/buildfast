import { Product, Order, GeoLocation, PaymentInfo, DeliveryAgent, HardwareShop } from '../types';
import { AuthRole, clearStoredSession, getStoredToken } from './authStorage';

const BASE = '/api';

async function requestJson<T>(
  url: string,
  init?: RequestInit,
  authRole?: AuthRole
): Promise<T> {
  const headers = new Headers(init?.headers || undefined);
  if (authRole && !headers.has('Authorization')) {
    const token = getStoredToken(authRole);
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(url, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && authRole) {
      clearStoredSession(authRole);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bf:unauthorized', { detail: { role: authRole } }));
      }
    }
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function computeTokenAmount(total: number): number {
  if (total <= 0) return 0;
  if (total <= 250) return total;
  return Math.min(Math.max(Math.round(total * 0.15), 250), 5000);
}

export const api = {
  // Authentication & Sessions
  loginAdmin: (
    email: string,
    passcode: string
  ): Promise<{ token: string; user: { role: 'admin'; name: string; email: string } }> =>
    requestJson(`${BASE}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, passcode }),
    }),
  loginAgent: (
    identifier: string,
    pin: string
  ): Promise<{
    token: string;
    agent: DeliveryAgent;
    user: { role: 'agent'; agentId: string; name: string; zone: string };
  }> =>
    requestJson(`${BASE}/auth/agent/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, pin }),
    }),
  verifyToken: (
    token: string
  ): Promise<{
    user: {
      role: AuthRole;
      sub: string;
      name: string;
      email?: string;
      shopId?: string;
      shopName?: string;
      agentId?: string;
    };
  }> =>
    requestJson(`${BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    }),

  // Hardware Shops (Zomato-like city store network)
  getShops: (
    params?: {
      city?: string;
      lat?: number;
      lng?: number;
      all?: boolean;
    },
    authRole?: AuthRole
  ): Promise<HardwareShop[]> => {
    const qs = new URLSearchParams();
    if (params?.city) qs.set('city', params.city);
    if (params?.lat !== undefined) qs.set('lat', String(params.lat));
    if (params?.lng !== undefined) qs.set('lng', String(params.lng));
    if (params?.all) qs.set('all', 'true');
    return requestJson(`${BASE}/shops?${qs}`, undefined, authRole);
  },
  getShop: (id: string, authRole?: AuthRole): Promise<HardwareShop> =>
    requestJson(`${BASE}/shops/${encodeURIComponent(id)}`, undefined, authRole),
  loginShopOwner: (identifier: string, pinOrPassword: string): Promise<{ token: string; shop: HardwareShop }> =>
    requestJson(`${BASE}/shops/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, pin: pinOrPassword }),
    }),
  createShop: (
    data: {
      name: string;
      ownerName: string;
      ownerEmail?: string;
      phone: string;
      ownerPassword?: string;
      ownerPin?: string;
      city: string;
      area: string;
      address: string;
      lat?: number;
      lng?: number;
      commissionRate: number;
      deliveryVehicle: string;
      specialties?: string[];
      avgDeliveryMins?: number;
      initialProducts?: Array<{
        templateId?: string;
        name: string;
        category: string;
        variantGroup?: string;
        price: number;
        mrp?: number;
        unit: string;
        stock?: number;
        brand?: string;
        specBadge?: string;
        image?: string;
        description?: string;
      }>;
    },
    authRole?: AuthRole
  ): Promise<{ token: string; shop: HardwareShop }> =>
    requestJson(
      `${BASE}/shops`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
      authRole
    ),
  updateShop: (
    id: string,
    data: Partial<Pick<HardwareShop, 'status' | 'commissionRate' | 'deliveryVehicle' | 'avgDeliveryMins'>>,
    authRole: AuthRole = 'shop'
  ): Promise<HardwareShop> =>
    requestJson(
      `${BASE}/shops/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
      authRole
    ),

  // Products
  getProductTemplates: (): Promise<{ products: Product[]; source: string }> =>
    requestJson(`${BASE}/products/templates`),
  getProducts: (
    q?: string,
    category?: string,
    shopId?: string
  ): Promise<{ products: Product[]; aiExplanation?: string; source: string }> => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    if (shopId) params.set('shopId', shopId);
    return requestJson(`${BASE}/products?${params}`);
  },
  getCategories: (shopId?: string): Promise<string[]> =>
    requestJson(shopId ? `${BASE}/products/categories?shopId=${encodeURIComponent(shopId)}` : `${BASE}/products/categories`),
  createProduct: (
    data: {
      name: string;
      category: string;
      variantGroup?: string;
      price: number;
      mrp?: number;
      unit: string;
      stock: number;
      brand: string;
      description?: string;
      deliveryTime?: string;
      image?: string;
      specBadge?: string;
      shopId?: string;
      shopName?: string;
      templateId?: string;
    },
    authRole: AuthRole = 'shop'
  ): Promise<Product> =>
    requestJson(
      `${BASE}/products`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
      authRole
    ),
  updateProduct: (
    id: string,
    data: { stock?: number; price?: number; mrp?: number; unit?: string; specBadge?: string; name?: string; deliveryTime?: string },
    authRole: AuthRole = 'shop'
  ): Promise<Product> =>
    requestJson(
      `${BASE}/products/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
      authRole
    ),
  deleteProduct: (id: string, authRole: AuthRole = 'shop'): Promise<{ deleted: boolean; id: string }> =>
    requestJson(
      `${BASE}/products/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      },
      authRole
    ),

  // Orders
  getAllOrders: (shopId?: string, authRole: AuthRole = 'admin'): Promise<Order[]> =>
    requestJson(
      shopId ? `${BASE}/orders?shopId=${encodeURIComponent(shopId)}` : `${BASE}/orders`,
      undefined,
      authRole
    ),
  createOrder: (data: {
    items: { productId: string; quantity: number }[];
    address: string;
    customerName: string;
    customerPhone?: string;
    location?: GeoLocation;
    payment: PaymentInfo;
    shopId?: string;
    city?: string;
    deliveryBy?: 'shop_self' | 'platform_agent';
  }): Promise<Order> =>
    requestJson(`${BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  getOrder: (id: string): Promise<Order> => requestJson(`${BASE}/orders/${encodeURIComponent(id)}`),
  assignOrderAgent: (
    orderId: string,
    agentId: string,
    deliveryBy?: 'shop_self' | 'platform_agent',
    authRole: AuthRole = 'admin'
  ): Promise<Order> =>
    requestJson(
      `${BASE}/orders/${encodeURIComponent(orderId)}/assign`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId, deliveryBy }),
      },
      authRole
    ),
  updateOrderStatus: (
    orderId: string,
    status: Order['status'],
    deliveryNotes?: string,
    authRole: AuthRole = 'admin'
  ): Promise<Order> =>
    requestJson(
      `${BASE}/orders/${encodeURIComponent(orderId)}/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, deliveryNotes }),
      },
      authRole
    ),
  getOrderSummary: (id: string): Promise<{ summary: string }> =>
    requestJson(`${BASE}/orders/${encodeURIComponent(id)}/summary`),

  // Agents
  getAgents: (authRole: AuthRole = 'admin'): Promise<DeliveryAgent[]> =>
    requestJson(`${BASE}/agents`, undefined, authRole),
  createAgent: (
    data: { name: string; phone: string; vehicle: string; zone: string },
    authRole: AuthRole = 'admin'
  ): Promise<DeliveryAgent> =>
    requestJson(
      `${BASE}/agents`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
      authRole
    ),
  updateAgentStatus: (
    id: string,
    status: DeliveryAgent['status'],
    authRole: AuthRole = 'agent'
  ): Promise<DeliveryAgent> =>
    requestJson(
      `${BASE}/agents/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      },
      authRole
    ),

  // Geo / Maps
  geoLandmarks: (city: string): Promise<Array<{ name: string; city: string; lat: number; lng: number }>> =>
    requestJson(`${BASE}/geo/landmarks?city=${encodeURIComponent(city)}`),
  geoSuggest: (
    q: string,
    city: string
  ): Promise<{
    suggestions: Array<{
      lat: number;
      lng: number;
      label: string;
      shortName: string;
      area: string;
      city?: string;
      source: string;
    }>;
  }> => requestJson(`${BASE}/geo/suggest?q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`),
  geoSearch: (
    q: string,
    city: string
  ): Promise<{
    lat: number;
    lng: number;
    label: string;
    source: string;
    suggestions?: Array<{
      lat: number;
      lng: number;
      label: string;
      shortName: string;
      area: string;
      city?: string;
      source: string;
    }>;
  }> => requestJson(`${BASE}/geo/search?q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`),
  geoReverse: (lat: number, lng: number, city: string): Promise<{ label: string; source: string }> =>
    requestJson(`${BASE}/geo/reverse?lat=${lat}&lng=${lng}&city=${encodeURIComponent(city)}`),

  // Payments
  createPaymentOrder: (amountInRupees: number): Promise<{
    id: string;
    amount: number;
    currency: string;
    keyId: string;
    mode: 'razorpay_live' | 'sandbox';
  }> =>
    requestJson(`${BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amountInRupees }),
    }),
  verifyPayment: (payload: {
    gatewayOrderId: string;
    paymentId?: string;
    signature?: string;
    method: 'UPI' | 'Card' | 'NetBanking';
    upiId?: string;
    last4?: string;
    bankName?: string;
  }): Promise<{
    verified: boolean;
    gatewayOrderId: string;
    paymentId: string;
    method: 'UPI' | 'Card' | 'NetBanking';
    status: 'paid';
    upiId?: string;
    last4?: string;
    bankName?: string;
  }> =>
    requestJson(`${BASE}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  // AI
  chat: (message: string, previousInteractionId?: string): Promise<{ text: string; interactionId: string }> =>
    requestJson(`${BASE}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, previousInteractionId }),
    }),
  recognizeMaterial: (file: File): Promise<{ result: string }> => {
    const fd = new FormData();
    fd.append('image', file);
    return requestJson(`${BASE}/ai/recognize`, {
      method: 'POST',
      body: fd,
    });
  },
  tts: (text: string): Promise<{ audio?: string; error?: string }> =>
    requestJson(`${BASE}/ai/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text }),
    }),
};

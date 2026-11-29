export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  mrp?: number;
  unit: string;
  stock: number;
  description: string;
  image: string;
  tags: string[];
  brand: string;
  deliveryTime: string;
  specBadge?: string;
  variantGroup?: string;
  shopId?: string;
  shopName?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface GeoLocation {
  lat: number;
  lng: number;
  label?: string;
}

export interface PaymentInfo {
  mode?: 'FULL_ONLINE' | 'TOKEN_COD';
  method: 'UPI' | 'Card' | 'NetBanking' | 'COD';
  status: 'paid' | 'token_paid' | 'cod_pending';
  paymentId?: string;
  gatewayOrderId?: string;
  upiId?: string;
  last4?: string;
  bankName?: string;
  paidNow?: number;
  balanceDueOnDelivery?: number;
  tokenRatePct?: number;
}

export interface HardwareShop {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  city: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  specialties: string[];
  commissionRate: number;
  deliveryVehicle: string;
  avgDeliveryMins: number;
  rating: number;
  totalOrders: number;
  totalSales: number;
  totalCommissionEarned: number;
  status: 'open' | 'busy' | 'offline';
  verified: boolean;
  distanceKm?: number;
  estimatedMins?: number;
  listedProductsCount?: number;
  ownerEmail?: string;
}

export interface DeliveryAgent {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  zone: string;
  status: 'available' | 'on_delivery' | 'offline';
  rating: number;
  completedDeliveries: number;
  lat: number;
  lng: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  status: 'confirmed' | 'picked' | 'dispatched' | 'delivered';
  address: string;
  location?: GeoLocation;
  payment?: PaymentInfo;
  shopId: string;
  shopName: string;
  shopPhone?: string;
  shopLocation?: GeoLocation;
  deliveryBy: 'shop_self' | 'platform_agent';
  commissionRate: number;
  platformCommission: number;
  shopPayout: number;
  tokenPaid: number;
  balanceDueOnDelivery: number;
  assignedAgentId?: string;
  assignedAgentName?: string;
  deliveryNotes?: string;
  deliveredAt?: string;
  customerName: string;
  customerPhone?: string;
  createdAt: string;
  estimatedDelivery: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

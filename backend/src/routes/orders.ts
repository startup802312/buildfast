import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Order, PaymentInfo } from '../data/types';
import { products } from '../data/products';
import { findAnyProduct } from '../data/storeInventory';
import { agents } from '../data/agents';
import { shops, findNearestShop, computeTokenAmount } from '../data/shops';
import { summarizeOrderStatus } from '../services/gemini';
import { requireRole } from '../middleware/auth';

const router = express.Router();

const nowMs = Date.now();
const live101Total = products[0].price * 10 + products[8].price * 50;
const live101Comm = Math.round((live101Total * shops[0].commissionRate) / 100);

const live102Total = products[14].price * 8 + products[18].price * 4;
const live102Token = computeTokenAmount(live102Total);
const live102Comm = Math.round((live102Total * shops[1].commissionRate) / 100);

const orders: Order[] = [
  {
    id: 'BF-LIVE101',
    items: [
      { product: products[0], quantity: 10 },
      { product: products[8], quantity: 50 },
    ],
    total: live101Total,
    status: 'dispatched',
    address: 'Plot 14, Sector 44 Construction Site, Gurugram',
    location: { lat: 28.4545, lng: 77.0715, label: 'Sector 44 Site Gate B, Gurugram' },
    payment: {
      mode: 'FULL_ONLINE',
      method: 'UPI',
      status: 'paid',
      paymentId: 'pay_BF9182736450',
      upiId: 'site.mgr@okicici',
      paidNow: live101Total,
      balanceDueOnDelivery: 0,
    },
    shopId: shops[0].id,
    shopName: shops[0].name,
    shopPhone: shops[0].phone,
    shopLocation: { lat: shops[0].lat, lng: shops[0].lng, label: shops[0].area },
    deliveryBy: 'shop_self',
    commissionRate: shops[0].commissionRate,
    platformCommission: live101Comm,
    shopPayout: live101Total - live101Comm,
    tokenPaid: live101Total,
    balanceDueOnDelivery: 0,
    assignedAgentId: 'ag1',
    assignedAgentName: 'Vikram Singh',
    customerName: 'Ankit Mehra (Site Engineer)',
    customerPhone: '+91 98180 55421',
    createdAt: new Date(nowMs - 18 * 60 * 1000).toISOString(),
    estimatedDelivery: new Date(nowMs + 32 * 60 * 1000).toISOString(),
  },
  {
    id: 'BF-LIVE102',
    items: [
      { product: products[14], quantity: 8 },
      { product: products[18], quantity: 4 },
    ],
    total: live102Total,
    status: 'confirmed',
    address: 'Villa 22, DLF Phase 2 Interior Site, Gurugram',
    location: { lat: 28.4852, lng: 77.0872, label: 'DLF Phase 2 Block K, Gurugram' },
    payment: {
      mode: 'TOKEN_COD',
      method: 'UPI',
      status: 'token_paid',
      paymentId: 'pay_BFTOK10288',
      upiId: 'priya.interiors@okaxis',
      paidNow: live102Token,
      balanceDueOnDelivery: live102Total - live102Token,
      tokenRatePct: 15,
    },
    shopId: shops[1].id,
    shopName: shops[1].name,
    shopPhone: shops[1].phone,
    shopLocation: { lat: shops[1].lat, lng: shops[1].lng, label: shops[1].area },
    deliveryBy: 'shop_self',
    commissionRate: shops[1].commissionRate,
    platformCommission: live102Comm,
    shopPayout: live102Total - live102Comm,
    tokenPaid: live102Token,
    balanceDueOnDelivery: live102Total - live102Token,
    customerName: 'Priya Malhotra (Interior Lead)',
    customerPhone: '+91 98102 33890',
    createdAt: new Date(nowMs - 5 * 60 * 1000).toISOString(),
    estimatedDelivery: new Date(nowMs + 42 * 60 * 1000).toISOString(),
  },
];

function sanitizeOrderForPublicOrAgent(order: Order): Order {
  return {
    ...order,
    commissionRate: 0,
    platformCommission: 0,
    shopPayout: 0,
  };
}

// POST create order from selected city hardware shop (public checkout with strict token validation)
router.post('/', (req, res) => {
  const { items, address, customerName, customerPhone, location, payment, shopId, city, deliveryBy } = req.body as {
    items: Array<{ productId: string; quantity: number }>;
    address: string;
    customerName: string;
    customerPhone?: string;
    location?: { lat: number; lng: number; label?: string };
    payment?: PaymentInfo;
    shopId?: string;
    city?: string;
    deliveryBy?: 'shop_self' | 'platform_agent';
  };

  if (!Array.isArray(items) || items.length === 0 || !address || !customerName) {
    return res.status(400).json({ error: 'Missing required fields: items, address, customerName' });
  }

  const orderItems = [];
  for (const item of items) {
    const product = findAnyProduct(item.productId);
    if (!product) {
      return res.status(400).json({ error: `Product ${item.productId} not found` });
    }
    product.stock = Math.max(0, product.stock - item.quantity);
    orderItems.push({ product: { ...product }, quantity: item.quantity });
  }

  const total = orderItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const requiredToken = computeTokenAmount(total);

  if (!payment || (payment.status !== 'paid' && payment.status !== 'token_paid')) {
    return res.status(400).json({
      error: `Advance token payment of at least ₹${requiredToken} is required before dispatch.`,
    });
  }

  if (payment.status === 'token_paid') {
    const paidToken = Number(payment.paidNow ?? 0);
    if (!payment.paymentId || paidToken < requiredToken - 1) {
      return res.status(400).json({
        error: `Minimum token amount of ₹${requiredToken} must be verified online before store dispatch.`,
      });
    }
  }

  const targetShop =
    (shopId ? shops.find((s) => s.id === shopId) : undefined) ||
    findNearestShop(city, location?.lat, location?.lng);

  const paidNow = payment.status === 'paid' ? total : Number(payment.paidNow ?? requiredToken);
  const balanceDue = Math.max(0, total - paidNow);

  const commissionRate = targetShop.commissionRate;
  const platformCommission = Math.round((total * commissionRate) / 100);
  const shopPayout = total - platformCommission;

  targetShop.totalOrders += 1;
  targetShop.totalSales += total;
  targetShop.totalCommissionEarned += platformCommission;

  const now = new Date();
  const etaMins = targetShop.avgDeliveryMins || 40;
  const eta = new Date(now.getTime() + etaMins * 60 * 1000);

  const normalizedPayment: PaymentInfo = {
    ...payment,
    mode: payment.status === 'paid' ? 'FULL_ONLINE' : 'TOKEN_COD',
    paidNow,
    balanceDueOnDelivery: balanceDue,
    ...(payment.status === 'token_paid' ? { tokenRatePct: 15 } : {}),
  };

  const order: Order = {
    id: `BF-${uuidv4().slice(0, 8).toUpperCase()}`,
    items: orderItems,
    total,
    status: 'confirmed',
    address,
    ...(location && typeof location.lat === 'number' && typeof location.lng === 'number' ? { location } : {}),
    payment: normalizedPayment,
    shopId: targetShop.id,
    shopName: targetShop.name,
    shopPhone: targetShop.phone,
    shopLocation: { lat: targetShop.lat, lng: targetShop.lng, label: targetShop.area },
    deliveryBy: deliveryBy || 'shop_self',
    commissionRate,
    platformCommission,
    shopPayout,
    tokenPaid: paidNow,
    balanceDueOnDelivery: balanceDue,
    customerName,
    ...(customerPhone ? { customerPhone } : {}),
    createdAt: now.toISOString(),
    estimatedDelivery: eta.toISOString(),
  };

  orders.unshift(order);
  res.status(201).json(sanitizeOrderForPublicOrAgent(order));
});

// GET orders — protected by role (`admin`, `shop` sees ONLY their store's orders, `agent` sees assigned/open pool)
router.get('/', requireRole('admin', 'shop', 'agent'), (req, res) => {
  if (req.user?.role === 'shop') {
    return res.json(orders.filter((o) => o.shopId === req.user!.shopId));
  }
  if (req.user?.role === 'agent') {
    const agentOrders = orders
      .filter((o) => o.assignedAgentId === req.user!.agentId || (!o.assignedAgentId && o.status !== 'delivered'))
      .map(sanitizeOrderForPublicOrAgent);
    return res.json(agentOrders);
  }
  const shopId = req.query.shopId ? String(req.query.shopId) : undefined;
  if (shopId) {
    return res.json(orders.filter((o) => o.shopId === shopId));
  }
  res.json(orders);
});

// GET single order — public by exact Order ID, financial margin stripped unless admin/shop owner
router.get('/:id', (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const canViewMargin =
    req.user?.role === 'admin' || (req.user?.role === 'shop' && req.user.shopId === order.shopId);
  res.json(canViewMargin ? order : sanitizeOrderForPublicOrAgent(order));
});

// PATCH assign delivery agent OR switch to shop self-delivery — Admin or Agent claiming unassigned order
router.patch('/:id/assign', requireRole('admin', 'agent'), (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const { agentId, deliveryBy } = req.body as { agentId?: string; deliveryBy?: 'shop_self' | 'platform_agent' };

  if (req.user?.role === 'agent') {
    if (agentId !== req.user.agentId) {
      return res.status(403).json({ error: 'Drivers can only claim orders for themselves' });
    }
  }

  if (deliveryBy === 'shop_self' || agentId === 'SHOP_SELF') {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Only Admin can switch store dispatch mode' });
    }
    order.deliveryBy = 'shop_self';
    order.assignedAgentId = undefined;
    order.assignedAgentName = `${order.shopName} (Shop Tempo)`;
    return res.json(order);
  }

  const agent = agents.find((a) => a.id === agentId);
  if (!agent) return res.status(404).json({ error: 'Delivery agent not found' });

  order.deliveryBy = 'platform_agent';
  order.assignedAgentId = agent.id;
  order.assignedAgentName = agent.name;
  agent.status = 'on_delivery';

  res.json(req.user?.role === 'admin' ? order : sanitizeOrderForPublicOrAgent(order));
});

// PATCH update order status — protected with strict store/driver ownership checks
router.patch('/:id/status', requireRole('admin', 'shop', 'agent'), (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  if (req.user?.role === 'shop' && order.shopId !== req.user.shopId) {
    return res.status(403).json({ error: 'Access denied: this order belongs to another store' });
  }
  if (req.user?.role === 'agent' && order.assignedAgentId && order.assignedAgentId !== req.user.agentId) {
    return res.status(403).json({ error: 'Access denied: this dispatch is assigned to another driver' });
  }

  const { status, deliveryNotes } = req.body as {
    status?: Order['status'];
    deliveryNotes?: string;
  };
  if (!status || !['confirmed', 'picked', 'dispatched', 'delivered'].includes(status)) {
    return res.status(400).json({ error: 'Invalid order status' });
  }

  order.status = status;
  if (deliveryNotes) order.deliveryNotes = deliveryNotes;

  if (status === 'delivered') {
    order.deliveredAt = new Date().toISOString();
    if (order.assignedAgentId) {
      const agent = agents.find((a) => a.id === order.assignedAgentId);
      if (agent) {
        agent.completedDeliveries += 1;
        agent.status = 'available';
      }
    }
  }

  const canViewMargin =
    req.user?.role === 'admin' || (req.user?.role === 'shop' && req.user.shopId === order.shopId);
  res.json(canViewMargin ? order : sanitizeOrderForPublicOrAgent(order));
});

// GET AI order status summary (public for Track Order by ID)
router.get('/:id/summary', async (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  try {
    const summary = await summarizeOrderStatus(order);
    res.json({ summary });
  } catch {
    res.json({
      summary: `Order ${order.id} from ${order.shopName} is currently ${order.status}. ${
        order.balanceDueOnDelivery > 0
          ? `Token ₹${order.tokenPaid} paid; ₹${order.balanceDueOnDelivery} due on shop delivery.`
          : 'Fully paid online.'
      }`,
    });
  }
});

export default router;

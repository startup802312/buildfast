import express from 'express';
import { shops, haversineKm } from '../data/shops';
import { addProductToShop, CreateShopProductInput, getShopProductCount } from '../data/storeInventory';
import { HardwareShop } from '../data/types';
import {
  hashSecret,
  loginRateLimiter,
  requireRole,
  signAuthToken,
  verifySecret,
} from '../middleware/auth';

const router = express.Router();

const CITY_BASE_COORDS: Record<string, { lat: number; lng: number }> = {
  Gurugram: { lat: 28.4595, lng: 77.0266 },
  Ahmedabad: { lat: 23.0225, lng: 72.5714 },
  Vadodara: { lat: 22.3072, lng: 73.1812 },
  Patna: { lat: 25.5941, lng: 85.1376 },
  'Delhi NCR': { lat: 28.6139, lng: 77.209 },
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
};

function sanitizeShopForViewer(shop: HardwareShop, includeFinancials: boolean) {
  const listedProductsCount = getShopProductCount(shop.id);
  const { ownerPin: _pin, ownerPassword: _pwd, ...rest } = shop;
  if (includeFinancials) {
    return { ...rest, listedProductsCount };
  }
  const {
    totalSales: _sales,
    totalCommissionEarned: _comm,
    commissionRate: _rate,
    ...publicFields
  } = rest;
  return {
    ...publicFields,
    totalSales: 0,
    totalCommissionEarned: 0,
    commissionRate: 0,
    listedProductsCount,
  };
}

// GET hardware shops — public storefront hides internal commission/revenue metrics unless admin
router.get('/', (req, res) => {
  const city = String(req.query.city || '').trim();
  const includeAll = req.query.all === 'true';
  const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
  const lng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;
  const isAdmin = req.user?.role === 'admin';

  let list =
    includeAll || !city
      ? [...shops]
      : shops.filter((s) => s.city.toLowerCase() === city.toLowerCase());

  if (list.length === 0 && city) {
    list = [...shops];
  }

  const enriched = list.map((shop) => {
    const canViewFinancials =
      isAdmin || (req.user?.role === 'shop' && req.user.shopId === shop.id);
    const sanitized = sanitizeShopForViewer(shop, canViewFinancials);
    if (lat !== undefined && lng !== undefined && !Number.isNaN(lat) && !Number.isNaN(lng)) {
      const distanceKm = Number(haversineKm(lat, lng, shop.lat, shop.lng).toFixed(1));
      const estimatedMins = Math.min(58, Math.max(18, Math.round(shop.avgDeliveryMins * 0.6 + distanceKm * 3.2)));
      return { ...sanitized, distanceKm, estimatedMins };
    }
    return { ...sanitized, estimatedMins: shop.avgDeliveryMins };
  });

  if (lat !== undefined && lng !== undefined && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    enriched.sort((a, b) => {
      if (a.status === 'offline' && b.status !== 'offline') return 1;
      if (b.status === 'offline' && a.status !== 'offline') return -1;
      return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
    });
  }

  res.json(enriched);
});

// GET single shop by id
router.get('/:id', (req, res) => {
  const shop = shops.find((s) => s.id === req.params.id);
  if (!shop) return res.status(404).json({ error: 'Hardware shop not found' });
  const canViewFinancials =
    req.user?.role === 'admin' || (req.user?.role === 'shop' && req.user.shopId === shop.id);
  res.json(sanitizeShopForViewer(shop, canViewFinancials));
});

// POST shop owner login (Phone / Email / Shop ID + Password or PIN) — rate-limited & returns signed Bearer token
router.post('/login', loginRateLimiter(), (req, res) => {
  const { identifier, pin, password } = req.body as {
    identifier?: string;
    pin?: string;
    password?: string;
  };
  const raw = (identifier || '').trim().toLowerCase();
  const digits = raw.replace(/\D/g, '');
  const secret = (password || pin || '').trim();
  if (!raw || !secret) {
    return res.status(400).json({ error: 'Store phone/email (or ID) and Password or PIN are required' });
  }

  const matched = shops.find((s) => {
    const shopDigits = s.phone.replace(/\D/g, '');
    return (
      s.id.toLowerCase() === raw ||
      s.name.toLowerCase() === raw ||
      (s.ownerEmail && s.ownerEmail.toLowerCase() === raw) ||
      ((s as any).email && (s as any).email.toLowerCase() === raw) ||
      (digits.length >= 6 && shopDigits.endsWith(digits.slice(-10)))
    );
  });

  if (!matched) {
    return res.status(404).json({ error: 'No registered hardware shop matches that phone number, email, or ID' });
  }

  const pinMatch = matched.ownerPin
    ? verifySecret(secret, matched.ownerPin)
    : verifySecret(secret, '1234');
  const pwdMatch = matched.ownerPassword
    ? verifySecret(secret, matched.ownerPassword)
    : verifySecret(secret, 'Shop@1234');

  if (!pinMatch && !pwdMatch) {
    return res.status(401).json({ error: 'Incorrect store password or security PIN' });
  }

  const token = signAuthToken({
    role: 'shop',
    sub: matched.id,
    shopId: matched.id,
    shopName: matched.name,
    name: matched.ownerName,
  });

  res.json({
    token,
    shop: sanitizeShopForViewer(matched, true),
  });
});

// POST self-register / onboard new city hardware shop WITH hashed Password + PIN + initial products & signed owner token
router.post('/', (req, res) => {
  const {
    name,
    ownerName,
    ownerEmail,
    phone,
    ownerPassword,
    ownerPin,
    city,
    area,
    address,
    lat,
    lng,
    specialties,
    commissionRate,
    deliveryVehicle,
    avgDeliveryMins,
    initialProducts,
  } = req.body as Partial<HardwareShop> & { initialProducts?: CreateShopProductInput[] };

  if (!name?.trim() || !phone?.trim() || !city?.trim()) {
    return res.status(400).json({ error: 'Shop name, phone, and city are required' });
  }

  const cleanPwd = ownerPassword?.trim() || '';
  const cleanPin = ownerPin?.trim() || '';

  if (cleanPwd && cleanPwd.length < 6) {
    return res.status(400).json({ error: 'Account password must be at least 6 characters' });
  }

  const rawPin = cleanPin || (!cleanPwd ? '1234' : '');
  if (rawPin && rawPin.length < 4) {
    return res.status(400).json({ error: 'Owner security PIN must be at least 4 characters' });
  }
  if (!cleanPwd && !rawPin) {
    return res.status(400).json({ error: 'Set an owner password or 4-digit security PIN' });
  }

  const isAdmin = req.user?.role === 'admin';
  const parsedComm = Number(commissionRate);
  const safeCommission =
    isAdmin && !Number.isNaN(parsedComm) && parsedComm >= 1 && parsedComm <= 35 ? parsedComm : 10;

  const base = CITY_BASE_COORDS[city.trim()] || CITY_BASE_COORDS.Gurugram;
  const shopLat =
    typeof lat === 'number' && !Number.isNaN(lat)
      ? Number(lat.toFixed(6))
      : Number((base.lat + (Math.random() - 0.5) * 0.025).toFixed(6));
  const shopLng =
    typeof lng === 'number' && !Number.isNaN(lng)
      ? Number(lng.toFixed(6))
      : Number((base.lng + (Math.random() - 0.5) * 0.025).toFixed(6));

  const productList = Array.isArray(initialProducts) ? initialProducts : [];
  const derivedCategories = [...new Set(productList.map((p) => p.category).filter(Boolean))];

  const newShop: HardwareShop = {
    id: `sh${Date.now().toString().slice(-5)}`,
    name: name.trim(),
    ownerName: ownerName?.trim() || 'Store Partner',
    ...(ownerEmail?.trim() ? { ownerEmail: ownerEmail.trim().toLowerCase() } : {}),
    phone: phone.trim(),
    city: city.trim(),
    area: area?.trim() || `${city.trim()} Hardware Belt`,
    address: address?.trim() || `${area?.trim() || 'Main Market'}, ${city.trim()}`,
    lat: shopLat,
    lng: shopLng,
    specialties:
      Array.isArray(specialties) && specialties.length > 0
        ? specialties
        : derivedCategories.length > 0
          ? derivedCategories
          : ['Cement & Plaster', 'Plumbing & Sanitary', 'Hardware & Safety'],
    commissionRate: safeCommission,
    deliveryVehicle: deliveryVehicle?.trim() || 'Store Own Tempo & Loader',
    avgDeliveryMins: typeof avgDeliveryMins === 'number' && avgDeliveryMins > 10 ? avgDeliveryMins : 30,
    rating: 4.9,
    totalOrders: 0,
    totalSales: 0,
    totalCommissionEarned: 0,
    status: 'open',
    verified: true,
    ...(cleanPwd ? { ownerPassword: hashSecret(cleanPwd) } : {}),
    ...(rawPin ? { ownerPin: hashSecret(rawPin) } : {}),
  };

  shops.unshift(newShop);

  for (const item of productList) {
    if (item && item.name?.trim() && item.category && Number(item.price) > 0) {
      addProductToShop(newShop.id, newShop.name, {
        ...item,
        deliveryTime: `~${newShop.avgDeliveryMins} min`,
      });
    }
  }

  const token = signAuthToken({
    role: 'shop',
    sub: newShop.id,
    shopId: newShop.id,
    shopName: newShop.name,
    name: newShop.ownerName,
  });

  res.status(201).json({
    token,
    shop: sanitizeShopForViewer(newShop, true),
  });
});

// PATCH update shop status, commission rate (admin only), or delivery details (own shop or admin)
router.patch('/:id', requireRole('admin', 'shop'), (req, res) => {
  const shop = shops.find((s) => s.id === req.params.id);
  if (!shop) return res.status(404).json({ error: 'Hardware shop not found' });

  if (req.user?.role === 'shop' && req.user.shopId !== shop.id) {
    return res.status(403).json({ error: 'You can only update your own registered hardware store' });
  }

  const { status, commissionRate, deliveryVehicle, avgDeliveryMins } = req.body as Partial<HardwareShop>;

  if (commissionRate !== undefined && req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Only Platform Admin can adjust commission rates' });
  }

  if (status && ['open', 'busy', 'offline'].includes(status)) {
    shop.status = status;
  }
  if (
    req.user?.role === 'admin' &&
    typeof commissionRate === 'number' &&
    commissionRate >= 1 &&
    commissionRate <= 35
  ) {
    shop.commissionRate = commissionRate;
  }
  if (deliveryVehicle?.trim()) {
    shop.deliveryVehicle = deliveryVehicle.trim();
  }
  if (typeof avgDeliveryMins === 'number' && avgDeliveryMins >= 10) {
    shop.avgDeliveryMins = avgDeliveryMins;
  }

  res.json(sanitizeShopForViewer(shop, true));
});

export default router;

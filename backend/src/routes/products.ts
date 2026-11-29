import express from 'express';
import {
  CATALOG_TEMPLATES,
  getProductsByShop,
  addProductToShop,
  findAnyProduct,
  deleteShopProduct,
} from '../data/storeInventory';
import { shops } from '../data/shops';
import { smartSearch } from '../services/gemini';
import { requireRole } from '../middleware/auth';

const router = express.Router();

// GET standard catalog templates (public)
router.get('/templates', (_req, res) => {
  res.json({ products: CATALOG_TEMPLATES, source: 'templates' });
});

// GET products — public storefront read; when shopId is passed, returns strictly that store's listed products
router.get('/', async (req, res) => {
  const { category, q, shopId } = req.query;
  const targetShopId = shopId ? String(shopId).trim() : '';

  let result = targetShopId ? [...getProductsByShop(targetShopId)] : [...CATALOG_TEMPLATES];

  if (category) {
    result = result.filter((p) => p.category.toLowerCase() === String(category).toLowerCase());
  }

  if (q) {
    const query = String(q).toLowerCase();
    if (!targetShopId) {
      try {
        const { ids, explanation } = await smartSearch(query);
        if (ids.length > 0) {
          const aiResults = ids
            .map((id) => CATALOG_TEMPLATES.find((p) => p.id === id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p))
            .filter((p) => !category || p.category.toLowerCase() === String(category).toLowerCase());
          if (aiResults.length > 0) {
            return res.json({ products: aiResults, aiExplanation: explanation, source: 'ai' });
          }
        }
      } catch {}
    }

    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.tags.some((t) => t.includes(query)) ||
        p.category.toLowerCase().includes(query) ||
        p.brand.toLowerCase().includes(query) ||
        (p.specBadge || '').toLowerCase().includes(query)
    );
  }

  res.json({
    products: result,
    source: targetShopId ? 'store' : 'catalog',
    ...(targetShopId ? { shopId: targetShopId } : {}),
  });
});

// GET categories
router.get('/categories', (req, res) => {
  const shopId = req.query.shopId ? String(req.query.shopId) : '';
  const sourceList = shopId ? getProductsByShop(shopId) : CATALOG_TEMPLATES;
  const cats = [...new Set(sourceList.map((p) => p.category))];
  res.json(cats);
});

// GET single product
router.get('/:id', (req, res) => {
  const product = findAnyProduct(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// POST list a new product — protected (authenticated shop owner or admin)
router.post('/', requireRole('admin', 'shop'), (req, res) => {
  const {
    name,
    category,
    variantGroup,
    price,
    mrp,
    unit,
    stock,
    description,
    brand,
    deliveryTime,
    image,
    specBadge,
    shopId,
    shopName,
    templateId,
  } = req.body;

  if (!name || !category || typeof price !== 'number' || price <= 0 || !unit) {
    return res.status(400).json({ error: 'Missing required product fields: name, category, positive price, unit' });
  }

  // Enforce strict store ownership for shop accounts
  let resolvedShopId = shopId ? String(shopId) : 'sh1';
  if (req.user?.role === 'shop') {
    if (shopId && String(shopId) !== req.user.shopId) {
      return res.status(403).json({ error: 'You can only list products in your own hardware shop' });
    }
    resolvedShopId = req.user.shopId || resolvedShopId;
  }

  const matchedShop = shops.find((s) => s.id === resolvedShopId);
  const targetShopName = matchedShop?.name || shopName || 'BuildFast Express Hub';

  const created = addProductToShop(resolvedShopId, targetShopName, {
    templateId,
    name,
    category,
    variantGroup,
    price,
    mrp,
    unit,
    stock,
    description,
    brand,
    deliveryTime: deliveryTime || (matchedShop ? `~${matchedShop.avgDeliveryMins} min` : '30-45 min'),
    image,
    specBadge,
  });

  res.status(201).json(created);
});

// PATCH update shop product price, MRP, stock, name — protected with store ownership check
router.patch('/:id', requireRole('admin', 'shop'), (req, res) => {
  const product = findAnyProduct(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  if (req.user?.role === 'shop' && product.shopId !== req.user.shopId) {
    return res.status(403).json({ error: 'Access denied: you do not own this store product' });
  }

  const { stock, price, mrp, unit, specBadge, name, deliveryTime } = req.body as {
    stock?: number;
    price?: number;
    mrp?: number;
    unit?: string;
    specBadge?: string;
    name?: string;
    deliveryTime?: string;
  };

  if (typeof stock === 'number' && stock >= 0) product.stock = stock;
  if (typeof price === 'number' && price > 0) product.price = price;
  if (typeof mrp === 'number' && mrp > 0) product.mrp = mrp;
  if (unit?.trim()) product.unit = unit.trim();
  if (specBadge?.trim()) product.specBadge = specBadge.trim();
  if (name?.trim()) product.name = name.trim();
  if (deliveryTime) product.deliveryTime = deliveryTime;

  res.json(product);
});

// DELETE remove a product from store listing — protected with store ownership check
router.delete('/:id', requireRole('admin', 'shop'), (req, res) => {
  const product = findAnyProduct(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found in store catalog' });

  if (req.user?.role === 'shop' && product.shopId !== req.user.shopId) {
    return res.status(403).json({ error: 'Access denied: you cannot delete another store product' });
  }

  const removed = deleteShopProduct(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Product not found in store catalog' });
  res.json({ deleted: true, id: req.params.id });
});

export default router;

import { Product } from './types';
import { products as CATALOG_TEMPLATES } from './products';
import { shops } from './shops';

// Per-shop inventory owned by each partner hardware store (seeded shops get realistic subsets & store rates; newly onboarded shops get ONLY what their owner lists)
const PRICE_VARIANCE_PCT: Record<string, number> = {
  sh1: -0.02,
  sh2: 0.01,
  sh3: -0.01,
  sh4: 0.0,
  sh5: -0.02,
  sh6: 0.02,
  sh7: -0.01,
  sh8: 0.02,
  sh9: 0.0,
  sh10: 0.03,
  sh11: -0.02,
  sh12: 0.0,
};

function buildInitialStoreInventory(): Product[] {
  const list: Product[] = [];

  for (const shop of shops) {
    const variance = PRICE_VARIANCE_PCT[shop.id] ?? 0;

    // Seeded store sh1 carries full catalog; other seeded stores carry all specialty items + essential cement/steel/tiles/pipes across 4-5 variants
    const selectedTemplates = CATALOG_TEMPLATES.filter((tpl, index) => {
      if (shop.id === 'sh1') return true;
      if (shop.specialties.includes(tpl.category)) return true;
      // Include core staples across sizes/brands so every shop has multi-option depth
      return index % 2 === 0;
    });

    for (const tpl of selectedTemplates) {
      const adjustedPrice = Math.max(5, Math.round(tpl.price * (1 + variance)));
      const adjustedMrp = tpl.mrp ? Math.max(adjustedPrice, Math.round(tpl.mrp * (1 + variance))) : undefined;
      list.push({
        ...tpl,
        id: `${shop.id}__${tpl.id}`,
        price: adjustedPrice,
        ...(adjustedMrp ? { mrp: adjustedMrp } : {}),
        shopId: shop.id,
        shopName: shop.name,
        deliveryTime: `~${shop.avgDeliveryMins} min`,
      });
    }
  }

  return list;
}

export const storeProducts: Product[] = buildInitialStoreInventory();
export { CATALOG_TEMPLATES };

export function getProductsByShop(shopId: string): Product[] {
  return storeProducts.filter((p) => p.shopId === shopId);
}

export function getShopProductCount(shopId: string): number {
  let count = 0;
  for (const p of storeProducts) {
    if (p.shopId === shopId) count++;
  }
  return count;
}

export interface CreateShopProductInput {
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
  deliveryTime?: string;
}

export function addProductToShop(
  shopId: string,
  shopName: string,
  input: CreateShopProductInput
): Product {
  const tpl = input.templateId
    ? CATALOG_TEMPLATES.find((t) => t.id === input.templateId)
    : undefined;

  const newProduct: Product = {
    id: `${shopId}__sp${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`,
    name: input.name.trim(),
    category: input.category,
    variantGroup: input.variantGroup || tpl?.variantGroup || input.category,
    price: Number(input.price),
    ...(input.mrp && Number(input.mrp) > Number(input.price) ? { mrp: Number(input.mrp) } : {}),
    unit: input.unit.trim() || 'unit',
    stock: typeof input.stock === 'number' && input.stock >= 0 ? input.stock : 100,
    description:
      input.description?.trim() ||
      tpl?.description ||
      `${input.name.trim()} stocked & self-delivered by ${shopName}.`,
    image: input.image || tpl?.image || '/products/cement-opc.jpg',
    tags: [
      input.name.toLowerCase(),
      input.category.toLowerCase(),
      (input.brand || shopName).toLowerCase(),
      shopName.toLowerCase(),
    ].filter(Boolean),
    brand: input.brand?.trim() || shopName,
    deliveryTime: input.deliveryTime || '30-45 min',
    specBadge: input.specBadge?.trim() || tpl?.specBadge || 'Store Verified',
    shopId,
    shopName,
  };

  storeProducts.unshift(newProduct);
  return newProduct;
}

export function findAnyProduct(productId: string): Product | undefined {
  return (
    storeProducts.find((p) => p.id === productId) ||
    CATALOG_TEMPLATES.find((p) => p.id === productId)
  );
}

export function deleteShopProduct(productId: string): boolean {
  const idx = storeProducts.findIndex((p) => p.id === productId);
  if (idx === -1) return false;
  storeProducts.splice(idx, 1);
  return true;
}

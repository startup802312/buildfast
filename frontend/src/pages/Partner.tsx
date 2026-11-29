import React, { useEffect, useState, useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Store,
  IndianRupee,
  Package,
  Truck,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Phone,
  Coins,
  Plus,
  Trash2,
  Save,
  Search,
  Sparkles,
  Tag,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { GeoLocation, HardwareShop, Order, Product } from '../types';
import { api } from '../services/api';
import { CATEGORIES_META, CITIES_LIST } from '../constants/catalog';
import { SiteLocationMapPicker } from '../components/SiteLocationMapPicker';
import { useLocationZone } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';

type PartnerTab = 'catalog' | 'orders' | 'earnings' | 'onboard';

interface DraftStoreProduct {
  key: string;
  templateId?: string;
  name: string;
  category: string;
  variantGroup?: string;
  price: number;
  mrp?: number;
  unit: string;
  stock: number;
  brand: string;
  specBadge: string;
  image?: string;
  description?: string;
}

export const Partner = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { refreshShops } = useLocationZone();
  const { authReady, adminSession, shopSession, loginShop, setShopAuthSession, logoutShop, logoutAdmin } = useAuth();

  const initialTab =
    (searchParams.get('tab') as PartnerTab) ||
    (location.pathname === '/register-shop' ? 'onboard' : 'catalog');
  const [tab, setTab] = useState<PartnerTab>(
    ['catalog', 'orders', 'earnings', 'onboard'].includes(initialTab) ? initialTab : 'catalog'
  );

  const [ownShop, setOwnShop] = useState<HardwareShop | null>(null);
  const [adminShops, setAdminShops] = useState<HardwareShop[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [shopProducts, setShopProducts] = useState<Product[]>([]);
  const [templates, setTemplates] = useState<Product[]>([]);
  const [selectedShopId, setSelectedShopId] = useState(() => shopSession?.shopId || searchParams.get('shopId') || '');
  const [loading, setLoading] = useState(false);

  const hasPartnerAccess = Boolean(shopSession || adminSession);
  const actingAsAdmin = Boolean(adminSession && !shopSession);
  const effectiveAuthRole = actingAsAdmin ? ('admin' as const) : ('shop' as const);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ identifier: '', pin: '' });
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Store Catalog Editor State
  const [catalogSearch, setCatalogSearch] = useState('');
  const [templateSearch, setTemplateSearch] = useState('');
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [draftEdits, setDraftEdits] = useState<Record<string, { price: string; mrp: string; stock: string }>>({});
  const [newSku, setNewSku] = useState({
    name: '',
    category: CATEGORIES_META[0].id,
    variantGroup: 'Cement',
    price: '',
    mrp: '',
    unit: 'bag (50kg)',
    stock: '120',
    brand: '',
    specBadge: 'ISI Grade',
  });

  // Store Onboarding + Initial Product Listing State
  const [shopForm, setShopForm] = useState({
    name: '',
    ownerName: '',
    ownerEmail: '',
    phone: '',
    ownerPassword: '',
    confirmPassword: '',
    ownerPin: '',
    city: CITIES_LIST[0].name,
    area: '',
    address: '',
    commissionRate: '10',
    deliveryVehicle: 'Store Tata Ace Gold + E-Loader',
    avgDeliveryMins: '28',
    specialties: ['Cement & Plaster', 'Steel & TMT Bars', 'Plumbing & Sanitary'] as string[],
  });
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showRegPin, setShowRegPin] = useState(false);
  const [showGateSecret, setShowGateSecret] = useState(false);
  const [shopPinLoc, setShopPinLoc] = useState<GeoLocation>({
    lat: CITIES_LIST[0].lat,
    lng: CITIES_LIST[0].lng,
    label: `${CITIES_LIST[0].name} Store Pin`,
  });
  const [onboardTplSearch, setOnboardTplSearch] = useState('');
  const [boardingProducts, setBoardingProducts] = useState<DraftStoreProduct[]>([]);
  const [customDraftItem, setCustomDraftItem] = useState({
    name: '',
    category: CATEGORIES_META[0].id,
    specBadge: 'Standard Grade',
    brand: '',
    price: '',
    mrp: '',
    unit: 'bag (50kg)',
    stock: '100',
  });

  useEffect(() => {
    const t = searchParams.get('tab') as PartnerTab | null;
    if (t && ['catalog', 'orders', 'earnings', 'onboard'].includes(t)) {
      setTab(t);
    } else if (location.pathname === '/register-shop') {
      setTab('onboard');
    }
  }, [searchParams, location.pathname]);

  const loadStoreCatalog = async (shopId: string) => {
    if (!shopId) return;
    try {
      const res = await api.getProducts(undefined, undefined, shopId);
      setShopProducts(res.products);
      const initialEdits: Record<string, { price: string; mrp: string; stock: string }> = {};
      for (const p of res.products) {
        initialEdits[p.id] = {
          price: String(p.price),
          mrp: p.mrp ? String(p.mrp) : '',
          stock: String(p.stock),
        };
      }
      setDraftEdits(initialEdits);
    } catch {
      setShopProducts([]);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const tplPromise = api.getProductTemplates();
      if (shopSession?.shopId) {
        const [shopRes, ordRes, tplRes] = await Promise.all([
          api.getShop(shopSession.shopId, 'shop'),
          api.getAllOrders(shopSession.shopId, 'shop'),
          tplPromise,
        ]);
        setAdminShops([]);
        setOwnShop(shopRes);
        setOrders(ordRes);
        setTemplates(tplRes.products);
        setSelectedShopId(shopRes.id);
        await loadStoreCatalog(shopRes.id);
      } else if (adminSession) {
        const [shRes, tplRes] = await Promise.all([
          api.getShops({ all: true }, 'admin'),
          tplPromise,
        ]);
        setAdminShops(shRes);
        setTemplates(tplRes.products);
        const paramId = searchParams.get('shopId');
        const target =
          shRes.find((s) => s.id === paramId) ||
          shRes.find((s) => s.id === selectedShopId) ||
          shRes[0] ||
          null;
        setOwnShop(target);
        if (target) {
          setSelectedShopId(target.id);
          const ordRes = await api.getAllOrders(target.id, 'admin');
          setOrders(ordRes);
          await loadStoreCatalog(target.id);
        } else {
          setOrders([]);
          setShopProducts([]);
        }
      } else {
        const tplRes = await tplPromise;
        setAdminShops([]);
        setTemplates(tplRes.products);
        setOwnShop(null);
        setOrders([]);
        setShopProducts([]);
      }
    } catch {
      toast.error('Failed to load Hardware Shop Partner portal.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSwitchShop = async (nextId: string) => {
    if (!actingAsAdmin) return;
    setSelectedShopId(nextId);
    const nextShop = adminShops.find((s) => s.id === nextId) || null;
    setOwnShop(nextShop);
    setSearchParams({ shopId: nextId, tab: tab === 'onboard' ? 'catalog' : tab });
    if (tab === 'onboard') setTab('catalog');
    try {
      const [shopRes, ordRes] = await Promise.all([
        api.getShop(nextId, 'admin'),
        api.getAllOrders(nextId, 'admin'),
      ]);
      setOwnShop(shopRes);
      setOrders(ordRes);
      await loadStoreCatalog(nextId);
    } catch {
      toast.error('Failed to switch store view');
    }
  };

  useEffect(() => {
    if (!authReady) return;
    loadData();
  }, [authReady, shopSession?.shopId, Boolean(adminSession)]);

  const currentShop = ownShop;
  const shopOrders = useMemo(
    () => (currentShop ? orders.filter((o) => o.shopId === currentShop.id) : []),
    [orders, currentShop]
  );

  const filteredShopProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return shopProducts;
    return shopProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (p.specBadge || '').toLowerCase().includes(q)
    );
  }, [shopProducts, catalogSearch]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    if (!q) return templates.slice(0, 12);
    return templates
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.brand.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [templates, templateSearch]);

  const filteredOnboardTemplates = useMemo(() => {
    const q = onboardTplSearch.trim().toLowerCase();
    if (!q) return templates.slice(0, 10);
    return templates
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.brand.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [templates, onboardTplSearch]);

  const handleStatusChange = async (status: HardwareShop['status']) => {
    if (!currentShop) return;
    try {
      const updated = await api.updateShop(currentShop.id, { status }, effectiveAuthRole);
      setOwnShop(updated);
      if (actingAsAdmin) {
        setAdminShops((prev) => prev.map((s) => (s.id === currentShop.id ? updated : s)));
      }
      await refreshShops();
      toast.success(`${currentShop.name} is now ${status.toUpperCase()}`);
    } catch {
      toast.error('Failed to update shop status');
    }
  };

  const handleOrderStep = async (order: Order, nextStatus: Order['status']) => {
    try {
      const updated = await api.updateOrderStatus(
        order.id,
        nextStatus,
        `Self-dispatched by ${order.shopName}`,
        effectiveAuthRole
      );
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      toast.success(`Order ${order.id} updated to ${nextStatus.toUpperCase()}`);
    } catch {
      toast.error('Failed to update dispatch stage');
    }
  };

  const handleSaveProductEdit = async (prod: Product) => {
    const draft = draftEdits[prod.id];
    if (!draft) return;
    const nextPrice = Number(draft.price);
    const nextStock = Number(draft.stock);
    const nextMrp = draft.mrp ? Number(draft.mrp) : undefined;
    if (Number.isNaN(nextPrice) || nextPrice <= 0) {
      toast.error('Enter a valid store price (> ₹0)');
      return;
    }
    try {
      const updated = await api.updateProduct(
        prod.id,
        {
          price: nextPrice,
          stock: Number.isNaN(nextStock) ? prod.stock : Math.max(0, nextStock),
          ...(nextMrp && nextMrp > nextPrice ? { mrp: nextMrp } : {}),
        },
        effectiveAuthRole
      );
      setShopProducts((prev) => prev.map((p) => (p.id === prod.id ? updated : p)));
      toast.success(`Saved ₹${updated.price} & stock (${updated.stock}) for ${updated.name}`);
    } catch {
      toast.error('Failed to update store price');
    }
  };

  const handleDeleteShopProduct = async (prod: Product) => {
    try {
      await api.deleteProduct(prod.id, effectiveAuthRole);
      setShopProducts((prev) => prev.filter((p) => p.id !== prod.id));
      await refreshShops();
      toast.success(`Removed ${prod.name} from store menu`);
    } catch {
      toast.error('Failed to remove product');
    }
  };

  const handleAddTemplateToStore = async (tpl: Product) => {
    if (!currentShop) return;
    try {
      const created = await api.createProduct(
        {
          templateId: tpl.id,
          name: tpl.name,
          category: tpl.category,
          variantGroup: tpl.variantGroup,
          price: tpl.price,
          ...(tpl.mrp ? { mrp: tpl.mrp } : {}),
          unit: tpl.unit,
          stock: 100,
          brand: tpl.brand,
          specBadge: tpl.specBadge,
          image: tpl.image,
          description: tpl.description,
          shopId: currentShop.id,
          shopName: currentShop.name,
        },
        effectiveAuthRole
      );
      setShopProducts((prev) => [created, ...prev]);
      setDraftEdits((prev) => ({
        ...prev,
        [created.id]: {
          price: String(created.price),
          mrp: created.mrp ? String(created.mrp) : '',
          stock: String(created.stock),
        },
      }));
      await refreshShops();
      toast.success(`Listed ${created.name} in ${currentShop.name} — adjust your rate inline anytime!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to list product');
    }
  };

  const handleAddCustomStoreItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentShop || !newSku.name.trim() || !newSku.price) {
      toast.error('Enter material name and store price');
      return;
    }
    try {
      const catMeta = CATEGORIES_META.find((c) => c.id === newSku.category);
      const created = await api.createProduct(
        {
          name: newSku.name.trim(),
          category: newSku.category,
          variantGroup: newSku.variantGroup || newSku.category,
          price: Number(newSku.price),
          ...(newSku.mrp ? { mrp: Number(newSku.mrp) } : {}),
          unit: newSku.unit.trim() || 'unit',
          stock: Number(newSku.stock) || 100,
          brand: newSku.brand.trim() || currentShop.name,
          specBadge: newSku.specBadge.trim() || 'Store Verified',
          shopId: currentShop.id,
          shopName: currentShop.name,
          image: catMeta?.photo,
          deliveryTime: `~${currentShop.avgDeliveryMins} min`,
        },
        effectiveAuthRole
      );
      setShopProducts((prev) => [created, ...prev]);
      setDraftEdits((prev) => ({
        ...prev,
        [created.id]: {
          price: String(created.price),
          mrp: created.mrp ? String(created.mrp) : '',
          stock: String(created.stock),
        },
      }));
      await refreshShops();
      toast.success(`Listed ${created.name} @ ₹${created.price} on ${currentShop.name}`);
      setAddItemOpen(false);
      setNewSku({
        name: '',
        category: CATEGORIES_META[0].id,
        variantGroup: 'Cement',
        price: '',
        mrp: '',
        unit: 'bag (50kg)',
        stock: '120',
        brand: '',
        specBadge: 'ISI Grade',
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to list product');
    }
  };

  // Onboarding helper functions
  const addTemplateToBoardingQueue = (tpl: Product) => {
    if (boardingProducts.some((b) => b.templateId === tpl.id)) {
      toast('Already in your store listing queue — adjust price below.');
      return;
    }
    setBoardingProducts((prev) => [
      {
        key: `tpl-${tpl.id}`,
        templateId: tpl.id,
        name: tpl.name,
        category: tpl.category,
        variantGroup: tpl.variantGroup,
        price: tpl.price,
        mrp: tpl.mrp,
        unit: tpl.unit,
        stock: 100,
        brand: tpl.brand,
        specBadge: tpl.specBadge || 'Standard',
        image: tpl.image,
        description: tpl.description,
      },
      ...prev,
    ]);
  };

  const addCustomToBoardingQueue = () => {
    if (!customDraftItem.name.trim() || !customDraftItem.price) {
      toast.error('Enter custom product name & price');
      return;
    }
    const catMeta = CATEGORIES_META.find((c) => c.id === customDraftItem.category);
    const price = Number(customDraftItem.price);
    const mrp = customDraftItem.mrp ? Number(customDraftItem.mrp) : undefined;
    setBoardingProducts((prev) => [
      {
        key: `cust-${Date.now()}`,
        name: customDraftItem.name.trim(),
        category: customDraftItem.category,
        variantGroup: customDraftItem.category,
        price,
        ...(mrp && mrp > price ? { mrp } : {}),
        unit: customDraftItem.unit.trim() || 'unit',
        stock: Number(customDraftItem.stock) || 100,
        brand: customDraftItem.brand.trim() || shopForm.name.trim() || 'Store Direct',
        specBadge: customDraftItem.specBadge.trim() || 'Verified',
        image: catMeta?.photo,
      },
      ...prev,
    ]);
    setCustomDraftItem({
      name: '',
      category: CATEGORIES_META[0].id,
      specBadge: 'Standard Grade',
      brand: '',
      price: '',
      mrp: '',
      unit: 'bag (50kg)',
      stock: '100',
    });
  };

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.identifier.trim() || !loginForm.pin.trim()) {
      toast.error('Enter your registered phone number (or Store ID) and owner PIN');
      return;
    }
    setLoginSubmitting(true);
    try {
      const { shop: authedShop } = await loginShop(loginForm.identifier.trim(), loginForm.pin.trim());
      setOwnShop(authedShop);
      setSelectedShopId(authedShop.id);
      setSearchParams({ shopId: authedShop.id, tab: tab === 'onboard' ? 'catalog' : tab });
      if (tab === 'onboard') setTab('catalog');
      setLoginModalOpen(false);
      setLoginForm((prev) => ({ ...prev, pin: '' }));
      await loadStoreCatalog(authedShop.id);
      toast.success(`Signed in as owner of ${authedShop.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid phone or PIN');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopForm.name.trim() || !shopForm.phone.trim()) {
      toast.error('Please enter your Hardware Shop Name and Mobile Number');
      return;
    }
    if (shopForm.ownerPassword.trim().length < 6) {
      toast.error('Please create an Account Password of at least 6 characters');
      return;
    }
    if (shopForm.ownerPassword !== shopForm.confirmPassword) {
      toast.error('Password and Confirm Password do not match');
      return;
    }
    if (shopForm.ownerPin.trim().length < 4) {
      toast.error('Please set a 4–6 digit Security PIN for quick portal login');
      return;
    }
    if (boardingProducts.length === 0) {
      toast.error('Please add at least 1 product & price so customers can order from your store!');
      return;
    }

    try {
      const { token, shop: created } = await api.createShop({
        name: shopForm.name.trim(),
        ownerName: shopForm.ownerName.trim() || 'Store Owner',
        ...(shopForm.ownerEmail.trim() ? { ownerEmail: shopForm.ownerEmail.trim() } : {}),
        phone: shopForm.phone.trim(),
        ownerPassword: shopForm.ownerPassword.trim(),
        ownerPin: shopForm.ownerPin.trim(),
        city: shopForm.city,
        area: shopForm.area.trim() || `${shopForm.city} Market`,
        address: shopForm.address.trim() || `${shopForm.area.trim() || 'Main Crossing'}, ${shopForm.city}`,
        lat: shopPinLoc.lat,
        lng: shopPinLoc.lng,
        commissionRate: 10,
        deliveryVehicle: shopForm.deliveryVehicle.trim() || 'Store Own Tempo',
        avgDeliveryMins: Number(shopForm.avgDeliveryMins) || 28,
        specialties: shopForm.specialties,
        initialProducts: boardingProducts.map((p) => ({
          templateId: p.templateId,
          name: p.name,
          category: p.category,
          variantGroup: p.variantGroup,
          price: p.price,
          ...(p.mrp ? { mrp: p.mrp } : {}),
          unit: p.unit,
          stock: p.stock,
          brand: p.brand,
          specBadge: p.specBadge,
          image: p.image,
          description: p.description,
        })),
      });

      setShopAuthSession(token, created);
      setOwnShop(created);
      await refreshShops();
      setSelectedShopId(created.id);
      setSearchParams({ shopId: created.id, tab: 'catalog' });
      setTab('catalog');
      await loadStoreCatalog(created.id);

      setShopForm({
        name: '',
        ownerName: '',
        ownerEmail: '',
        phone: '',
        ownerPassword: '',
        confirmPassword: '',
        ownerPin: '',
        city: CITIES_LIST[0].name,
        area: '',
        address: '',
        commissionRate: '10',
        deliveryVehicle: 'Store Tata Ace Gold + E-Loader',
        avgDeliveryMins: '28',
        specialties: ['Cement & Plaster', 'Steel & TMT Bars', 'Plumbing & Sanitary'],
      });
      setBoardingProducts([]);

      toast.success(
        `Welcome ${created.ownerName}! "${created.name}" (${created.id}) is LIVE. Sign in anytime using Phone/Email + your Password or PIN!`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Shop onboarding failed');
    }
  };

  const netShopEarnings = useMemo(() => {
    if (!currentShop) return 0;
    return currentShop.totalSales - currentShop.totalCommissionEarned;
  }, [currentShop]);

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-10">
        {/* Partner Store Banner */}
        <div className="rounded-2xl border border-[#e5d8c6] bg-gradient-to-r from-[#241a15] via-[#38261e] to-[#241a15] p-6 sm:p-8 text-white mb-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a876]/40 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e8cda2]">
                <Store className="h-3.5 w-3.5" />
                <span>Hardware Shop Owner Portal • Onboarding &amp; Price Desk</span>
              </div>
              <h1 className="bf-serif mt-2.5 text-2xl sm:text-4xl font-bold">
                {tab === 'onboard'
                  ? 'Onboard Your Hardware Shop & Products'
                  : currentShop?.name || 'Store Partner Dashboard'}
              </h1>
              {currentShop && tab !== 'onboard' && (
                <p className="mt-1 text-xs sm:text-sm text-[#cbb8a4]">
                  Owner: {currentShop.ownerName} • {currentShop.area}, {currentShop.city} • {shopProducts.length} Products Listed
                </p>
              )}
              {!hasPartnerAccess && tab !== 'onboard' && (
                <p className="mt-1 text-xs sm:text-sm text-[#cbb8a4]">
                  Sign in with your store mobile number &amp; PIN to manage prices, stock, and incoming orders.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {hasPartnerAccess && currentShop ? (
                <>
                  {actingAsAdmin && adminShops.length > 0 ? (
                    <>
                      <span className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#7fd17f]/40 bg-[#1e2f20] px-3 text-xs font-semibold text-[#b9f1b9]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Admin Access</span>
                      </span>
                      <select
                        value={selectedShopId}
                        onChange={(e) => handleAdminSwitchShop(e.target.value)}
                        aria-label="Switch hardware store (Admin)"
                        className="h-10 rounded-xl border border-[#c8a876]/50 bg-[#32221a] px-3 text-xs font-semibold text-white max-w-[230px]"
                      >
                        {adminShops.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.city})
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <span className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#c8a876]/50 bg-[#32221a] px-3.5 text-xs font-semibold text-[#e9d7b9]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#7fd17f]" />
                      <span>{currentShop.name}</span>
                    </span>
                  )}

                  {tab !== 'onboard' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(currentShop.status === 'open' ? 'busy' : 'open')}
                      className={`h-10 rounded-xl px-4 text-xs font-semibold transition ${
                        currentShop.status === 'open' ? 'bg-[#3b7d3c] text-white' : 'bg-amber-600 text-white'
                      }`}
                    >
                      {currentShop.status === 'open' ? '● Store Open' : '● Busy / Paused'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={loadData}
                    aria-label="Refresh store data"
                    className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (actingAsAdmin) {
                        logoutAdmin();
                        toast.success('Signed out of Admin session');
                      } else {
                        logoutShop();
                        toast.success('Signed out of Shop Partner portal');
                      }
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-300/40 bg-rose-950/50 px-3.5 text-xs font-semibold text-rose-100 hover:bg-rose-900/70"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{actingAsAdmin ? 'Sign Out Admin' : 'Sign Out'}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#c8a876]/60 bg-white/10 px-3.5 text-xs font-semibold text-[#e9d7b9] hover:bg-white/20"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Owner Sign In</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTab('onboard');
                      setSearchParams({ tab: 'onboard' });
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#c8a876] px-4 text-xs font-bold text-[#241a15] hover:bg-[#d8bb8e]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>+ Register Your Shop</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Store KPIs (only shown when authenticated & managing own store or Admin mode) */}
        {hasPartnerAccess && currentShop && tab !== 'onboard' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
            <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#80766d]">
                <span>My Listed Materials</span>
                <Tag className="h-4 w-4 text-[#762536]" />
              </div>
              <div className="bf-serif mt-2 text-2xl sm:text-3xl font-bold text-[#342d28]">
                {shopProducts.length} Items
              </div>
              <div className="mt-1 text-[11px] text-[#73685c]">Visible only when this shop is selected</div>
            </div>

            <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#80766d]">
                <span>Gross Store Sales</span>
                <IndianRupee className="h-4 w-4 text-[#342d28]" />
              </div>
              <div className="bf-serif mt-2 text-2xl sm:text-3xl font-bold text-[#342d28]">
                ₹{currentShop.totalSales.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-[11px] text-[#73685c]">{currentShop.totalOrders} orders</div>
            </div>

            <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#80766d]">
                <span>Platform Comm ({currentShop.commissionRate}%)</span>
                <Coins className="h-4 w-4 text-[#762536]" />
              </div>
              <div className="bf-serif mt-2 text-2xl sm:text-3xl font-bold text-[#762536]">
                -₹{currentShop.totalCommissionEarned.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-[11px] text-[#73685c]">BuildFast marketplace fee</div>
            </div>

            <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#80766d]">
                <span>Your Net Store Earnings</span>
                <CheckCircle2 className="h-4 w-4 text-[#3b7d3c]" />
              </div>
              <div className="bf-serif mt-2 text-2xl sm:text-3xl font-bold text-[#3b7d3c]">
                ₹{netShopEarnings.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-[11px] text-[#3b7d3c]">After commission deduction</div>
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            {hasPartnerAccess ? (
              [
                { id: 'catalog' as const, label: `My Products & Prices (${shopProducts.length})`, Icon: Tag },
                { id: 'orders' as const, label: `Live Store Orders (${shopOrders.length})`, Icon: Package },
                { id: 'earnings' as const, label: 'Commission & Net Payouts', Icon: Coins },
                { id: 'onboard' as const, label: 'Onboard New Store Branch', Icon: Store },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTab(id);
                    setSearchParams(id === 'onboard' ? { tab: 'onboard' } : { shopId: selectedShopId, tab: id });
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                    tab === id
                      ? 'bg-[#762536] text-white shadow-xs'
                      : 'border border-[#e5d8c6] bg-white text-[#4e4238] hover:border-[#b88a4e]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              ))
            ) : (
              [
                { id: 'catalog' as const, label: 'Shop Owner Sign In', Icon: Lock },
                { id: 'onboard' as const, label: 'Register New Hardware Shop + Products', Icon: Store },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTab(id);
                    setSearchParams(id === 'onboard' ? { tab: 'onboard' } : {});
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                    (id === 'onboard' && tab === 'onboard') || (id === 'catalog' && tab !== 'onboard')
                      ? 'bg-[#762536] text-white shadow-xs'
                      : 'border border-[#e5d8c6] bg-white text-[#4e4238] hover:border-[#b88a4e]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              ))
            )}
          </div>

          {hasPartnerAccess && currentShop && tab !== 'onboard' && (
            <Link
              to={`/materials?shopId=${encodeURIComponent(currentShop.id)}`}
              className="text-xs font-bold text-[#762536] hover:underline"
            >
              Preview Storefront as Customer →
            </Link>
          )}
        </div>

        {/* ============================================================ */}
        {/* SECURITY GATE WHEN UNAUTHENTICATED ON PORTAL TABS */}
        {/* ============================================================ */}
        {tab !== 'onboard' && !hasPartnerAccess && (
          <div className="mx-auto max-w-lg rounded-3xl border border-[#e5d8c6] bg-white p-7 sm:p-8 shadow-[0_16px_42px_rgba(39,27,23,0.08)]">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e5d4b8] bg-[#faf5ed] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#762536]">
              <Lock className="h-3.5 w-3.5" />
              <span>Protected Store Owner Portal</span>
            </div>
            <h2 className="bf-serif mt-3 text-2xl sm:text-3xl font-bold text-[#342d28]">
              Sign In to Manage Your Store
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#73685c] leading-relaxed">
              Store catalogs, live customer orders, and net payout ledgers are restricted to verified shop owners.
            </p>

            <form onSubmit={handleOwnerLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#73685c] mb-1.5">
                  Store Phone, Owner Email, or Shop ID
                </label>
                <input
                  value={loginForm.identifier}
                  onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                  placeholder="e.g. 9811422310, owner@shop.in, or sh1"
                  className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#73685c] mb-1.5">
                  Account Password or Security PIN
                </label>
                <div className="relative">
                  <input
                    type={showGateSecret ? 'text' : 'password'}
                    value={loginForm.pin}
                    onChange={(e) => setLoginForm({ ...loginForm, pin: e.target.value })}
                    placeholder="Enter your password or 4-digit PIN"
                    className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] pl-3.5 pr-10 text-sm font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowGateSecret((v) => !v)}
                    aria-label={showGateSecret ? 'Hide password or PIN' : 'Show password or PIN'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#80766d] hover:text-[#342d28]"
                  >
                    {showGateSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginSubmitting}
                className="btn-primary-cta w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] text-sm font-semibold text-white disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>{loginSubmitting ? 'Verifying...' : 'Unlock Store Dashboard'}</span>
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-[#f0e8dc]">
              <div className="font-semibold text-xs text-[#762536] flex items-center justify-between mb-2">
                <span>Demo Store Credentials</span>
                <span className="text-[10px] text-[#80766d]">Click to autofill</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setLoginForm({ identifier: '9811422310', pin: '1234' })}
                  className="w-full text-left py-1.5 px-2.5 rounded-xl border border-[#e5d8c6] bg-[#faf5ed] hover:border-[#762536] text-xs text-[#342d28] transition"
                >
                  🏢 <strong>Agarwal Hardware Depot</strong>: <span className="font-mono text-[#762536]">9811422310</span> / PIN <span className="font-mono text-[#762536]">1234</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLoginForm({ identifier: '9810971240', pin: '1234' })}
                  className="w-full text-left py-1.5 px-2.5 rounded-xl border border-[#e5d8c6] bg-[#faf5ed] hover:border-[#762536] text-xs text-[#342d28] transition"
                >
                  🏪 <strong>Sharma Sanitary &amp; Tiles</strong>: <span className="font-mono text-[#762536]">9810971240</span> / PIN <span className="font-mono text-[#762536]">1234</span>
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#f0e8dc] flex flex-wrap items-center justify-between gap-2 text-xs text-[#80766d]">
              <span>Opening a new hardware supply store?</span>
              <button
                type="button"
                onClick={() => {
                  setTab('onboard');
                  setSearchParams({ tab: 'onboard' });
                }}
                className="font-semibold text-[#762536] hover:underline"
              >
                Register Shop &amp; Products →
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 1: MY PRODUCTS & PRICES (POST-BOARDING MANAGEMENT) */}
        {/* ============================================================ */}
        {tab === 'catalog' && hasPartnerAccess && currentShop && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8c8073]" />
                <input
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder={`Search your ${shopProducts.length} listed products...`}
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] pl-10 pr-4 text-xs sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowTemplatePicker((v) => !v)}
                  className="btn-secondary-subtle inline-flex items-center gap-1.5 rounded-xl border border-[#b88a4e] bg-[#faf5ed] px-4 py-2.5 text-xs font-semibold text-[#762536]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{showTemplatePicker ? 'Hide Standard Catalog' : 'Add from Standard Catalog'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAddItemOpen(true)}
                  className="btn-primary-cta inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-4 py-2.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>+ List Custom Material</span>
                </button>
              </div>
            </div>

            {/* Quick Import Standard Templates into This Store */}
            {showTemplatePicker && (
              <div className="rounded-2xl border border-[#e5d4b8] bg-[#faf5ed] p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="bf-serif text-base font-bold text-[#342d28]">
                      Quick-Add Materials to {currentShop.name}
                    </h3>
                    <p className="text-[11px] text-[#6b5e52]">
                      Click + List to add any material into your store, then customize your price below.
                    </p>
                  </div>
                  <input
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    placeholder="Search cement, TMT 12mm, Fevicol, pipes..."
                    className="h-9 w-full sm:w-64 rounded-xl border border-[#e2d8cb] bg-white px-3 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                  {filteredTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#e5d8c6] bg-white p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#342d28] truncate">{tpl.name}</div>
                        <div className="text-[10.5px] text-[#73685c] truncate">
                          {tpl.brand} • Default ₹{tpl.price} / {tpl.unit}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddTemplateToStore(tpl)}
                        className="shrink-0 rounded-lg bg-[#762536] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#61202e]"
                      >
                        + List
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Editable Store Products Table */}
            {filteredShopProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#eee5d8] bg-white p-12 text-center space-y-3">
                <p className="text-sm text-[#73685c]">
                  No products listed in <strong>{currentShop.name}</strong> yet.
                </p>
                <button
                  type="button"
                  onClick={() => setAddItemOpen(true)}
                  className="btn-primary-cta inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-5 py-2.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  <span>List Your First Product &amp; Price</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#eee5d8] text-[10.5px] uppercase tracking-wider text-[#987047]">
                      <th className="py-2.5 pr-3">Material &amp; Spec</th>
                      <th className="py-2.5 pr-3">Category / Brand</th>
                      <th className="py-2.5 pr-3">Your Store Price (₹)</th>
                      <th className="py-2.5 pr-3">MRP (₹)</th>
                      <th className="py-2.5 pr-3">Stock Qty</th>
                      <th className="py-2.5 text-right">Save / Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2ece1]">
                    {filteredShopProducts.map((p) => {
                      const d = draftEdits[p.id] || {
                        price: String(p.price),
                        mrp: p.mrp ? String(p.mrp) : '',
                        stock: String(p.stock),
                      };
                      return (
                        <tr key={p.id}>
                          <td className="py-3 pr-3 min-w-[230px]">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={p.image}
                                alt={p.name}
                                className="h-10 w-10 rounded-lg object-cover bg-[#faf4ea] border border-[#eee5d8] shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-[#342d28] truncate max-w-[230px]">{p.name}</div>
                                <div className="text-[10.5px] text-[#80766d]">
                                  {p.specBadge || p.unit} • per {p.unit}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <div className="font-semibold text-[#5c5045]">{p.category}</div>
                            <div className="text-[10.5px] text-[#80766d]">{p.brand}</div>
                          </td>
                          <td className="py-3 pr-3">
                            <input
                              type="number"
                              value={d.price}
                              onChange={(e) =>
                                setDraftEdits((prev) => ({
                                  ...prev,
                                  [p.id]: { ...d, price: e.target.value },
                                }))
                              }
                              aria-label={`Store price for ${p.name}`}
                              className="h-8 w-24 rounded-lg border border-[#e2d8cb] bg-[#fffdf9] px-2 font-bold text-[#762536]"
                            />
                          </td>
                          <td className="py-3 pr-3">
                            <input
                              type="number"
                              value={d.mrp}
                              onChange={(e) =>
                                setDraftEdits((prev) => ({
                                  ...prev,
                                  [p.id]: { ...d, mrp: e.target.value },
                                }))
                              }
                              placeholder="MRP"
                              className="h-8 w-20 rounded-lg border border-[#e2d8cb] bg-white px-2 text-[#73685c]"
                            />
                          </td>
                          <td className="py-3 pr-3">
                            <input
                              type="number"
                              value={d.stock}
                              onChange={(e) =>
                                setDraftEdits((prev) => ({
                                  ...prev,
                                  [p.id]: { ...d, stock: e.target.value },
                                }))
                              }
                              aria-label={`Stock for ${p.name}`}
                              className="h-8 w-20 rounded-lg border border-[#e2d8cb] bg-[#fffdf9] px-2 font-semibold"
                            />
                          </td>
                          <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handleSaveProductEdit(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#3b7d3c] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2f6930]"
                            >
                              <Save className="h-3 w-3" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteShopProduct(p)}
                              aria-label={`Remove ${p.name}`}
                              className="inline-flex items-center rounded-lg border border-[#e2d8cb] bg-white p-1.5 text-[#80766d] hover:text-[#dc2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: LIVE STORE ORDERS (SELF-DELIVERY & PAYOUT LEDGER) */}
        {/* ============================================================ */}
        {tab === 'orders' && hasPartnerAccess && currentShop && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="bf-serif text-xl sm:text-2xl font-bold text-[#342d28]">
                Incoming Store Orders ({shopOrders.length})
              </h2>
              <Link to="/admin" className="text-xs font-semibold text-[#762536] hover:underline">
                Open Admin Commission Tower →
              </Link>
            </div>

            {shopOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#eee5d8] bg-white p-12 text-center text-sm text-[#80766d]">
                No orders for {currentShop?.name} yet. Customers selecting this store in {currentShop?.city} will dispatch here.
              </div>
            ) : (
              shopOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#e5d8c6] bg-white p-5 sm:p-6 shadow-2xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bf-serif text-xl font-bold text-[#762536]">{ord.id}</span>
                        <span className="rounded-full bg-[#faf5ed] border border-[#e5d4b8] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#762536]">
                          {ord.status}
                        </span>
                        <span className="rounded-full bg-[#f0f6ee] border border-[#cbe1ca] px-2.5 py-0.5 text-[11px] font-semibold text-[#3b7d3c]">
                          Self-Delivery by Your Store
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#342d28]">
                        Customer: {ord.customerName}
                        {ord.customerPhone && (
                          <span className="ml-2 text-xs text-[#762536]">
                            <Phone className="inline h-3 w-3 mr-0.5" />
                            {ord.customerPhone}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#eee4d6] bg-[#fcfaf6] p-3 text-xs space-y-1 sm:min-w-[265px]">
                      <div className="flex justify-between text-[#5c5045]">
                        <span>Order Total:</span>
                        <strong>₹{ord.total.toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="flex justify-between text-[#762536]">
                        <span>Platform Comm ({ord.commissionRate}%):</span>
                        <strong>-₹{ord.platformCommission.toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="flex justify-between text-[#3b7d3c] border-t border-[#efe6d8] pt-1">
                        <span>Your Net Payout:</span>
                        <strong>₹{ord.shopPayout.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
                    <div className="space-y-3">
                      <div className="rounded-xl border border-[#f0e8dc] bg-[#fffdf9] p-3.5 text-xs space-y-1.5">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#987047]">
                          Load Items &amp; Collection Instructions
                        </div>
                        <ul className="space-y-1 text-[#342d28]">
                          {ord.items.map((item) => (
                            <li key={item.product.id} className="flex justify-between">
                              <span>{item.product.name}</span>
                              <span className="font-bold text-[#762536]">
                                {item.quantity} × {item.product.unit}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <div className="pt-2 border-t border-[#f0e8dc] flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-1 text-[#6b5e52]">
                            <MapPin className="h-3.5 w-3.5 text-[#b88a4e]" />
                            {ord.address}
                          </span>
                          {ord.balanceDueOnDelivery > 0 ? (
                            <span className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 font-bold text-amber-900">
                              Token Paid ₹{ord.tokenPaid.toLocaleString('en-IN')} • COLLECT ₹{ord.balanceDueOnDelivery.toLocaleString('en-IN')} ON SITE
                            </span>
                          ) : (
                            <span className="rounded-lg bg-[#f0f6ee] border border-[#cbe1ca] px-2.5 py-1 font-bold text-[#3b7d3c]">
                              FULLY PREPAID ONLINE (₹{ord.total.toLocaleString('en-IN')}) — Collect ₹0
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { key: 'picked' as const, label: '1. Packed at Store' },
                          { key: 'dispatched' as const, label: '2. Out with Store Tempo' },
                          { key: 'delivered' as const, label: '3. Delivered to Site' },
                        ].map((step) => (
                          <button
                            key={step.key}
                            type="button"
                            onClick={() => handleOrderStep(ord, step.key)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                              ord.status === step.key
                                ? 'bg-[#762536] text-white'
                                : 'border border-[#e2d8cb] bg-[#faf5ed] text-[#4e4238] hover:border-[#b88a4e]'
                            }`}
                          >
                            <Truck className="h-3.5 w-3.5" />
                            <span>{step.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {ord.location && (
                      <SiteLocationMapPicker
                        value={ord.location}
                        city={currentShop?.city || 'Gurugram'}
                        height={180}
                        readOnly
                        onChange={() => {}}
                      />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB: COMMISSION & PAYOUT LEDGER */}
        {/* ============================================================ */}
        {tab === 'earnings' && hasPartnerAccess && currentShop && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#faf5ed] border border-[#e5d4b8] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#762536]">
                  <Coins className="h-3 w-3" />
                  <span>Shop Financials &amp; Commission Ledger</span>
                </span>
                <h2 className="bf-serif mt-1.5 text-2xl font-bold text-[#342d28]">
                  Earnings &amp; Payout Statement
                </h2>
                <p className="text-xs text-[#73685c] mt-0.5">
                  Real-time transparent breakdown of customer orders, BuildFast marketplace fee ({currentShop.commissionRate}%), and your net bank payouts.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-secondary-subtle inline-flex items-center gap-1.5 rounded-xl border border-[#b88a4e] bg-[#faf5ed] px-3.5 py-2 text-xs font-semibold text-[#762536] hover:bg-[#f2e6d3]"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Print Statement</span>
                </button>
              </div>
            </div>

            {/* Payout Schedule Alert */}
            <div className="rounded-2xl border border-[#b8e2b8] bg-[#f0f9f0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#245924]">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#3b7d3c] shrink-0" />
                <div>
                  <span className="font-bold">Next Automated Payout: Wednesday (Direct NEFT/IMPS)</span>
                  <div className="text-[11px] text-[#366836]">
                    Earnings from completed deliveries are aggregated and disbursed directly to your registered bank account every Wednesday.
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#3b7d3c] px-2.5 py-1 text-[11px] font-bold text-white uppercase tracking-wider">
                Payout Active
              </span>
            </div>

            {/* Financial KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
                <div className="text-xs font-semibold text-[#80766d] flex items-center justify-between">
                  <span>Gross Material Sales</span>
                  <IndianRupee className="h-4 w-4 text-[#342d28]" />
                </div>
                <div className="bf-serif mt-2 text-3xl font-bold text-[#342d28]">
                  ₹{currentShop.totalSales.toLocaleString('en-IN')}
                </div>
                <div className="mt-1 text-[11px] text-[#73685c]">
                  Total value of materials sold
                </div>
              </div>

              <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
                <div className="text-xs font-semibold text-[#762536] flex items-center justify-between">
                  <span>Platform Fee ({currentShop.commissionRate}%)</span>
                  <Coins className="h-4 w-4 text-[#762536]" />
                </div>
                <div className="bf-serif mt-2 text-3xl font-bold text-[#762536]">
                  -₹{currentShop.totalCommissionEarned.toLocaleString('en-IN')}
                </div>
                <div className="mt-1 text-[11px] text-[#762536]">
                  BuildFast technology &amp; dispatch fee
                </div>
              </div>

              <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
                <div className="text-xs font-semibold text-[#3b7d3c] flex items-center justify-between">
                  <span>Net Shop Earnings</span>
                  <CheckCircle2 className="h-4 w-4 text-[#3b7d3c]" />
                </div>
                <div className="bf-serif mt-2 text-3xl font-bold text-[#3b7d3c]">
                  ₹{netShopEarnings.toLocaleString('en-IN')}
                </div>
                <div className="mt-1 text-[11px] text-[#3b7d3c]">
                  Your direct take-home earnings
                </div>
              </div>

              <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
                <div className="text-xs font-semibold text-[#80766d] flex items-center justify-between">
                  <span>Orders Fulfilled</span>
                  <Package className="h-4 w-4 text-[#b88a4e]" />
                </div>
                <div className="bf-serif mt-2 text-3xl font-bold text-[#342d28]">
                  {shopOrders.length}
                </div>
                <div className="mt-1 text-[11px] text-[#73685c]">
                  Live customer site deliveries
                </div>
              </div>
            </div>

            {/* Order-by-Order Commission Breakdown Table */}
            <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="bf-serif text-lg font-bold text-[#342d28]">
                  Per-Order Financial Ledger ({shopOrders.length})
                </h3>
                <span className="text-xs text-[#80766d]">Showing live &amp; fulfilled orders</span>
              </div>

              {shopOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#e2d8cb] p-10 text-center text-xs text-[#80766d]">
                  No orders recorded for this store yet. Once customers order materials, your earnings and commission split will appear here in real-time.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#eee4d6]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#faf5ed] text-[#73685c] uppercase text-[10px] tracking-wider font-semibold border-b border-[#eee4d6]">
                      <tr>
                        <th className="py-3 px-3.5">Order ID &amp; Time</th>
                        <th className="py-3 px-3.5">Customer &amp; Site</th>
                        <th className="py-3 px-3.5">Materials Ordered</th>
                        <th className="py-3 px-3.5">Order Total</th>
                        <th className="py-3 px-3.5 text-[#762536]">Comm ({currentShop.commissionRate}%)</th>
                        <th className="py-3 px-3.5 text-[#3b7d3c]">Your Net Payout</th>
                        <th className="py-3 px-3.5">Settlement Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f2ece1]">
                      {shopOrders.map((ord) => {
                        const comm = ord.platformCommission || Math.round(ord.total * (currentShop.commissionRate / 100));
                        const net = ord.total - comm;
                        return (
                          <tr key={ord.id} className="hover:bg-[#fcfaf7]">
                            <td className="py-3 px-3.5 font-mono font-semibold text-[#762536]">
                              {ord.id}
                              <div className="text-[10px] font-sans text-[#80766d]">
                                {new Date(ord.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} at {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </td>
                            <td className="py-3 px-3.5 text-[#342d28]">
                              <div className="font-semibold">{ord.customerName}</div>
                              <div className="text-[10px] text-[#80766d]">{ord.address}</div>
                            </td>
                            <td className="py-3 px-3.5 text-[#5c5045]">
                              {ord.items.map((i) => `${i.product.name} (×${i.quantity})`).join(', ')}
                            </td>
                            <td className="py-3 px-3.5 font-bold text-[#342d28]">
                              ₹{ord.total.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-3.5 font-bold text-[#762536]">
                              -₹{comm.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-3.5 font-bold text-[#3b7d3c]">
                              ₹{net.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-3.5">
                              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${
                                ord.status === 'delivered'
                                  ? 'bg-[#f0f6ee] text-[#3b7d3c]'
                                  : 'bg-amber-50 text-amber-800'
                              }`}>
                                {ord.status === 'delivered' ? 'Settled (Bank)' : 'Processing'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: SHOP OWNER ONBOARDING + INITIAL PRODUCT LISTING */}
        {/* ============================================================ */}
        {tab === 'onboard' && (
          <form onSubmit={handleCompleteOnboarding} className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-6 items-start">
            {/* Step 1: Store Details */}
            <div className="rounded-2xl border border-[#e5d8c6] bg-white p-6 shadow-2xs space-y-4">
              <div>
                <p className="bf-eyebrow">Step 1 • Shop Registration</p>
                <h2 className="bf-serif text-xl font-bold text-[#342d28]">
                  Hardware Store Profile &amp; Fleet
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Hardware Shop Name *
                  </label>
                  <input
                    value={shopForm.name}
                    onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                    placeholder="e.g. Verma Hardware & Sanitary"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Owner Name
                  </label>
                  <input
                    value={shopForm.ownerName}
                    onChange={(e) => setShopForm({ ...shopForm, ownerName: e.target.value })}
                    placeholder="e.g. Rajesh Verma"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Store Phone / WhatsApp *
                  </label>
                  <input
                    value={shopForm.phone}
                    onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                    placeholder="e.g. +91 98114 99001"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    City *
                  </label>
                  <select
                    value={shopForm.city}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setShopForm({ ...shopForm, city: nextCity });
                      const meta = CITIES_LIST.find((c) => c.name === nextCity);
                      if (meta) {
                        setShopPinLoc({ lat: meta.lat, lng: meta.lng, label: `${meta.name} Store Pin` });
                      }
                    }}
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  >
                    {CITIES_LIST.map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Market / Area
                  </label>
                  <input
                    value={shopForm.area}
                    onChange={(e) => setShopForm({ ...shopForm, area: e.target.value })}
                    placeholder="e.g. Sector 44"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Platform Plan
                  </label>
                  <div className="flex h-10 items-center rounded-xl border border-[#e5d4b8] bg-[#faf5ed] px-3 text-xs font-bold text-[#762536]">
                    10% Standard Commission
                  </div>
                </div>
              </div>

              {/* Dedicated Portal Login & PIN Security Setup */}
              <div className="rounded-2xl border border-[#dfc9a6] bg-[#faf5ed] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#762536]">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Shop Owner Login Credentials &amp; PIN Security</span>
                    </div>
                    <p className="text-[11px] text-[#6b5e52] mt-0.5">
                      Use your Phone Number or Email along with your Password or Quick Security PIN to sign in at Shop Portal.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Owner Login Email (Optional ID)
                  </label>
                  <input
                    type="email"
                    value={shopForm.ownerEmail}
                    onChange={(e) => setShopForm({ ...shopForm, ownerEmail: e.target.value })}
                    placeholder="e.g. rajesh@vermahardware.in"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                      Account Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPwd ? 'text' : 'password'}
                        value={shopForm.ownerPassword}
                        onChange={(e) => setShopForm({ ...shopForm, ownerPassword: e.target.value })}
                        placeholder="Min 6 characters"
                        minLength={6}
                        className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white pl-3 pr-9 text-sm font-mono"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPwd((v) => !v)}
                        aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80766d] hover:text-[#342d28]"
                      >
                        {showRegPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                      Confirm Password *
                    </label>
                    <input
                      type={showRegPwd ? 'text' : 'password'}
                      value={shopForm.confirmPassword}
                      onChange={(e) => setShopForm({ ...shopForm, confirmPassword: e.target.value })}
                      placeholder="Re-enter password"
                      minLength={6}
                      className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                      4–6 Digit Quick Security PIN *
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPin ? 'text' : 'password'}
                        inputMode="numeric"
                        value={shopForm.ownerPin}
                        onChange={(e) => setShopForm({ ...shopForm, ownerPin: e.target.value })}
                        placeholder="e.g. 4829"
                        minLength={4}
                        maxLength={6}
                        className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white pl-3 pr-9 text-sm font-mono font-bold text-[#342d28]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPin((v) => !v)}
                        aria-label={showRegPin ? 'Hide security PIN' : 'Show security PIN'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#80766d] hover:text-[#342d28]"
                      >
                        {showRegPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#e5d4b8] bg-white/80 px-3 py-2 text-[11px] text-[#5c5045]">
                    <span className="font-semibold text-[#762536]">Login ID:</span>{' '}
                    {shopForm.phone.trim() || shopForm.ownerEmail.trim() || 'Phone / Email after signup'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Self-Delivery Vehicle
                  </label>
                  <input
                    value={shopForm.deliveryVehicle}
                    onChange={(e) => setShopForm({ ...shopForm, deliveryVehicle: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Avg Dispatch Time (mins)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={60}
                    value={shopForm.avgDeliveryMins}
                    onChange={(e) => setShopForm({ ...shopForm, avgDeliveryMins: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                  Full Shop Address
                </label>
                <input
                  value={shopForm.address}
                  onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
                  placeholder="Plot / SCO No., Street, Landmark"
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1.5">
                  Pin Your Hardware Store on Map (For Customer Distance Sorting)
                </label>
                <SiteLocationMapPicker
                  value={shopPinLoc}
                  city={shopForm.city}
                  height={175}
                  onChange={(loc, addr) => {
                    setShopPinLoc(loc);
                    if (addr && !shopForm.address.trim()) {
                      setShopForm((prev) => ({ ...prev, address: addr }));
                    }
                  }}
                />
              </div>
            </div>

            {/* Step 2: List Products & Custom Store Prices During Onboarding */}
            <div className="rounded-2xl border border-[#e5d8c6] bg-white p-6 shadow-2xs space-y-5">
              <div>
                <p className="bf-eyebrow">Step 2 • Your Live Store Catalog</p>
                <h2 className="bf-serif text-xl font-bold text-[#342d28]">
                  List Products &amp; Set Store Prices ({boardingProducts.length} Added)
                </h2>
                <p className="text-xs text-[#73685c] mt-0.5">
                  Add custom materials or pick from templates and set your own price &amp; stock before going live.
                </p>
              </div>

              {/* Add Custom Material Inline Box */}
              <div className="rounded-xl border border-[#e5d4b8] bg-[#faf5ed] p-4 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#762536]">
                  + Add Custom Store Product
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={customDraftItem.name}
                    onChange={(e) => setCustomDraftItem({ ...customDraftItem, name: e.target.value })}
                    placeholder="Product Name (e.g. UltraTech OPC 53 Bag)"
                    className="h-9 rounded-lg border border-[#e2d8cb] bg-white px-2.5 text-xs"
                  />
                  <select
                    value={customDraftItem.category}
                    onChange={(e) => setCustomDraftItem({ ...customDraftItem, category: e.target.value })}
                    className="h-9 rounded-lg border border-[#e2d8cb] bg-white px-2.5 text-xs"
                  >
                    {CATEGORIES_META.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <input
                    value={customDraftItem.brand}
                    onChange={(e) => setCustomDraftItem({ ...customDraftItem, brand: e.target.value })}
                    placeholder="Brand"
                    className="h-9 rounded-lg border border-[#e2d8cb] bg-white px-2.5 text-xs"
                  />
                  <input
                    value={customDraftItem.specBadge}
                    onChange={(e) => setCustomDraftItem({ ...customDraftItem, specBadge: e.target.value })}
                    placeholder="Size / Grade"
                    className="h-9 rounded-lg border border-[#e2d8cb] bg-white px-2.5 text-xs"
                  />
                  <input
                    type="number"
                    value={customDraftItem.price}
                    onChange={(e) => setCustomDraftItem({ ...customDraftItem, price: e.target.value })}
                    placeholder="Price (₹)"
                    className="h-9 rounded-lg border border-[#e2d8cb] bg-white px-2.5 text-xs font-bold"
                  />
                  <input
                    value={customDraftItem.unit}
                    onChange={(e) => setCustomDraftItem({ ...customDraftItem, unit: e.target.value })}
                    placeholder="Unit"
                    className="h-9 rounded-lg border border-[#e2d8cb] bg-white px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addCustomToBoardingQueue}
                    className="h-9 rounded-lg bg-[#762536] px-3 text-xs font-semibold text-white hover:bg-[#61202e]"
                  >
                    + Add Item
                  </button>
                </div>
              </div>

              {/* Pick from Standard Templates */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#987047]">
                    Or Quick-Pick Standard Materials
                  </span>
                  <input
                    value={onboardTplSearch}
                    onChange={(e) => setOnboardTplSearch(e.target.value)}
                    placeholder="Search cement, steel, tiles..."
                    className="h-8 w-48 rounded-lg border border-[#e2d8cb] bg-[#fffdf9] px-2.5 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {filteredOnboardTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => addTemplateToBoardingQueue(tpl)}
                      className="rounded-lg border border-[#e5d8c6] bg-[#fffdf9] px-2.5 py-1 text-[11px] font-medium text-[#4e4238] hover:border-[#762536] hover:text-[#762536]"
                    >
                      + {tpl.name} (₹{tpl.price})
                    </button>
                  ))}
                </div>
              </div>

              {/* Queued Onboarding Products with Editable Price & Stock */}
              {boardingProducts.length > 0 && (
                <div className="rounded-xl border border-[#eee5d8] bg-[#fcfaf6] p-3 space-y-2 max-h-56 overflow-y-auto">
                  {boardingProducts.map((item, idx) => (
                    <div
                      key={item.key}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#ebe1d2] bg-white p-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-[#342d28] truncate">{item.name}</div>
                        <div className="text-[10.5px] text-[#73685c]">
                          {item.brand} • {item.specBadge} • / {item.unit}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className="text-[10px] text-[#80766d]">₹</label>
                        <input
                          type="number"
                          value={item.price}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setBoardingProducts((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, price: val } : x))
                            );
                          }}
                          className="h-7 w-20 rounded border border-[#e2d8cb] px-1.5 text-xs font-bold text-[#762536]"
                        />
                        <label className="text-[10px] text-[#80766d]">Qty</label>
                        <input
                          type="number"
                          value={item.stock}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setBoardingProducts((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, stock: val } : x))
                            );
                          }}
                          className="h-7 w-16 rounded border border-[#e2d8cb] px-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setBoardingProducts((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-[#80766d] hover:text-[#dc2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                className="btn-primary-cta w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] py-3.5 text-sm font-semibold text-white hover:bg-[#61202e]"
              >
                <Store className="h-4 w-4 text-[#e9d7b9]" />
                <span>Launch Hardware Shop &amp; Publish ({boardingProducts.length} Products)</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Owner Sign-In Modal */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[#271b17]/60 backdrop-blur-xs">
          <form
            onSubmit={handleOwnerLogin}
            role="dialog"
            aria-modal="true"
            aria-label="Shop Owner Sign In"
            className="w-full max-w-md rounded-2xl border border-[#e5d8c6] bg-[#fffdf9] p-6 shadow-2xl space-y-4"
          >
            <div>
              <p className="bf-eyebrow">Shop Owner Account</p>
              <h2 className="bf-serif text-xl font-bold text-[#342d28]">
                Sign In to Your Hardware Store
              </h2>
              <p className="text-xs text-[#73685c] mt-1">
                Enter your registered store phone, email, or Store ID and your password or security PIN.
              </p>
            </div>
            <div className="space-y-3">
              <input
                value={loginForm.identifier}
                onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                placeholder="Phone, Email, or Shop ID (e.g. 9811422310 or sh1)"
                className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
              />
              <input
                type="password"
                value={loginForm.pin}
                onChange={(e) => setLoginForm({ ...loginForm, pin: e.target.value })}
                placeholder="Enter account password or security PIN"
                className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm font-mono"
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  setLoginModalOpen(false);
                  setTab('onboard');
                  setSearchParams({ tab: 'onboard' });
                }}
                className="text-xs font-semibold text-[#762536] hover:underline"
              >
                New owner? Register shop →
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(false)}
                  className="rounded-xl border border-[#e2d8cb] px-4 py-2 text-xs font-semibold text-[#5c5045]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary-cta rounded-xl bg-[#762536] px-5 py-2 text-xs font-semibold text-white"
                >
                  Sign In
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Custom Product Modal (Post-Boarding Store Catalog) */}
      {addItemOpen && currentShop && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[#271b17]/60 backdrop-blur-xs">
          <form
            onSubmit={handleAddCustomStoreItem}
            role="dialog"
            aria-modal="true"
            aria-label="List Custom Store Material"
            className="w-full max-w-md rounded-2xl border border-[#e5d8c6] bg-[#fffdf9] p-6 shadow-2xl space-y-4"
          >
            <div>
              <p className="bf-eyebrow">Store Catalog Listing</p>
              <h2 className="bf-serif text-xl font-bold text-[#342d28]">
                List Material in {currentShop.name}
              </h2>
            </div>
            <div className="space-y-3">
              <input
                value={newSku.name}
                onChange={(e) => setNewSku({ ...newSku, name: e.target.value })}
                placeholder="Product Name (e.g. Ultratech PPC Cement 50kg)"
                className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={newSku.category}
                  onChange={(e) => setNewSku({ ...newSku, category: e.target.value })}
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-xs"
                >
                  {CATEGORIES_META.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <input
                  value={newSku.variantGroup}
                  onChange={(e) => setNewSku({ ...newSku, variantGroup: e.target.value })}
                  placeholder="Type (e.g. Cement)"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={newSku.brand}
                  onChange={(e) => setNewSku({ ...newSku, brand: e.target.value })}
                  placeholder="Brand (e.g. UltraTech)"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-xs"
                />
                <input
                  value={newSku.specBadge}
                  onChange={(e) => setNewSku({ ...newSku, specBadge: e.target.value })}
                  placeholder="Size / Grade (e.g. 50kg OPC)"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-xs"
                />
              </div>
              <div className="grid grid-cols-4 gap-2">
                <input
                  type="number"
                  value={newSku.price}
                  onChange={(e) => setNewSku({ ...newSku, price: e.target.value })}
                  placeholder="Price (₹)"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-2.5 text-xs font-bold"
                />
                <input
                  type="number"
                  value={newSku.mrp}
                  onChange={(e) => setNewSku({ ...newSku, mrp: e.target.value })}
                  placeholder="MRP"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-2.5 text-xs"
                />
                <input
                  value={newSku.unit}
                  onChange={(e) => setNewSku({ ...newSku, unit: e.target.value })}
                  placeholder="Unit"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-2.5 text-xs"
                />
                <input
                  type="number"
                  value={newSku.stock}
                  onChange={(e) => setNewSku({ ...newSku, stock: e.target.value })}
                  placeholder="Stock"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-2.5 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddItemOpen(false)}
                className="rounded-xl border border-[#e2d8cb] px-4 py-2 text-xs font-semibold text-[#5c5045]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary-cta rounded-xl bg-[#762536] px-5 py-2 text-xs font-semibold text-white"
              >
                List on Store Catalog
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};

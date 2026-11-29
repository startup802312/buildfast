import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  Package,
  Truck,
  IndianRupee,
  RefreshCw,
  Plus,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  AlertTriangle,
  Star,
  Store,
  Coins,
  Lock,
  LogOut,
  KeyRound,
  Eye,
} from 'lucide-react';
import { DeliveryAgent, HardwareShop, Order, Product } from '../types';
import { api } from '../services/api';
import { CATEGORIES_META, CITIES_LIST } from '../constants/catalog';
import { SiteLocationMapPicker } from '../components/SiteLocationMapPicker';
import { useAuth } from '../context/AuthContext';

type AdminTab = 'orders' | 'shops' | 'inventory' | 'fleet';

const STATUS_BADGES: Record<Order['status'], string> = {
  confirmed: 'bg-amber-50 text-amber-800 border-amber-200',
  picked: 'bg-sky-50 text-sky-800 border-sky-200',
  dispatched: 'bg-[#faf5ed] text-[#762536] border-[#e5d4b8]',
  delivered: 'bg-[#f0f6ee] text-[#3b7d3c] border-[#cbe1ca]',
};

export const Admin = () => {
  const { authReady, adminSession, loginAdmin, logoutAdmin } = useAuth();
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [shops, setShops] = useState<HardwareShop[]>([]);
  const [shopCityFilter, setShopCityFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [invSearch, setInvSearch] = useState('');
  const [selectedMapOrder, setSelectedMapOrder] = useState<Order | null>(null);

  // Add New Product modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newProd, setNewProd] = useState({
    name: '',
    category: CATEGORIES_META[0].id,
    price: '',
    mrp: '',
    unit: 'bag (50kg)',
    stock: '100',
    brand: '',
    specBadge: 'ISI',
    shopId: '',
  });

  // Add Delivery Agent modal state
  const [addAgentOpen, setAddAgentOpen] = useState(false);
  const [newAgent, setNewAgent] = useState({
    name: '',
    phone: '',
    vehicle: 'Tata Ace Mini Truck',
    zone: CITIES_LIST[0].name,
  });

  // Add City Hardware Shop modal state
  const [addShopOpen, setAddShopOpen] = useState(false);
  const [newShop, setNewShop] = useState({
    name: '',
    ownerName: '',
    ownerEmail: '',
    phone: '',
    ownerPassword: '',
    ownerPin: '',
    city: CITIES_LIST[0].name,
    area: '',
    address: '',
    commissionRate: '10',
    deliveryVehicle: 'Store Tata Ace Gold + Loader',
    avgDeliveryMins: '28',
  });

  // Shop Inspector modal state (Material quantities, orders, commission)
  const [inspectingShop, setInspectingShop] = useState<HardwareShop | null>(null);
  const [inspectingProducts, setInspectingProducts] = useState<Product[]>([]);
  const [inspectingOrders, setInspectingOrders] = useState<Order[]>([]);
  const [inspectingLoading, setInspectingLoading] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'inventory' | 'orders' | 'commission'>('inventory');

  const openShopInspector = async (shop: HardwareShop) => {
    setInspectingShop(shop);
    setInspectorTab('inventory');
    setInspectingLoading(true);
    try {
      const [prodRes, ordRes] = await Promise.all([
        api.getProducts(undefined, undefined, shop.id),
        api.getAllOrders(shop.id, 'admin'),
      ]);
      setInspectingProducts(prodRes.products);
      setInspectingOrders(ordRes);
    } catch {
      toast.error('Failed to load shop details');
    } finally {
      setInspectingLoading(false);
    }
  };

  const handleInspectorStockChange = async (prod: Product, delta: number) => {
    const nextStock = Math.max(0, prod.stock + delta);
    try {
      const updated = await api.updateProduct(prod.id, { stock: nextStock }, 'admin');
      setInspectingProducts((prev) => prev.map((p) => (p.id === prod.id ? updated : p)));
      setProducts((prev) => prev.map((p) => (p.id === prod.id ? updated : p)));
      toast.success(`Updated stock for ${prod.name} (${nextStock} units)`);
    } catch {
      toast.error('Failed to update stock');
    }
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ordRes, prodRes, agRes, shRes] = await Promise.all([
        api.getAllOrders(undefined, 'admin'),
        api.getProducts(),
        api.getAgents('admin'),
        api.getShops({ all: true }, 'admin'),
      ]);
      setOrders(ordRes);
      setProducts(prodRes.products);
      setAgents(agRes);
      setShops(shRes);
      if (!selectedMapOrder && ordRes[0]?.location) {
        setSelectedMapOrder(ordRes[0]);
      }
    } catch {
      toast.error('Unable to reach backend admin APIs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && adminSession) {
      loadAll();
    } else if (authReady) {
      setOrders([]);
      setAgents([]);
      setShops([]);
    }
  }, [authReady, adminSession]);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail.trim() || !adminPasscode) {
      toast.error('Enter your Admin email and security passcode');
      return;
    }
    setAuthSubmitting(true);
    try {
      await loginAdmin(adminEmail.trim(), adminPasscode);
      setAdminPasscode('');
      toast.success('Authenticated as BuildFast Platform Admin');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid Admin credentials');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAssignAgent = async (orderId: string, agentId: string) => {
    if (!agentId) return;
    try {
      const updated = await api.assignOrderAgent(
        orderId,
        agentId,
        agentId === 'SHOP_SELF' ? 'shop_self' : 'platform_agent',
        'admin'
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      const refreshedAgents = await api.getAgents('admin');
      setAgents(refreshedAgents);
      toast.success(
        agentId === 'SHOP_SELF'
          ? `Order ${orderId} set to ${updated.shopName} Self-Delivery`
          : `Assigned ${updated.assignedAgentName} to ${orderId}`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Assignment failed');
    }
  };

  const handleStatusUpdate = async (orderId: string, status: Order['status']) => {
    try {
      const updated = await api.updateOrderStatus(orderId, status, undefined, 'admin');
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      const refreshedAgents = await api.getAgents('admin');
      setAgents(refreshedAgents);
      toast.success(`Order ${orderId} marked ${status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const handleQuickStock = async (prod: Product, nextStock: number) => {
    try {
      const updated = await api.updateProduct(prod.id, { stock: Math.max(0, nextStock) }, 'admin');
      setProducts((prev) => prev.map((p) => (p.id === prod.id ? updated : p)));
      toast.success(`Updated ${prod.name} stock to ${updated.stock}`);
    } catch {
      toast.error('Failed to update stock');
    }
  };

  const handlePriceAdjust = async (prod: Product, priceStr: string) => {
    const val = Number(priceStr);
    if (Number.isNaN(val) || val <= 0) return;
    try {
      const updated = await api.updateProduct(prod.id, { price: val }, 'admin');
      setProducts((prev) => prev.map((p) => (p.id === prod.id ? updated : p)));
      toast.success(`Updated ${prod.name} rate to ₹${val}`);
    } catch {
      toast.error('Failed to update price');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProd.name.trim() || !newProd.price) {
      toast.error('Please enter product name and price');
      return;
    }
    try {
      const catMeta = CATEGORIES_META.find((c) => c.id === newProd.category);
      const created = await api.createProduct(
        {
          name: newProd.name.trim(),
          category: newProd.category,
          price: Number(newProd.price),
          ...(newProd.mrp ? { mrp: Number(newProd.mrp) } : {}),
          unit: newProd.unit.trim() || 'unit',
          stock: Number(newProd.stock) || 100,
          brand: newProd.brand.trim() || 'BuildFast Verified',
          specBadge: newProd.specBadge.trim() || 'ISI',
          image: catMeta?.photo || '/products/cement-opc.jpg',
          ...(newProd.shopId ? { shopId: newProd.shopId } : {}),
        },
        'admin'
      );
      setProducts((prev) => [created, ...prev]);
      setAddModalOpen(false);
      setNewProd({
        name: '',
        category: CATEGORIES_META[0].id,
        price: '',
        mrp: '',
        unit: 'bag (50kg)',
        stock: '100',
        brand: '',
        specBadge: 'ISI',
        shopId: '',
      });
      toast.success(`Added ${created.name} to live catalog`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create material');
    }
  };

  const handleAgentStatus = async (agent: DeliveryAgent, status: DeliveryAgent['status']) => {
    try {
      const updated = await api.updateAgentStatus(agent.id, status, 'admin');
      setAgents((prev) => prev.map((a) => (a.id === agent.id ? updated : a)));
      toast.success(`${agent.name} is now ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update agent status');
    }
  };

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgent.name.trim() || !newAgent.phone.trim()) {
      toast.error('Please enter driver name and phone number');
      return;
    }
    try {
      const created = await api.createAgent(
        {
          name: newAgent.name.trim(),
          phone: newAgent.phone.trim(),
          vehicle: newAgent.vehicle.trim() || 'Tata Ace Mini Truck',
          zone: newAgent.zone,
        },
        'admin'
      );
      setAgents((prev) => [...prev, created]);
      setAddAgentOpen(false);
      setNewAgent({
        name: '',
        phone: '',
        vehicle: 'Tata Ace Mini Truck',
        zone: CITIES_LIST[0].name,
      });
      toast.success(`Added driver ${created.name} (${created.zone}) to active fleet`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add delivery agent');
    }
  };

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShop.name.trim() || !newShop.phone.trim()) {
      toast.error('Please enter hardware shop name and phone');
      return;
    }
    try {
      const { shop: created } = await api.createShop(
        {
          name: newShop.name.trim(),
          ownerName: newShop.ownerName.trim() || 'Store Partner',
          ...(newShop.ownerEmail.trim() ? { ownerEmail: newShop.ownerEmail.trim() } : {}),
          phone: newShop.phone.trim(),
          ...(newShop.ownerPassword.trim() ? { ownerPassword: newShop.ownerPassword.trim() } : {}),
          ...(newShop.ownerPin.trim() ? { ownerPin: newShop.ownerPin.trim() } : {}),
          city: newShop.city,
          area: newShop.area.trim() || `${newShop.city} Hardware Market`,
          address: newShop.address.trim() || `${newShop.area.trim() || 'Main Road'}, ${newShop.city}`,
          commissionRate: Number(newShop.commissionRate) || 10,
          deliveryVehicle: newShop.deliveryVehicle.trim() || 'Store Tempo & Loader',
          avgDeliveryMins: Number(newShop.avgDeliveryMins) || 28,
        },
        'admin'
      );
      setShops((prev) => [created, ...prev]);
      setAddShopOpen(false);
      setTab('shops');
      setNewShop({
        name: '',
        ownerName: '',
        ownerEmail: '',
        phone: '',
        ownerPassword: '',
        ownerPin: '',
        city: CITIES_LIST[0].name,
        area: '',
        address: '',
        commissionRate: '10',
        deliveryVehicle: 'Store Tata Ace Gold + Loader',
        avgDeliveryMins: '28',
      });
      toast.success(`Onboarded ${created.name} (${created.commissionRate}% commission) in ${created.city}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add hardware shop');
    }
  };

  const handleShopCommission = async (shop: HardwareShop, nextRate: number) => {
    try {
      const updated = await api.updateShop(shop.id, { commissionRate: nextRate }, 'admin');
      setShops((prev) => prev.map((s) => (s.id === shop.id ? updated : s)));
      toast.success(`Updated ${shop.name} commission to ${nextRate}%`);
    } catch {
      toast.error('Failed to update shop commission');
    }
  };

  const handleShopStatus = async (shop: HardwareShop, status: HardwareShop['status']) => {
    try {
      const updated = await api.updateShop(shop.id, { status }, 'admin');
      setShops((prev) => prev.map((s) => (s.id === shop.id ? updated : s)));
      toast.success(`${shop.name} marked ${status}`);
    } catch {
      toast.error('Failed to update shop status');
    }
  };

  const kpis = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'delivered').length;
    const totalCommission = shops.reduce((s, sh) => s + sh.totalCommissionEarned, 0);
    const marketplaceGmv = shops.reduce((s, sh) => s + sh.totalSales, 0);
    const openShops = shops.filter((sh) => sh.status !== 'offline').length;
    const orderCommission = orders.reduce((s, o) => s + (o.platformCommission || 0), 0);
    return { activeOrders, totalCommission, marketplaceGmv, openShops, orderCommission };
  }, [orders, shops]);

  const filteredShops = useMemo(() => {
    if (shopCityFilter === 'ALL') return shops;
    return shops.filter((s) => s.city === shopCityFilter);
  }, [shops, shopCityFilter]);

  const filteredProducts = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
    );
  }, [products, invSearch]);

  if (!authReady) {
    return (
      <main className="min-h-screen bg-[#fcfaf7] flex items-center justify-center p-6 text-[#5c5045]">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <RefreshCw className="h-4 w-4 animate-spin text-[#762536]" />
          <span>Verifying security session...</span>
        </div>
      </main>
    );
  }

  if (!adminSession) {
    return (
      <main className="min-h-screen bg-[#fcfaf7] text-[#342d28] py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-[#e5d8c6] bg-white p-7 sm:p-8 shadow-[0_20px_50px_rgba(39,27,23,0.1)]">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e5d4b8] bg-[#faf5ed] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#762536]">
            <Lock className="h-3.5 w-3.5" />
            <span>Restricted Operations Portal</span>
          </div>
          <h1 className="bf-serif mt-3 text-2xl sm:text-3xl font-bold text-[#342d28]">
            Admin &amp; Dispatch Sign In
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#73685c] leading-relaxed">
            Platform revenue, commission ledgers, customer site contacts, and fleet controls are protected. Authenticate with your BuildFast administrator credentials.
          </p>

          <form onSubmit={handleAdminSignIn} className="mt-6 space-y-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#73685c] mb-1.5">
                Administrator Email
              </label>
              <input
                type="email"
                autoComplete="username"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@buildfast.in"
                className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#73685c] mb-1.5">
                Security Passcode
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={adminPasscode}
                onChange={(e) => setAdminPasscode(e.target.value)}
                placeholder="Enter admin passcode"
                className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm font-mono"
                required
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="btn-primary-cta w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] text-sm font-semibold text-white disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              <span>{authSubmitting ? 'Verifying...' : 'Unlock Admin Control Tower'}</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#f0e8dc]">
            <div className="font-semibold text-xs text-[#762536] flex items-center justify-between mb-2">
              <span>Platform Admin Credentials</span>
              <span className="text-[10px] text-[#80766d]">Click to autofill</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setAdminEmail('admin@buildfast.in');
                setAdminPasscode('BuildFast@2026');
              }}
              className="w-full text-left py-2 px-3 rounded-xl border border-[#e5d8c6] bg-[#faf5ed] hover:border-[#762536] text-xs text-[#342d28] transition"
            >
              🛡️ <strong>Global Admin</strong>: <span className="font-mono text-[#762536]">admin@buildfast.in</span> / <span className="font-mono text-[#762536]">BuildFast@2026</span>
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-[#f0e8dc] flex items-center justify-between text-xs text-[#80766d]">
            <span>Hardware store partner?</span>
            <Link to="/partner" className="font-semibold text-[#762536] hover:underline">
              Open Shop Portal →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-10">
        {/* Top Control Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#eee4d6] pb-6 mb-7">
          <div>
            <p className="bf-eyebrow flex items-center gap-1.5">
              <LayoutDashboard className="h-3.5 w-3.5 text-[#b88a4e]" />
              <span>BuildFast Operations Control Tower • {adminSession.email}</span>
            </p>
            <h1 className="bf-section-title mt-1.5 text-3xl sm:text-4xl">
              Admin &amp; Dispatch Panel
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadAll}
              className="btn-secondary-subtle inline-flex items-center gap-1.5 rounded-xl border border-[#e0d6c8] bg-white px-4 py-2.5 text-xs font-semibold text-[#4e4238]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync Data</span>
            </button>
            <Link
              to="/partner"
              className="btn-secondary-subtle inline-flex items-center gap-1.5 rounded-xl border border-[#b88a4e] bg-[#faf5ed] px-4 py-2.5 text-xs font-semibold text-[#762536]"
            >
              <Store className="h-3.5 w-3.5" />
              <span>Shop Partner App</span>
            </Link>
            <button
              type="button"
              onClick={() => setAddShopOpen(true)}
              className="btn-secondary-subtle inline-flex items-center gap-1.5 rounded-xl border border-[#e0d6c8] bg-white px-4 py-2.5 text-xs font-semibold text-[#3b7d3c] hover:border-[#3b7d3c]"
            >
              <Store className="h-3.5 w-3.5" />
              <span>+ Add Hardware Shop</span>
            </button>
            <button
              type="button"
              onClick={() => setAddAgentOpen(true)}
              className="btn-secondary-subtle inline-flex items-center gap-1.5 rounded-xl border border-[#e0d6c8] bg-white px-4 py-2.5 text-xs font-semibold text-[#762536] hover:border-[#b88a4e]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add Delivery Agent</span>
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="btn-primary-cta inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-4 py-2.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Material SKU</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logoutAdmin();
                toast.success('Signed out of Admin Control Tower');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5d4d4] bg-[#fdf4f4] px-3.5 py-2.5 text-xs font-semibold text-[#762536] hover:bg-[#fae8e8]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl border border-[#e5d4b8] bg-[#faf5ed] p-5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-[#762536]">
              <span>Your Commission Earned</span>
              <Coins className="h-4 w-4 text-[#762536]" />
            </div>
            <div className="bf-serif mt-2 text-3xl font-bold text-[#762536]">
              ₹{kpis.totalCommission.toLocaleString('en-IN')}
            </div>
            <div className="mt-1 text-[11px] text-[#5c5045]">
              +₹{kpis.orderCommission.toLocaleString('en-IN')} from live session orders
            </div>
          </div>

          <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-[#80766d]">
              <span>City Store Sales (GMV)</span>
              <IndianRupee className="h-4 w-4 text-[#b88a4e]" />
            </div>
            <div className="bf-serif mt-2 text-3xl font-bold text-[#987047]">
              ₹{kpis.marketplaceGmv.toLocaleString('en-IN')}
            </div>
            <div className="mt-1 text-[11px] text-[#73685c]">
              Self-delivered by city partner shops
            </div>
          </div>

          <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-[#80766d]">
              <span>Partner Hardware Shops</span>
              <Store className="h-4 w-4 text-[#3b7d3c]" />
            </div>
            <div className="bf-serif mt-2 text-3xl font-bold text-[#342d28]">
              {kpis.openShops} / {shops.length}
            </div>
            <div className="mt-1 text-[11px] text-[#3b7d3c]">
              Verified city stores online
            </div>
          </div>

          <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-[#80766d]">
              <span>Live Dispatch Queue</span>
              <Package className="h-4 w-4 text-[#762536]" />
            </div>
            <div className="bf-serif mt-2 text-3xl font-bold text-[#342d28]">
              {kpis.activeOrders} Active
            </div>
            <div className="mt-1 text-[11px] text-[#73685c]">
              {orders.length} orders • {agents.length} backup drivers
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {[
            { id: 'orders' as const, label: `Live Orders (${orders.length})`, Icon: Package },
            { id: 'shops' as const, label: `Hardware Shops (${shops.length})`, Icon: Store },
            { id: 'inventory' as const, label: `Catalog SKUs (${products.length})`, Icon: LayoutDashboard },
            { id: 'fleet' as const, label: `Delivery Agents (${agents.length})`, Icon: Truck },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                tab === id
                  ? 'bg-[#762536] text-white shadow-xs'
                  : 'border border-[#e5d8c6] bg-white text-[#4e4238] hover:border-[#b88a4e]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: ORDERS & DISPATCH */}
        {tab === 'orders' && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-[#eee5d8] bg-white p-12 text-center text-sm text-[#80766d]">
                  No orders yet. Orders placed at checkout appear here immediately.
                </div>
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#f2ece1]">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="bf-serif text-lg font-bold text-[#342d28]">{ord.id}</span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              STATUS_BADGES[ord.status]
                            }`}
                          >
                            {ord.status}
                          </span>
                          {ord.payment && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#faf5ed] border border-[#e5d8c6] px-2.5 py-0.5 text-[11px] font-semibold text-[#762536]">
                              <ShieldCheck className="h-3 w-3 text-[#3b7d3c]" />
                              {ord.balanceDueOnDelivery > 0
                                ? `Token ₹${ord.tokenPaid.toLocaleString('en-IN')} Paid • Due ₹${ord.balanceDueOnDelivery.toLocaleString('en-IN')}`
                                : `Full Paid (${ord.payment.method})`}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-[#73685c]">
                          {ord.customerName} {ord.customerPhone ? `• ${ord.customerPhone}` : ''} •{' '}
                          <strong className="text-[#762536]">{ord.shopName}</strong> ({ord.deliveryBy === 'shop_self' ? 'Shop Self-Delivery' : 'Fleet Driver'})
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-lg font-bold text-[#987047]">
                          ₹{ord.total.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] font-bold text-[#3b7d3c]">
                          Your Comm: ₹{ord.platformCommission?.toLocaleString('en-IN')} ({ord.commissionRate}%)
                        </div>
                      </div>
                    </div>

                    {/* Items & Address */}
                    <div className="text-xs text-[#4e4238] space-y-1.5">
                      <div>
                        <strong>Materials:</strong>{' '}
                        {ord.items.map((i) => `${i.quantity}× ${i.product.name}`).join(', ')}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[#6b5e52]">
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="h-3.5 w-3.5 text-[#b88a4e] shrink-0" />
                          <span className="truncate">{ord.address}</span>
                        </span>
                        {ord.location && (
                          <button
                            type="button"
                            onClick={() => setSelectedMapOrder(ord)}
                            className="shrink-0 font-semibold text-[#762536] underline"
                          >
                            View Pin
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Controls: Assign Agent + Status Stepper */}
                    <div className="pt-3 border-t border-[#f2ece1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-[#987047] shrink-0" />
                        <select
                          value={ord.deliveryBy === 'shop_self' ? 'SHOP_SELF' : ord.assignedAgentId || ''}
                          onChange={(e) => handleAssignAgent(ord.id, e.target.value)}
                          className="h-9 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-xs font-semibold text-[#342d28]"
                        >
                          <option value="SHOP_SELF">Shop Self-Delivery ({ord.shopName})</option>
                          {agents.map((ag) => (
                            <option key={ag.id} value={ag.id}>
                              Backup Driver: {ag.name} ({ag.zone})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['confirmed', 'picked', 'dispatched', 'delivered'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleStatusUpdate(ord.id, st)}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold capitalize transition ${
                              ord.status === st
                                ? 'bg-[#762536] text-white'
                                : 'border border-[#e5d8c6] bg-[#faf5ed] text-[#4e4238] hover:border-[#b88a4e]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Live Map Preview Sidebar */}
            <div className="rounded-2xl border border-[#e5d8c6] bg-white p-5 shadow-2xs lg:sticky lg:top-32">
              <p className="bf-eyebrow">Live Dispatch GPS</p>
              <h2 className="bf-serif text-lg font-bold text-[#342d28] mb-3">
                {selectedMapOrder ? `${selectedMapOrder.id} Site Pin` : 'Active Site Drop-Off'}
              </h2>
              {selectedMapOrder?.location ? (
                <SiteLocationMapPicker
                  value={selectedMapOrder.location}
                  city="Gurugram"
                  height={280}
                  readOnly
                  onChange={() => {}}
                />
              ) : (
                <div className="rounded-xl border border-[#eee4d6] bg-[#faf5ed] p-8 text-center text-xs text-[#80766d]">
                  Click &ldquo;View Pin&rdquo; on any order with GPS coordinates to inspect its delivery zone.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: INVENTORY & PRICING */}
        {tab === 'inventory' && (
          <div className="rounded-2xl border border-[#eee5d8] bg-white p-5 sm:p-6 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a7f74]" />
                <input
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Filter SKUs by name, category, or brand..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] text-xs sm:text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New SKU</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#eee4d6] text-[11px] uppercase tracking-wider text-[#987047]">
                    <th className="py-3 pr-4">Material</th>
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4">Unit Price (₹)</th>
                    <th className="py-3 pr-4">Yard Stock</th>
                    <th className="py-3 text-right">Quick Stock Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f4ede3]">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#fcfaf6]">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-10 w-12 rounded-lg object-cover border border-[#eee4d6] shrink-0"
                          />
                          <div>
                            <div className="font-semibold text-[#342d28]">{p.name}</div>
                            <div className="text-[11px] text-[#80766d]">{p.brand} • {p.unit}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#6b5e52]">{p.category}</td>
                      <td className="py-3 pr-4">
                        <input
                          type="number"
                          defaultValue={p.price}
                          onBlur={(e) => {
                            if (Number(e.target.value) !== p.price) {
                              handlePriceAdjust(p, e.target.value);
                            }
                          }}
                          className="w-24 h-8 rounded-lg border border-[#e2d8cb] bg-white px-2 text-xs font-bold text-[#987047]"
                        />
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            p.stock === 0
                              ? 'bg-red-50 text-red-700'
                              : p.stock < 70
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-[#f0f6ee] text-[#3b7d3c]'
                          }`}
                        >
                          {p.stock}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleQuickStock(p, p.stock + 50)}
                          className="rounded-lg border border-[#e2d8cb] bg-[#faf5ed] px-2.5 py-1 text-[11px] font-semibold text-[#762536] hover:border-[#b88a4e]"
                        >
                          +50 Stock
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickStock(p, 0)}
                          className="rounded-lg border border-[#e2d8cb] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#80766d] hover:text-[#dc2626]"
                        >
                          Mark Out
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: HARDWARE SHOPS & COMMISSIONS */}
        {tab === 'shops' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
              <div>
                <h2 className="bf-serif text-lg font-bold text-[#342d28]">
                  City Partner Hardware Shops ({filteredShops.length})
                </h2>
                <p className="text-xs text-[#73685c] mt-0.5">
                  Onboard hardware stores across cities, adjust your Zomato-style platform commission %, and track net payouts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={shopCityFilter}
                  onChange={(e) => setShopCityFilter(e.target.value)}
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-xs font-semibold text-[#342d28]"
                >
                  <option value="ALL">All Cities ({shops.length})</option>
                  {CITIES_LIST.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setAddShopOpen(true)}
                  className="btn-primary-cta inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-4 py-2.5 text-xs font-semibold text-white"
                >
                  <Store className="h-3.5 w-3.5" />
                  <span>+ Add Hardware Shop</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredShops.map((sh) => (
                <div
                  key={sh.id}
                  className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="bf-serif text-lg font-bold text-[#342d28]">{sh.name}</h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#faf5ed] px-2 py-0.5 text-[11px] font-semibold text-[#987047]">
                          <Star className="h-3 w-3 fill-[#b88a4e] text-[#b88a4e]" />
                          {sh.rating}
                        </span>
                      </div>
                      <p className="text-xs text-[#6b5e52] mt-1">
                        {sh.ownerName} • {sh.area}, {sh.city} • {sh.phone}
                      </p>
                      <p className="text-xs text-[#80766d] mt-0.5">
                        Self-Delivery: {sh.deliveryVehicle} (~{sh.avgDeliveryMins} mins)
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase ${
                        sh.status === 'open'
                          ? 'bg-[#f0f6ee] text-[#3b7d3c]'
                          : sh.status === 'busy'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {sh.status}
                    </span>
                  </div>

                  {/* Commission & Sales Ledger Strip */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#f0e8dc] bg-[#fcfaf6] p-3 text-xs">
                    <div>
                      <div className="text-[10px] uppercase text-[#80766d] font-semibold">Gross Sales</div>
                      <div className="font-bold text-[#342d28] mt-0.5">₹{sh.totalSales.toLocaleString('en-IN')}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[#762536] font-semibold">
                        Your Comm ({sh.commissionRate}%)
                      </div>
                      <div className="font-bold text-[#762536] mt-0.5">
                        ₹{sh.totalCommissionEarned.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[#3b7d3c] font-semibold">Shop Net</div>
                      <div className="font-bold text-[#3b7d3c] mt-0.5">
                        ₹{(sh.totalSales - sh.totalCommissionEarned).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  {/* Controls: Commission Rate + Status + Partner Console */}
                  <div className="pt-2 border-t border-[#f2ece1] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[10.5px] font-semibold text-[#73685c] mr-1">Comm:</span>
                      {[8, 10, 12, 15].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => handleShopCommission(sh, pct)}
                          className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                            sh.commissionRate === pct
                              ? 'bg-[#762536] text-white'
                              : 'border border-[#e5d8c6] bg-[#faf5ed] text-[#4e4238]'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {(['open', 'busy', 'offline'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleShopStatus(sh, st)}
                          className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold capitalize ${
                            sh.status === st
                              ? 'bg-[#342d28] text-white'
                              : 'border border-[#e5d8c6] bg-white text-[#5c5045]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => openShopInspector(sh)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#b88a4e] bg-[#faf5ed] px-2.5 py-1 text-[11px] font-bold text-[#762536] hover:bg-[#f2e6d3]"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Inspect Stock &amp; Orders</span>
                      </button>
                      <Link
                        to={`/partner?shopId=${sh.id}`}
                        className="text-xs font-semibold text-[#762536] hover:underline ml-1"
                      >
                        Partner View →
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: FLEET AGENTS */}
        {tab === 'fleet' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs">
              <div>
                <h2 className="bf-serif text-lg font-bold text-[#342d28]">
                  Active Delivery Fleet ({agents.length} Drivers)
                </h2>
                <p className="text-xs text-[#73685c] mt-0.5">
                  Onboard drivers here — they appear immediately in Live Orders assignment dropdowns and on the /agent console.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddAgentOpen(true)}
                className="btn-primary-cta inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-4 py-2.5 text-xs font-semibold text-white shrink-0"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>+ Add Delivery Agent</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {agents.map((ag) => (
              <div
                key={ag.id}
                className="rounded-2xl border border-[#eee5d8] bg-white p-5 shadow-2xs flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="bf-serif text-lg font-bold text-[#342d28]">{ag.name}</h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#faf5ed] px-2 py-0.5 text-[11px] font-semibold text-[#987047]">
                        <Star className="h-3 w-3 fill-[#b88a4e] text-[#b88a4e]" />
                        {ag.rating}
                      </span>
                    </div>
                    <p className="text-xs text-[#6b5e52] mt-1">{ag.vehicle}</p>
                    <p className="text-xs text-[#80766d] mt-0.5">
                      {ag.zone} • {ag.phone} • {ag.completedDeliveries} completed drops
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase ${
                      ag.status === 'available'
                        ? 'bg-[#f0f6ee] text-[#3b7d3c]'
                        : ag.status === 'on_delivery'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {ag.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="pt-3 border-t border-[#f2ece1] flex items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {(['available', 'on_delivery', 'offline'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleAgentStatus(ag, st)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize ${
                          ag.status === st
                            ? 'bg-[#762536] text-white'
                            : 'border border-[#e5d8c6] bg-[#faf5ed] text-[#4e4238]'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                  <Link
                    to={`/agent?id=${ag.id}`}
                    className="text-xs font-semibold text-[#762536] hover:underline"
                  >
                    Open Driver View →
                  </Link>
                </div>
              </div>
            ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Material Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[#271b17]/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateProduct}
            role="dialog"
            aria-modal="true"
            aria-label="Add New Material SKU"
            className="w-full max-w-md rounded-2xl border border-[#e5d8c6] bg-[#fffdf9] p-6 shadow-2xl space-y-4"
          >
            <h2 className="bf-serif text-xl font-bold text-[#342d28]">Add New Construction Material</h2>
            <div className="space-y-3">
              <input
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                placeholder="Material Name (e.g. Ultratech Weather Plus)"
                className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
              />
              <select
                value={newProd.category}
                onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
              >
                {CATEGORIES_META.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                  placeholder="Price (₹)"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
                <input
                  type="number"
                  value={newProd.mrp}
                  onChange={(e) => setNewProd({ ...newProd, mrp: e.target.value })}
                  placeholder="MRP (optional)"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={newProd.unit}
                  onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })}
                  placeholder="Unit (e.g. bag 50kg)"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
                <input
                  type="number"
                  value={newProd.stock}
                  onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })}
                  placeholder="Initial Stock"
                  className="h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
              </div>
              <select
                value={newProd.shopId}
                onChange={(e) => setNewProd({ ...newProd, shopId: e.target.value })}
                className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
              >
                <option value="">All City Partner Stores (Shared Catalog)</option>
                {shops.map((sh) => (
                  <option key={sh.id} value={sh.id}>{sh.name} ({sh.city})</option>
                ))}
              </select>
              <input
                value={newProd.brand}
                onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                placeholder="Brand (e.g. UltraTech)"
                className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-xl border border-[#e2d8cb] px-4 py-2 text-xs font-semibold text-[#5c5045]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary-cta inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-5 py-2 text-xs font-semibold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Add to Catalog</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Delivery Agent Modal */}
      {addAgentOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[#271b17]/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateAgent}
            role="dialog"
            aria-modal="true"
            aria-label="Add New Delivery Agent"
            className="w-full max-w-md rounded-2xl border border-[#e5d8c6] bg-[#fffdf9] p-6 shadow-2xl space-y-4"
          >
            <div>
              <p className="bf-eyebrow">Fleet Onboarding</p>
              <h2 className="bf-serif text-xl font-bold text-[#342d28] mt-1">Add New Delivery Agent</h2>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#73685c] mb-1">
                  Driver Full Name
                </label>
                <input
                  value={newAgent.name}
                  onChange={(e) => setNewAgent({ ...newAgent, name: e.target.value })}
                  placeholder="e.g. Vikram Chauhan"
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#73685c] mb-1">
                  Mobile Number
                </label>
                <input
                  value={newAgent.phone}
                  onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })}
                  placeholder="e.g. +91 98112 45890"
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#73685c] mb-1">
                  Vehicle &amp; Plate No.
                </label>
                <input
                  value={newAgent.vehicle}
                  onChange={(e) => setNewAgent({ ...newAgent, vehicle: e.target.value })}
                  placeholder="e.g. Tata Ace Gold (HR-26-DK-4421)"
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {['Tata Ace Mini Truck', 'Mahindra Bolero Pickup', 'Ashok Leyland Dost', 'Eicher 14ft Flatbed'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setNewAgent({ ...newAgent, vehicle: v })}
                      className="rounded-lg border border-[#e5d8c6] bg-[#faf5ed] px-2 py-0.5 text-[10.5px] font-semibold text-[#5c5045] hover:border-[#b88a4e]"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#73685c] mb-1">
                  Primary Dispatch City
                </label>
                <select
                  value={newAgent.zone}
                  onChange={(e) => setNewAgent({ ...newAgent, zone: e.target.value })}
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                >
                  {CITIES_LIST.map((c) => (
                    <option key={c.name} value={c.name}>{c.name} ({c.zone})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddAgentOpen(false)}
                className="rounded-xl border border-[#e2d8cb] px-4 py-2 text-xs font-semibold text-[#5c5045]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary-cta inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-5 py-2 text-xs font-semibold text-white"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Add to Fleet</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add City Hardware Shop Modal */}
      {addShopOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[#271b17]/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateShop}
            role="dialog"
            aria-modal="true"
            aria-label="Add City Hardware Shop"
            className="w-full max-w-lg rounded-2xl border border-[#e5d8c6] bg-[#fffdf9] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div>
              <p className="bf-eyebrow">Zomato-Style Store Onboarding</p>
              <h2 className="bf-serif text-xl font-bold text-[#342d28] mt-1">
                Add City Hardware Shop Partner
              </h2>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Hardware Shop Name *
                  </label>
                  <input
                    value={newShop.name}
                    onChange={(e) => setNewShop({ ...newShop, name: e.target.value })}
                    placeholder="e.g. Mittal Sanitary & Hardware"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Owner Name
                  </label>
                  <input
                    value={newShop.ownerName}
                    onChange={(e) => setNewShop({ ...newShop, ownerName: e.target.value })}
                    placeholder="e.g. Sanjay Mittal"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Shop Mobile / WhatsApp *
                  </label>
                  <input
                    value={newShop.phone}
                    onChange={(e) => setNewShop({ ...newShop, phone: e.target.value })}
                    placeholder="e.g. +91 98115 22040"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    City *
                  </label>
                  <select
                    value={newShop.city}
                    onChange={(e) => setNewShop({ ...newShop, city: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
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
                    Market / Locality
                  </label>
                  <input
                    value={newShop.area}
                    onChange={(e) => setNewShop({ ...newShop, area: e.target.value })}
                    placeholder="e.g. Sector 29 Marble Market"
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                    Your Commission %
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={35}
                    value={newShop.commissionRate}
                    onChange={(e) => setNewShop({ ...newShop, commissionRate: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm font-bold text-[#762536]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                  Shop Self-Delivery Fleet
                </label>
                <input
                  value={newShop.deliveryVehicle}
                  onChange={(e) => setNewShop({ ...newShop, deliveryVehicle: e.target.value })}
                  placeholder="e.g. Store Tata Ace Gold + E-Rickshaw Loader"
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#73685c] mb-1">
                  Shop Full Address
                </label>
                <input
                  value={newShop.address}
                  onChange={(e) => setNewShop({ ...newShop, address: e.target.value })}
                  placeholder="Shop 12, Near Main Crossing, Gurugram"
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-sm"
                />
              </div>

              <div className="rounded-xl border border-[#e5d4b8] bg-[#faf5ed] p-3 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#762536]">
                  Owner Portal Login Security
                </div>
                <input
                  type="email"
                  value={newShop.ownerEmail}
                  onChange={(e) => setNewShop({ ...newShop, ownerEmail: e.target.value })}
                  placeholder="Owner Login Email (optional)"
                  className="w-full h-9 rounded-lg border border-[#e2d8cb] bg-white px-3 text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="password"
                    value={newShop.ownerPassword}
                    onChange={(e) => setNewShop({ ...newShop, ownerPassword: e.target.value })}
                    placeholder="Account Password (min 6 chars)"
                    className="h-9 rounded-lg border border-[#e2d8cb] bg-white px-3 text-xs font-mono"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={newShop.ownerPin}
                    onChange={(e) => setNewShop({ ...newShop, ownerPin: e.target.value })}
                    placeholder="4–6 Digit PIN (default 1234)"
                    maxLength={6}
                    className="h-9 rounded-lg border border-[#e2d8cb] bg-white px-3 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddShopOpen(false)}
                className="rounded-xl border border-[#e2d8cb] px-4 py-2 text-xs font-semibold text-[#5c5045]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary-cta inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-5 py-2 text-xs font-semibold text-white"
              >
                <Store className="h-3.5 w-3.5" />
                <span>Onboard Hardware Shop</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SHOP INSPECTOR MODAL (Stock quantities, store orders, commission breakdown) */}
      {inspectingShop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border border-[#e5d8c6] bg-white p-6 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#f0e8dc] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#faf5ed] border border-[#e5d4b8] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#762536]">
                    <Store className="h-3 w-3" />
                    <span>Store Control Tower</span>
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    inspectingShop.status === 'open' ? 'bg-[#f0f6ee] text-[#3b7d3c]' : 'bg-amber-50 text-amber-800'
                  }`}>
                    {inspectingShop.status}
                  </span>
                </div>
                <h2 className="bf-serif mt-1 text-2xl font-bold text-[#342d28]">{inspectingShop.name}</h2>
                <p className="text-xs text-[#73685c] mt-0.5">
                  Owner: {inspectingShop.ownerName} • {inspectingShop.phone} • {inspectingShop.area}, {inspectingShop.city}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/partner?shopId=${inspectingShop.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#762536] bg-[#faf5ed] px-3.5 py-2 text-xs font-semibold text-[#762536] hover:bg-[#f2e6d3]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Open in Shop Portal →</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setInspectingShop(null)}
                  className="h-8 w-8 rounded-full border border-[#e2d8cb] flex items-center justify-center text-[#80766d] hover:bg-neutral-100"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Inspector Tabs */}
            <div className="flex items-center gap-2 border-b border-[#f0e8dc] py-3">
              <button
                type="button"
                onClick={() => setInspectorTab('inventory')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  inspectorTab === 'inventory' ? 'bg-[#762536] text-white shadow-xs' : 'bg-[#faf5ed] text-[#4e4238] border border-[#e5d8c6]'
                }`}
              >
                📦 Material Stock ({inspectingProducts.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('orders')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  inspectorTab === 'orders' ? 'bg-[#762536] text-white shadow-xs' : 'bg-[#faf5ed] text-[#4e4238] border border-[#e5d8c6]'
                }`}
              >
                📋 Store Orders ({inspectingOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('commission')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  inspectorTab === 'commission' ? 'bg-[#762536] text-white shadow-xs' : 'bg-[#faf5ed] text-[#4e4238] border border-[#e5d8c6]'
                }`}
              >
                💰 Commission &amp; Payout Ledger
              </button>
            </div>

            {/* Inspector Body */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {inspectingLoading ? (
                <div className="py-12 text-center text-xs text-[#80766d] flex items-center justify-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin text-[#762536]" />
                  <span>Loading store details...</span>
                </div>
              ) : inspectorTab === 'inventory' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#73685c]">
                    <span>Materials currently listed and stocked in <strong>{inspectingShop.name}</strong></span>
                    <span className="font-semibold">{inspectingProducts.length} Listed Materials</span>
                  </div>
                  {inspectingProducts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#e2d8cb] p-8 text-center text-xs text-[#80766d]">
                      No materials currently listed for this shop.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#eee4d6]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#faf5ed] text-[#73685c] uppercase text-[10px] tracking-wider font-semibold border-b border-[#eee4d6]">
                          <tr>
                            <th className="py-2.5 px-3">Material</th>
                            <th className="py-2.5 px-3">Category</th>
                            <th className="py-2.5 px-3">Price / Unit</th>
                            <th className="py-2.5 px-3">Stock Units</th>
                            <th className="py-2.5 px-3 text-right">Quick Stock Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f2ece1]">
                          {inspectingProducts.map((p) => (
                            <tr key={p.id} className="hover:bg-[#fcfaf7]">
                              <td className="py-2.5 px-3 font-semibold text-[#342d28]">
                                <div>{p.name}</div>
                                <div className="text-[10px] text-[#80766d]">{p.brand} • {p.specBadge}</div>
                              </td>
                              <td className="py-2.5 px-3 text-[#5c5045]">{p.category}</td>
                              <td className="py-2.5 px-3 font-semibold text-[#762536]">
                                ₹{p.price.toLocaleString('en-IN')}{' '}
                                <span className="text-[10px] text-[#80766d] font-normal">/{p.unit}</span>
                              </td>
                              <td className="py-2.5 px-3">
                                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                  p.stock === 0 ? 'bg-red-50 text-red-700' : p.stock < 50 ? 'bg-amber-50 text-amber-800' : 'bg-[#f0f6ee] text-[#3b7d3c]'
                                }`}>
                                  {p.stock} {p.unit}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleInspectorStockChange(p, 50)}
                                  className="rounded-lg border border-[#e2d8cb] bg-[#faf5ed] px-2 py-1 text-[11px] font-semibold text-[#762536] hover:border-[#b88a4e]"
                                >
                                  +50
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleInspectorStockChange(p, -10)}
                                  className="rounded-lg border border-[#e2d8cb] bg-white px-2 py-1 text-[11px] font-semibold text-[#5c5045]"
                                >
                                  -10
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleInspectorStockChange(p, -p.stock)}
                                  className="rounded-lg border border-[#e2d8cb] bg-white px-2 py-1 text-[11px] font-semibold text-rose-700"
                                >
                                  Mark Out
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : inspectorTab === 'orders' ? (
                <div className="space-y-3">
                  <div className="text-xs text-[#73685c]">
                    Orders fulfilled by <strong>{inspectingShop.name}</strong>
                  </div>
                  {inspectingOrders.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#e2d8cb] p-8 text-center text-xs text-[#80766d]">
                      No orders placed with this shop yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#eee4d6]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#faf5ed] text-[#73685c] uppercase text-[10px] tracking-wider font-semibold border-b border-[#eee4d6]">
                          <tr>
                            <th className="py-2.5 px-3">Order ID &amp; Time</th>
                            <th className="py-2.5 px-3">Customer &amp; Site</th>
                            <th className="py-2.5 px-3">Items</th>
                            <th className="py-2.5 px-3">Total Amount</th>
                            <th className="py-2.5 px-3">Platform Comm</th>
                            <th className="py-2.5 px-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f2ece1]">
                          {inspectingOrders.map((ord) => (
                            <tr key={ord.id} className="hover:bg-[#fcfaf7]">
                              <td className="py-2.5 px-3 font-mono font-semibold text-[#762536]">
                                {ord.id}
                                <div className="text-[10px] font-sans text-[#80766d]">
                                  {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-[#342d28]">
                                <div className="font-semibold">{ord.customerName}</div>
                                <div className="text-[10px] text-[#80766d]">{ord.address}</div>
                              </td>
                              <td className="py-2.5 px-3 text-[#5c5045]">
                                {ord.items.map((i) => `${i.product.name} (×${i.quantity})`).join(', ')}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-[#342d28]">
                                ₹{ord.total.toLocaleString('en-IN')}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-[#762536]">
                                ₹{(ord.platformCommission || Math.round(ord.total * (inspectingShop.commissionRate / 100))).toLocaleString('en-IN')}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  ord.status === 'delivered' ? 'bg-[#f0f6ee] text-[#3b7d3c]' : 'bg-amber-50 text-amber-800'
                                }`}>
                                  {ord.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#eee4d6] bg-[#faf5ed] p-3 text-xs">
                      <div className="text-[10px] uppercase text-[#80766d] font-semibold">Gross Material Sales</div>
                      <div className="font-bold text-lg text-[#342d28] mt-1">₹{inspectingShop.totalSales.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-[#80766d] mt-0.5">{inspectingShop.totalOrders} total orders</div>
                    </div>
                    <div className="rounded-xl border border-[#eee4d6] bg-[#faf5ed] p-3 text-xs">
                      <div className="text-[10px] uppercase text-[#762536] font-semibold">
                        BuildFast Commission ({inspectingShop.commissionRate}%)
                      </div>
                      <div className="font-bold text-lg text-[#762536] mt-1">
                        ₹{inspectingShop.totalCommissionEarned.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-[#762536] mt-0.5">Platform retained revenue</div>
                    </div>
                    <div className="rounded-xl border border-[#eee4d6] bg-[#faf5ed] p-3 text-xs">
                      <div className="text-[10px] uppercase text-[#3b7d3c] font-semibold">Store Net Payout</div>
                      <div className="font-bold text-lg text-[#3b7d3c] mt-1">
                        ₹{(inspectingShop.totalSales - inspectingShop.totalCommissionEarned).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-[#3b7d3c] mt-0.5">Disbursed to shop account</div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#e5d4b8] bg-[#fcfaf7] p-4 text-xs space-y-2">
                    <div className="font-semibold text-[#342d28]">Adjust Platform Commission Rate for this Store:</div>
                    <div className="flex items-center gap-2">
                      {[8, 10, 12, 15, 18].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            handleShopCommission(inspectingShop, pct);
                            setInspectingShop({ ...inspectingShop, commissionRate: pct });
                          }}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            inspectingShop.commissionRate === pct
                              ? 'bg-[#762536] text-white shadow-xs'
                              : 'border border-[#e5d8c6] bg-white text-[#4e4238]'
                          }`}
                        >
                          {pct}% Commission
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-[#80766d] mt-1">
                      Platform commission is automatically deducted per order, providing live settlement tracking.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Sparkles,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Award,
  Tag,
  Headset,
  Zap,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  Clock,
  Truck,
  Calculator,
  Sliders,
  Layers,
  Activity,
  CheckCircle2,
  PhoneCall,
  ShoppingCart,
  Compass,
  FileSpreadsheet,
  Store,
  Navigation,
} from 'lucide-react';
import { Product } from '../types';
import { api } from '../services/api';
import { ProductCard } from '../components/ProductCard';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { MarketplaceSearchSortBar } from '../components/MarketplaceSearchSortBar';
import { Hero3DScene } from '../components/Hero3DScene';
import { CATEGORIES_META, CITIES_LIST } from '../constants/catalog';
import { useLocationZone } from '../context/LocationContext';
import { useCart } from '../context/CartContext';

const QUICK_SEARCHES = [
  'OPC 53 Cement',
  'BWP Marine Plywood',
  'Fevicol Wood Adhesive',
  'Polymer Tile Adhesive',
];

type CalcStage = 'slab' | 'masonry' | 'interiors' | 'turnkey';
type CalcTier = 'standard' | 'premium';

interface StageConfig {
  id: CalcStage;
  label: string;
  tagline: string;
  factors: Array<{ productId: string; per100SqFt: number; label: string }>;
}

const STAGE_CONFIGS: StageConfig[] = [
  {
    id: 'slab',
    label: 'Foundation & RCC Slab',
    tagline: 'Structural concrete, TMT reinforcement & aggregates',
    factors: [
      { productId: 'p1', per100SqFt: 8, label: 'OPC 53 Cement' },
      { productId: 'p4', per100SqFt: 35, label: 'TMT Steel 10mm' },
      { productId: 'p11', per100SqFt: 0.4, label: 'M-Sand' },
      { productId: 'p12', per100SqFt: 0.5, label: '20mm Aggregate' },
    ],
  },
  {
    id: 'masonry',
    label: 'Walls, Bricks & Plaster',
    tagline: 'AAC blocks or red clay bricks with PPC mortar & sand',
    factors: [
      { productId: 'p8', per100SqFt: 45, label: 'AAC Blocks 200mm' },
      { productId: 'p2', per100SqFt: 5, label: 'PPC Cement' },
      { productId: 'p10', per100SqFt: 0.35, label: 'River Sand (Reti)' },
    ],
  },
  {
    id: 'interiors',
    label: 'Tiling, Woodwork & Paint',
    tagline: 'Tile adhesive, BWP plywood, Fevicol SH & exterior emulsion',
    factors: [
      { productId: 'p23', per100SqFt: 4, label: 'Polymer Tile Adhesive' },
      { productId: 'p25', per100SqFt: 2, label: 'BWP Marine Plywood' },
      { productId: 'p27', per100SqFt: 1, label: 'Fevicol SH (5kg)' },
      { productId: 'p28', per100SqFt: 2, label: 'Acrylic Wall Putty' },
    ],
  },
  {
    id: 'turnkey',
    label: 'Complete Core Supply',
    tagline: 'End-to-end structural, MEP & waterproofing bundle',
    factors: [
      { productId: 'p1', per100SqFt: 9, label: 'OPC 53 Cement' },
      { productId: 'p5', per100SqFt: 38, label: 'TMT Steel 16mm' },
      { productId: 'p8', per100SqFt: 40, label: 'AAC Blocks' },
      { productId: 'p18', per100SqFt: 1, label: 'Dr. Fixit Waterproofing' },
    ],
  },
];

const BPI_TABS = [
  {
    id: 'structural',
    label: 'Structural Core',
    score: 98,
    summary: 'Lab-tested IS 12269 cement & Fe500D TMT bars with zero batch adulteration.',
    metrics: [
      { name: 'Dispatch Speed (< 60 Mins)', buildfast: 97, traditional: 32 },
      { name: 'Grade & Weight Accuracy', buildfast: 100, traditional: 68 },
      { name: 'Zero Site Wait Efficiency', buildfast: 96, traditional: 45 },
      { name: 'BOQ Budget Predictability', buildfast: 99, traditional: 61 },
    ],
  },
  {
    id: 'masonry',
    label: 'Masonry & Plaster',
    score: 96,
    summary: 'Precision AAC blocks, washed river sand (silt < 3%), and zero-shrink gypsum plaster.',
    metrics: [
      { name: 'Thermal & Acoustic Rating', buildfast: 94, traditional: 58 },
      { name: 'Mortar Wastage Reduction', buildfast: 95, traditional: 52 },
      { name: 'Same-Hour Yard Replenishment', buildfast: 98, traditional: 29 },
      { name: 'Price Transparency Index', buildfast: 100, traditional: 64 },
    ],
  },
  {
    id: 'interiors',
    label: 'Interiors & MEP',
    score: 99,
    summary: 'IS 710 marine ply, Fevicol SH, FRLS copper wiring, and stain-free epoxy grouts.',
    metrics: [
      { name: 'Moisture & Termite Protection', buildfast: 98, traditional: 66 },
      { name: 'Brand Authenticity Guarantee', buildfast: 100, traditional: 71 },
      { name: '1-Hour Emergency Replacement', buildfast: 97, traditional: 25 },
      { name: 'Digital Invoice & GST Sync', buildfast: 100, traditional: 48 },
    ],
  },
] as const;

const PRO_SHOWCASE_TABS = [
  {
    id: 'tracking',
    title: 'Live Flatbed GPS Feed',
    subtitle: 'Track every truck from depot loading to site gate unloading',
    badge: 'BuildFast PRO Dispatch',
    highlights: [
      'Real-time GPS coordinates pinned to your exact site gate',
      'Automated 60-minute SLA countdown with driver contact',
      'Instant Gemini AI summary & hands-free voice dispatch brief',
    ],
    ctaLabel: 'Open Live Order Tracker',
    ctaTo: '/orders',
  },
  {
    id: 'boq',
    title: 'Data-Driven BOQ Engine',
    subtitle: 'Zero guesswork—stage-wise quantities matched to live yard stock',
    badge: 'Smart Estimation',
    highlights: [
      'Calculates bags, TMT steel kg, blocks, and tons from sq. ft.',
      'Locks transparent direct yard pricing with MRP discount',
      'Eliminates leftover material clutter & mid-pour shortages',
    ],
    ctaLabel: 'Explore Site Packages',
    ctaTo: '/packages',
  },
  {
    id: 'quality',
    title: 'VR-Inspired Spec & Finish Switcher',
    subtitle: 'Preview certified material grades & brand specs before dispatch',
    badge: 'Verified Specs',
    highlights: [
      'Compare UltraTech, ACC, TATA Tiscon, CenturyPly, Astral & Dr. Fixit',
      'Upload site material photos for instant Gemini Vision matching',
      'Verified UPI / Card / NetBanking or Cash on Site checkout',
    ],
    ctaLabel: 'Browse All 30 Materials',
    ctaTo: '/materials',
  },
] as const;

export const Home = () => {
  const navigate = useNavigate();
  const { city, setCity, cityShops, selectedShop, selectShop } = useLocationZone();
  const { addToCart } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [heroSearch, setHeroSearch] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [sortBy, setSortBy] = useState('recommended');
  const [aiExplanation, setAiExplanation] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiSearching, setAiSearching] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  // BuildNext-style Interactive Calculator State
  const [areaSqFt, setAreaSqFt] = useState(1200);
  const [calcStage, setCalcStage] = useState<CalcStage>('slab');
  const [calcTier, setCalcTier] = useState<CalcTier>('standard');

  // BuildNext-style BPI & PRO Showcase Interactive Tabs
  const [activeBpiTab, setActiveBpiTab] = useState<(typeof BPI_TABS)[number]['id']>('structural');
  const [activeProTab, setActiveProTab] = useState<(typeof PRO_SHOWCASE_TABS)[number]['id']>('tracking');

  // BuildNext-style Consultation / Bulk Callback Form
  const [consultName, setConsultName] = useState('');
  const [consultPhone, setConsultPhone] = useState('');
  const [consultStage, setConsultStage] = useState('Slab / Structural');
  const [consultSubmitted, setConsultSubmitted] = useState(false);

  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const catalogRef = useRef<HTMLElement>(null);
  const calculatorRef = useRef<HTMLElement>(null);

  const loadProducts = async (q?: string, cat?: string) => {
    if (q) setAiSearching(true);
    setLoading(true);
    try {
      const data = await api.getProducts(q, cat);
      setProducts(data.products);
      setAiExplanation(data.aiExplanation || '');
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
      setAiSearching(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    if (!q) {
      navigate('/materials');
      return;
    }
    setCatalogSearch(q);
    loadProducts(q, selectedCat);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCategorySelect = (catId: string) => {
    setSelectedCat(catId);
    loadProducts(catalogSearch.trim() || undefined, catId || undefined);
  };

  const scrollCategories = (dir: 'left' | 'right') => {
    categoryScrollRef.current?.scrollBy({
      left: dir === 'left' ? -340 : 340,
      behavior: 'smooth',
    });
  };

  const sortedProducts = useMemo(() => {
    const list = [...products];
    if (sortBy === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'fastest') list.sort((a, b) => a.deliveryTime.localeCompare(b.deliveryTime));
    return list;
  }, [products, sortBy]);

  // Interactive Calculator Breakdown
  const activeStageCfg = STAGE_CONFIGS.find((s) => s.id === calcStage) || STAGE_CONFIGS[0];
  const calcBreakdown = useMemo(() => {
    const tierMult = calcTier === 'premium' ? 1.12 : 1;
    return activeStageCfg.factors.map((f) => {
      const prod = products.find((p) => p.id === f.productId);
      const rawQty = (areaSqFt / 100) * f.per100SqFt * tierMult;
      const qty = Math.max(1, Math.ceil(rawQty));
      const unitPrice = prod?.price ?? 0;
      return {
        ...f,
        product: prod,
        qty,
        lineTotal: qty * unitPrice,
      };
    });
  }, [activeStageCfg, areaSqFt, calcTier, products]);

  const calcTotalCost = calcBreakdown.reduce((s, item) => s + item.lineTotal, 0);

  const handleAddCalculatedBundle = () => {
    let count = 0;
    calcBreakdown.forEach((line) => {
      if (line.product) {
        addToCart(line.product, line.qty);
        count += 1;
      }
    });
    if (count > 0) {
      toast.success(`Added ${count} estimated materials (${areaSqFt} sq ft) to Site Cart!`);
    }
  };

  const handleConsultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultName.trim() || !consultPhone.trim()) {
      toast.error('Please enter your name and mobile number.');
      return;
    }
    setConsultSubmitted(true);
    toast.success(`Site engineer callback scheduled for ${city}!`);
  };

  const currentBpi = BPI_TABS.find((t) => t.id === activeBpiTab) || BPI_TABS[0];
  const currentPro = PRO_SHOWCASE_TABS.find((t) => t.id === activeProTab) || PRO_SHOWCASE_TABS[0];

  const trustFeatures = [
    { title: '60-Min Dispatch', subtitle: 'Guaranteed 1-hour site ETA', Icon: Zap },
    { title: 'Zero-Waste BOQ', subtitle: 'Data-driven material calculator', Icon: Calculator },
    { title: 'ISI Grade Verified', subtitle: 'UltraTech, TATA, CenturyPly', Icon: Award },
    { title: '15% Token + COD', subtitle: 'Token advance locks store tempo', Icon: ShieldCheck },
    { title: '24/7 Site Support', subtitle: 'Live dispatch engineering desk', Icon: Headset },
  ];

  return (
    <div className="min-h-screen bg-[#fffdf9] text-[#342d28]">
      {/* 1. HERO SECTION — LIVE 3D MOVING SCENE KEPT UNCHANGED */}
      <section className="relative z-20 min-h-[540px] bg-gradient-to-br from-[#fffdf9] via-[#fef3df] to-[#f7dcaf] sm:min-h-[575px]">
        <div className="absolute inset-0 overflow-hidden">
          <Hero3DScene products={products} />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,253,249,0.88)_0%,rgba(255,253,249,0.68)_42%,transparent_72%)] md:bg-[linear-gradient(90deg,rgba(255,253,249,0.96)_0%,rgba(255,253,249,0.84)_29%,rgba(255,253,249,0.32)_44%,transparent_58%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#fffdf9] to-transparent" />
        </div>

        <div className="bf-container pointer-events-none relative z-10 flex min-h-[540px] items-center py-12 sm:min-h-[575px] sm:py-16">
          <div className="w-full max-w-[660px]">
            <p className="bf-eyebrow flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#b88a4e]" />
              <span>Tech-Enabled 60-Minute Site Dispatch • {city}</span>
            </p>

            <h1 className="bf-serif mt-4 text-[2.25rem] leading-[1.12] tracking-[-0.03em] text-[#3e332c] sm:text-[3.2rem] lg:text-[3.5rem]">
              Order Construction Materials
              <span className="mt-1 block text-[#a77a43]">Delivered in 1 Hour</span>
            </h1>

            <p className="mt-3.5 max-w-[500px] text-sm leading-relaxed text-[#6b5e53] sm:text-[15px]">
              Data-driven BOQ estimation, verified building brands, live GPS dispatch, and instant 60-minute delivery right to your construction site.
            </p>

            {/* Dual-field Marketplace Hero Search */}
            <form
              onSubmit={handleHeroSubmit}
              className="pointer-events-auto mt-7 grid w-full max-w-2xl gap-2 rounded-2xl border border-[#e5dcd1] bg-white p-2 shadow-[0_10px_32px_rgba(67,48,30,0.08)] sm:grid-cols-[190px_1fr_auto] sm:items-center sm:gap-0"
            >
              <div className="flex items-center gap-2 px-3 py-2 sm:border-r sm:border-[#f0e9df]">
                <MapPin className="h-4 w-4 shrink-0 text-[#9d7444]" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-transparent text-[13.5px] font-semibold text-[#342d28] border-0 shadow-none! focus:outline-none"
                  aria-label="Select delivery city"
                >
                  {CITIES_LIST.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Ask AI or search: e.g. 'concrete for foundation'"
                className="w-full bg-transparent px-3.5 py-2.5 text-[13.5px] text-[#342d28] placeholder-[#968a7f] border-0 shadow-none! focus:outline-none"
              />

              <button
                type="submit"
                className="btn-primary-cta inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#762536] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#61202e]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#e9d7b9]" />
                <span>AI Find</span>
              </button>
            </form>

            {/* Quick Search & Jump to Calculator */}
            <div className="pointer-events-auto mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => calculatorRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#762536] bg-[#762536] px-3.5 py-1 text-[11.5px] font-semibold text-white shadow-2xs hover:bg-[#61202e]"
              >
                <Calculator className="h-3 w-3 text-[#e9d7b9]" />
                <span>Interactive Cost Calculator</span>
              </button>
              {QUICK_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setHeroSearch(term);
                    setCatalogSearch(term);
                    loadProducts(term, selectedCat);
                    catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="rounded-full border border-[#e5d8c6] bg-white/85 px-3 py-1 text-[11.5px] font-medium text-[#5c5045] hover:border-[#b88a4e] hover:text-[#762536] transition"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. TECH & QUALITY TRUST STRIP */}
      <section aria-label="Why choose BuildFast" className="bf-container relative z-10 pt-6 sm:pt-8">
        <div className="rounded-2xl border border-[#eee7dd] bg-white px-3 py-4 shadow-[0_8px_28px_rgba(52,45,40,0.07)] sm:px-5 sm:py-5 lg:px-7">
          <div className="grid grid-cols-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-0">
            {trustFeatures.map(({ title, subtitle, Icon }, index) => (
              <div
                key={title}
                className={`flex items-center gap-3 px-3 sm:px-4 lg:px-5 ${
                  index === 4 ? 'col-span-2 justify-self-center lg:col-span-1 lg:justify-self-stretch' : ''
                } ${index > 0 ? 'lg:border-l lg:border-[#eee7dd]' : ''}`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#faf5ed] text-[#9d7444]">
                  <Icon className="h-[19px] w-[19px]" strokeWidth={1.6} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-semibold leading-5 text-[#453b33] sm:text-[14px]">
                    {title}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-[#877c71] sm:text-[12px]">
                    {subtitle}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2B. NEAREST CITY HARDWARE SHOPS (ZOMATO-STYLE PARTNER STORES) */}
      {cityShops.length > 0 && (
        <section className="pt-12 pb-2 bg-[#fffdf9]">
          <div className="bf-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
              <div>
                <p className="bf-eyebrow flex items-center gap-1.5 text-[#987047]">
                  <Store className="h-3.5 w-3.5 text-[#b88a4e]" />
                  <span>Shop-Self-Delivered Marketplace • {city}</span>
                </p>
                <h2 className="bf-section-title mt-1.5 text-[1.75rem] sm:text-[2.1rem]">
                  Nearest Hardware Stores to Your Site
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/register-shop"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#762536] bg-[#faf5ed] px-3.5 py-2 text-xs font-bold text-[#762536] hover:bg-[#762536] hover:text-white transition"
                >
                  <Store className="h-3.5 w-3.5" />
                  <span>Own a Hardware Shop? Register Free</span>
                </Link>
                <Link
                  to="/shops"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#762536] hover:underline"
                >
                  <span>Compare All {cityShops.length} City Stores</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {cityShops.slice(0, 3).map((shop, idx) => {
                const isActive = selectedShop?.id === shop.id;
                return (
                  <div
                    key={shop.id}
                    className={`rounded-2xl border bg-white p-5 shadow-2xs flex flex-col justify-between gap-3 transition ${
                      isActive ? 'border-[#762536] ring-1 ring-[#762536]/20' : 'border-[#eee5d8] hover:border-[#b88a4e]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f6ee] px-2.5 py-0.5 text-[10.5px] font-bold text-[#3b7d3c]">
                          <Navigation className="h-3 w-3" />
                          {idx === 0 ? `NEAREST • ${shop.distanceKm ?? 1.5} km` : `${shop.distanceKm ?? 3.2} km away`}
                        </span>
                        <span className="text-[11px] font-bold text-[#987047]">
                          ~{shop.estimatedMins ?? shop.avgDeliveryMins} mins
                        </span>
                      </div>
                      <h3 className="bf-serif text-lg font-bold text-[#342d28]">{shop.name}</h3>
                      <p className="text-xs text-[#6b5e52] mt-0.5 truncate">
                        {shop.area} • {shop.deliveryVehicle}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#f2ece1] flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#73685c]">
                        {shop.listedProductsCount ?? 0} Products • Self-Delivered
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          selectShop(shop);
                          navigate(`/materials?shopId=${encodeURIComponent(shop.id)}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#762536] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#61202e]"
                      >
                        <span>{isActive ? 'View Store Catalog' : 'Select Store'}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 3. BUILDNEXT-STYLE INTERACTIVE BOQ & COST CALCULATOR */}
      <section ref={calculatorRef} className="py-14 sm:py-16 bg-[#fffdf9]">
        <div className="bf-container">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <p className="bf-eyebrow flex items-center gap-1.5 text-[#987047]">
                <Sliders className="h-3.5 w-3.5 text-[#b88a4e]" />
                <span>Data-Driven Estimation • Zero Material Wastage</span>
              </p>
              <h2 className="bf-section-title mt-1.5 text-[1.9rem] sm:text-[2.35rem]">
                Interactive Site Material &amp; Cost Calculator
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#73685c] max-w-2xl">
                Slide your work area and pick your construction stage to compute exact Bill of Quantities (BOQ) synced with live yard rates—and dispatch everything in 1 hour.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-6 rounded-3xl border border-[#e5d8c6] bg-[#faf6f0] p-6 sm:p-8 shadow-[0_10px_32px_rgba(52,45,40,0.06)]">
            {/* Left Interactive Controls */}
            <div className="space-y-6">
              {/* Area Slider */}
              <div className="rounded-2xl border border-[#e8dfd3] bg-white p-5">
                <div className="flex items-center justify-between mb-3">
                  <label htmlFor="area-slider" className="text-xs font-bold uppercase tracking-wider text-[#987047]">
                    1. Built-Up / Work Area
                  </label>
                  <span className="rounded-full bg-[#762536] px-3.5 py-1 text-xs font-bold text-white">
                    {areaSqFt.toLocaleString('en-IN')} sq. ft.
                  </span>
                </div>
                <input
                  id="area-slider"
                  type="range"
                  min={300}
                  max={5000}
                  step={100}
                  value={areaSqFt}
                  onChange={(e) => setAreaSqFt(Number(e.target.value))}
                  className="w-full accent-[#762536] cursor-pointer"
                />
                <div className="mt-2 flex justify-between text-[11px] text-[#80766d]">
                  <span>300 sq ft (Renovation)</span>
                  <span>1,500 sq ft (Home)</span>
                  <span>5,000 sq ft (Villa / Commercial)</span>
                </div>
              </div>

              {/* Construction Stage Selector */}
              <div className="rounded-2xl border border-[#e8dfd3] bg-white p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#987047] mb-3">
                  2. Select Construction Stage
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STAGE_CONFIGS.map((st) => {
                    const active = calcStage === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setCalcStage(st.id)}
                        className={`rounded-xl border p-3.5 text-left transition ${
                          active
                            ? 'border-[#762536] bg-[#faf5ed] text-[#762536] shadow-2xs'
                            : 'border-[#eee4d6] bg-[#fffdf9] text-[#4e4238] hover:border-[#b88a4e]'
                        }`}
                      >
                        <div className="text-xs font-bold">{st.label}</div>
                        <div className="mt-0.5 text-[11px] text-[#73685c] line-clamp-1">
                          {st.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Material Specification Tier */}
              <div className="rounded-2xl border border-[#e8dfd3] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#987047]">
                    3. Specification Tier
                  </div>
                  <div className="text-[11px] text-[#73685c] mt-0.5">
                    Includes +12% safety buffer in Premium spec
                  </div>
                </div>
                <div className="inline-flex rounded-xl border border-[#e5d8c6] bg-[#faf5ed] p-1">
                  <button
                    type="button"
                    onClick={() => setCalcTier('standard')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      calcTier === 'standard' ? 'bg-white text-[#762536] shadow-2xs' : 'text-[#6b5e52]'
                    }`}
                  >
                    Standard ISI
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcTier('premium')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      calcTier === 'premium' ? 'bg-[#762536] text-white shadow-2xs' : 'text-[#6b5e52]'
                    }`}
                  >
                    Premium Buffer
                  </button>
                </div>
              </div>
            </div>

            {/* Right Live BOQ Output Card */}
            <div className="rounded-2xl border border-[#e5d8c6] bg-white p-6 flex flex-col justify-between shadow-2xs">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#f0e8dc]">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[#3b7d3c]">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      Live Market BOQ
                    </span>
                    <h3 className="bf-serif text-xl font-bold text-[#342d28] mt-0.5">
                      {activeStageCfg.label}
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-[10.5px] uppercase tracking-wider text-[#918578]">
                      Estimated Total
                    </div>
                    <div className="bf-serif text-2xl font-bold text-[#762536]">
                      ₹{calcTotalCost.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                <div className="mt-4 divide-y divide-[#f2ece1]">
                  {calcBreakdown.map((item) => (
                    <div key={item.productId} className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#342d28] truncate">
                          {item.product?.name || item.label}
                        </div>
                        <div className="text-[11px] text-[#80766d]">
                          {item.product?.brand || 'Verified'} • ₹{item.product?.price.toLocaleString('en-IN') || 0} / {item.product?.unit || 'unit'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-[#762536]">
                          {item.qty} {item.product?.unit.split(' ')[0] || 'units'}
                        </div>
                        <div className="text-[11px] font-semibold text-[#987047]">
                          ₹{item.lineTotal.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 mt-4 border-t border-[#f0e8dc] space-y-2.5">
                <button
                  type="button"
                  onClick={handleAddCalculatedBundle}
                  disabled={products.length === 0}
                  className="btn-primary-cta w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] py-3.5 text-sm font-semibold text-white hover:bg-[#61202e]"
                >
                  <ShoppingCart className="h-4 w-4 text-[#e9d7b9]" />
                  <span>Add Estimated Bundle to Cart — 1-Hr Delivery</span>
                </button>
                <p className="text-center text-[11px] text-[#80766d]">
                  Live synced with {city} depot pricing • Zero hidden markup
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BUILDNEXT-STYLE PERFORMANCE INDICES (BPI) + PRO TOOLS SHOWCASE */}
      <section className="py-14 sm:py-18 bg-gradient-to-r from-[#241a15] via-[#34251e] to-[#241a15] text-white">
        <div className="bf-container space-y-12">
          {/* Interactive Performance Index */}
          <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-8 items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#b88a4e]/20 border border-[#b88a4e]/40 px-3.5 py-1 text-[11px] font-bold tracking-widest text-[#e8cda2] uppercase">
                <Activity className="h-3.5 w-3.5" />
                <span>Building Performance Index</span>
              </span>
              <h2 className="bf-serif mt-3 text-3xl sm:text-4xl font-normal leading-tight">
                Engineered Quality vs. Traditional Yards
              </h2>
              <p className="mt-3 text-sm text-[#d8cec4] leading-relaxed">
                Inspired by precision construction engineering—every batch dispatched by BuildFast is scored on dispatch reliability, grade accuracy, and zero-wastage economics.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {BPI_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveBpiTab(t.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      activeBpiTab === t.id
                        ? 'bg-[#b88a4e] text-white shadow-sm'
                        : 'border border-[#4e3b30] bg-[#2c2019] text-[#d8cec4] hover:border-[#b88a4e]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#4a382d] bg-[#1e1511]/90 p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-[#3a2c24] pb-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#e8cda2]">
                    {currentBpi.label} Score
                  </div>
                  <p className="text-xs text-[#cbb8a4] mt-1">{currentBpi.summary}</p>
                </div>
                <div className="shrink-0 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#762536] border border-[#b88a4e]/40 bf-serif text-xl font-bold text-white">
                  {currentBpi.score}%
                </div>
              </div>

              <div className="space-y-4">
                {currentBpi.metrics.map((m) => (
                  <div key={m.name} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#f3eae0]">{m.name}</span>
                      <span className="text-[#e8cda2] font-bold">
                        BuildFast {m.buildfast}% <span className="text-[#8d7d6e] font-normal">vs Local {m.traditional}%</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#362820] overflow-hidden relative">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#b88a4e] to-[#f59e0b] transition-all duration-500"
                        style={{ width: `${m.buildfast}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive BuildFast PRO Tools Switcher */}
          <div className="rounded-2xl border border-[#4a382d] bg-[#2a1e18]/75 p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#3d2e26]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#e8cda2]">
                  BuildFast PRO Digital Ecosystem
                </span>
                <h3 className="bf-serif text-2xl font-normal text-white mt-1">
                  Interactive Tools Built for Active Sites
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {PRO_SHOWCASE_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveProTab(t.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      activeProTab === t.id
                        ? 'bg-[#762536] text-white border border-[#b88a4e]/50'
                        : 'border border-[#4e3b30] bg-[#201712] text-[#cbb8a4] hover:text-white'
                    }`}
                  >
                    {t.title.split(' ')[0]} {t.title.split(' ')[1]}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-[1.2fr_0.8fr] gap-6 items-center">
              <div className="space-y-3">
                <span className="inline-block rounded-full bg-[#b88a4e]/20 px-3 py-0.5 text-[11px] font-bold text-[#e8cda2]">
                  {currentPro.badge}
                </span>
                <h4 className="bf-serif text-2xl text-white">{currentPro.title}</h4>
                <p className="text-sm text-[#d8cec4]">{currentPro.subtitle}</p>
                <ul className="space-y-2 pt-2">
                  {currentPro.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs sm:text-sm text-[#e5dbd0]">
                      <CheckCircle2 className="h-4 w-4 text-[#e8cda2] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col items-start md:items-end justify-center gap-3">
                <Link
                  to={currentPro.ctaTo}
                  className="btn-primary-cta inline-flex items-center gap-2 rounded-xl bg-[#b88a4e] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#9e733c]"
                >
                  <span>{currentPro.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="flex items-center gap-4 text-xs text-[#cbb8a4]">
                  <Link to="/admin" className="hover:text-white underline">Admin Console</Link>
                  <Link to="/agent" className="hover:text-white underline">Driver App</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. EXPLORE BY CATEGORY CAROUSEL */}
      <section className="py-14 sm:py-16 bg-[#fffdf9]">
        <div className="bf-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <p className="bf-eyebrow flex items-center gap-1.5 text-[#987047]">
                <Compass className="h-3.5 w-3.5 text-[#b88a4e]" />
                <span>Every site stage, stocked nearby</span>
              </p>
              <h2 className="bf-section-title mt-1.5 text-[1.85rem] sm:text-[2.2rem]">
                Explore by Category
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#73685c] max-w-xl">
                Hand-picked construction &amp; interior brands ready for rapid 1-hour dispatch in {city}.
              </p>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
              <Link
                to="/materials"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#762536] hover:text-[#5f1e2c] sm:text-sm"
              >
                <span>Explore All Categories</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollCategories('left')}
                  aria-label="Scroll categories left"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e0d5c5] bg-white text-[#493d33] hover:border-[#b88a4e] hover:bg-[#faf5ed] hover:text-[#762536]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategories('right')}
                  aria-label="Scroll categories right"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e0d5c5] bg-white text-[#493d33] hover:border-[#b88a4e] hover:bg-[#faf5ed] hover:text-[#762536]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div
            ref={categoryScrollRef}
            className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth py-2"
          >
            {CATEGORIES_META.map((cat) => (
              <div
                key={cat.id}
                className="w-[280px] sm:w-[300px] shrink-0 snap-start group bg-white rounded-2xl border border-[#eee5d8] shadow-[0_2px_10px_rgba(52,45,40,0.04)] hover:shadow-[0_12px_32px_rgba(52,45,40,0.08)] hover:border-[#b88a4e]/55 transition-all duration-300 flex flex-col justify-between overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    handleCategorySelect(cat.id);
                    catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="relative w-full h-[148px] bg-[#faf5ed] border-b border-[#eee7dd] overflow-hidden"
                >
                  <img
                    src={cat.photo}
                    alt={cat.name}
                    onError={(e) => {
                      const t = e.currentTarget as HTMLImageElement;
                      if (!t.dataset.fb) {
                        t.dataset.fb = '1';
                        t.src = cat.artwork;
                      }
                    }}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>

                <div className="p-4 sm:p-5 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="bf-serif font-bold text-lg text-[#3e332c] group-hover:text-[#762536] transition-colors">
                      {cat.name}
                    </h3>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#faf5ed] text-[#82766b] border border-[#eee7dd] text-[10.5px] font-semibold">
                      {cat.dispatchEta}
                    </span>
                  </div>
                  <p className="text-xs text-[#73685c] line-clamp-2 leading-relaxed mb-3.5">
                    {cat.tagline}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {cat.highlights.map((h) => (
                      <span
                        key={h}
                        className="px-2 py-0.5 rounded-md border border-[#eee7dd] bg-[#faf5ed] text-[11px] text-[#65584d]"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  <Link
                    to={`/materials?category=${encodeURIComponent(cat.id)}`}
                    className="pt-3 border-t border-[#f0e8dc] text-xs font-semibold text-[#b88a4e] group-hover:text-[#762536] inline-flex items-center justify-between mt-auto"
                  >
                    <span>Explore {cat.shortName}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. LIVE INTERACTIVE MATERIAL CATALOG */}
      <section ref={catalogRef} className="py-12 sm:py-16 bg-[#faf6f0] border-y border-[#ede5d8]">
        <div className="bf-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-4">
            <div>
              <p className="bf-eyebrow flex items-center gap-1.5 text-[#987047]">
                <Layers className="h-3.5 w-3.5 text-[#b88a4e]" />
                <span>Live Stock in {city}</span>
              </p>
              <h2 className="bf-section-title mt-1.5 text-[1.85rem] sm:text-[2.2rem]">
                Ready-to-Ship Materials
              </h2>
            </div>
            <Link
              to="/materials"
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#762536] hover:text-[#5f1e2c] sm:text-sm"
            >
              <span>Open Full Explorer</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="mb-6">
            <MarketplaceSearchSortBar
              searchQuery={catalogSearch}
              onSearchChange={setCatalogSearch}
              onSearchSubmit={() => loadProducts(catalogSearch.trim() || undefined, selectedCat || undefined)}
              sortBy={sortBy}
              onSortChange={setSortBy}
              aiSearching={aiSearching}
              sortOptions={[
                { value: 'recommended', label: 'Recommended' },
                { value: 'price_asc', label: 'Price: Low to High' },
                { value: 'price_desc', label: 'Price: High to Low' },
                { value: 'fastest', label: 'Fastest Dispatch' },
              ]}
            />
          </div>

          {/* Circular Category Strip */}
          <div className="mb-8 overflow-x-auto no-scrollbar rounded-2xl border border-[#ebdccb] bg-[#fffdfa] p-4 shadow-2xs">
            <div className="flex items-start justify-start sm:justify-center gap-5 min-w-max px-1">
              <button
                type="button"
                onClick={() => handleCategorySelect('')}
                className="group flex flex-col items-center"
              >
                <div
                  className={`relative h-16 w-16 sm:h-18 sm:w-18 overflow-hidden rounded-full bg-white transition ${
                    selectedCat === ''
                      ? 'border-2 border-[#762536] shadow-md'
                      : 'border border-[#e7dac9] hover:border-[#b88a4e] group-hover:scale-105'
                  }`}
                >
                  <img src="/art/cat-all.svg" alt="All Materials" className="h-full w-full object-cover" />
                </div>
                <span
                  className={`mt-2 text-xs leading-tight max-w-[88px] text-center ${
                    selectedCat === '' ? 'font-bold text-[#762536]' : 'font-medium text-[#4c4036]'
                  }`}
                >
                  All Materials
                </span>
              </button>

              {CATEGORIES_META.map((cat) => {
                const isActive = selectedCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id)}
                    className="group flex flex-col items-center"
                  >
                    <div
                      className={`relative h-16 w-16 sm:h-18 sm:w-18 overflow-hidden rounded-full bg-white transition ${
                        isActive
                          ? 'border-2 border-[#762536] shadow-md'
                          : 'border border-[#e7dac9] hover:border-[#b88a4e] group-hover:scale-105'
                      }`}
                    >
                      <img
                        src={cat.photo}
                        alt={cat.name}
                        onError={(e) => {
                          const t = e.currentTarget as HTMLImageElement;
                          if (!t.dataset.fb) {
                            t.dataset.fb = '1';
                            t.src = cat.artwork;
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span
                      className={`mt-2 text-xs leading-tight max-w-[88px] text-center ${
                        isActive ? 'font-bold text-[#762536]' : 'font-medium text-[#4c4036]'
                      }`}
                    >
                      {cat.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {aiExplanation && (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-[#cbe1ca] bg-[#f0f6ee] px-4 py-3 text-xs sm:text-sm text-[#2e632f]">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-[#3b7d3c]" />
                <span>
                  <strong>AI Search Match:</strong> {aiExplanation}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCatalogSearch('');
                  setHeroSearch('');
                  setAiExplanation('');
                  loadProducts(undefined, selectedCat || undefined);
                }}
                className="shrink-0 text-xs font-semibold underline"
              >
                Reset
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-80 rounded-2xl border border-[#eee7dd] bf-skeleton" />
              ))}
            </div>
          ) : sortedProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#eee5d8] bg-white p-12 text-center">
              <p className="bf-serif text-lg text-[#342d28]">No matching materials found</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCat('');
                  setCatalogSearch('');
                  loadProducts();
                }}
                className="mt-4 rounded-xl bg-[#762536] px-5 py-2 text-xs font-semibold text-white"
              >
                Show All Materials
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {sortedProducts.slice(0, 12).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onViewDetails={setActiveProduct}
                />
              ))}
            </div>
          )}

          {sortedProducts.length > 12 && (
            <div className="mt-8 text-center">
              <Link
                to="/materials"
                className="btn-primary-cta inline-flex items-center gap-2 rounded-xl bg-[#762536] px-7 py-3 text-sm font-semibold text-white"
              >
                <span>View All {sortedProducts.length} Construction Materials</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 7. BUILDNEXT-STYLE CONSULTATION & ENGINEER DISPATCH LEAD STRIP */}
      <section className="py-14 sm:py-16 bg-[#fffdf9]">
        <div className="bf-container">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-8 items-center rounded-3xl border border-[#e5d8c6] bg-[#faf5ed] p-6 sm:p-10 shadow-2xs">
            <div>
              <p className="bf-eyebrow flex items-center gap-1.5">
                <PhoneCall className="h-3.5 w-3.5 text-[#b88a4e]" />
                <span>Looking to Build or Order Bulk?</span>
              </p>
              <h2 className="bf-section-title mt-2 text-2xl sm:text-3xl">
                Talk to a BuildFast Site Engineer
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm text-[#6b5e52] leading-relaxed">
                Share your active construction stage in {city}. Our material specialist will prepare a custom zero-waste BOQ and schedule recurring 1-hour flatbed slots.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[#e8dfd3] pt-5 text-xs">
                <div>
                  <div className="bf-serif text-lg font-bold text-[#762536]">60 Mins</div>
                  <div className="text-[#80766d]">Express SLA</div>
                </div>
                <div>
                  <div className="bf-serif text-lg font-bold text-[#762536]">96+ SKUs</div>
                  <div className="text-[#80766d]">Sizes &amp; Grades</div>
                </div>
                <div>
                  <div className="bf-serif text-lg font-bold text-[#762536]">7 Cities</div>
                  <div className="text-[#80766d]">Active Hubs</div>
                </div>
              </div>
            </div>

            {consultSubmitted ? (
              <div className="rounded-2xl border border-[#cbe1ca] bg-[#f0f6ee] p-7 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#3b7d3c] mb-2" />
                <h3 className="bf-serif text-xl font-bold text-[#2e632f]">
                  Callback Confirmed!
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#2e632f]">
                  Our {city} dispatch engineer will reach out to <strong>{consultPhone}</strong> for your <strong>{consultStage}</strong> requirement.
                </p>
                <button
                  type="button"
                  onClick={() => setConsultSubmitted(false)}
                  className="mt-4 text-xs font-semibold text-[#762536] underline"
                >
                  Submit another request
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleConsultSubmit}
                className="rounded-2xl border border-[#e5d8c6] bg-white p-5 sm:p-6 shadow-xs space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={consultName}
                    onChange={(e) => setConsultName(e.target.value)}
                    placeholder="Your Name *"
                    className="h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm"
                  />
                  <input
                    value={consultPhone}
                    onChange={(e) => setConsultPhone(e.target.value)}
                    placeholder="Phone Number *"
                    className="h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  >
                    {CITIES_LIST.map((c) => (
                      <option key={c.name} value={c.name}>
                        City: {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={consultStage}
                    onChange={(e) => setConsultStage(e.target.value)}
                    className="h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-sm"
                  >
                    <option>Slab / Structural</option>
                    <option>Brickwork &amp; Plaster</option>
                    <option>Tiling &amp; Interior Wood</option>
                    <option>Full Site Supply</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn-primary-cta w-full h-11 rounded-xl bg-[#762536] text-sm font-semibold text-white hover:bg-[#61202e]"
                >
                  Request Instant Site BOQ Call
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <ProductDetailModal product={activeProduct} onClose={() => setActiveProduct(null)} />
    </div>
  );
};

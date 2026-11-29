import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Sparkles, Layers, ShoppingCart, Zap, CheckCircle2 } from 'lucide-react';
import { Product } from '../types';
import { api } from '../services/api';
import { useCart } from '../context/CartContext';

interface SiteBundle {
  id: string;
  title: string;
  tag: string;
  desc: string;
  eta: string;
  items: Array<{ productId: string; quantity: number }>;
}

const SITE_BUNDLES: SiteBundle[] = [
  {
    id: 'slab-pour',
    title: 'Slab & Column Pour Pack',
    tag: 'RCC Structural',
    desc: 'OPC 53 Cement, Fe500D TMT Steel (10mm & 16mm), M-Sand, and 20mm Crushed Aggregate.',
    eta: '45-60 min',
    items: [
      { productId: 'p1', quantity: 20 },
      { productId: 'p4', quantity: 100 },
      { productId: 'p5', quantity: 100 },
      { productId: 'p11', quantity: 2 },
      { productId: 'p12', quantity: 2 },
    ],
  },
  {
    id: 'masonry-pack',
    title: 'Wall Masonry & Plaster Pack',
    tag: 'Partition & Brickwork',
    desc: 'AAC Lightweight Blocks, PPC Blended Cement, and clean Fine River Sand.',
    eta: '45-60 min',
    items: [
      { productId: 'p8', quantity: 100 },
      { productId: 'p2', quantity: 15 },
      { productId: 'p10', quantity: 2 },
    ],
  },
  {
    id: 'mep-pack',
    title: 'Plumbing & Electrical Rough-In',
    tag: 'MEP Essentials',
    desc: 'CPVC supply pipes, SWR drainage lines, rigid PVC conduit, and FR copper wiring.',
    eta: '30-45 min',
    items: [
      { productId: 'p13', quantity: 10 },
      { productId: 'p14', quantity: 8 },
      { productId: 'p15', quantity: 20 },
      { productId: 'p16', quantity: 2 },
    ],
  },
  {
    id: 'monsoon-pack',
    title: 'Terrace Waterproofing & Safety',
    tag: 'Weather Shield',
    desc: 'Dr. Fixit crystalline compound, exterior emulsion paint, HDPE tarpaulin & safety helmets.',
    eta: '30-45 min',
    items: [
      { productId: 'p18', quantity: 10 },
      { productId: 'p17', quantity: 2 },
      { productId: 'p20', quantity: 2 },
      { productId: 'p19', quantity: 5 },
    ],
  },
  {
    id: 'interior-pack',
    title: 'Interior Woodwork & Tiling Pack',
    tag: 'Interiors & Finishing',
    desc: 'BWP Marine Plywood, Fevicol SH Wood Adhesive, Polymer Tile Adhesive, and Epoxy Grout.',
    eta: '45-60 min',
    items: [
      { productId: 'p25', quantity: 4 },
      { productId: 'p27', quantity: 2 },
      { productId: 'p23', quantity: 6 },
      { productId: 'p24', quantity: 2 },
    ],
  },
];

export const Packages = () => {
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [estimating, setEstimating] = useState(false);

  useEffect(() => {
    api.getProducts().then((d) => setProducts(d.products)).catch(() => {});
  }, []);

  const addBundle = (bundle: SiteBundle) => {
    let added = 0;
    for (const entry of bundle.items) {
      const prod = products.find((p) => p.id === entry.productId);
      if (prod) {
        addToCart(prod, entry.quantity);
        added += 1;
      }
    }
    if (added > 0) {
      toast.success(`Added ${bundle.title} (${added} materials) to your Site Cart`);
    }
  };

  const getBundlePrice = (bundle: SiteBundle) =>
    bundle.items.reduce((sum, item) => {
      const prod = products.find((p) => p.id === item.productId);
      return sum + (prod ? prod.price * item.quantity : 0);
    }, 0);

  const runEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setEstimating(true);
    setAiResult('');
    try {
      const res = await api.chat(
        `Calculate a concise Bill of Quantities (BOQ) and recommend exact products + prices from our catalog for this site work: ${aiPrompt}`
      );
      setAiResult(res.text);
    } catch (err) {
      setAiResult(err instanceof Error ? err.message : 'Unable to reach AI estimator.');
    }
    setEstimating(false);
  };

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-[#82776c]">
          <Link to="/" className="hover:text-[#762536]">Home</Link>
          <span className="text-[#c4b8aa]">&gt;</span>
          <span className="font-medium text-[#40372f]">Site Packages</span>
        </nav>

        {/* Header Banner */}
        <div className="rounded-2xl border border-[#eadfce] bg-gradient-to-r from-[#241a15] via-[#38261e] to-[#241a15] p-7 sm:p-10 text-white mb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#b88a4e]/20 border border-[#b88a4e]/40 px-3.5 py-1 text-[11px] font-bold tracking-widest text-[#e8cda2] uppercase">
            <Layers className="h-3.5 w-3.5" />
            <span>Curated Site Supply Bundles</span>
          </span>
          <h1 className="bf-serif mt-3 text-3xl sm:text-4xl font-normal">
            Custom Site Packages &amp; AI Quantity Estimator
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm text-[#d8cec4] leading-relaxed">
            Order stage-ready construction material bundles in one click, or enter your site dimensions below for an instant Gemini AI Bill of Quantities.
          </p>
        </div>

        {/* AI Quantity Estimator */}
        <section className="mb-12 rounded-2xl border border-[#e5d8c6] bg-white p-6 sm:p-8 shadow-2xs">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-4 w-4 text-[#b88a4e]" />
            <span className="bf-eyebrow">Gemini AI BOQ Estimator</span>
          </div>
          <h2 className="bf-serif text-2xl font-semibold text-[#342d28] mb-2">
            Estimate Materials by Area or Task
          </h2>
          <p className="text-xs sm:text-sm text-[#73685c] mb-5">
            Describe your construction stage (e.g., &ldquo;1200 sq ft RCC roof slab&rdquo; or &ldquo;400 sq ft partition brick wall with plaster&rdquo;).
          </p>
          <form onSubmit={runEstimate} className="flex flex-col sm:flex-row gap-3">
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g. 1,000 sq ft slab concreting + waterproofing..."
              className="flex-1 h-12 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-4 text-sm text-[#342d28]"
            />
            <button
              type="submit"
              disabled={estimating}
              className="btn-primary-cta h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] px-6 text-sm font-semibold text-white hover:bg-[#61202e] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-[#e9d7b9]" />
              <span>{estimating ? 'Calculating...' : 'Calculate BOQ'}</span>
            </button>
          </form>

          {aiResult && (
            <div className="mt-5 rounded-xl border border-[#cbe1ca] bg-[#f0f6ee] p-5 text-sm text-[#2d4a2e] whitespace-pre-wrap leading-relaxed">
              {aiResult}
            </div>
          )}
        </section>

        {/* Bundles Grid */}
        <div className="mb-6">
          <p className="bf-eyebrow mb-1">One-Click Stage Packs</p>
          <h2 className="bf-section-title text-2xl sm:text-3xl">Ready-to-Dispatch Bundles</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SITE_BUNDLES.map((bundle) => {
            const bundlePrice = getBundlePrice(bundle);
            return (
              <div
                key={bundle.id}
                className="bf-card-hover rounded-2xl border border-[#eee5d8] bg-white p-6 flex flex-col justify-between shadow-[0_2px_10px_rgba(52,45,40,0.04)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="rounded-full bg-[#faf5ed] border border-[#e6dccd] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#762536]">
                      {bundle.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#987047]">
                      <Zap className="h-3.5 w-3.5 text-[#b88a4e]" />
                      {bundle.eta}
                    </span>
                  </div>
                  <h3 className="bf-serif text-xl font-bold text-[#342d28] mb-2">{bundle.title}</h3>
                  <p className="text-xs sm:text-sm text-[#6b5e52] leading-relaxed mb-4">
                    {bundle.desc}
                  </p>

                  <div className="space-y-1.5 rounded-xl bg-[#fcfaf6] border border-[#f0e8dc] p-3.5 mb-5">
                    {bundle.items.map((item) => {
                      const prod = products.find((p) => p.id === item.productId);
                      if (!prod) return null;
                      return (
                        <div key={item.productId} className="flex items-center justify-between text-xs text-[#4e4238]">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#3b7d3c]" />
                            {prod.name}
                          </span>
                          <span className="font-semibold text-[#80766d]">
                            {item.quantity} {prod.unit}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#f0e8dc] flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#918578]">
                      Bundle Estimate
                    </div>
                    <div className="text-xl font-bold text-[#987047]">
                      ₹{bundlePrice.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addBundle(bundle)}
                    className="btn-primary-cta inline-flex items-center gap-2 rounded-xl bg-[#762536] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#61202e]"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>Add Bundle to Cart</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
};

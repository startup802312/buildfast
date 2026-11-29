import React, { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, Package, SlidersHorizontal, Zap, Store, Navigation, ArrowRight, Truck } from 'lucide-react';
import { Product } from '../types';
import { api } from '../services/api';
import { ProductCard } from '../components/ProductCard';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { MarketplaceSearchSortBar } from '../components/MarketplaceSearchSortBar';
import { CATEGORIES_META } from '../constants/catalog';
import { useLocationZone } from '../context/LocationContext';

export const Materials = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { city, cityShops, selectedShop, selectShop } = useLocationZone();

  const initialCat = searchParams.get('category') || '';
  const initialQ = searchParams.get('q') || '';
  const shopIdParam = searchParams.get('shopId') || '';
  const expressOnlyParam = searchParams.get('express') === 'true';

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [sortBy, setSortBy] = useState('recommended');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [expressOnly, setExpressOnly] = useState(expressOnlyParam);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [aiExplanation, setAiExplanation] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiSearching, setAiSearching] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  useEffect(() => {
    setSelectedCat(searchParams.get('category') || '');
    setSearchQuery(searchParams.get('q') || '');
    setExpressOnly(searchParams.get('express') === 'true');
    if (shopIdParam && cityShops.length > 0) {
      const target = cityShops.find((s) => s.id === shopIdParam);
      if (target) selectShop(target);
    }
  }, [searchParams, shopIdParam, cityShops]);

  const load = async (q?: string, cat?: string, activeShopId?: string) => {
    const targetShop = activeShopId || selectedShop?.id;
    if (!targetShop) {
      setProducts([]);
      setLoading(false);
      return;
    }
    if (q) setAiSearching(true);
    setLoading(true);
    try {
      const data = await api.getProducts(q, cat, targetShop);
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
    load(initialQ || undefined, initialCat || undefined, shopIdParam || selectedShop?.id);
  }, [initialCat, initialQ, shopIdParam, selectedShop?.id]);

  const selectCategory = (catId: string) => {
    setSelectedCat(catId);
    setSelectedGroup('');
    const next = new URLSearchParams(searchParams);
    if (catId) next.set('category', catId);
    else next.delete('category');
    setSearchParams(next);
    load(searchQuery.trim() || undefined, catId || undefined);
  };

  const handleSearchSubmit = () => {
    setSelectedGroup('');
    const q = searchQuery.trim();
    const next = new URLSearchParams(searchParams);
    if (q) next.set('q', q);
    else next.delete('q');
    setSearchParams(next);
    load(q || undefined, selectedCat || undefined);
  };

  const brands = useMemo(() => {
    return [...new Set(products.map((p) => p.brand))];
  }, [products]);

  const materialGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const grp = p.variantGroup || p.category;
      counts.set(grp, (counts.get(grp) || 0) + 1);
    }
    return [...counts.entries()].map(([name, count]) => ({ name, count }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (selectedGroup) {
      list = list.filter((p) => (p.variantGroup || p.category) === selectedGroup);
    }
    if (maxPrice) {
      const limit = Number(maxPrice);
      if (!Number.isNaN(limit) && limit > 0) {
        list = list.filter((p) => p.price <= limit);
      }
    }
    if (selectedBrand) {
      list = list.filter((p) => p.brand === selectedBrand);
    }
    if (expressOnly) {
      list = list.filter((p) => p.deliveryTime.includes('30-45'));
    }
    if (sortBy === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'fastest') list.sort((a, b) => a.deliveryTime.localeCompare(b.deliveryTime));
    return list;
  }, [products, selectedGroup, maxPrice, selectedBrand, expressOnly, sortBy]);

  const activeFilterCount =
    (selectedGroup ? 1 : 0) + (maxPrice ? 1 : 0) + (selectedBrand ? 1 : 0) + (expressOnly ? 1 : 0);

  const resetAll = () => {
    setSelectedCat('');
    setSelectedGroup('');
    setSearchQuery('');
    setMaxPrice('');
    setSelectedBrand('');
    setExpressOnly(false);
    setAiExplanation('');
    setSearchParams({});
    load();
  };

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-[#82776c]">
          <Link to="/" className="hover:text-[#762536]">
            Home
          </Link>
          <span className="text-[#c4b8aa]">&gt;</span>
          <span className="font-medium text-[#40372f]">Materials</span>
        </nav>

        {/* Page Intro Banner (modeled on Wedcart Venues banner!) */}
        <div className="mb-6 space-y-5 border-b border-[#eee4d6] pb-6">
          <div className="relative overflow-hidden rounded-2xl border border-[#eadfce] bg-[#faf4ea] grid grid-cols-1 md:grid-cols-2 items-center shadow-2xs">
            <div className="p-6 sm:p-9">
              <p className="bf-eyebrow flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-[#b88a4e]" />
                <span>Premier Building Supplies • {city}</span>
              </p>
              <h1 className="bf-serif mt-2.5 text-2xl sm:text-4xl font-semibold text-[#342d28] leading-tight">
                Explore Construction Materials
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-[#6b5e52] max-w-md leading-relaxed">
                From OPC 53 cement and Fe500D TMT bars to lightweight AAC blocks and waterproofing—order verified supplies with guaranteed 1-hour dispatch.
              </p>
            </div>
            <div className="h-44 sm:h-52 w-full overflow-hidden">
              <img
                src="/art/materials-banner.svg"
                alt="BuildFast Express Materials Banner"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Active Nearest Hardware Store Switcher OR Mandatory Store Selection Gate */}
          {selectedShop ? (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-[#e5d8c6] bg-white px-4 py-3.5 shadow-2xs">
              <div className="flex items-start sm:items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#faf5ed] border border-[#e5d4b8] text-[#762536]">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#342d28]">
                      Ordering from: {selectedShop.name}
                    </span>
                    {selectedShop.distanceKm !== undefined && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f6ee] px-2 py-0.5 text-[10.5px] font-bold text-[#3b7d3c]">
                        <Navigation className="h-3 w-3" />
                        {selectedShop.distanceKm} km away
                      </span>
                    )}
                    <span className="rounded-full bg-[#faf5ed] px-2 py-0.5 text-[10.5px] font-semibold text-[#762536]">
                      Self-Delivered in ~{selectedShop.estimatedMins ?? selectedShop.avgDeliveryMins} mins
                    </span>
                  </div>
                  <p className="text-[11px] text-[#73685c] mt-0.5">
                    {products.length} products listed by store • {selectedShop.deliveryVehicle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {cityShops.slice(0, 3).map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => {
                      selectShop(sh);
                      setSearchParams((prev) => {
                        const next = new URLSearchParams(prev);
                        next.set('shopId', sh.id);
                        return next;
                      });
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      selectedShop.id === sh.id
                        ? 'bg-[#762536] text-white'
                        : 'border border-[#e5d8c6] bg-[#faf5ed] text-[#4e4238] hover:border-[#b88a4e]'
                    }`}
                  >
                    {sh.name.split(' ').slice(0, 2).join(' ')} ({sh.distanceKm ?? 'nearby'}km)
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    selectShop(null);
                    setSearchParams((prev) => {
                      const next = new URLSearchParams(prev);
                      next.delete('shopId');
                      return next;
                    });
                  }}
                  className="rounded-lg border border-[#b88a4e] bg-white px-3 py-1.5 text-[11px] font-bold text-[#762536] hover:bg-[#faf5ed]"
                >
                  Change Store
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-[#762536]/30 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="bf-eyebrow flex items-center gap-1.5">
                    <Store className="h-3.5 w-3.5 text-[#762536]" />
                    <span>Step 1 Required • Select Hardware Store in {city}</span>
                  </p>
                  <h2 className="bf-serif text-xl sm:text-2xl font-bold text-[#342d28] mt-1">
                    Choose a Store to See Its Product Listing &amp; Prices
                  </h2>
                </div>
                <Link
                  to="/shops"
                  className="text-xs font-bold text-[#762536] hover:underline shrink-0"
                >
                  Open Store Finder Map →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {cityShops.map((sh, i) => (
                  <div
                    key={sh.id}
                    className="rounded-xl border border-[#e5d8c6] bg-[#fcfaf6] p-4 flex flex-col justify-between gap-3 hover:border-[#762536] transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f6ee] px-2 py-0.5 text-[10.5px] font-bold text-[#3b7d3c]">
                          <Navigation className="h-3 w-3" />
                          {i === 0 ? `NEAREST • ${sh.distanceKm ?? '1.5'} km` : `${sh.distanceKm ?? '3.0'} km away`}
                        </span>
                        <span className="text-[11px] font-bold text-[#762536]">
                          {sh.listedProductsCount ?? 0} Items
                        </span>
                      </div>
                      <h3 className="bf-serif text-base font-bold text-[#342d28]">{sh.name}</h3>
                      <p className="text-[11px] text-[#6b5e52] mt-0.5 truncate">{sh.area}</p>
                      <p className="text-[11px] text-[#73685c] mt-1 flex items-center gap-1">
                        <Truck className="h-3 w-3 text-[#b88a4e] shrink-0" />
                        <span className="truncate">{sh.deliveryVehicle}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        selectShop(sh);
                        setSearchParams((prev) => {
                          const next = new URLSearchParams(prev);
                          next.set('shopId', sh.id);
                          return next;
                        });
                      }}
                      className="btn-primary-cta w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#762536] py-2 text-xs font-semibold text-white hover:bg-[#61202e]"
                    >
                      <span>Select Store &amp; View Menu</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search, Sort, Filter Bar (shown only after store selection) */}
          {selectedShop && (
            <>
              <MarketplaceSearchSortBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSearchSubmit={handleSearchSubmit}
                sortBy={sortBy}
                onSortChange={setSortBy}
                aiSearching={aiSearching}
                onFilterClick={() => setFiltersOpen((p) => !p)}
                activeFilterCount={activeFilterCount}
                isFilterOpen={filtersOpen}
                sortOptions={[
                  { value: 'recommended', label: 'Recommended' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'fastest', label: 'Fastest Dispatch' },
                ]}
              />

              {/* Collapsible Faceted Filter Drawer */}
              {filtersOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 rounded-2xl border border-[#e5d8c6] bg-white p-4 shadow-xs">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                      Brand
                    </label>
                    <select
                      value={selectedBrand}
                      onChange={(e) => setSelectedBrand(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-xs font-medium"
                    >
                      <option value="">All Brands</option>
                      {brands.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                      Max Unit Price (₹)
                    </label>
                    <input
                      type="number"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder="e.g. 1500"
                      className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-xs"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-[#e2d8cb] bg-[#faf5ed] text-xs font-semibold text-[#762536] w-full">
                      <input
                        type="checkbox"
                        checked={expressOnly}
                        onChange={(e) => setExpressOnly(e.target.checked)}
                        className="accent-[#762536]"
                      />
                      <span>Ultra-Fast (30-45 min)</span>
                    </label>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={resetAll}
                      className="h-10 w-full rounded-xl border border-[#ded5c8] bg-[#fbf9f6] text-xs font-semibold text-[#4e4238] hover:border-[#b88a4e]"
                    >
                      Reset All Filters
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {selectedShop && (
          <>

        {/* Illustrated Circular Category Strip */}
        <div className="mb-8 overflow-x-auto no-scrollbar rounded-2xl border border-[#ebdccb] bg-[#fffdfa] p-4 sm:p-5 shadow-2xs">
          <div className="flex items-start justify-start sm:justify-center gap-5 min-w-max px-1">
            <button
              type="button"
              onClick={() => selectCategory('')}
              className="group flex flex-col items-center"
            >
              <div
                className={`h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-full bg-white transition ${
                  selectedCat === ''
                    ? 'border-2 border-[#762536] shadow-md'
                    : 'border border-[#e7dac9] hover:border-[#b88a4e] group-hover:scale-105'
                }`}
              >
                <img src="/art/cat-all.svg" alt="All Materials" className="h-full w-full object-cover" />
              </div>
              <span
                className={`mt-2 text-xs sm:text-[13px] text-center max-w-[92px] ${
                  selectedCat === '' ? 'font-bold text-[#762536]' : 'font-medium text-[#4c4036]'
                }`}
              >
                All Materials
              </span>
            </button>

            {CATEGORIES_META.map((cat) => {
              const active = selectedCat.toLowerCase() === cat.id.toLowerCase();
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.id)}
                  className="group flex flex-col items-center"
                >
                  <div
                    className={`h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-full bg-white transition ${
                      active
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
                    className={`mt-2 text-xs sm:text-[13px] text-center max-w-[92px] ${
                      active ? 'font-bold text-[#762536]' : 'font-medium text-[#4c4036]'
                    }`}
                  >
                    {cat.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Specific Material Type Strip (4-6+ Sizes, Grades & Brands per Material) */}
        {materialGroups.length > 0 && (
          <div className="mb-7 rounded-2xl border border-[#ebdccb] bg-white px-4 py-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#987047]">
                Filter by Specific Material Type (4–6+ Sizes, Grades &amp; Brands Each)
              </span>
              {selectedGroup && (
                <button
                  type="button"
                  onClick={() => setSelectedGroup('')}
                  className="text-[11px] font-semibold text-[#762536] hover:underline"
                >
                  Show All Types
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedGroup('')}
                className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition ${
                  selectedGroup === ''
                    ? 'bg-[#762536] text-white'
                    : 'border border-[#e5d8c6] bg-[#faf5ed] text-[#4e4238] hover:border-[#b88a4e]'
                }`}
              >
                All Material Types ({products.length})
              </button>
              {materialGroups.map((grp) => (
                <button
                  key={grp.name}
                  type="button"
                  onClick={() => setSelectedGroup(grp.name === selectedGroup ? '' : grp.name)}
                  className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition ${
                    selectedGroup === grp.name
                      ? 'bg-[#762536] text-white'
                      : 'border border-[#e5d8c6] bg-white text-[#4e4238] hover:border-[#b88a4e] hover:text-[#762536]'
                  }`}
                >
                  {grp.name} ({grp.count})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* AI Search Banner */}
        {aiExplanation && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#cbe1ca] bg-[#f0f6ee] px-4 py-3 text-xs sm:text-sm text-[#2e632f]">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              <strong>AI Search:</strong> {aiExplanation}
            </span>
          </div>
        )}

        {/* Result Count */}
        <div className="mb-6 flex items-center justify-between">
          <p className="text-xs sm:text-sm font-medium text-[#766a5e]">
            Showing <span className="font-semibold text-[#2f2722]">{filteredProducts.length}</span>{' '}
            material{filteredProducts.length === 1 ? '' : 's'}
            {selectedCat && ` in ${selectedCat}`}
            {expressOnly && ' • Express 30-45 min'}
          </p>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-80 rounded-2xl border border-[#eee7dd] bf-skeleton" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#eee5d8] bg-white p-12 text-center shadow-xs">
            <Package className="mx-auto h-12 w-12 text-[#cbbba9] mb-3" />
            <h2 className="bf-serif text-xl font-bold text-[#342d28] mb-1">
              No materials match your filters
            </h2>
            <p className="text-xs sm:text-sm text-[#827568] mb-5">
              Try clearing active filters or searching another grade.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-5 py-2.5 text-xs font-semibold text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} onViewDetails={setActiveProduct} />
            ))}
          </div>
        )}
          </>
        )}
      </div>

      <ProductDetailModal product={activeProduct} onClose={() => setActiveProduct(null)} />
    </main>
  );
};

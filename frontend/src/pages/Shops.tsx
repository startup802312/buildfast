import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Store,
  MapPin,
  Clock,
  Truck,
  Star,
  CheckCircle2,
  ArrowRight,
  Navigation,
  ShieldCheck,
  Search,
  Plus,
} from 'lucide-react';
import { useLocationZone } from '../context/LocationContext';
import { HardwareShop } from '../types';
import { SiteLocationMapPicker } from '../components/SiteLocationMapPicker';
import { CITIES_LIST } from '../constants/catalog';

export const Shops = () => {
  const {
    city,
    setCity,
    pinnedLocation,
    setPinnedLocation,
    cityShops,
    selectedShop,
    selectShop,
    loadingShops,
  } = useLocationZone();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [showPinMap, setShowPinMap] = useState(false);

  const filtered = cityShops.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.area.toLowerCase().includes(q) ||
      s.specialties.some((sp) => sp.toLowerCase().includes(q))
    );
  });

  const handleChooseShop = (shop: HardwareShop) => {
    selectShop(shop);
    toast.success(`Selected ${shop.name} (${shop.distanceKm ?? 'nearby'} km away)`);
    navigate(`/materials?shopId=${encodeURIComponent(shop.id)}`);
  };

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-10">
        {/* Top Marketplace Banner */}
        <div className="rounded-2xl border border-[#e5d8c6] bg-gradient-to-r from-[#241a15] via-[#38261e] to-[#241a15] p-6 sm:p-8 text-white mb-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a876]/40 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e8cda2]">
                <Store className="h-3.5 w-3.5" />
                <span>Zomato-Style City Hardware Network • {city}</span>
              </div>
              <h1 className="bf-serif mt-2.5 text-2xl sm:text-4xl font-bold">
                Nearest City Hardware Shops
              </h1>
              <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-[#cbb8a4]">
                Every store below fulfills and self-delivers directly to your pinned site using its own tempo &amp; loader fleet. Choose a nearby store or pay a small 15% token when opting for balance-on-delivery.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowPinMap((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#c8a876]/50 bg-white/10 px-4 py-2.5 text-xs font-semibold text-[#e9d7b9] hover:bg-white/20"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>{showPinMap ? 'Hide Site Pin Map' : 'Update GPS Pin for Distances'}</span>
              </button>
              <Link
                to="/register-shop"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#8d2c40]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Onboard Shop &amp; List Products</span>
              </Link>
            </div>
          </div>

          {/* City Switcher & Active Pin Summary */}
          <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#e9d7b9]">
              <MapPin className="h-4 w-4 text-[#c8a876] shrink-0" />
              <span>
                Pinned Site: <strong>{pinnedLocation.label || `${city} Hub`}</strong> ({pinnedLocation.lat.toFixed(4)}, {pinnedLocation.lng.toFixed(4)})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CITIES_LIST.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setCity(c.name)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    city === c.name
                      ? 'bg-[#c8a876] text-[#241a15]'
                      : 'border border-white/20 bg-white/5 text-[#e8d9c8] hover:bg-white/15'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Collapsible Live GPS Distance Pin Map */}
        {showPinMap && (
          <div className="mb-7 rounded-2xl border border-[#e5d8c6] bg-white p-5 shadow-2xs">
            <p className="bf-eyebrow mb-1">Re-calculate Nearest Hardware Store</p>
            <h2 className="bf-serif text-lg font-bold text-[#342d28] mb-3">
              Move Pin to Sort Stores Closer to Your Site
            </h2>
            <SiteLocationMapPicker
              value={pinnedLocation}
              city={city}
              height={240}
              onChange={(loc) => setPinnedLocation(loc)}
            />
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8c8073]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search hardware shops or categories in ${city}...`}
              className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-white pl-10 pr-4 text-sm"
            />
          </div>
          <div className="text-xs text-[#6b5e52] font-medium">
            Showing <strong className="text-[#342d28]">{filtered.length}</strong> partner stores sorted nearest-first by GPS
          </div>
        </div>

        {/* Shops Grid */}
        {loadingShops && cityShops.length === 0 ? (
          <div className="rounded-2xl border border-[#eee5d8] bg-white p-12 text-center text-sm text-[#80766d]">
            Finding nearest verified hardware stores...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#eee5d8] bg-white p-12 text-center text-sm text-[#80766d]">
            No hardware shops matched your filter in {city}. Try clearing search or registering a new partner shop in Admin.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((shop, idx) => {
              const isSelected = selectedShop?.id === shop.id;
              const isNearest = idx === 0 && shop.status !== 'offline';
              return (
                <article
                  key={shop.id}
                  className={`flex flex-col rounded-2xl border bg-white p-5 sm:p-6 shadow-2xs transition ${
                    isSelected
                      ? 'border-[#762536] ring-2 ring-[#762536]/15'
                      : 'border-[#eee5d8] hover:border-[#b88a4e]'
                  }`}
                >
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isNearest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f6ee] border border-[#cbe1ca] px-2.5 py-0.5 text-[10.5px] font-bold text-[#3b7d3c]">
                          <Navigation className="h-3 w-3" />
                          NEAREST TO SITE
                        </span>
                      )}
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#762536] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          ACTIVE STORE
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#faf5ed] px-2.5 py-0.5 text-xs font-bold text-[#987047]">
                      <Star className="h-3 w-3 fill-[#b88a4e] text-[#b88a4e]" />
                      {shop.rating}
                    </span>
                  </div>

                  {/* Store Title & Area */}
                  <h2 className="bf-serif text-xl font-bold text-[#342d28] leading-snug">
                    {shop.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6b5e52]">
                    <MapPin className="h-3.5 w-3.5 text-[#b88a4e] shrink-0" />
                    <span className="truncate">{shop.area} • {shop.city}</span>
                  </p>

                  {/* Live GPS Distance + Shop Self-Delivery */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[#f0e8dc] bg-[#fcfaf6] p-3 text-xs">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[#8c8073] font-semibold">
                        Distance to Site
                      </div>
                      <div className="mt-0.5 font-bold text-[#342d28] flex items-center gap-1">
                        <Navigation className="h-3.5 w-3.5 text-[#762536]" />
                        <span>{shop.distanceKm !== undefined ? `${shop.distanceKm} km` : 'Nearby'}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[#8c8073] font-semibold">
                        Shop Self-Delivery
                      </div>
                      <div className="mt-0.5 font-bold text-[#3b7d3c] flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        <span>~{shop.estimatedMins ?? shop.avgDeliveryMins} mins</span>
                      </div>
                    </div>
                  </div>

                  {/* Vehicle & Owner */}
                  <div className="mt-3 flex items-center gap-2 text-xs text-[#5c5045]">
                    <Truck className="h-4 w-4 text-[#987047] shrink-0" />
                    <span className="truncate">{shop.deliveryVehicle}</span>
                  </div>

                  {/* Specialties */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {shop.specialties.map((sp) => (
                      <span
                        key={sp}
                        className="rounded-lg border border-[#ede2d2] bg-[#faf5ed] px-2 py-0.5 text-[10.5px] font-medium text-[#5c5045]"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>

                  {/* Action CTA */}
                  <div className="mt-auto pt-5 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3b7d3c]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{shop.listedProductsCount ?? 0} Products Listed</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleChooseShop(shop)}
                      className={`btn-primary-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                        isSelected
                          ? 'bg-[#3b7d3c] text-white'
                          : 'bg-[#762536] text-white hover:bg-[#61202e]'
                      }`}
                    >
                      <span>{isSelected ? 'View Store Catalog' : 'Select Store & Order'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

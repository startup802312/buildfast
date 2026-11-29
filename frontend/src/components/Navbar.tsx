import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Search,
  Heart,
  ShoppingCart,
  PackageCheck,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  Zap,
  LocateFixed,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useLocationZone } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES_META, CITIES_LIST } from '../constants/catalog';
import { SiteLocationMapPicker } from './SiteLocationMapPicker';

export const Navbar = () => {
  const { itemCount } = useCart();
  const { wishlistIds } = useWishlist();
  const { city, setCity, pinnedLocation, setPinnedLocation } = useLocationZone();
  const { adminSession, shopSession, agentSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [navSearch, setNavSearch] = useState('');
  const [cityOpen, setCityOpen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [materialsOpen, setMaterialsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const materialsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setMaterialsOpen(false);
    setCityOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target as Node)) {
        setCityOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = navSearch.trim();
    navigate(trimmed ? `/materials?q=${encodeURIComponent(trimmed)}` : '/materials');
  };

  const openMaterialsMenu = () => {
    if (materialsTimeoutRef.current) clearTimeout(materialsTimeoutRef.current);
    setMaterialsOpen(true);
  };

  const closeMaterialsMenu = () => {
    materialsTimeoutRef.current = setTimeout(() => setMaterialsOpen(false), 180);
  };

  const navLinks: Array<{
    key: string;
    label: string;
    to: string;
    hasDropdown?: boolean;
    authState?: 'locked' | 'unlocked';
  }> = [
    { key: 'HOME', label: 'HOME', to: '/' },
    { key: 'SHOPS', label: 'HARDWARE SHOPS', to: '/shops' },
    { key: 'MATERIALS', label: 'MATERIALS', to: '/materials', hasDropdown: true },
    { key: 'REGISTER', label: 'REGISTER SHOP', to: '/register-shop' },
    { key: 'ORDERS', label: 'TRACK ORDER', to: '/orders' },
    { key: 'PARTNER', label: 'SHOP PORTAL', to: '/partner', authState: shopSession || adminSession ? 'unlocked' : 'locked' },
    { key: 'ADMIN', label: 'ADMIN PANEL', to: '/admin', authState: adminSession ? 'unlocked' : 'locked' },
    { key: 'AGENT', label: 'AGENT APP', to: '/agent', authState: agentSession || adminSession ? 'unlocked' : 'locked' },
  ];

  const isActiveLink = (key: string) => {
    if (key === 'HOME') return location.pathname === '/';
    if (key === 'SHOPS') return location.pathname.startsWith('/shops');
    if (key === 'MATERIALS') return location.pathname === '/materials';
    if (key === 'REGISTER') return location.pathname.startsWith('/register-shop');
    if (key === 'ORDERS') return location.pathname === '/orders';
    if (key === 'PARTNER') return location.pathname.startsWith('/partner');
    if (key === 'ADMIN') return location.pathname.startsWith('/admin');
    if (key === 'AGENT') return location.pathname.startsWith('/agent');
    return false;
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#fffdf9] text-[#342d28]">
        {/* Tier 1: Brand, City/GPS Pin, Search, Actions */}
        <div className="border-b border-[#eee7dd]">
          <div className="bf-container flex min-h-[76px] items-center gap-3.5 py-3 lg:min-h-[84px] lg:gap-4 xl:gap-6">
            <Link to="/" aria-label="BuildFast home" className="shrink-0 flex items-center">
              <img
                src="/art/buildfast-logo.svg"
                alt="BuildFast"
                className="h-11 w-auto sm:h-12 object-contain"
              />
            </Link>

            <div className="hidden h-10 w-px shrink-0 bg-[#e7ddcf] lg:block" />

            {/* City + GPS Map Pin Selector */}
            <div ref={cityDropdownRef} className="relative hidden shrink-0 lg:block">
              <button
                type="button"
                onClick={() => setCityOpen((prev) => !prev)}
                className="flex min-h-[42px] max-w-[225px] items-center justify-between gap-2 rounded-full border border-[#e8dfd3] bg-[#fffdf9] px-3.5 py-2 text-[13.5px] font-medium text-[#342d28] transition hover:border-[#b88a4e]"
              >
                <span className="flex items-center gap-2 truncate">
                  <MapPin className="h-4 w-4 shrink-0 text-[#a77a43]" />
                  <span className="truncate">{city}</span>
                </span>
                <ChevronDown className={`h-3.5 w-3.5 text-[#897d71] transition-transform ${cityOpen ? 'rotate-180' : ''}`} />
              </button>

              {cityOpen && (
                <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-[#eee4d6] bg-[#fffdf9] p-2 shadow-[0_12px_36px_rgba(52,45,40,0.12)] z-50">
                  <div className="px-3 py-1.5 mb-1 border-b border-[#f0e9df] flex items-center justify-between">
                    <span className="text-[10.5px] font-bold tracking-wider uppercase text-[#987047]">
                      60-Min Dispatch Zones
                    </span>
                    <Zap className="h-3 w-3 text-[#b88a4e]" />
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    {CITIES_LIST.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => {
                          setCity(item.name);
                          setCityOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition ${
                          city === item.name
                            ? 'bg-[#faf5ec] text-[#762536] font-semibold'
                            : 'text-[#483f36] hover:bg-[#faf5ec]'
                        }`}
                      >
                        <div>
                          <div className="text-[13px]">{item.name}</div>
                          <div className="text-[11px] text-[#80766d]">{item.zone}</div>
                        </div>
                        {city === item.name && (
                          <span className="h-2 w-2 rounded-full bg-[#762536]" />
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1.5 pt-1.5 border-t border-[#f0e9df]">
                    <button
                      type="button"
                      onClick={() => {
                        setCityOpen(false);
                        setMapModalOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#762536] px-3 py-2 text-xs font-semibold text-white hover:bg-[#61202e]"
                    >
                      <LocateFixed className="h-3.5 w-3.5 text-[#e9d7b9]" />
                      <span>Pin Site GPS on Map</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden flex-1 min-w-[200px] items-center rounded-xl border border-[#e8dfd3] bg-white pl-3.5 pr-1.5 py-1 min-h-[44px] focus-within:border-[#b88a4e] focus-within:ring-2 focus-within:ring-[#b88a4e]/20 lg:flex"
            >
              <Search className="h-4 w-4 text-[#988b7f] shrink-0 mr-2.5" />
              <input
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search cement, plywood, Fevicol, tiles, pipes, or ask AI..."
                className="flex-1 bg-transparent text-[13.5px] text-[#342d28] placeholder-[#968a7f] border-0 shadow-none! focus:outline-none focus:ring-0!"
              />
              <button
                type="submit"
                aria-label="Search materials"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#b88a4e] text-white transition hover:bg-[#9e733c]"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {/* Right Utility Actions */}
            <div className="ml-auto hidden shrink-0 items-center gap-3.5 lg:flex">
              <button
                type="button"
                onClick={() => setMapModalOpen(true)}
                title="Set delivery GPS location"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#e0d6c8] bg-[#faf5ed] px-3 py-1.5 text-[12.5px] font-semibold text-[#762536] hover:border-[#b88a4e]"
              >
                <LocateFixed className="h-3.5 w-3.5 text-[#b88a4e]" />
                <span>GPS Pin</span>
              </button>

              <Link
                to="/wishlist"
                className="relative inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-medium text-[#554a40] transition hover:text-[#762536]"
              >
                <Heart className="h-[18px] w-[18px] text-[#987047]" strokeWidth={1.7} />
                <span>Shortlist</span>
                {wishlistIds.length > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#762536] px-1.5 text-[11px] font-bold text-white">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <Link
                to="/orders"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e0d6c8] bg-[#fbf8f4] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#4e4238] transition hover:border-[#b88a4e] hover:bg-white hover:text-[#762536]"
              >
                <PackageCheck className="h-4 w-4 text-[#987047]" />
                <span>Track Order</span>
              </Link>

              <Link
                to="/cart"
                className="btn-primary-cta inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#762536] px-4 text-[13.5px] font-semibold text-white hover:bg-[#61202e]"
              >
                <ShoppingCart className="h-[17px] w-[17px]" strokeWidth={1.8} />
                <span>Site Cart</span>
                {itemCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e9d7b9] px-1.5 text-[11px] font-extrabold text-[#342d28]">
                    {itemCount}
                  </span>
                )}
              </Link>
            </div>

            {/* Mobile Controls */}
            <div className="ml-auto flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMapModalOpen(true)}
                aria-label="Pin GPS Location"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e8dfd3] bg-[#faf5ed] text-[#762536]"
              >
                <LocateFixed className="h-4 w-4" />
              </button>
              <Link
                to="/cart"
                className="relative flex h-10 items-center gap-1.5 rounded-lg bg-[#762536] px-3 text-xs font-semibold text-white"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>{itemCount}</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e8dfd3] bg-white text-[#493d33]"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {/* Tier 2: Desktop Primary Nav */}
        <nav aria-label="Main navigation" className="hidden border-b border-[#eee7dd] lg:block">
          <div className="bf-container flex h-[48px] items-stretch gap-8 xl:gap-10">
            {navLinks.map((item) => {
              const active = isActiveLink(item.key);
              return (
                <div
                  key={item.key}
                  className="relative inline-flex items-center"
                  onMouseEnter={() => (item.hasDropdown ? openMaterialsMenu() : setMaterialsOpen(false))}
                  onMouseLeave={() => (item.hasDropdown ? closeMaterialsMenu() : undefined)}
                >
                  <Link
                    to={item.to}
                    className={`relative inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold tracking-[0.08em] transition ${
                      active
                        ? 'text-[#987047] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#b88a4e]'
                        : 'text-[#483f36] hover:text-[#762536]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.authState === 'locked' && (
                      <Lock className="h-3 w-3 text-[#987047]" aria-label="Authentication required" />
                    )}
                    {item.authState === 'unlocked' && (
                      <ShieldCheck className="h-3 w-3 text-[#3b7d3c]" aria-label="Signed in" />
                    )}
                    {item.hasDropdown && (
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-[#897d71] transition-transform ${
                          materialsOpen ? 'rotate-180 text-[#762536]' : ''
                        }`}
                      />
                    )}
                  </Link>

                  {item.hasDropdown && materialsOpen && (
                    <div
                      onMouseEnter={openMaterialsMenu}
                      onMouseLeave={closeMaterialsMenu}
                      className="absolute left-0 top-full pt-1.5 z-50"
                    >
                      <div className="w-80 rounded-2xl border border-[#eee4d6] bg-[#fffdf9] p-2.5 shadow-[0_12px_36px_rgba(52,45,40,0.12)]">
                        <div className="px-3 py-1.5 mb-1 border-b border-[#f0e9df] flex items-center justify-between">
                          <span className="text-[11px] font-bold tracking-wider uppercase text-[#987047]">
                            Construction &amp; Interior Catalog
                          </span>
                          <Sparkles className="w-3 h-3 text-[#b88a4e]" />
                        </div>
                        <div className="grid grid-cols-1 gap-0.5 max-h-80 overflow-y-auto">
                          {CATEGORIES_META.map((cat) => (
                            <Link
                              key={cat.id}
                              to={`/materials?category=${encodeURIComponent(cat.id)}`}
                              className="flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium text-[#483f36] hover:bg-[#faf5ec] hover:text-[#762536] transition-colors group"
                            >
                              <span>{cat.name}</span>
                              <span className="flex items-center gap-1.5 text-[11px] text-[#987047]">
                                {cat.dispatchEta}
                                <ChevronRight className="w-3.5 h-3.5 text-[#c4b8aa] group-hover:text-[#b88a4e] group-hover:translate-x-0.5 transition-all" />
                              </span>
                            </Link>
                          ))}
                        </div>
                        <div className="mt-1 pt-1.5 border-t border-[#f0e9df]">
                          <Link
                            to="/materials"
                            className="block px-3 py-1.5 text-center text-xs font-semibold text-[#762536] hover:text-[#b88a4e]"
                          >
                            Explore Full Material Catalog →
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </nav>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <div className="fixed inset-0 bg-[#271b17]/45" onClick={() => setMobileMenuOpen(false)} />
            <aside className="fixed inset-y-0 right-0 z-[70] flex w-[min(88vw,360px)] flex-col border-l border-[#eee5d8] bg-[#fffdf9] shadow-2xl">
              <div className="flex h-[70px] items-center justify-between border-b border-[#eee5d8] px-5">
                <img src="/art/buildfast-logo.svg" alt="BuildFast" className="h-9 w-auto" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#eadfce] text-[#493d33]"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#987047] mb-1.5">
                    Dispatch City
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-[#e0d5c5] bg-white px-3 py-2.5 text-sm font-medium text-[#342d28]"
                  >
                    {CITIES_LIST.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.zone})
                      </option>
                    ))}
                  </select>
                </div>
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 rounded-xl border border-[#e8dfd3] bg-white p-1.5">
                  <input
                    value={navSearch}
                    onChange={(e) => setNavSearch(e.target.value)}
                    placeholder="Search materials..."
                    className="flex-1 px-2 text-sm text-[#342d28] border-0 shadow-none!"
                  />
                  <button type="submit" className="rounded-lg bg-[#b88a4e] px-3 py-2 text-xs font-semibold text-white">
                    Go
                  </button>
                </form>
                <div className="space-y-1">
                  {navLinks.map((item) => (
                    <Link
                      key={item.key}
                      to={item.to}
                      className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${
                        isActiveLink(item.key)
                          ? 'bg-[#762536]/10 text-[#762536]'
                          : 'text-[#483f36] hover:bg-[#faf5ed]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        )}
      </header>

      {/* Global GPS Map Pin Modal */}
      {mapModalOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[#271b17]/60 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pin Site Delivery Location"
            className="w-full max-w-xl rounded-2xl border border-[#e5d8c6] bg-[#fffdf9] p-5 sm:p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#eee4d6]">
              <div>
                <p className="bf-eyebrow">1-Hour Express Dispatch Pin</p>
                <h2 className="bf-serif text-xl font-bold text-[#342d28]">
                  Pin Your Construction Site Location
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMapModalOpen(false)}
                aria-label="Close location map"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e5d8c6] bg-white text-[#483f36]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <SiteLocationMapPicker
              value={pinnedLocation}
              city={city}
              height={280}
              onChange={(loc) => setPinnedLocation(loc)}
            />

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setMapModalOpen(false)}
                className="btn-primary-cta rounded-xl bg-[#762536] px-6 py-2.5 text-xs font-semibold text-white"
              >
                Confirm Delivery Pin
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

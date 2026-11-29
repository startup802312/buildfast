import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Zap } from 'lucide-react';
import { CATEGORIES_META } from '../constants/catalog';

export const Footer = () => {
  return (
    <footer className="border-t border-[#2a231e] bg-[#181513] text-[#e5dbd0]">
      <div className="bf-container py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Brand */}
          <div className="lg:col-span-4">
            <Link to="/" aria-label="BuildFast Home" className="inline-flex items-center gap-2">
              <span className="bf-serif text-2xl font-bold tracking-wider text-white">
                BUILD<span className="text-[#c8a876]">FAST</span>
              </span>
            </Link>
            <p className="mt-1 text-xs font-medium tracking-wide text-[#b8a28e] uppercase">
              60-Minute Construction Materials Marketplace
            </p>
            <p className="mt-4 max-w-sm text-xs sm:text-sm leading-relaxed text-[#9f8f81]">
              BuildFast connects contractors, site engineers, and builders with verified local material yards for guaranteed 1-hour site dispatch.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#3a2f27] bg-[#221c18] px-3.5 py-1.5 text-xs text-[#e8cda2]">
              <Zap className="h-3.5 w-3.5 text-[#c8a876]" />
              <span>Active 1-Hour Express Fleet Across 6 Metro Zones</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="bf-serif text-sm font-bold text-white tracking-wide">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-xs sm:text-sm text-[#a39486]">
              <li><Link to="/" className="transition hover:text-white">Home</Link></li>
              <li><Link to="/shops" className="transition hover:text-white">Nearest Hardware Shops</Link></li>
              <li><Link to="/materials" className="transition hover:text-white">All Materials</Link></li>
              <li><Link to="/packages" className="transition hover:text-white">Site Supply Packages</Link></li>
              <li><Link to="/orders" className="transition hover:text-white">Track Order</Link></li>
              <li><Link to="/wishlist" className="transition hover:text-white">Saved Shortlist</Link></li>
            </ul>
          </div>

          {/* Column 3: Top Categories */}
          <div className="lg:col-span-2">
            <h3 className="bf-serif text-sm font-bold text-white tracking-wide">Top Categories</h3>
            <ul className="mt-4 space-y-2.5 text-xs sm:text-sm text-[#a39486]">
              {CATEGORIES_META.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/materials?category=${encodeURIComponent(cat.id)}`}
                    className="transition hover:text-white"
                  >
                    {cat.shortName}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Site Support */}
          <div className="lg:col-span-2">
            <h3 className="bf-serif text-sm font-bold text-white tracking-wide">Dispatch & AI</h3>
            <ul className="mt-4 space-y-2.5 text-xs sm:text-sm text-[#a39486]">
              <li><Link to="/packages" className="transition hover:text-white">BOQ Quantity Estimator</Link></li>
              <li><Link to="/orders" className="transition hover:text-white">Live Order Status</Link></li>
              <li><Link to="/cart" className="transition hover:text-white">Express Checkout</Link></li>
              <li><Link to="/register-shop" className="transition hover:text-white">Register Your Hardware Shop</Link></li>
              <li><Link to="/partner" className="transition hover:text-white">Hardware Shop Portal</Link></li>
              <li><Link to="/admin" className="transition hover:text-white">Admin Control Tower</Link></li>
              <li><Link to="/agent" className="transition hover:text-white">Delivery Agent App</Link></li>
              <li><span className="text-[#8a7a6c]">ISI Certified Yards</span></li>
            </ul>
          </div>

          {/* Column 5: Custom Site Package Box */}
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-[#383029] bg-[#221c18] p-5 shadow-sm">
              <h3 className="bf-serif text-sm font-bold text-white">Bulk Site Dispatch?</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9f8f81]">
                Need cement, TMT steel, and bricks bundled together on a single 60-minute flatbed?
              </p>
              <Link
                to="/packages"
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#762536] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8f2d41]"
              >
                <span>Build Site Bundle</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#29221d] pt-6 text-xs text-[#8a7a6c] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} BuildFast. All rights reserved.</p>
          <p className="text-[#9e8f81]">Click. Order. Build in 60 Minutes.</p>
        </div>
      </div>
    </footer>
  );
};

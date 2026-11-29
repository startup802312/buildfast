import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import { api } from '../services/api';
import { useWishlist } from '../context/WishlistContext';
import { ProductCard } from '../components/ProductCard';
import { ProductDetailModal } from '../components/ProductDetailModal';

export const Wishlist = () => {
  const { wishlistIds, clearWishlist } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  useEffect(() => {
    api
      .getProducts()
      .then((d) => setProducts(d.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-[#82776c]">
          <Link to="/" className="hover:text-[#762536]">Home</Link>
          <span className="text-[#c4b8aa]">&gt;</span>
          <span className="font-medium text-[#40372f]">Shortlist</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#eee4d6] pb-6 mb-8">
          <div>
            <p className="bf-eyebrow flex items-center gap-1.5">
              <Heart className="h-3.5 w-3.5 text-[#b88a4e]" />
              <span>Saved Project Materials</span>
            </p>
            <h1 className="bf-section-title mt-1.5 text-3xl sm:text-4xl">
              Your Material Shortlist
            </h1>
          </div>
          {savedProducts.length > 0 && (
            <button
              type="button"
              onClick={clearWishlist}
              className="rounded-xl border border-[#ded5c8] bg-white px-4 py-2 text-xs font-semibold text-[#762536] hover:border-[#b88a4e]"
            >
              Clear Shortlist
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 rounded-2xl bf-skeleton border border-[#eee7dd]" />
            ))}
          </div>
        ) : savedProducts.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#eee5d8] bg-white p-12 text-center shadow-2xs">
            <Heart className="mx-auto h-12 w-12 text-[#cbbba9] mb-3" />
            <h2 className="bf-serif text-xl font-bold text-[#342d28]">No materials shortlisted yet</h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#827568] mb-6">
              Tap the heart icon on any cement, steel, brick, or finishing product to bookmark it for quick site reorders.
            </p>
            <Link
              to="/materials"
              className="btn-primary-cta inline-flex items-center gap-2 rounded-xl bg-[#762536] px-6 py-3 text-xs sm:text-sm font-semibold text-white"
            >
              <span>Browse Materials</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {savedProducts.map((p) => (
              <ProductCard key={p.id} product={p} onViewDetails={setActiveProduct} />
            ))}
          </div>
        )}
      </div>
      <ProductDetailModal product={activeProduct} onClose={() => setActiveProduct(null)} />
    </main>
  );
};

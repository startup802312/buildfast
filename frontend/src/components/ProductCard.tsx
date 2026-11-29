import React from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Heart, Layers, MapPin, ShoppingCart, Zap } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useLocationZone } from '../context/LocationContext';
import { getCategoryArtwork, getCategoryFallbackSvg } from '../constants/catalog';

interface ProductCardProps {
  product: Product;
  onViewDetails?: (product: Product) => void;
}

export const ProductCard = ({ product, onViewDetails }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();
  const { city, selectedShop } = useLocationZone();
  const saved = isSaved(product.id);

  const imgSrc = product.image || getCategoryArtwork(product.category);
  const discountPct =
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleAdd = () => {
    addToCart(product, 1);
    toast.success(`Added ${product.name} to cart`);
  };

  return (
    <article className="bf-card-hover group flex flex-col rounded-2xl border border-[#eee5d8] bg-white overflow-hidden shadow-[0_2px_10px_rgba(52,45,40,0.04)]">
      {/* Real Product Photo Header */}
      <div className="relative h-[195px] w-full overflow-hidden bg-[#faf4ea] border-b border-[#f1e8dc]">
        <img
          src={imgSrc}
          alt={product.name}
          onError={(e) => {
            const target = e.currentTarget as HTMLImageElement;
            if (!target.dataset.fallback) {
              target.dataset.fallback = '1';
              target.src = getCategoryFallbackSvg(product.category);
            }
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2c211b]/35 via-transparent to-transparent" />

        {/* Category Pill */}
        <span className="absolute top-3 left-3 rounded-md bg-[#342d28]/85 backdrop-blur-sm px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase text-[#fffdf9] transition-colors group-hover:bg-[#762536]/90">
          {product.category}
        </span>

        {/* Discount Badge */}
        {discountPct > 0 && (
          <span className="absolute bottom-3 right-3 rounded-md bg-[#3b7d3c] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
            {discountPct}% OFF
          </span>
        )}

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'}
          className={`absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition ${
            saved
              ? 'border-[#762536] bg-[#762536] text-white'
              : 'border-[#e8dfd3] bg-white/95 text-[#6b5d50] hover:border-[#b88a4e] hover:text-[#762536]'
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Dispatch Eta Pill */}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-white/95 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-[#762536] shadow-xs">
          <Zap className="h-3 w-3 text-[#b88a4e] fill-[#b88a4e]" />
          {product.deliveryTime}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="bf-serif text-[17px] font-semibold text-[#2d2621] leading-snug line-clamp-1 group-hover:text-[#762536] transition-colors">
            {product.name}
          </h3>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f0f6ee] px-2 py-0.5 text-[10px] font-semibold text-[#3b7d3c] border border-[#cbe1ca]">
            <CheckCircle2 className="h-3 w-3 fill-[#3b7d3c] text-white" />
            {product.specBadge || 'ISI'}
          </span>
        </div>

        <div className="mt-1.5 mb-2 flex items-center justify-between gap-2 text-xs text-[#7b6e62]">
          <span className="flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#b88a4e]" />
            <span className="truncate">
              {product.shopName || selectedShop?.name || product.brand} • {city}
            </span>
          </span>
          <span className={`shrink-0 text-[11px] font-medium ${product.stock > 0 ? 'text-[#3b7d3c]' : 'text-[#dc2626]'}`}>
            {product.stock > 0 ? `${product.stock} in yard` : 'Out of stock'}
          </span>
        </div>

        <p className="text-xs text-[#6e6357] leading-relaxed line-clamp-2 mb-4 flex-1">
          {product.description}
        </p>

        {/* Pricing + CTA Footer */}
        <div className="pt-3 border-t border-[#f0e8dc] mt-auto space-y-3">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#918578]">
                Direct Yard Rate
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-bold text-[#987047] tracking-tight">
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
                {product.mrp && product.mrp > product.price && (
                  <span className="text-xs text-[#a5998d] line-through">
                    ₹{product.mrp.toLocaleString('en-IN')}
                  </span>
                )}
                <span className="text-[11px] text-[#80766d]">/ {product.unit}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onViewDetails?.(product)}
              className="btn-secondary-subtle inline-flex items-center justify-center gap-1 rounded-xl border border-[#ded5c8] bg-[#fbf9f6] px-2.5 py-2 text-xs font-semibold text-[#4e4238] hover:bg-white hover:text-[#762536]"
            >
              <Layers className="h-3.5 w-3.5 text-[#987047] shrink-0" />
              <span>Sizes &amp; Brands</span>
            </button>
            <button
              type="button"
              disabled={product.stock === 0}
              onClick={handleAdd}
              className="btn-primary-cta inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#762536] px-3 py-2 text-xs font-semibold text-white hover:bg-[#61202e] disabled:bg-[#e5ddd2] disabled:text-[#9c8f83]"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

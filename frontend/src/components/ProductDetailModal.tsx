import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { X, Zap, CheckCircle2, MapPin, ShoppingCart, ShieldCheck, Layers } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useLocationZone } from '../context/LocationContext';
import { api } from '../services/api';
import { getCategoryArtwork, getCategoryFallbackSvg } from '../constants/catalog';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export const ProductDetailModal = ({ product, onClose }: ProductDetailModalProps) => {
  const { addToCart } = useCart();
  const { city, selectedShop } = useLocationZone();
  const [activeItem, setActiveItem] = useState<Product | null>(product);
  const [variants, setVariants] = useState<Product[]>([]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setActiveItem(product);
    setQty(1);
    if (!product) {
      setVariants([]);
      return;
    }
    api
      .getProducts(undefined, product.category, selectedShop?.id)
      .then((res) => {
        const matched = product.variantGroup
          ? res.products.filter((p) => p.variantGroup === product.variantGroup)
          : res.products;
        setVariants(matched.length >= 2 ? matched : res.products);
      })
      .catch(() => setVariants([]));
  }, [product, selectedShop?.id]);

  if (!product || !activeItem) return null;

  const imgSrc = activeItem.image || getCategoryArtwork(activeItem.category);

  const handleAdd = () => {
    addToCart(activeItem, qty);
    toast.success(`Added ${qty} × ${activeItem.name} to cart`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#271b17]/55 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={activeItem.name}
        className="relative w-full max-w-2xl rounded-2xl border border-[#e5d8c6] bg-[#fffdf9] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#e8dfd3] bg-white text-[#483f36] hover:border-[#b88a4e] hover:text-[#762536]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2">
          <div className="bg-[#faf4ea] flex items-center justify-center border-b sm:border-b-0 sm:border-r border-[#eee4d6] overflow-hidden min-h-[240px]">
            <img
              src={imgSrc}
              alt={activeItem.name}
              onError={(e) => {
                const target = e.currentTarget as HTMLImageElement;
                if (!target.dataset.fallback) {
                  target.dataset.fallback = '1';
                  target.src = getCategoryFallbackSvg(activeItem.category);
                }
              }}
              className="h-full w-full max-h-80 object-cover"
            />
          </div>

          <div className="p-6 flex flex-col">
            <span className="bf-eyebrow">{activeItem.category}</span>
            <h2 className="bf-serif mt-1.5 text-2xl font-semibold text-[#2d2621]">
              {activeItem.name}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#73675b]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#b88a4e]" />
                {activeItem.brand} • {city} Dispatch
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f6ee] px-2 py-0.5 text-[10px] font-semibold text-[#3b7d3c] border border-[#cbe1ca]">
                <CheckCircle2 className="h-3 w-3" /> {activeItem.specBadge || 'Verified Grade'}
              </span>
            </div>

            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#5c5147]">
              {activeItem.description}
            </p>

            {/* Variant Switcher: Different Size, Quality Grade & Brand Options */}
            {variants.length > 1 && (
              <div className="mt-4">
                <div className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[#987047] mb-1.5">
                  <Layers className="h-3 w-3" />
                  <span>Compare Sizes, Grades &amp; Brands ({variants.length})</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {variants.map((v) => {
                    const selected = v.id === activeItem.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setActiveItem(v);
                          setQty(1);
                        }}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                          selected
                            ? 'border-[#762536] bg-[#faf5ed] text-[#762536]'
                            : 'border-[#eee4d6] bg-white text-[#4e4238] hover:border-[#b88a4e]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">{v.brand} • {v.specBadge || v.unit}</div>
                          <div className="text-[10.5px] text-[#73685c] truncate">{v.name}</div>
                        </div>
                        <div className="shrink-0 font-bold text-[#987047]">
                          ₹{v.price.toLocaleString('en-IN')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-4 rounded-xl border border-[#eee4d6] bg-[#faf5ed] p-3 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-[#762536] font-semibold">
                <Zap className="h-3.5 w-3.5 text-[#b88a4e]" />
                Express Dispatch in {activeItem.deliveryTime}
              </div>
              <div className="flex items-center gap-2 text-[#6b5e53]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#3b7d3c]" />
                Available stock: {activeItem.stock} ({activeItem.unit})
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#eee4d6] flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#918578] font-semibold">
                  Unit Price
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-bold text-[#987047]">
                    ₹{activeItem.price.toLocaleString('en-IN')}
                  </span>
                  {activeItem.mrp && activeItem.mrp > activeItem.price && (
                    <span className="text-xs text-[#a5998d] line-through">
                      ₹{activeItem.mrp.toLocaleString('en-IN')}
                    </span>
                  )}
                  <span className="text-xs font-normal text-[#80766d]">/ {activeItem.unit}</span>
                </div>
              </div>

              <div className="flex items-center rounded-xl border border-[#e2d8cb] bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3 py-1.5 text-sm font-bold text-[#483f36] hover:text-[#762536]"
                >
                  −
                </button>
                <span className="px-3 text-sm font-bold text-[#342d28]">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="px-3 py-1.5 text-sm font-bold text-[#483f36] hover:text-[#762536]"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={activeItem.stock === 0}
              className="btn-primary-cta mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] py-3 text-sm font-semibold text-white hover:bg-[#61202e]"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Add {qty} to Cart — ₹{(activeItem.price * qty).toLocaleString('en-IN')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

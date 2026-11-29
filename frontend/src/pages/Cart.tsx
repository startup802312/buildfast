import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShoppingCart,
  Trash2,
  Zap,
  CheckCircle2,
  MapPin,
  ArrowRight,
  Sparkles,
  CreditCard,
  Banknote,
  ShieldCheck,
  Store,
  Truck,
  Coins,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLocationZone } from '../context/LocationContext';
import { api, computeTokenAmount } from '../services/api';
import { Order, PaymentInfo, GeoLocation } from '../types';
import { getCategoryArtwork, getCategoryFallbackSvg } from '../constants/catalog';
import { SiteLocationMapPicker } from '../components/SiteLocationMapPicker';
import { PaymentGatewayModal } from '../components/PaymentGatewayModal';

const RECENT_ORDERS_KEY = 'buildfast_recent_orders_v1';

export const Cart = () => {
  const { items, cartShopId, removeFromCart, updateQuantity, clearCart, total } = useCart();
  const { city, pinnedLocation, setPinnedLocation, cityShops, selectedShop, selectShop } = useLocationZone();
  const fulfillingShopId = cartShopId || selectedShop?.id;
  const effectiveShop = (fulfillingShopId && cityShops.find((s) => s.id === fulfillingShopId)) || selectedShop || cityShops[0];

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState(pinnedLocation.label || '');
  const [paymentMode, setPaymentMode] = useState<'FULL_ONLINE' | 'TOKEN_COD'>('TOKEN_COD');
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [aiSummary, setAiSummary] = useState('');

  const tokenAmount = computeTokenAmount(total);
  const balanceOnDelivery = Math.max(0, total - tokenAmount);
  const amountDueNow = paymentMode === 'TOKEN_COD' ? tokenAmount : total;

  const saveRecentOrderId = (id: string) => {
    try {
      const existing = JSON.parse(localStorage.getItem(RECENT_ORDERS_KEY) || '[]') as string[];
      const next = [id, ...existing.filter((x) => x !== id)].slice(0, 5);
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleMapChange = (loc: GeoLocation, resolvedAddress?: string) => {
    setPinnedLocation(loc);
    if (resolvedAddress) {
      setAddress(resolvedAddress);
    }
  };

  const finalizeOrder = async (payment: PaymentInfo) => {
    setLoading(true);
    try {
      const created = await api.createOrder({
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        address: `${address.trim()} (${city})`,
        customerName: name.trim(),
        ...(phone.trim() ? { customerPhone: phone.trim() } : {}),
        location: pinnedLocation,
        payment,
        ...(effectiveShop ? { shopId: effectiveShop.id } : {}),
        city,
        deliveryBy: 'shop_self',
      });
      setOrder(created);
      saveRecentOrderId(created.id);
      clearCart();
      toast.success(`Order ${created.id} sent to ${created.shopName} for self-delivery!`);

      try {
        const { summary } = await api.getOrderSummary(created.id);
        setAiSummary(summary);
        const tts = await api.tts(`Order confirmed! ${summary}`);
        if (tts.audio) {
          const audio = new Audio(`data:audio/wav;base64,${tts.audio}`);
          audio.play().catch(() => {});
        }
      } catch {}
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error placing order. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim() || !name.trim()) {
      toast.error('Please enter site contact name and drop-off address.');
      return;
    }
    // Always open gateway: full amount for FULL_ONLINE, or 15% dispatch token for TOKEN_COD
    setGatewayOpen(true);
  };

  if (order) {
    return (
      <main className="min-h-screen bg-[#fcfaf7] py-12 px-4">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#e5d8c6] bg-white p-8 sm:p-10 text-center shadow-[0_12px_36px_rgba(52,45,40,0.08)]">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#f0f6ee] text-[#3b7d3c] border border-[#cbe1ca]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="bf-eyebrow">1-Hour Dispatch Confirmed</p>
          <h1 className="bf-serif mt-1.5 text-3xl font-semibold text-[#342d28]">
            Order Placed!
          </h1>

          <div className="mt-4 inline-block rounded-xl border border-[#eee4d6] bg-[#faf5ed] px-5 py-2 text-sm">
            Order ID: <strong className="text-[#762536]">{order.id}</strong>
          </div>

          <div className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-[#987047]">
            <Zap className="h-4 w-4 text-[#b88a4e]" />
            <span>
              ETA: {new Date(order.estimatedDelivery).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (within 60 mins)
            </span>
          </div>

          {order.payment && (
            <div className="mt-4 rounded-xl border border-[#eee4d6] bg-[#fcfaf6] p-3.5 text-xs text-[#4e4238] space-y-1.5">
              <div className="flex items-center justify-center gap-1.5 font-semibold text-[#762536]">
                <Store className="h-4 w-4" />
                <span>Self-Delivered by {order.shopName}</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 font-semibold text-[#3b7d3c]">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {order.balanceDueOnDelivery > 0
                    ? `15% Token Paid: ₹${order.tokenPaid.toLocaleString('en-IN')} (${order.payment.method}) • Due on Delivery: ₹${order.balanceDueOnDelivery.toLocaleString('en-IN')}`
                    : `Paid Full ₹${order.total.toLocaleString('en-IN')} via ${order.payment.method}`}
                </span>
              </div>
              {order.payment.paymentId && (
                <div className="font-mono text-[11px] text-[#80766d]">
                  Payment Ref: {order.payment.paymentId}
                </div>
              )}
            </div>
          )}

          {order.location && (
            <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-[#73685c]">
              <MapPin className="h-3.5 w-3.5 text-[#762536]" />
              <span>
                GPS Pin: {order.location.lat.toFixed(4)}, {order.location.lng.toFixed(4)}
              </span>
            </div>
          )}

          {aiSummary && (
            <div className="mt-5 rounded-xl border border-[#cbe1ca] bg-[#f0f6ee] p-4 text-left text-xs sm:text-sm text-[#2e632f] leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold mb-1">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Dispatch Summary</span>
              </div>
              {aiSummary}
            </div>
          )}

          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to={`/orders?id=${encodeURIComponent(order.id)}`}
              className="btn-primary-cta inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] px-6 py-3 text-sm font-semibold text-white"
            >
              <span>Track Live Order</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/materials"
              className="btn-secondary-subtle inline-flex items-center justify-center rounded-xl border border-[#ded5c8] bg-[#fbf9f6] px-6 py-3 text-sm font-semibold text-[#4e4238]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-[#fcfaf7] py-16 px-4">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#eee5d8] bg-white p-12 text-center shadow-2xs">
          <ShoppingCart className="mx-auto h-12 w-12 text-[#cbbba9] mb-3" />
          <h1 className="bf-serif text-2xl font-bold text-[#342d28]">Your Site Cart is Empty</h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#827568] mb-6">
            Explore cement, plywood, Fevicol, TMT steel, tiles, and site essentials for 1-hour delivery in {city}.
          </p>
          <Link
            to="/materials"
            className="btn-primary-cta inline-flex items-center gap-2 rounded-xl bg-[#762536] px-6 py-3 text-sm font-semibold text-white"
          >
            <span>Explore Materials</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-[#82776c]">
          <Link to="/" className="hover:text-[#762536]">Home</Link>
          <span className="text-[#c4b8aa]">&gt;</span>
          <span className="font-medium text-[#40372f]">Site Cart &amp; GPS Checkout</span>
        </nav>

        <div className="mb-8 border-b border-[#eee4d6] pb-5">
          <p className="bf-eyebrow flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[#b88a4e]" />
            <span>Express 60-Minute Site Dispatch • {city}</span>
          </p>
          <h1 className="bf-section-title mt-1.5 text-3xl sm:text-4xl">Review, Pin GPS &amp; Pay</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_430px] gap-8 items-start">
          {/* Left Column: Items + Interactive Map Picker */}
          <div className="space-y-6">
            <div className="space-y-4">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-[#eee5d8] bg-white p-4 sm:p-5 shadow-2xs"
                >
                  <img
                    src={product.image || getCategoryArtwork(product.category)}
                    alt={product.name}
                    onError={(e) => {
                      const t = e.currentTarget as HTMLImageElement;
                      if (!t.dataset.fb) {
                        t.dataset.fb = '1';
                        t.src = getCategoryFallbackSvg(product.category);
                      }
                    }}
                    className="h-20 w-24 rounded-xl bg-[#faf4ea] object-cover border border-[#f0e8dc] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#987047]">
                      {product.category}
                    </span>
                    <h2 className="bf-serif text-lg font-semibold text-[#2d2621] truncate">
                      {product.name}
                    </h2>
                    <p className="text-xs text-[#80766d]">
                      {product.brand} • ₹{product.price.toLocaleString('en-IN')} / {product.unit}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="flex items-center rounded-xl border border-[#e2d8cb] bg-[#fffdf9]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="px-3 py-1.5 text-sm font-bold text-[#483f36] hover:text-[#762536]"
                      >
                        −
                      </button>
                      <span className="px-3 text-sm font-bold text-[#342d28]">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        className="px-3 py-1.5 text-sm font-bold text-[#483f36] hover:text-[#762536]"
                      >
                        +
                      </button>
                    </div>

                    <div className="min-w-[88px] text-right font-bold text-[#987047]">
                      ₹{(product.price * quantity).toLocaleString('en-IN')}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="p-2 text-[#9c8f84] hover:text-[#dc2626]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive GPS Map Location Card */}
            <div className="rounded-2xl border border-[#e5d8c6] bg-white p-5 sm:p-6 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="bf-eyebrow">Step 1 • Site GPS Coordinates</p>
                  <h2 className="bf-serif text-xl font-semibold text-[#342d28]">
                    Pin Exact Unloading Location
                  </h2>
                </div>
              </div>
              <SiteLocationMapPicker
                value={pinnedLocation}
                city={city}
                height={260}
                onChange={handleMapChange}
              />
            </div>
          </div>

          {/* Right Column: Checkout & Payment Gateway Selector */}
          <form
            onSubmit={handleSubmitCheckout}
            className="rounded-2xl border border-[#e5d8c6] bg-white p-6 shadow-[0_6px_24px_rgba(52,45,40,0.06)] lg:sticky lg:top-32"
          >
            <h2 className="bf-serif text-xl font-semibold text-[#342d28] pb-3 border-b border-[#f0e8dc]">
              Nearest Hardware Store &amp; Payment
            </h2>

            {/* Store Selection Box */}
            {cityShops.length > 0 && (
              <div className="mt-4 rounded-xl border border-[#e5d8c6] bg-[#faf5ed] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#987047]">
                  <span className="flex items-center gap-1">
                    <Store className="h-3.5 w-3.5 text-[#762536]" />
                    <span>Fulfilled &amp; Self-Delivered By</span>
                  </span>
                  {selectedShop?.distanceKm !== undefined && (
                    <span className="text-[#3b7d3c]">{selectedShop.distanceKm} km away</span>
                  )}
                </div>
                <select
                  value={selectedShop?.id || ''}
                  onChange={(e) => {
                    const picked = cityShops.find((s) => s.id === e.target.value);
                    if (picked) selectShop(picked);
                  }}
                  aria-label="Select Hardware Shop"
                  className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-white px-3 text-xs font-semibold text-[#342d28]"
                >
                  {cityShops.map((sh, i) => (
                    <option key={sh.id} value={sh.id}>
                      {sh.name} {sh.distanceKm !== undefined ? `(${sh.distanceKm} km • ~${sh.estimatedMins ?? sh.avgDeliveryMins}m)` : ''} {i === 0 ? '★ Nearest' : ''}
                    </option>
                  ))}
                </select>
                {selectedShop && (
                  <p className="text-[11px] text-[#5c5045] flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5 text-[#b88a4e] shrink-0" />
                    <span className="truncate">{selectedShop.deliveryVehicle}</span>
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#6b5e52]">
                <span>Materials Subtotal</span>
                <span className="font-semibold text-[#342d28]">₹{total.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#6b5e52]">
                <span>Shop Tempo Self-Delivery</span>
                <span className="font-semibold text-[#3b7d3c]">FREE ⚡</span>
              </div>
              {paymentMode === 'TOKEN_COD' ? (
                <div className="pt-2.5 border-t border-[#f0e8dc] space-y-1.5 text-xs">
                  <div className="flex justify-between font-bold text-[#762536] text-sm">
                    <span>Token Payable Now (15%)</span>
                    <span>₹{tokenAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#3b7d3c]">
                    <span>Balance Due to Store on Delivery</span>
                    <span>₹{balanceOnDelivery.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between pt-3 border-t border-[#f0e8dc] text-base font-bold text-[#342d28]">
                  <span>Total Payable Now</span>
                  <span className="text-[#762536]">₹{total.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                    Contact Name *
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rajesh Sharma"
                    className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                    Site Phone
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                  Site Delivery Address ({city}) *
                </label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={3}
                  placeholder="Click the map on the left or type Plot / Sector / Gate landmark..."
                  className="w-full rounded-xl border border-[#e2d8cb] bg-[#fffdf9] p-3 text-sm resize-y"
                />
              </div>

              {/* Payment Gateway Mode Toggle */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1.5">
                  Select Payment Option (Token Required for Delivery COD)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMode('TOKEN_COD')}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      paymentMode === 'TOKEN_COD'
                        ? 'border-[#762536] bg-[#faf5ed] text-[#762536]'
                        : 'border-[#e2d8cb] bg-[#fffdf9] text-[#5c5045]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Coins className="h-3.5 w-3.5" />
                      <span>15% Token + COD</span>
                    </div>
                    <span className="text-[10.5px] text-[#80766d]">
                      Pay ₹{tokenAmount.toLocaleString('en-IN')} now, ₹{balanceOnDelivery.toLocaleString('en-IN')} at site
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMode('FULL_ONLINE')}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      paymentMode === 'FULL_ONLINE'
                        ? 'border-[#762536] bg-[#faf5ed] text-[#762536]'
                        : 'border-[#e2d8cb] bg-[#fffdf9] text-[#5c5045]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>Pay Full Online</span>
                    </div>
                    <span className="text-[10.5px] text-[#80766d]">₹{total.toLocaleString('en-IN')} UPI / Card</span>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-cta mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] py-3.5 text-sm font-semibold text-white hover:bg-[#61202e] disabled:opacity-60"
            >
              <Zap className="h-4 w-4 text-[#e9d7b9]" />
              <span>
                {loading
                  ? 'Confirming with Hardware Shop...'
                  : paymentMode === 'TOKEN_COD'
                    ? `Pay ₹${tokenAmount.toLocaleString('en-IN')} Token & Order`
                    : `Pay Full ₹${total.toLocaleString('en-IN')} Now`}
              </span>
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#80766d]">
              <MapPin className="h-3.5 w-3.5 text-[#b88a4e]" />
              <span>
                GPS Pin: {pinnedLocation.lat.toFixed(4)}, {pinnedLocation.lng.toFixed(4)}
              </span>
            </p>
          </form>
        </div>
      </div>

      <PaymentGatewayModal
        open={gatewayOpen}
        amount={amountDueNow}
        paymentMode={paymentMode}
        totalOrderAmount={total}
        shopName={selectedShop?.name}
        customerName={name}
        onClose={() => setGatewayOpen(false)}
        onSuccess={(payment) => {
          setGatewayOpen(false);
          finalizeOrder(payment);
        }}
      />
    </main>
  );
};

import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Package,
  Search,
  Sparkles,
  Truck,
  Volume2,
  Zap,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { Order } from '../types';
import { api } from '../services/api';
import { SiteLocationMapPicker } from '../components/SiteLocationMapPicker';
import { useLocationZone } from '../context/LocationContext';

const RECENT_ORDERS_KEY = 'buildfast_recent_orders_v1';

const STATUS_STEPS = [
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'picked', label: 'Packed at Shop', icon: Package },
  { key: 'dispatched', label: 'Shop Tempo Out', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Zap },
] as const;

export const Orders = () => {
  const [searchParams] = useSearchParams();
  const { city } = useLocationZone();
  const initialId = searchParams.get('id') || '';

  const [orderId, setOrderId] = useState(initialId);
  const [order, setOrder] = useState<Order | null>(null);
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_ORDERS_KEY) || '[]') as string[];
    } catch {
      return [];
    }
  });

  const lookup = async (targetId?: string) => {
    const id = (targetId ?? orderId).trim().toUpperCase();
    if (!id) return;
    setOrderId(id);
    setLoading(true);
    setError('');
    setOrder(null);
    setSummary('');
    try {
      const o = await api.getOrder(id);
      setOrder(o);
      const { summary: s } = await api.getOrderSummary(o.id);
      setSummary(s);
    } catch {
      setError('Order not found. Please verify your Order ID (e.g. BF-A1B2C3D4).');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (initialId) {
      lookup(initialId);
    }
    try {
      setRecentIds(JSON.parse(localStorage.getItem(RECENT_ORDERS_KEY) || '[]') as string[]);
    } catch {}
  }, [initialId]);

  const speakSummary = async () => {
    if (!summary) return;
    try {
      const result = await api.tts(summary);
      if (result.audio) {
        const audio = new Audio(`data:audio/wav;base64,${result.audio}`);
        audio.play().catch(() => {});
      }
    } catch {}
  };

  const stepIndex = order
    ? STATUS_STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-12 max-w-4xl">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-[#82776c]">
          <Link to="/" className="hover:text-[#762536]">Home</Link>
          <span className="text-[#c4b8aa]">&gt;</span>
          <span className="font-medium text-[#40372f]">Track Order</span>
        </nav>

        <div className="mb-7 border-b border-[#eee4d6] pb-5">
          <p className="bf-eyebrow flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-[#b88a4e]" />
            <span>Live 60-Minute Site Tracking</span>
          </p>
          <h1 className="bf-section-title mt-1.5 text-3xl sm:text-4xl">Track Your Dispatch</h1>
        </div>

        {/* Lookup Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup();
          }}
          className="flex flex-col sm:flex-row gap-3 mb-4"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a7f74]" />
            <input
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Enter Order ID (e.g. BF-A1B2C3D4)"
              className="w-full h-12 pl-10 pr-4 rounded-xl border border-[#e2d8cb] bg-white text-sm text-[#342d28]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary-cta h-12 rounded-xl bg-[#762536] px-7 text-sm font-semibold text-white hover:bg-[#61202e] disabled:opacity-60"
          >
            {loading ? 'Checking...' : 'Track Order'}
          </button>
        </form>

        {/* Recent Order IDs */}
        {recentIds.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#80766d] font-medium">Recent orders:</span>
            {recentIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => lookup(id)}
                className="rounded-full border border-[#e5d8c6] bg-white px-3 py-1 font-semibold text-[#762536] hover:border-[#b88a4e]"
              >
                {id}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-[#f5c2c7] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]">
            {error}
          </div>
        )}

        {order && (
          <div className="rounded-2xl border border-[#e5d8c6] bg-white p-6 sm:p-8 shadow-[0_8px_28px_rgba(52,45,40,0.06)] space-y-6">
            {/* Order Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#f0e8dc]">
              <div>
                <div className="bf-serif text-2xl font-bold text-[#342d28]">{order.id}</div>
                <div className="text-xs text-[#80766d] mt-1">
                  Placed: {new Date(order.createdAt).toLocaleString()} • {order.customerName}
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-xl font-bold text-[#987047]">
                  ₹{order.total.toLocaleString('en-IN')}
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#762536] mt-0.5">
                  <Zap className="h-3.5 w-3.5 text-[#b88a4e]" />
                  <span>
                    ETA: {new Date(order.estimatedDelivery).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>

            {/* 4-Step Progress Stepper */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STATUS_STEPS.map((step, i) => {
                const active = i <= stepIndex;
                const Icon = step.icon;
                return (
                  <div
                    key={step.key}
                    className={`rounded-xl border p-3.5 text-center transition ${
                      active
                        ? 'border-[#762536] bg-[#faf5ed] text-[#762536]'
                        : 'border-[#eee5d8] bg-[#fcfaf6] text-[#9c8f84]'
                    }`}
                  >
                    <Icon className="mx-auto h-5 w-5 mb-1.5" />
                    <div className="text-xs font-bold">{step.label}</div>
                  </div>
                );
              })}
            </div>

            {/* Store & Payment Receipt Pill */}
            {order.payment && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#eee4d6] bg-[#faf5ed] px-4 py-3 text-xs">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#762536]">
                    <Store className="h-4 w-4" />
                    Fulfilled &amp; Self-Delivered by {order.shopName}
                  </span>
                  <div className="inline-flex items-center gap-1.5 font-semibold text-[#3b7d3c] ml-3">
                    <ShieldCheck className="h-4 w-4" />
                    {order.balanceDueOnDelivery > 0
                      ? `15% Token Paid: ₹${order.tokenPaid.toLocaleString('en-IN')} (${order.payment.method}) • Balance Due on Delivery: ₹${order.balanceDueOnDelivery.toLocaleString('en-IN')}`
                      : `Full Payment Verified (${order.payment.method})`}
                  </div>
                </div>
                {order.payment.paymentId && (
                  <span className="font-mono text-[#73685c]">Ref: {order.payment.paymentId}</span>
                )}
              </div>
            )}

            {/* AI Status Update */}
            {summary && (
              <div className="rounded-xl border border-[#cbe1ca] bg-[#f0f6ee] p-4 sm:p-5 text-[#2e632f]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>AI Delivery Update</span>
                  </span>
                  <button
                    type="button"
                    onClick={speakSummary}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#2e632f] border border-[#cbe1ca] hover:bg-[#fcfaf6]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Listen</span>
                  </button>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed">{summary}</p>
              </div>
            )}

            {/* Items */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#987047] mb-2.5">
                Dispatched Materials
              </h3>
              <div className="divide-y divide-[#f2ece1] rounded-xl border border-[#eee5d8] bg-[#fcfaf6] px-4">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-3 text-sm">
                    <span className="font-medium text-[#342d28]">{item.product.name}</span>
                    <div className="flex items-center gap-6">
                      <span className="text-xs text-[#80766d]">
                        {item.quantity} × {item.product.unit}
                      </span>
                      <span className="font-bold text-[#987047]">
                        ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Site Drop-Off Map */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 rounded-xl border border-[#eee4d6] bg-[#faf5ed] px-4 py-3 text-xs text-[#5c5045]">
                <MapPin className="h-4 w-4 text-[#b88a4e] shrink-0" />
                <span>Site Address: {order.address}</span>
              </div>
              {order.location && (
                <SiteLocationMapPicker
                  value={order.location}
                  city={city}
                  height={210}
                  readOnly
                  onChange={() => {}}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
};

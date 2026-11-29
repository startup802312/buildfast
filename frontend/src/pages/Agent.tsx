import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Volume2,
  Navigation,
  PackageCheck,
  ShieldCheck,
  Banknote,
  RefreshCw,
  Lock,
  LogOut,
  KeyRound,
} from 'lucide-react';
import { DeliveryAgent, Order } from '../types';
import { api } from '../services/api';
import { SiteLocationMapPicker } from '../components/SiteLocationMapPicker';
import { useAuth } from '../context/AuthContext';

export const Agent = () => {
  const { authReady, adminSession, agentSession, loginAgent, logoutAgent, logoutAdmin } = useAuth();
  const [driverIdentifier, setDriverIdentifier] = useState('');
  const [driverPin, setDriverPin] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [adminDriverId, setAdminDriverId] = useState('ag1');
  const [deliveryNotes, setDeliveryNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const hasAgentAccess = Boolean(agentSession || adminSession);
  const actingAsAdmin = Boolean(adminSession && !agentSession);
  const effectiveAuthRole = actingAsAdmin ? ('admin' as const) : ('agent' as const);
  const selectedAgentId = agentSession?.agentId || (actingAsAdmin ? adminDriverId : '');

  const load = async () => {
    if (!hasAgentAccess) return;
    setLoading(true);
    try {
      const [agRes, ordRes] = await Promise.all([
        api.getAgents(effectiveAuthRole),
        api.getAllOrders(undefined, effectiveAuthRole),
      ]);
      setAgents(agRes);
      setOrders(ordRes);
      if (actingAsAdmin && agRes.length > 0 && !agRes.some((a) => a.id === adminDriverId)) {
        setAdminDriverId(agRes[0].id);
      }
    } catch {
      toast.error('Unable to reach backend agent APIs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && hasAgentAccess) {
      load();
    } else if (authReady) {
      setAgents([]);
      setOrders([]);
    }
  }, [authReady, agentSession?.agentId, Boolean(adminSession)]);

  const currentAgent = agents.find((a) => a.id === selectedAgentId);

  const assignedOrders = selectedAgentId
    ? orders.filter((o) => o.assignedAgentId === selectedAgentId)
    : [];
  const availablePool = orders.filter((o) => !o.assignedAgentId && o.status !== 'delivered');

  const handleDriverSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverIdentifier.trim() || !driverPin.trim()) {
      toast.error('Enter your registered mobile number (or Driver ID) and PIN');
      return;
    }
    setAuthSubmitting(true);
    try {
      const { agent } = await loginAgent(driverIdentifier.trim(), driverPin.trim());
      setDriverPin('');
      toast.success(`Signed in as ${agent.name} (${agent.zone})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Driver sign-in failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleToggleDuty = async (status: DeliveryAgent['status']) => {
    if (!currentAgent) return;
    try {
      const updated = await api.updateAgentStatus(currentAgent.id, status, effectiveAuthRole);
      setAgents((prev) => prev.map((a) => (a.id === currentAgent.id ? updated : a)));
      toast.success(`Duty status updated to ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update duty status');
    }
  };

  const handleClaimOrder = async (orderId: string) => {
    if (!currentAgent) return;
    try {
      const updated = await api.assignOrderAgent(orderId, currentAgent.id, undefined, effectiveAuthRole);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      const refreshedAgents = await api.getAgents(effectiveAuthRole);
      setAgents(refreshedAgents);
      toast.success(`Claimed ${orderId}! Head to yard for pickup.`);
    } catch {
      toast.error('Failed to claim order');
    }
  };

  const handleStepStatus = async (order: Order, nextStatus: Order['status']) => {
    try {
      const note = deliveryNotes[order.id];
      const updated = await api.updateOrderStatus(order.id, nextStatus, note, effectiveAuthRole);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      const refreshedAgents = await api.getAgents(effectiveAuthRole);
      setAgents(refreshedAgents);
      toast.success(`Order ${order.id} updated to ${nextStatus.toUpperCase()}`);
    } catch {
      toast.error('Failed to update order status');
    }
  };

  const speakBrief = async (order: Order) => {
    const msg = `Delivery brief for ${order.id}. Customer ${order.customerName}. Drop off at ${order.address}. Items: ${order.items
      .map((i) => `${i.quantity} ${i.product.name}`)
      .join(', ')}. ${
      order.payment?.status === 'paid'
        ? 'Order is already prepaid online.'
        : `Collect rupees ${order.total} on site.`
    }`;
    try {
      const res = await api.tts(msg);
      if (res.audio) {
        const audio = new Audio(`data:audio/wav;base64,${res.audio}`);
        audio.play().catch(() => {});
      }
    } catch {
      toast('Set GEMINI_API_KEY in backend/.env to enable AI voice readout.');
    }
  };

  const getSlaMinutesLeft = (etaIso: string) => {
    const mins = Math.round((new Date(etaIso).getTime() - Date.now()) / 60000);
    return mins > 0 ? `${mins} min left` : 'Due now';
  };

  if (!authReady) {
    return (
      <main className="min-h-screen bg-[#fcfaf7] flex items-center justify-center p-6 text-[#5c5045]">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <RefreshCw className="h-4 w-4 animate-spin text-[#762536]" />
          <span>Checking driver security session...</span>
        </div>
      </main>
    );
  }

  if (!hasAgentAccess) {
    return (
      <main className="min-h-screen bg-[#fcfaf7] text-[#342d28] py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-[#e5d8c6] bg-white p-7 sm:p-8 shadow-[0_20px_50px_rgba(39,27,23,0.1)]">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e5d4b8] bg-[#faf5ed] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#762536]">
            <Lock className="h-3.5 w-3.5" />
            <span>Protected Fleet Console</span>
          </div>
          <h1 className="bf-serif mt-3 text-2xl sm:text-3xl font-bold text-[#342d28]">
            Delivery Partner Sign In
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#73685c] leading-relaxed">
            Customer site addresses, phone numbers, and flatbed dispatch tasks require driver authentication.
          </p>

          <form onSubmit={handleDriverSignIn} className="mt-6 space-y-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#73685c] mb-1.5">
                Registered Phone Number or Driver ID
              </label>
              <input
                value={driverIdentifier}
                onChange={(e) => setDriverIdentifier(e.target.value)}
                placeholder="e.g. 9811022341 or ag1"
                className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#73685c] mb-1.5">
                Driver PIN
              </label>
              <input
                type="password"
                value={driverPin}
                onChange={(e) => setDriverPin(e.target.value)}
                placeholder="Enter driver PIN"
                className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3.5 text-sm font-mono"
                required
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="btn-primary-cta w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] text-sm font-semibold text-white disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              <span>{authSubmitting ? 'Signing in...' : 'Open Driver Dispatch App'}</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#f0e8dc]">
            <div className="font-semibold text-xs text-[#762536] flex items-center justify-between mb-2">
              <span>Demo Driver Credentials</span>
              <span className="text-[10px] text-[#80766d]">Click to autofill</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => { setDriverIdentifier('9811044210'); setDriverPin('1234'); }}
                className="w-full text-left py-1.5 px-2.5 rounded-xl border border-[#e5d8c6] bg-[#faf5ed] hover:border-[#762536] text-xs text-[#342d28] transition"
              >
                🚚 <strong>Vikram Singh (Gurugram)</strong>: <span className="font-mono text-[#762536]">9811044210</span> / PIN <span className="font-mono text-[#762536]">1234</span>
              </button>
              <button
                type="button"
                onClick={() => { setDriverIdentifier('9825077831'); setDriverPin('1234'); }}
                className="w-full text-left py-1.5 px-2.5 rounded-xl border border-[#e5d8c6] bg-[#faf5ed] hover:border-[#762536] text-xs text-[#342d28] transition"
              >
                🚛 <strong>Arjun Patel (Ahmedabad)</strong>: <span className="font-mono text-[#762536]">9825077831</span> / PIN <span className="font-mono text-[#762536]">1234</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fcfaf7] text-[#342d28]">
      <div className="bf-container py-8 sm:py-10">
        {/* Driver App Header */}
        <div className="rounded-2xl border border-[#e5d8c6] bg-gradient-to-r from-[#241a15] via-[#38261e] to-[#241a15] p-6 sm:p-8 text-white mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#b88a4e]/20 border border-[#b88a4e]/40 px-3 py-1 text-[11px] font-bold tracking-widest text-[#e8cda2] uppercase">
                <Truck className="h-3.5 w-3.5" />
                <span>BuildFast Delivery Partner App</span>
              </span>
              <h1 className="bf-serif mt-2.5 text-2xl sm:text-3xl font-normal">
                1-Hour Site Dispatch Console
              </h1>
              {currentAgent && (
                <p className="mt-1 text-xs sm:text-sm text-[#d8cec4]">
                  {currentAgent.vehicle} • {currentAgent.zone} • {currentAgent.completedDeliveries} drops completed
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {actingAsAdmin ? (
                <>
                  <span className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#7fd17f]/40 bg-[#1e2f20] px-3 text-xs font-semibold text-[#b9f1b9]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Admin Access</span>
                  </span>
                  <select
                    value={selectedAgentId}
                    onChange={(e) => setAdminDriverId(e.target.value)}
                    aria-label="Switch driver (Admin)"
                    className="h-10 rounded-xl border border-[#5a4538] bg-[#2e221b] px-3.5 text-xs font-semibold text-white"
                  >
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        Driver: {ag.name} ({ag.zone})
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <span className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#5a4538] bg-[#2e221b] px-3.5 text-xs font-semibold text-[#e9d7b9]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#7fd17f]" />
                  <span>
                    {currentAgent ? `${currentAgent.name} (${currentAgent.zone})` : agentSession?.name}
                  </span>
                </span>
              )}

              {currentAgent && (
                <button
                  type="button"
                  onClick={() =>
                    handleToggleDuty(currentAgent.status === 'offline' ? 'available' : 'offline')
                  }
                  className={`h-10 rounded-xl px-4 text-xs font-bold transition ${
                    currentAgent.status === 'offline'
                      ? 'bg-neutral-600 text-white'
                      : 'bg-[#3b7d3c] text-white'
                  }`}
                >
                  {currentAgent.status === 'offline' ? '● Offline (Go Online)' : '● Online & Active'}
                </button>
              )}

              <button
                type="button"
                onClick={load}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#5a4538] bg-[#2e221b] text-[#e9d7b9]"
                title="Refresh tasks"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (actingAsAdmin) {
                    logoutAdmin();
                    toast.success('Signed out of Admin session');
                  } else {
                    logoutAgent();
                    toast.success('Signed out of Delivery Partner app');
                  }
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-300/40 bg-rose-950/50 px-3.5 text-xs font-semibold text-rose-100 hover:bg-rose-900/70"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{actingAsAdmin ? 'Sign Out Admin' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
          {/* Left: Assigned Active Deliveries */}
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="bf-serif text-2xl font-bold text-[#342d28]">
                My Assigned Dispatches ({assignedOrders.length})
              </h2>
              <Link to="/admin" className="text-xs font-semibold text-[#762536] hover:underline">
                View Admin Control Tower →
              </Link>
            </div>

            {assignedOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#eee5d8] bg-white p-10 text-center text-sm text-[#80766d]">
                No deliveries currently assigned to {currentAgent?.name || 'this agent'}. Claim an unassigned order on the right!
              </div>
            ) : (
              assignedOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#e5d8c6] bg-white p-5 sm:p-6 shadow-[0_4px_18px_rgba(52,45,40,0.05)] space-y-5"
                >
                  {/* Top Summary */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#f0e8dc]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bf-serif text-xl font-bold text-[#342d28]">{ord.id}</span>
                        <span className="rounded-full bg-[#faf5ed] border border-[#e5d8c6] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#762536]">
                          {ord.status}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#6b5e52]">
                        <span className="font-semibold text-[#342d28]">{ord.customerName}</span>
                        {ord.customerPhone && (
                          <span className="inline-flex items-center gap-1 text-[#762536]">
                            <Phone className="h-3 w-3" /> {ord.customerPhone}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {ord.status !== 'delivered' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
                          <Clock className="h-3.5 w-3.5" />
                          {getSlaMinutesLeft(ord.estimatedDelivery)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => speakBrief(ord)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e5d8c6] bg-[#faf5ed] px-3 py-1 text-xs font-semibold text-[#762536]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Brief</span>
                      </button>
                    </div>
                  </div>

                  {/* Payment Collection Callout */}
                  <div
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold ${
                      ord.payment?.status === 'paid'
                        ? 'border-[#cbe1ca] bg-[#f0f6ee] text-[#2e632f]'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {ord.payment?.status === 'paid' ? (
                        <ShieldCheck className="h-4 w-4" />
                      ) : (
                        <Banknote className="h-4 w-4" />
                      )}
                      <span>
                        {ord.payment?.status === 'paid'
                          ? `PREPAID ONLINE (${ord.payment.method}) — Do not collect cash`
                          : `COLLECT ON SITE DELIVERY: ₹${ord.total.toLocaleString('en-IN')}`}
                      </span>
                    </span>
                    {ord.payment?.paymentId && (
                      <span className="font-mono text-[10.5px]">{ord.payment.paymentId}</span>
                    )}
                  </div>

                  {/* Material Load Checklist */}
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-2">
                      Flatbed Load Checklist
                    </div>
                    <div className="divide-y divide-[#f2ece1] rounded-xl border border-[#eee5d8] bg-[#fcfaf6] px-4">
                      {ord.items.map((item, idx) => (
                        <label key={idx} className="flex items-center justify-between py-2.5 text-xs sm:text-sm">
                          <span className="flex items-center gap-2.5">
                            <input type="checkbox" defaultChecked={ord.status !== 'confirmed'} className="accent-[#762536]" />
                            <span className="font-medium text-[#342d28]">{item.product.name}</span>
                          </span>
                          <span className="font-bold text-[#762536]">
                            {item.quantity} × {item.product.unit}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Map & Directions */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c5045]">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#b88a4e] shrink-0" />
                        <span>{ord.address}</span>
                      </span>
                      {ord.location && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${ord.location.lat},${ord.location.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#faf5ed] border border-[#e5d8c6] px-2.5 py-1 font-semibold text-[#762536] hover:border-[#b88a4e]"
                        >
                          <Navigation className="h-3 w-3" />
                          <span>Navigate</span>
                        </a>
                      )}
                    </div>

                    {ord.location && (
                      <SiteLocationMapPicker
                        value={ord.location}
                        city={currentAgent?.zone || 'Gurugram'}
                        height={190}
                        readOnly
                        onChange={() => {}}
                      />
                    )}
                  </div>

                  {/* Action Controls */}
                  {ord.status !== 'delivered' ? (
                    <div className="pt-3 border-t border-[#f0e8dc] space-y-3">
                      <input
                        value={deliveryNotes[ord.id] || ''}
                        onChange={(e) =>
                          setDeliveryNotes((prev) => ({ ...prev, [ord.id]: e.target.value }))
                        }
                        placeholder="Optional gate/unloading note (e.g. Handed over to site foreman)..."
                        className="w-full h-10 rounded-xl border border-[#e2d8cb] bg-[#fffdf9] px-3 text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleStepStatus(ord, 'picked')}
                          disabled={ord.status === 'picked' || ord.status === 'dispatched'}
                          className="rounded-xl border border-[#e2d8cb] bg-[#faf5ed] py-2.5 text-xs font-bold text-[#4e4238] disabled:opacity-50"
                        >
                          1. Confirm Yard Pickup
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepStatus(ord, 'dispatched')}
                          disabled={ord.status === 'dispatched'}
                          className="rounded-xl border border-[#b88a4e] bg-[#b88a4e] py-2.5 text-xs font-bold text-white disabled:opacity-50"
                        >
                          2. Start 1-Hr Dispatch
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepStatus(ord, 'delivered')}
                          className="btn-primary-cta inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#762536] py-2.5 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>3. Mark Delivered</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#cbe1ca] bg-[#f0f6ee] px-4 py-3 text-xs font-semibold text-[#2e632f] flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <PackageCheck className="h-4 w-4" />
                        Delivered Successfully
                      </span>
                      {ord.deliveredAt && (
                        <span>
                          {new Date(ord.deliveredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </section>

          {/* Right: Unassigned Incoming Orders Pool */}
          <section className="space-y-4">
            <h2 className="bf-serif text-xl font-bold text-[#342d28]">
              Available Yard Pool ({availablePool.length})
            </h2>
            {availablePool.length === 0 ? (
              <div className="rounded-2xl border border-[#eee5d8] bg-white p-8 text-center text-xs text-[#80766d]">
                All incoming orders are currently assigned to drivers.
              </div>
            ) : (
              availablePool.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#e5d8c6] bg-white p-5 shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="bf-serif text-base font-bold text-[#342d28]">{ord.id}</span>
                    <span className="text-sm font-bold text-[#987047]">
                      ₹{ord.total.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="text-xs text-[#5c5045]">
                    {ord.items.map((i) => `${i.quantity}× ${i.product.name}`).join(', ')}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#73685c]">
                    <MapPin className="h-3.5 w-3.5 text-[#b88a4e] shrink-0" />
                    <span className="truncate">{ord.address}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleClaimOrder(ord.id)}
                    className="btn-primary-cta w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#762536] py-2.5 text-xs font-semibold text-white"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    <span>Claim &amp; Load Flatbed</span>
                  </button>
                </div>
              ))
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

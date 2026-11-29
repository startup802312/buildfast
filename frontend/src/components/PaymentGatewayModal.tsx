import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  X,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Building2,
  Lock,
  CheckCircle2,
  Loader2,
  QrCode,
  Coins,
} from 'lucide-react';
import { api } from '../services/api';
import { PaymentInfo } from '../types';

interface PaymentGatewayModalProps {
  open: boolean;
  amount: number;
  customerName: string;
  paymentMode?: 'FULL_ONLINE' | 'TOKEN_COD';
  totalOrderAmount?: number;
  shopName?: string;
  onClose: () => void;
  onSuccess: (payment: PaymentInfo) => void;
}

type TabMethod = 'UPI' | 'Card' | 'NetBanking';

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra', 'Punjab National Bank'];

export const PaymentGatewayModal = ({
  open,
  amount,
  customerName,
  paymentMode = 'FULL_ONLINE',
  totalOrderAmount,
  shopName,
  onClose,
  onSuccess,
}: PaymentGatewayModalProps) => {
  const [tab, setTab] = useState<TabMethod>('UPI');
  const [upiId, setUpiId] = useState('site.builder@okicici');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8891');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvv, setCardCvv] = useState('742');
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [processing, setProcessing] = useState(false);

  if (!open) return null;

  const isToken = paymentMode === 'TOKEN_COD';
  const orderTotal = totalOrderAmount ?? amount;
  const balanceOnDelivery = isToken ? Math.max(0, orderTotal - amount) : 0;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'UPI' && !upiId.includes('@')) {
      toast.error('Please enter a valid UPI ID (e.g. name@okaxis)');
      return;
    }

    setProcessing(true);
    try {
      const gwOrder = await api.createPaymentOrder(amount);
      await new Promise((r) => setTimeout(r, 850));

      const cleanDigits = cardNumber.replace(/\D/g, '');
      const verification = await api.verifyPayment({
        gatewayOrderId: gwOrder.id,
        method: tab,
        ...(tab === 'UPI' ? { upiId } : {}),
        ...(tab === 'Card' ? { last4: cleanDigits.slice(-4) || '8891' } : {}),
        ...(tab === 'NetBanking' ? { bankName: selectedBank } : {}),
      });

      onSuccess({
        mode: paymentMode,
        method: verification.method,
        status: isToken ? 'token_paid' : 'paid',
        paymentId: verification.paymentId,
        gatewayOrderId: verification.gatewayOrderId,
        upiId: verification.upiId,
        last4: verification.last4,
        bankName: verification.bankName,
        paidNow: amount,
        balanceDueOnDelivery: balanceOnDelivery,
        ...(isToken ? { tokenRatePct: 15 } : {}),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payment verification failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#271b17]/60 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="BuildFast Secure Payment Gateway"
        className="w-full max-w-md rounded-2xl border border-[#e5d8c6] bg-[#fffdf9] shadow-2xl overflow-hidden"
      >
        {/* Gateway Header */}
        <div className="flex items-center justify-between bg-[#241a15] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#762536] text-[#e9d7b9]">
              {isToken ? <Coins className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
            </div>
            <div>
              <div className="bf-serif text-base font-semibold leading-tight">
                {isToken ? 'Pay 15% Dispatch Token' : 'BuildFast Pay'}
              </div>
              <div className="text-[11px] text-[#cbb8a4] truncate max-w-[205px]">
                {shopName ? `Dispatch by ${shopName}` : customerName || 'Site Checkout'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#cbb8a4]">
                {isToken ? 'Token Now' : 'Payable'}
              </div>
              <div className="text-base font-bold text-[#e9d7b9]">
                ₹{amount.toLocaleString('en-IN')}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              aria-label="Close payment gateway"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#cbb8a4] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Token Split Breakdown Banner */}
        {isToken && (
          <div className="border-b border-[#eee4d6] bg-[#faf5ed] px-5 py-3 text-xs space-y-1">
            <div className="flex justify-between text-[#5c5045]">
              <span>Total Material Order Value</span>
              <span className="font-semibold text-[#342d28]">₹{orderTotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-[#762536] font-bold">
              <span>Booking Token Paid Now (15%)</span>
              <span>₹{amount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-[#3b7d3c] font-semibold">
              <span>Remaining Balance Due to Shop on Delivery</span>
              <span>₹{balanceOnDelivery.toLocaleString('en-IN')}</span>
            </div>
          </div>
        )}

        {/* Payment Method Tabs */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-[#eee4d6] bg-[#faf5ed] p-2">
          {[
            { id: 'UPI' as const, label: 'UPI / QR', Icon: Smartphone },
            { id: 'Card' as const, label: 'Card', Icon: CreditCard },
            { id: 'NetBanking' as const, label: 'NetBanking', Icon: Building2 },
          ].map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-[#762536] shadow-xs border border-[#e5d8c6]'
                    : 'text-[#6b5e52] hover:text-[#342d28]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handlePay} className="p-5 space-y-4">
          {tab === 'UPI' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-xl border border-[#eee4d6] bg-[#fcfaf6] p-3.5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#e5d8c6] bg-white text-[#342d28]">
                  <QrCode className="h-11 w-11 text-[#762536]" />
                </div>
                <div className="text-xs text-[#5c5045] space-y-1">
                  <div className="font-bold text-[#342d28]">Instant UPI Apps</div>
                  <p className="text-[11px] text-[#80766d]">
                    GPay, PhonePe, Paytm, BHIM supported with zero convenience fee.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                  Enter UPI ID
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okicici"
                  className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-white px-3.5 text-sm"
                />
              </div>
            </div>
          )}

          {tab === 'Card' && (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                  Card Number
                </label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="4532 0000 0000 8891"
                  className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-white px-3.5 text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                    Expiry (MM/YY)
                  </label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-white px-3.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-1">
                    CVV
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#e2d8cb] bg-white px-3.5 text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'NetBanking' && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#987047] mb-2">
                Select Your Bank
              </label>
              <div className="grid grid-cols-2 gap-2">
                {BANKS.map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      selectedBank === bank
                        ? 'border-[#762536] bg-[#faf5ed] text-[#762536]'
                        : 'border-[#e5d8c6] bg-white text-[#4e4238] hover:border-[#b88a4e]'
                    }`}
                  >
                    {bank}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={processing}
            className="btn-primary-cta w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#762536] py-3.5 text-sm font-semibold text-white hover:bg-[#61202e] disabled:opacity-70"
          >
            {processing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying with Payment Gateway...</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 text-[#e9d7b9]" />
                <span>
                  {isToken
                    ? `Pay Token ₹${amount.toLocaleString('en-IN')} & Confirm`
                    : `Pay ₹${amount.toLocaleString('en-IN')} Securely`}
                </span>
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#80766d]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#3b7d3c]" />
            <span>
              {isToken
                ? 'Token locks shop tempo dispatch • Balance paid on unloading'
                : '256-bit Encrypted • Instant Store Dispatch Confirmation'}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};

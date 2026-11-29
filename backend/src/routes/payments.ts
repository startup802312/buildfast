import express from 'express';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

interface GatewayOrder {
  id: string;
  amount: number; // in paise
  currency: string;
  receipt: string;
  status: 'created' | 'paid';
  mode: 'razorpay_live' | 'sandbox';
  createdAt: string;
}

const gatewayOrders = new Map<string, GatewayOrder>();

// POST /api/payments/create-order
router.post('/create-order', async (req, res) => {
  const { amountInRupees, receipt } = req.body as {
    amountInRupees?: number;
    receipt?: string;
  };

  if (!amountInRupees || amountInRupees <= 0) {
    return res.status(400).json({ error: 'Valid positive amountInRupees is required' });
  }

  const amountPaise = Math.round(amountInRupees * 100);
  const receiptId = receipt || `rcpt_${uuidv4().slice(0, 8)}`;

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  // Use live Razorpay Orders API when keys are configured
  if (keyId && keySecret && !keyId.startsWith('your_')) {
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: receiptId,
        }),
      });
      const data = (await rzpRes.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { description?: string };
      };
      if (!rzpRes.ok || !data.id) {
        return res.status(rzpRes.status || 502).json({ error: data?.error?.description || 'Razorpay order creation failed' });
      }
      const orderRecord: GatewayOrder = {
        id: data.id,
        amount: data.amount ?? amountPaise,
        currency: data.currency || 'INR',
        receipt: receiptId,
        status: 'created',
        mode: 'razorpay_live',
        createdAt: new Date().toISOString(),
      };
      gatewayOrders.set(orderRecord.id, orderRecord);
      return res.json({ ...orderRecord, keyId });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to reach Razorpay API',
      });
    }
  }

  // Sandbox Gateway Order (ready immediately without external merchant keys)
  const orderRecord: GatewayOrder = {
    id: `order_${uuidv4().replace(/-/g, '').slice(0, 14)}`,
    amount: amountPaise,
    currency: 'INR',
    receipt: receiptId,
    status: 'created',
    mode: 'sandbox',
    createdAt: new Date().toISOString(),
  };
  gatewayOrders.set(orderRecord.id, orderRecord);
  res.json({ ...orderRecord, keyId: 'rzp_test_buildfast' });
});

// POST /api/payments/verify
router.post('/verify', (req, res) => {
  const {
    gatewayOrderId,
    paymentId,
    signature,
    method,
    upiId,
    last4,
    bankName,
  } = req.body as {
    gatewayOrderId?: string;
    paymentId?: string;
    signature?: string;
    method?: 'UPI' | 'Card' | 'NetBanking';
    upiId?: string;
    last4?: string;
    bankName?: string;
  };

  if (!gatewayOrderId) {
    return res.status(400).json({ error: 'gatewayOrderId is required' });
  }

  const orderRecord = gatewayOrders.get(gatewayOrderId);
  if (!orderRecord) {
    return res.status(404).json({ error: 'Payment gateway order not found' });
  }

  if (orderRecord.mode === 'razorpay_live') {
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!paymentId || !signature) {
      return res.status(400).json({ error: 'paymentId and signature are required for live verification' });
    }
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${gatewayOrderId}|${paymentId}`)
      .digest('hex');
    if (expected !== signature) {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }
  }

  const verifiedPaymentId = paymentId || `pay_${uuidv4().replace(/-/g, '').slice(0, 14)}`;
  orderRecord.status = 'paid';

  res.json({
    verified: true,
    gatewayOrderId,
    paymentId: verifiedPaymentId,
    method: method || 'UPI',
    status: 'paid',
    ...(upiId ? { upiId } : {}),
    ...(last4 ? { last4 } : {}),
    ...(bankName ? { bankName } : {}),
  });
});

export default router;

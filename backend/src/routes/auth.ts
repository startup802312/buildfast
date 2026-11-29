import express from 'express';
import { agents } from '../data/agents';
import { loginRateLimiter, signAuthToken } from '../middleware/auth';

const router = express.Router();

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@buildfast.in').toLowerCase();
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'BuildFast@2026';

// POST /api/auth/admin/login
router.post('/admin/login', loginRateLimiter(), (req, res) => {
  const { email, passcode } = req.body as { email?: string; passcode?: string };
  if (!email?.trim() || !passcode) {
    return res.status(400).json({ error: 'Admin email and passcode are required' });
  }

  if (email.trim().toLowerCase() !== ADMIN_EMAIL || passcode !== ADMIN_PASSCODE) {
    return res.status(401).json({ error: 'Invalid Admin email or passcode' });
  }

  const token = signAuthToken({
    role: 'admin',
    sub: 'platform-admin',
    name: 'BuildFast Admin',
    email: ADMIN_EMAIL,
  });

  res.json({
    token,
    user: {
      role: 'admin',
      name: 'BuildFast Admin',
      email: ADMIN_EMAIL,
    },
  });
});

// POST /api/auth/agent/login
router.post('/agent/login', loginRateLimiter(), (req, res) => {
  const { identifier, pin } = req.body as { identifier?: string; pin?: string };
  const raw = (identifier || '').trim().toLowerCase();
  const digits = raw.replace(/\D/g, '');
  if (!raw || !pin?.trim()) {
    return res.status(400).json({ error: 'Driver mobile number (or ID) and PIN are required' });
  }

  const matched = agents.find((a) => {
    const agDigits = a.phone.replace(/\D/g, '');
    return (
      a.id.toLowerCase() === raw ||
      a.name.toLowerCase() === raw ||
      (digits.length >= 6 && agDigits.endsWith(digits.slice(-10)))
    );
  });

  if (!matched) {
    return res.status(404).json({ error: 'No delivery driver matches that mobile number or ID' });
  }

  if (pin.trim() !== '1234') {
    return res.status(401).json({ error: 'Incorrect driver PIN' });
  }

  const token = signAuthToken({
    role: 'agent',
    sub: matched.id,
    agentId: matched.id,
    name: matched.name,
  });

  res.json({
    token,
    agent: matched,
    user: {
      role: 'agent',
      agentId: matched.id,
      name: matched.name,
      zone: matched.zone,
    },
  });
});

// GET /api/auth/me — validate active Bearer token
router.get('/me', (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({ user: req.user });
});

export default router;

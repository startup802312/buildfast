import express from 'express';
import { agents } from '../data/agents';
import { DeliveryAgent } from '../data/types';
import { requireRole } from '../middleware/auth';

const router = express.Router();

const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Gurugram: { lat: 28.4595, lng: 77.0266 },
  Ahmedabad: { lat: 23.0225, lng: 72.5714 },
  Vadodara: { lat: 22.3072, lng: 73.1812 },
  Patna: { lat: 25.5941, lng: 85.1376 },
  'Delhi NCR': { lat: 28.6139, lng: 77.209 },
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
};

// GET delivery agents — protected (Admin sees entire fleet; Agent sees own profile)
router.get('/', requireRole('admin', 'agent'), (req, res) => {
  if (req.user?.role === 'agent') {
    return res.json(agents.filter((a) => a.id === req.user!.agentId));
  }
  res.json(agents);
});

// POST add new delivery agent — Admin ONLY
router.post('/', requireRole('admin'), (req, res) => {
  const { name, phone, vehicle, zone } = req.body as {
    name?: string;
    phone?: string;
    vehicle?: string;
    zone?: string;
  };

  if (!name?.trim() || !phone?.trim() || !vehicle?.trim()) {
    return res.status(400).json({ error: 'Name, phone, and vehicle are required' });
  }

  const targetZone = zone?.trim() || 'Gurugram';
  const baseCoord = CITY_COORDS[targetZone] || CITY_COORDS.Gurugram;

  const newAgent: DeliveryAgent = {
    id: `ag${Date.now().toString().slice(-5)}`,
    name: name.trim(),
    phone: phone.trim(),
    vehicle: vehicle.trim(),
    zone: targetZone,
    status: 'available',
    rating: 5.0,
    completedDeliveries: 0,
    lat: Number((baseCoord.lat + (Math.random() - 0.5) * 0.015).toFixed(4)),
    lng: Number((baseCoord.lng + (Math.random() - 0.5) * 0.015).toFixed(4)),
  };

  agents.push(newAgent);
  res.status(201).json(newAgent);
});

// PATCH update agent status / GPS location — Admin or the Agent themself
router.patch('/:id/status', requireRole('admin', 'agent'), (req, res) => {
  const agent = agents.find((a) => a.id === req.params.id);
  if (!agent) return res.status(404).json({ error: 'Agent not found' });

  if (req.user?.role === 'agent' && req.user.agentId !== agent.id) {
    return res.status(403).json({ error: 'Drivers can only update their own duty status' });
  }

  const { status, lat, lng } = req.body as {
    status?: 'available' | 'on_delivery' | 'offline';
    lat?: number;
    lng?: number;
  };

  if (status && ['available', 'on_delivery', 'offline'].includes(status)) {
    agent.status = status;
  }
  if (typeof lat === 'number' && typeof lng === 'number') {
    agent.lat = lat;
    agent.lng = lng;
  }

  res.json(agent);
});

export default router;

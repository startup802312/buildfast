import express from 'express';

const router = express.Router();

export interface LandmarkPin {
  name: string;
  city: string;
  lat: number;
  lng: number;
}

export interface GeoSuggestion {
  lat: number;
  lng: number;
  label: string;
  shortName: string;
  area: string;
  city?: string;
  source: 'local' | 'nominatim' | 'photon';
}

const LOCAL_LANDMARKS: LandmarkPin[] = [
  // Gurugram
  { name: 'Sector 44 Commercial Hub, Gurugram', city: 'Gurugram', lat: 28.4545, lng: 77.0715 },
  { name: 'Sector 14 Main Hardware Market, Gurugram', city: 'Gurugram', lat: 28.4725, lng: 77.0435 },
  { name: 'Sector 29 HUDA City Centre, Gurugram', city: 'Gurugram', lat: 28.4593, lng: 77.0724 },
  { name: 'DLF Phase 2 Block K, Gurugram', city: 'Gurugram', lat: 28.4852, lng: 77.0872 },
  { name: 'Cyber Hub DLF Phase 3, Gurugram', city: 'Gurugram', lat: 28.495, lng: 77.0895 },
  { name: 'DLF Phase 4 Galleria Market, Gurugram', city: 'Gurugram', lat: 28.4673, lng: 77.0815 },
  { name: 'Sohna Road Sector 49, Gurugram', city: 'Gurugram', lat: 28.4125, lng: 77.0432 },
  { name: 'Golf Course Extension Sector 62, Gurugram', city: 'Gurugram', lat: 28.419, lng: 77.092 },
  { name: 'MG Road Sikanderpur Metro, Gurugram', city: 'Gurugram', lat: 28.4818, lng: 77.0929 },
  { name: 'Udyog Vihar Phase 4, Gurugram', city: 'Gurugram', lat: 28.5008, lng: 77.0785 },
  { name: 'Manesar IMT Sector 2, Gurugram', city: 'Gurugram', lat: 28.361, lng: 76.9355 },
  // Delhi NCR
  { name: 'Connaught Place Outer Circle, Delhi NCR', city: 'Delhi NCR', lat: 28.6315, lng: 77.2167 },
  { name: 'Dwarka Sector 12, Delhi NCR', city: 'Delhi NCR', lat: 28.5921, lng: 77.046 },
  { name: 'Noida Sector 62, Delhi NCR', city: 'Delhi NCR', lat: 28.6279, lng: 77.3649 },
  { name: 'Noida Sector 18 Market, Delhi NCR', city: 'Delhi NCR', lat: 28.5708, lng: 77.3261 },
  { name: 'Rohini Sector 11, Delhi NCR', city: 'Delhi NCR', lat: 28.7325, lng: 77.1145 },
  { name: 'South Extension Part II, Delhi NCR', city: 'Delhi NCR', lat: 28.5679, lng: 77.2216 },
  { name: 'Okhla Industrial Phase 2, Delhi NCR', city: 'Delhi NCR', lat: 28.5363, lng: 77.2747 },
  { name: 'Faridabad Sector 15 Market, Delhi NCR', city: 'Delhi NCR', lat: 28.3976, lng: 77.3249 },
  // Ahmedabad
  { name: 'Vastrapur Lake Circle, Ahmedabad', city: 'Ahmedabad', lat: 23.0389, lng: 72.5284 },
  { name: 'Satellite SG Highway, Ahmedabad', city: 'Ahmedabad', lat: 23.0265, lng: 72.5074 },
  { name: 'Prahlad Nagar Corporate Road, Ahmedabad', city: 'Ahmedabad', lat: 23.0124, lng: 72.5096 },
  { name: 'Bopal South Crossing, Ahmedabad', city: 'Ahmedabad', lat: 23.0193, lng: 72.4674 },
  { name: 'Navrangpura CG Road, Ahmedabad', city: 'Ahmedabad', lat: 23.0365, lng: 72.5611 },
  // Vadodara
  { name: 'Alkapuri RC Dutt Road, Vadodara', city: 'Vadodara', lat: 22.3106, lng: 73.1726 },
  { name: 'Gotri Sevasi Canal Road, Vadodara', city: 'Vadodara', lat: 22.318, lng: 73.136 },
  { name: 'Manjalpur Main Road, Vadodara', city: 'Vadodara', lat: 22.2736, lng: 73.1878 },
  // Patna
  { name: 'Boring Road Crossing, Patna', city: 'Patna', lat: 25.6127, lng: 85.1157 },
  { name: 'Kankarbagh Main Road, Patna', city: 'Patna', lat: 25.6009, lng: 85.1583 },
  { name: 'Bailey Road Saguna More, Patna', city: 'Patna', lat: 25.6145, lng: 85.0592 },
  { name: 'Patliputra Industrial Area, Patna', city: 'Patna', lat: 25.6295, lng: 85.1072 },
  // Bengaluru
  { name: 'Indiranagar 100 Feet Road, Bengaluru', city: 'Bengaluru', lat: 12.9784, lng: 77.6408 },
  { name: 'Whitefield ITPL Main Road, Bengaluru', city: 'Bengaluru', lat: 12.9855, lng: 77.7363 },
  { name: 'Koramangala 4th Block, Bengaluru', city: 'Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'HSR Layout Sector 2, Bengaluru', city: 'Bengaluru', lat: 12.9121, lng: 77.6446 },
  { name: 'Jayanagar 4th Block, Bengaluru', city: 'Bengaluru', lat: 12.925, lng: 77.5838 },
  // Mumbai
  { name: 'Andheri West Link Road, Mumbai', city: 'Mumbai', lat: 19.1363, lng: 72.8277 },
  { name: 'Bandra Kurla Complex (BKC), Mumbai', city: 'Mumbai', lat: 19.0653, lng: 72.8679 },
  { name: 'Powai Hiranandani Gardens, Mumbai', city: 'Mumbai', lat: 19.1176, lng: 72.906 },
  { name: 'Lower Parel High Street, Mumbai', city: 'Mumbai', lat: 18.9953, lng: 72.8258 },
  { name: 'Thane Ghodbunder Road, Mumbai', city: 'Mumbai', lat: 19.2372, lng: 72.9718 },
];

function matchLocalLandmarks(q: string, city?: string): GeoSuggestion[] {
  const qLower = q.toLowerCase().trim();
  if (!qLower) return [];
  const tokens = qLower.split(/[\s,]+/).filter(Boolean);

  const scored = LOCAL_LANDMARKS.map((lm) => {
    const haystack = `${lm.name} ${lm.city}`.toLowerCase();
    let score = 0;
    if (haystack.includes(qLower)) score += 10;
    for (const tk of tokens) {
      if (haystack.includes(tk)) score += 3;
    }
    if (score > 0 && city && lm.city.toLowerCase() === city.toLowerCase()) {
      score += 4;
    }
    return { lm, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return scored.map(({ lm }) => {
    const parts = lm.name.split(',');
    return {
      lat: lm.lat,
      lng: lm.lng,
      label: lm.name,
      shortName: parts[0].trim(),
      area: parts.slice(1).join(',').trim() || lm.city,
      city: lm.city,
      source: 'local',
    };
  });
}

async function queryNominatim(q: string): Promise<GeoSuggestion[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&addressdetails=1&limit=6&q=${encodeURIComponent(
      `${q}, India`
    )}`;
    const r = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'BuildFastMaterialsApp/1.0 (https://localhost:3000)',
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);
    if (!r.ok) return [];
    const data = (await r.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      name?: string;
    }>;
    return (data || []).map((item) => {
      const parts = item.display_name.split(',').map((s) => s.trim());
      return {
        lat: Number(Number(item.lat).toFixed(6)),
        lng: Number(Number(item.lon).toFixed(6)),
        label: item.display_name,
        shortName: item.name || parts[0] || item.display_name,
        area: parts.slice(1, 4).join(', '),
        source: 'nominatim' as const,
      };
    });
  } catch {
    return [];
  }
}

async function queryPhoton(q: string): Promise<GeoSuggestion[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2800);
    // Centered bias on India (22.5, 78.9)
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=22.5&lon=78.9&limit=6`;
    const r = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!r.ok) return [];
    const json = (await r.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          name?: string;
          street?: string;
          suburb?: string;
          district?: string;
          city?: string;
          state?: string;
          country?: string;
        };
      }>;
    };
    return (json.features || [])
      .filter((f) => f.geometry?.coordinates && (!f.properties?.country || f.properties.country === 'India'))
      .map((f) => {
        const [lng, lat] = f.geometry!.coordinates!;
        const p = f.properties || {};
        const primary = p.name || p.suburb || p.street || p.district || p.city || 'Location';
        const areaParts = [p.suburb, p.street, p.district, p.city, p.state]
          .filter(Boolean)
          .filter((v, i, arr) => v !== primary && arr.indexOf(v) === i);
        const area = areaParts.slice(0, 3).join(', ');
        return {
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          label: area ? `${primary}, ${area}` : primary,
          shortName: primary,
          area: area || 'India',
          ...(p.city ? { city: p.city } : {}),
          source: 'photon' as const,
        };
      });
  } catch {
    return [];
  }
}

function deduplicateSuggestions(list: GeoSuggestion[]): GeoSuggestion[] {
  const result: GeoSuggestion[] = [];
  for (const item of list) {
    const duplicate = result.some(
      (existing) =>
        Math.hypot(existing.lat - item.lat, existing.lng - item.lng) < 0.004 ||
        existing.label.toLowerCase() === item.label.toLowerCase()
    );
    if (!duplicate) result.push(item);
    if (result.length >= 6) break;
  }
  return result;
}

// GET /api/geo/landmarks?city=Gurugram
router.get('/landmarks', (req, res) => {
  const city = String(req.query.city || '').toLowerCase();
  const list = city
    ? LOCAL_LANDMARKS.filter((l) => l.city.toLowerCase() === city).slice(0, 6)
    : LOCAL_LANDMARKS.slice(0, 6);
  res.json(list);
});

// GET /api/geo/suggest?q=sector&city=Gurugram
router.get('/suggest', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const city = String(req.query.city || '').trim();
  if (q.length < 2) {
    return res.json({ suggestions: matchLocalLandmarks(q, city) });
  }

  const localHits = matchLocalLandmarks(q, city);

  // Query Nominatim & Photon in parallel, city-aware + India-wide
  const cityQuery = city && !q.toLowerCase().includes(city.toLowerCase()) ? `${q}, ${city}` : q;
  const [nomCity, nomGlobal, photonHits] = await Promise.all([
    queryNominatim(cityQuery),
    cityQuery !== q ? queryNominatim(q) : Promise.resolve([]),
    queryPhoton(q),
  ]);

  const combined = deduplicateSuggestions([...localHits, ...nomCity, ...nomGlobal, ...photonHits]);
  res.json({ suggestions: combined });
});

// GET /api/geo/search?q=sector+44&city=Gurugram
router.get('/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const city = String(req.query.city || '').trim();
  if (!q) return res.status(400).json({ error: 'q is required' });

  const localHits = matchLocalLandmarks(q, city);
  const cityQuery = city && !q.toLowerCase().includes(city.toLowerCase()) ? `${q}, ${city}` : q;

  const [nomCity, nomGlobal, photonHits] = await Promise.all([
    queryNominatim(cityQuery),
    cityQuery !== q ? queryNominatim(q) : Promise.resolve([]),
    queryPhoton(q),
  ]);

  const suggestions = deduplicateSuggestions([...localHits, ...nomCity, ...nomGlobal, ...photonHits]);
  if (suggestions.length > 0) {
    const top = suggestions[0];
    return res.json({
      lat: top.lat,
      lng: top.lng,
      label: top.label,
      source: top.source,
      suggestions,
    });
  }

  return res.status(404).json({ error: 'Location not found. Click directly on the map or pick a landmark.' });
});

// GET /api/geo/reverse?lat=28.45&lng=77.07&city=Gurugram
router.get('/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const city = String(req.query.city || 'Express Zone');

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'Valid lat and lng are required' });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const r = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'BuildFastMaterialsApp/1.0 (https://localhost:3000)',
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);
    if (r.ok) {
      const data = (await r.json()) as { display_name?: string };
      if (data?.display_name) {
        return res.json({ label: data.display_name, source: 'nominatim' });
      }
    }
  } catch {}

  let nearest = LOCAL_LANDMARKS[0];
  let bestDist = Infinity;
  for (const lm of LOCAL_LANDMARKS) {
    const d = Math.hypot(lm.lat - lat, lm.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = lm;
    }
  }

  if (bestDist < 0.08) {
    return res.json({
      label: `Near ${nearest.name} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      source: 'landmark',
    });
  }

  res.json({
    label: `Pinned Site in ${city} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    source: 'coords',
  });
});

export default router;

import { HardwareShop } from './types';

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeTokenAmount(total: number): number {
  if (total <= 0) return 0;
  if (total <= 250) return total;
  return Math.min(Math.max(Math.round(total * 0.15), 250), 5000);
}

export const shops: HardwareShop[] = [
  // Gurugram (3 strategically placed stores so GPS pin sorting dynamically picks nearest)
  {
    id: 'sh1',
    name: 'Agarwal Hardware & Cement Depot',
    ownerName: 'Mukesh Agarwal',
    ownerEmail: 'agarwal@buildfast.in',
    phone: '+91 98114 22310',
    city: 'Gurugram',
    area: 'Sector 14 Hardware Market',
    address: 'Plot 28, Old Delhi Road, Sector 14, Gurugram',
    lat: 28.4725,
    lng: 77.0435,
    specialties: ['Cement & Plaster', 'Steel & TMT Bars', 'Bricks & Blocks', 'Waterproofing'],
    commissionRate: 10,
    deliveryVehicle: 'Store Tata Ace Gold + Hydraulic Tippers',
    avgDeliveryMins: 28,
    rating: 4.9,
    totalOrders: 42,
    totalSales: 486000,
    totalCommissionEarned: 48600,
    status: 'open',
    verified: true,
  },
  {
    id: 'sh2',
    name: 'Sharma Sanitary, Tiles & Timber Mart',
    ownerName: 'Dinesh Sharma',
    ownerEmail: 'sharma@buildfast.in',
    phone: '+91 98109 71240',
    city: 'Gurugram',
    area: 'Sector 44 Commercial Belt',
    address: 'SCO 19, Sector 44 Institutional Area, Gurugram',
    lat: 28.4525,
    lng: 77.0728,
    specialties: ['Tiling & Grouts', 'Plumbing & Sanitary', 'Plywood & MDF', 'Fevicol & Adhesives'],
    commissionRate: 12,
    deliveryVehicle: '2x Mahindra Bolero Pickup (Shop Fleet)',
    avgDeliveryMins: 24,
    rating: 4.8,
    totalOrders: 31,
    totalSales: 392000,
    totalCommissionEarned: 47040,
    status: 'open',
    verified: true,
  },
  {
    id: 'sh3',
    name: 'Gurgaon Mega Buildmart & Electricals',
    ownerName: 'Harpreet Gill',
    phone: '+91 98731 55092',
    city: 'Gurugram',
    area: 'Sohna Road Sector 49',
    address: 'Khasra 112, Badshahpur Bypass, Sohna Road, Gurugram',
    lat: 28.4165,
    lng: 77.0428,
    specialties: ['Sand & Aggregates', 'Electrical & Lights', 'Paints & Putty', 'Hardware & Safety'],
    commissionRate: 9,
    deliveryVehicle: 'Ashok Leyland Dost + Eicher 14ft Flatbed',
    avgDeliveryMins: 32,
    rating: 4.7,
    totalOrders: 27,
    totalSales: 318000,
    totalCommissionEarned: 28620,
    status: 'open',
    verified: true,
  },

  // Ahmedabad
  {
    id: 'sh4',
    name: 'Patel BuildSupply & Sanitary Store',
    ownerName: 'Nitinbhai Patel',
    phone: '+91 98251 88412',
    city: 'Ahmedabad',
    area: 'Satellite SG Highway',
    address: 'Shop 4-7, Ramdev Nagar Cross Road, SG Highway, Ahmedabad',
    lat: 23.0285,
    lng: 72.5092,
    specialties: ['Tiling & Grouts', 'Plumbing & Sanitary', 'Paints & Putty', 'Fevicol & Adhesives'],
    commissionRate: 10,
    deliveryVehicle: 'Store Tata Intra V30 Pickup',
    avgDeliveryMins: 26,
    rating: 4.9,
    totalOrders: 38,
    totalSales: 412000,
    totalCommissionEarned: 41200,
    status: 'open',
    verified: true,
  },
  {
    id: 'sh5',
    name: 'Sabarmati Cement & Steel Traders',
    ownerName: 'Kiran Desai',
    phone: '+91 98980 61239',
    city: 'Ahmedabad',
    area: 'Vastrapur Lake Circle',
    address: 'Plot 8, Near Vastrapur Talav, Ahmedabad',
    lat: 23.0372,
    lng: 72.5298,
    specialties: ['Cement & Plaster', 'Steel & TMT Bars', 'Bricks & Blocks', 'Sand & Aggregates'],
    commissionRate: 8,
    deliveryVehicle: '2x Store Mini Tippers',
    avgDeliveryMins: 30,
    rating: 4.8,
    totalOrders: 29,
    totalSales: 534000,
    totalCommissionEarned: 42720,
    status: 'open',
    verified: true,
  },

  // Delhi NCR
  {
    id: 'sh6',
    name: 'Khandelwal Timbers & Sanitary Hub',
    ownerName: 'Rajeev Khandelwal',
    phone: '+91 98101 49902',
    city: 'Delhi NCR',
    area: 'Central Connaught / Paharganj Depot',
    address: '44 Desh Bandhu Gupta Road, Central Delhi NCR',
    lat: 28.6362,
    lng: 77.2132,
    specialties: ['Plywood & MDF', 'Hardware & Safety', 'Paints & Putty', 'Electrical & Lights'],
    commissionRate: 11,
    deliveryVehicle: 'CNG E-Cargo Van & Bolero Flatbed',
    avgDeliveryMins: 35,
    rating: 4.8,
    totalOrders: 45,
    totalSales: 495000,
    totalCommissionEarned: 54450,
    status: 'open',
    verified: true,
  },
  {
    id: 'sh7',
    name: 'Dwarka BuildMart Express Yard',
    ownerName: 'Vikas Sehrawat',
    phone: '+91 98188 73011',
    city: 'Delhi NCR',
    area: 'Dwarka Sector 12',
    address: 'Plot 6, Marble Market Road, Sector 12 Dwarka, Delhi NCR',
    lat: 28.5912,
    lng: 77.0485,
    specialties: ['Cement & Plaster', 'Tiling & Grouts', 'Waterproofing', 'Steel & TMT Bars'],
    commissionRate: 10,
    deliveryVehicle: 'Store Tata Ace Mega XL',
    avgDeliveryMins: 29,
    rating: 4.7,
    totalOrders: 24,
    totalSales: 274000,
    totalCommissionEarned: 27400,
    status: 'open',
    verified: true,
  },

  // Bengaluru
  {
    id: 'sh8',
    name: 'Lakshmi Granites, Tiles & Plywood',
    ownerName: 'Srinivas Rao',
    phone: '+91 98450 32188',
    city: 'Bengaluru',
    area: 'Indiranagar 100ft Road',
    address: '#82 HAL 2nd Stage, 100 Feet Road, Indiranagar, Bengaluru',
    lat: 12.9765,
    lng: 77.6382,
    specialties: ['Tiling & Grouts', 'Plywood & MDF', 'Fevicol & Adhesives', 'Hardware & Safety'],
    commissionRate: 11,
    deliveryVehicle: 'Store Mahindra Jeeto & Bolero Pickup',
    avgDeliveryMins: 27,
    rating: 4.9,
    totalOrders: 36,
    totalSales: 448000,
    totalCommissionEarned: 49280,
    status: 'open',
    verified: true,
  },
  {
    id: 'sh9',
    name: 'Cauvery Cement & MEP Supply Co.',
    ownerName: 'Karthik Gowda',
    phone: '+91 99001 44120',
    city: 'Bengaluru',
    area: 'Whitefield ITPL Yard',
    address: 'Sy 34, Hoodi Industrial Circle, Whitefield, Bengaluru',
    lat: 12.984,
    lng: 77.732,
    specialties: ['Cement & Plaster', 'Plumbing & Sanitary', 'Electrical & Lights', 'Sand & Aggregates'],
    commissionRate: 9,
    deliveryVehicle: '2x Store Eicher Mini Trucks',
    avgDeliveryMins: 33,
    rating: 4.8,
    totalOrders: 22,
    totalSales: 310000,
    totalCommissionEarned: 27900,
    status: 'open',
    verified: true,
  },

  // Mumbai
  {
    id: 'sh10',
    name: 'Konkan Hardware & Building Depot',
    ownerName: 'Siddharth Sawant',
    phone: '+91 98204 67123',
    city: 'Mumbai',
    area: 'Andheri West Link Road',
    address: 'Unit 14, Veera Desai Industrial Estate, Andheri West, Mumbai',
    lat: 19.1342,
    lng: 72.8315,
    specialties: ['Waterproofing', 'Plumbing & Sanitary', 'Electrical & Lights', 'Paints & Putty'],
    commissionRate: 12,
    deliveryVehicle: 'Store Ashok Leyland Dost Strong',
    avgDeliveryMins: 34,
    rating: 4.8,
    totalOrders: 33,
    totalSales: 389000,
    totalCommissionEarned: 46680,
    status: 'open',
    verified: true,
  },

  // Patna
  {
    id: 'sh11',
    name: 'Ganga Iron, Cement & Sanitary Store',
    ownerName: 'Prakash Sinha',
    phone: '+91 99341 58012',
    city: 'Patna',
    area: 'Boring Road Crossing',
    address: 'Opp. Patliputra Canal, Boring Road, Patna',
    lat: 25.6115,
    lng: 85.118,
    specialties: ['Cement & Plaster', 'Steel & TMT Bars', 'Bricks & Blocks', 'Plumbing & Sanitary'],
    commissionRate: 8,
    deliveryVehicle: 'Store Mahindra Bolero Maxi Truck',
    avgDeliveryMins: 29,
    rating: 4.9,
    totalOrders: 26,
    totalSales: 342000,
    totalCommissionEarned: 27360,
    status: 'open',
    verified: true,
  },

  // Vadodara
  {
    id: 'sh12',
    name: 'Baroda Marble, Sanitary & Cement Yard',
    ownerName: 'Harish Amin',
    phone: '+91 98240 99321',
    city: 'Vadodara',
    area: 'Alkapuri RC Dutt Road',
    address: 'Plot 15, Alkapuri Trade Center, Vadodara',
    lat: 22.3095,
    lng: 73.1745,
    specialties: ['Tiling & Grouts', 'Cement & Plaster', 'Paints & Putty', 'Hardware & Safety'],
    commissionRate: 10,
    deliveryVehicle: 'Store Tata Ace HT + Loader',
    avgDeliveryMins: 26,
    rating: 4.8,
    totalOrders: 19,
    totalSales: 215000,
    totalCommissionEarned: 21500,
    status: 'open',
    verified: true,
  },
];

export function findNearestShop(city?: string, lat?: number, lng?: number): HardwareShop {
  const candidates = city
    ? shops.filter((s) => s.city.toLowerCase() === city.toLowerCase() && s.status !== 'offline')
    : shops.filter((s) => s.status !== 'offline');
  const pool = candidates.length > 0 ? candidates : shops;

  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return pool[0];
  }

  let best = pool[0];
  let bestDist = haversineKm(lat, lng, best.lat, best.lng);
  for (const s of pool.slice(1)) {
    const d = haversineKm(lat, lng, s.lat, s.lng);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

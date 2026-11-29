export interface CategoryMeta {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  artwork: string;
  photo: string;
  highlights: string[];
  dispatchEta: string;
}

export interface CityMeta {
  name: string;
  zone: string;
  lat: number;
  lng: number;
}

export const CATEGORIES_META: CategoryMeta[] = [
  {
    id: 'Cement & Plaster',
    name: 'Cement & Plaster',
    shortName: 'Cement',
    tagline: 'OPC 53, PPC, Birla White & quick-set Gypsum punning plaster.',
    artwork: '/art/cat-cement.svg',
    photo: '/products/cement-opc.jpg',
    highlights: ['OPC 53', 'White Cement', 'Gypsum Plaster'],
    dispatchEta: '30-45 min',
  },
  {
    id: 'Sand & Aggregates',
    name: 'Sand & Aggregates',
    shortName: 'Sand & RMC',
    tagline: 'Sieved river Reti sand, M-Sand, M20 ready-mix & 20mm crushed stone.',
    artwork: '/art/cat-sand.svg',
    photo: '/products/sand-river.jpg',
    highlights: ['River Sand', 'M-Sand', '20mm Aggregate'],
    dispatchEta: '45-60 min',
  },
  {
    id: 'Steel & TMT Bars',
    name: 'Steel & TMT Bars',
    shortName: 'Steel & TMT',
    tagline: 'Fe500D earthquake-resistant TATA Tiscon bars & GI binding wires.',
    artwork: '/art/cat-steel.svg',
    photo: '/products/steel-tmt.jpg',
    highlights: ['TMT 10mm', 'TMT 16mm', 'GI Binding Wire'],
    dispatchEta: '45-60 min',
  },
  {
    id: 'Bricks & Blocks',
    name: 'Bricks & Blocks',
    shortName: 'Bricks & AAC',
    tagline: 'Kiln-fired Class 1 clay bricks, thermal AAC blocks & hollow blocks.',
    artwork: '/art/cat-bricks.svg',
    photo: '/products/bricks-clay.jpg',
    highlights: ['Clay Bricks', 'AAC 200mm', 'Hollow Blocks'],
    dispatchEta: '30-60 min',
  },
  {
    id: 'Tiling & Grouts',
    name: 'Tiling & Grouts',
    shortName: 'Tiling & Grouts',
    tagline: 'Vitrified tiles, polymer tile adhesives and stain-free epoxy joint grouts.',
    artwork: '/art/cat-cement.svg',
    photo: '/products/vitrified-tiles.jpg',
    highlights: ['Vitrified Tiles', 'Roff T01', 'Laticrete'],
    dispatchEta: '30-45 min',
  },
  {
    id: 'Plywood & MDF',
    name: 'Plywood & MDF',
    shortName: 'Plywood & MDF',
    tagline: 'IS 710 BWP marine gurjan plywood and high-moisture HDHMR boards.',
    artwork: '/art/cat-tools.svg',
    photo: '/products/plywood-sheet.jpg',
    highlights: ['BWP 18mm', 'HDHMR Board', 'CenturyPly'],
    dispatchEta: '45-60 min',
  },
  {
    id: 'Fevicol & Adhesives',
    name: 'Fevicol & Adhesives',
    shortName: 'Adhesives',
    tagline: 'Fevicol SH wood adhesives, instant bonds, and construction sealants.',
    artwork: '/art/cat-waterproofing.svg',
    photo: '/products/wood-adhesive.jpg',
    highlights: ['Fevicol SH', 'Wood Glue', 'Fast Setting'],
    dispatchEta: '30-45 min',
  },
  {
    id: 'Paints & Putty',
    name: 'Paints & Putty',
    shortName: 'Paints & Putty',
    tagline: 'Weather-shield exterior emulsions, acrylic wall putty & primers.',
    artwork: '/art/cat-paints.svg',
    photo: '/products/paint-bucket.jpg',
    highlights: ['Exterior 20L', 'Wall Putty', 'Asian Paints'],
    dispatchEta: '30-45 min',
  },
  {
    id: 'Waterproofing',
    name: 'Waterproofing',
    shortName: 'Waterproofing',
    tagline: 'Dr. Fixit integral waterproofing liquids and roof damp-proof coats.',
    artwork: '/art/cat-waterproofing.svg',
    photo: '/products/waterproofing.jpg',
    highlights: ['Dr. Fixit LW+', 'Roof Sealant', 'Zero Dampness'],
    dispatchEta: '30-45 min',
  },
  {
    id: 'Plumbing & Sanitary',
    name: 'Plumbing & Sanitary',
    shortName: 'Plumbing',
    tagline: 'Astral CPVC supply lines, Supreme SWR drainage & brass bath fittings.',
    artwork: '/art/cat-plumbing.svg',
    photo: '/products/plumbing-pipes.jpg',
    highlights: ['CPVC 1-inch', 'SWR 110mm', 'Jaquar Taps'],
    dispatchEta: '30-45 min',
  },
  {
    id: 'Electrical & Lights',
    name: 'Electrical & Lights',
    shortName: 'Electrical',
    tagline: 'Polycab FRLS copper wiring coils and heavy-gauge PVC conduits.',
    artwork: '/art/cat-electrical.svg',
    photo: '/products/electrical-wire.jpg',
    highlights: ['4 sq mm FRLS', '25mm Conduit', 'Polycab'],
    dispatchEta: '30-45 min',
  },
  {
    id: 'Hardware & Safety',
    name: 'Hardware & Safety',
    shortName: 'Hardware & PPE',
    tagline: 'SS-304 mortise door locks, IS 2925 safety helmets & HDPE tarpaulins.',
    artwork: '/art/cat-safety.svg',
    photo: '/products/hardware-lock.jpg',
    highlights: ['Mortise Locks', 'IS Helmets', 'HDPE Tarps'],
    dispatchEta: '30-45 min',
  },
];

export const CITIES_LIST: CityMeta[] = [
  { name: 'Gurugram', zone: 'Haryana • 8 Express Yards', lat: 28.4595, lng: 77.0266 },
  { name: 'Ahmedabad', zone: 'Gujarat • 7 Express Yards', lat: 23.0225, lng: 72.5714 },
  { name: 'Vadodara', zone: 'Gujarat • 5 Express Yards', lat: 22.3072, lng: 73.1812 },
  { name: 'Patna', zone: 'Bihar • 4 Express Yards', lat: 25.5941, lng: 85.1376 },
  { name: 'Delhi NCR', zone: 'NCR • 12 Express Yards', lat: 28.6139, lng: 77.209 },
  { name: 'Bengaluru', zone: 'Karnataka • 9 Express Yards', lat: 12.9716, lng: 77.5946 },
  { name: 'Mumbai', zone: 'Maharashtra • 11 Express Yards', lat: 19.076, lng: 72.8777 },
];

export function getCategoryArtwork(category: string): string {
  const found = CATEGORIES_META.find(
    (c) => c.id.toLowerCase() === category.toLowerCase()
  );
  return found ? found.photo : '/art/cat-all.svg';
}

export function getCategoryFallbackSvg(category: string): string {
  const found = CATEGORIES_META.find(
    (c) => c.id.toLowerCase() === category.toLowerCase()
  );
  return found ? found.artwork : '/art/cat-all.svg';
}

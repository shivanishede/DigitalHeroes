export type ProductDivisionId =
  | 'labels-stickers'
  | 'race-event-numbers'
  | 'mtb-boards'
  | 'stamps'
  | 'trophies'
  | 'laser-cut';

export type Orientation = 'portrait' | 'landscape';

export interface MaterialOption {
  id: string;
  name: string;
  multiplier: number; // Price multiplier relative to base rate
  finish: string;
}

export interface VolumeTier {
  minQty: number;
  discountPercent: number;
}

export interface FittingRules {
  shrinkToFit: boolean;
  minFontSizePt: number;
  maxFontSizePt: number;
  tracking: number;
}

export interface ParameterProduct {
  id: string;
  division: ProductDivisionId;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  baseSetupFee: number;
  ratePerSqCm: number;
  minWidthMm: number;
  maxWidthMm: number;
  minHeightMm: number;
  maxHeightMm: number;
  defaultWidthMm: number;
  defaultHeightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  dpi: number;
  materials: MaterialOption[];
  volumeTiers: VolumeTier[];
  fittingRules: FittingRules;
  supportsCsvMerge: boolean;
}

export const DIVISIONS: {
  id: ProductDivisionId;
  name: string;
  shortDesc: string;
  specBadge: string;
}[] = [
  {
    id: 'labels-stickers',
    name: 'Labels & Stickers',
    shortDesc: 'Die-cut vinyl, waterproof rolls, and industrial asset tags.',
    specBadge: '300 DPI · 3mm Bleed',
  },
  {
    id: 'race-event-numbers',
    name: 'Race & Event Numbers',
    shortDesc: 'Tyvek & synthetic bibs with automated CSV variable-data merge.',
    specBadge: 'CSV Merge · Tear-Proof',
  },
  {
    id: 'mtb-boards',
    name: 'MTB Boards',
    shortDesc: 'Rigid polypropylene handlebar plates built for trail abuse.',
    specBadge: 'Die-Cut · UV Ink',
  },
  {
    id: 'stamps',
    name: 'Stamps',
    shortDesc: 'Self-inking & heavy-duty industrial rubber stamps.',
    specBadge: 'Laser-Engraved Rubber',
  },
  {
    id: 'trophies',
    name: 'Trophies',
    shortDesc: 'Precision-cut acrylic, anodized aluminum, and timber awards.',
    specBadge: 'Custom Engraving',
  },
  {
    id: 'laser-cut',
    name: 'Laser-Cut Work',
    shortDesc: 'Custom acrylic, ply, and Delrin parts cut to exact tolerances.',
    specBadge: '±0.1mm Tolerance',
  },
];

const STANDARD_VOLUME_TIERS: VolumeTier[] = [
  { minQty: 1, discountPercent: 0 },
  { minQty: 50, discountPercent: 10 },
  { minQty: 100, discountPercent: 18 },
  { minQty: 250, discountPercent: 25 },
  { minQty: 500, discountPercent: 32 },
];

export const PARAMETER_PRODUCTS: ParameterProduct[] = [
  {
    id: 'prod-labels-01',
    division: 'labels-stickers',
    slug: 'custom-vinyl-labels',
    name: 'Custom Vinyl Labels & Stickers',
    tagline: 'Parameter-driven die-cut or kiss-cut stickers',
    description:
      'Weatherproof, UV-resistant vinyl labels sized dynamically to your exact millimeter dimensions.',
    baseSetupFee: 150,
    ratePerSqCm: 0.45,
    minWidthMm: 20,
    maxWidthMm: 300,
    minHeightMm: 20,
    maxHeightMm: 300,
    defaultWidthMm: 80,
    defaultHeightMm: 50,
    bleedMm: 3,
    safeMarginMm: 5,
    dpi: 300,
    materials: [
      { id: 'matte-vinyl', name: 'Matte White Vinyl', multiplier: 1.0, finish: 'Matte' },
      { id: 'gloss-vinyl', name: 'Gloss White Vinyl', multiplier: 1.05, finish: 'Gloss' },
      { id: 'clear-bopp', name: 'Clear BOPP', multiplier: 1.2, finish: 'Transparent' },
      { id: 'brushed-alu', name: 'Brushed Silver Polyester', multiplier: 1.45, finish: 'Metallic' },
    ],
    volumeTiers: STANDARD_VOLUME_TIERS,
    fittingRules: { shrinkToFit: true, minFontSizePt: 6, maxFontSizePt: 64, tracking: 0 },
    supportsCsvMerge: false,
  },
  {
    id: 'prod-race-01',
    division: 'race-event-numbers',
    slug: 'tyvek-race-bibs',
    name: 'Event & Race Bib Numbers',
    tagline: 'Variable-data CSV merge ready',
    description:
      'Tear-proof, sweat-resistant race bibs with automated per-row numbering, names, and categories.',
    baseSetupFee: 250,
    ratePerSqCm: 0.28,
    minWidthMm: 120,
    maxWidthMm: 280,
    minHeightMm: 100,
    maxHeightMm: 240,
    defaultWidthMm: 210,
    defaultHeightMm: 150,
    bleedMm: 3,
    safeMarginMm: 8,
    dpi: 300,
    materials: [
      { id: 'tyvek-105', name: 'DuPont Tyvek 105gsm', multiplier: 1.0, finish: 'Matte' },
      { id: 'synth-150', name: 'Waterproof Synthetic 150gsm', multiplier: 1.15, finish: 'Satin' },
    ],
    volumeTiers: STANDARD_VOLUME_TIERS,
    fittingRules: { shrinkToFit: true, minFontSizePt: 14, maxFontSizePt: 120, tracking: -0.5 },
    supportsCsvMerge: true,
  },
  {
    id: 'prod-mtb-01',
    division: 'mtb-boards',
    slug: 'mtb-handlebar-plate',
    name: 'MTB Enduro & DH Number Boards',
    tagline: 'High-impact polypropylene plates',
    description:
      'Flexible, mud-shedding MTB handlebar plates with zip-tie slots and CSV rider number merge.',
    baseSetupFee: 300,
    ratePerSqCm: 0.55,
    minWidthMm: 140,
    maxWidthMm: 240,
    minHeightMm: 140,
    maxHeightMm: 240,
    defaultWidthMm: 185,
    defaultHeightMm: 195,
    bleedMm: 3,
    safeMarginMm: 10,
    dpi: 300,
    materials: [
      { id: 'pp-08mm', name: '0.8mm Polypropylene', multiplier: 1.0, finish: 'Semi-Gloss' },
      { id: 'pp-12mm', name: '1.2mm Heavy-Duty PP', multiplier: 1.25, finish: 'Matte' },
    ],
    volumeTiers: STANDARD_VOLUME_TIERS,
    fittingRules: { shrinkToFit: true, minFontSizePt: 18, maxFontSizePt: 140, tracking: -1 },
    supportsCsvMerge: true,
  },
  {
    id: 'prod-stamps-01',
    division: 'stamps',
    slug: 'custom-rubber-stamp',
    name: 'Self-Inking & Industrial Stamps',
    tagline: 'Precision laser-engraved rubber',
    description:
      'Crisp impressions for packaging, compliance, and workshop use, sized to your exact footprint.',
    baseSetupFee: 200,
    ratePerSqCm: 3.5,
    minWidthMm: 15,
    maxWidthMm: 120,
    minHeightMm: 15,
    maxHeightMm: 90,
    defaultWidthMm: 58,
    defaultHeightMm: 22,
    bleedMm: 0,
    safeMarginMm: 2,
    dpi: 600,
    materials: [
      { id: 'self-ink-black', name: 'Self-Inking (Black)', multiplier: 1.0, finish: '600 DPI Rubber' },
      { id: 'self-ink-red', name: 'Self-Inking (Red)', multiplier: 1.0, finish: '600 DPI Rubber' },
      { id: 'wood-mount', name: 'Hardwood Rocker Mount', multiplier: 0.85, finish: 'Traditional' },
    ],
    volumeTiers: [
      { minQty: 1, discountPercent: 0 },
      { minQty: 10, discountPercent: 10 },
      { minQty: 25, discountPercent: 18 },
    ],
    fittingRules: { shrinkToFit: true, minFontSizePt: 6, maxFontSizePt: 48, tracking: 0 },
    supportsCsvMerge: false,
  },
  {
    id: 'prod-trophies-01',
    division: 'trophies',
    slug: 'custom-event-trophy',
    name: 'Custom Engraved Trophies',
    tagline: 'Acrylic, timber & anodized metal',
    description:
      'Bespoke podium awards with variable winner/category engraving via CSV or single-piece design.',
    baseSetupFee: 400,
    ratePerSqCm: 1.8,
    minWidthMm: 80,
    maxWidthMm: 250,
    minHeightMm: 100,
    maxHeightMm: 350,
    defaultWidthMm: 140,
    defaultHeightMm: 200,
    bleedMm: 0,
    safeMarginMm: 10,
    dpi: 300,
    materials: [
      { id: 'acrylic-10mm', name: '10mm Clear Cast Acrylic', multiplier: 1.0, finish: 'Flame-Polished' },
      { id: 'walnut-12mm', name: '12mm oiled Walnut', multiplier: 1.35, finish: 'Natural Grain' },
      { id: 'anodized-alu', name: 'Anodized Aluminum + Base', multiplier: 1.5, finish: 'Brushed Black' },
    ],
    volumeTiers: [
      { minQty: 1, discountPercent: 0 },
      { minQty: 10, discountPercent: 12 },
      { minQty: 50, discountPercent: 22 },
    ],
    fittingRules: { shrinkToFit: true, minFontSizePt: 10, maxFontSizePt: 56, tracking: 0.5 },
    supportsCsvMerge: true,
  },
  {
    id: 'prod-laser-01',
    division: 'laser-cut',
    slug: 'precision-laser-cut-parts',
    name: 'Precision Laser-Cut Panels & Tags',
    tagline: '±0.1mm kerf-compensated cutting',
    description:
      'Custom control panels, stencils, and industrial tags cut from acrylic, birch ply, or Delrin.',
    baseSetupFee: 350,
    ratePerSqCm: 0.95,
    minWidthMm: 25,
    maxWidthMm: 600,
    minHeightMm: 25,
    maxHeightMm: 400,
    defaultWidthMm: 150,
    defaultHeightMm: 100,
    bleedMm: 0,
    safeMarginMm: 3,
    dpi: 300,
    materials: [
      { id: 'acrylic-3mm', name: '3mm Matte Black Acrylic', multiplier: 1.0, finish: 'Laser-Cut' },
      { id: 'birch-4mm', name: '4mm Baltic Birch Ply', multiplier: 0.85, finish: 'Raw Timber' },
      { id: 'delrin-3mm', name: '3mm Acetal / Delrin', multiplier: 1.4, finish: 'Engineering' },
    ],
    volumeTiers: STANDARD_VOLUME_TIERS,
    fittingRules: { shrinkToFit: true, minFontSizePt: 7, maxFontSizePt: 72, tracking: 0 },
    supportsCsvMerge: false,
  },
];

export function getProductBySlug(slug: string): ParameterProduct | undefined {
  return PARAMETER_PRODUCTS.find((p) => p.slug === slug);
}

export function getProductsByDivision(division: ProductDivisionId): ParameterProduct[] {
  return PARAMETER_PRODUCTS.filter((p) => p.division === division);
}

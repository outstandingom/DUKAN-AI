import type { UnitType } from '../../types/domain.ts';
import type { RawIngestedRow } from './csv-import.service.ts';

export interface NormalizedProductRecord {
  rawName: string;
  normalizedName: string;
  canonicalProductHint: string;
  brand: string | null;
  packageSize: number | null;
  unit: UnitType | null;
  price: number | null;
  inStock: boolean;
  shopId: string;
  barcode?: string;
  confidence: number;
  sourceReference: string;
}

const KNOWN_BRANDS: Array<{ canonical: string; patterns: string[] }> = [
  { canonical: 'Fortune', patterns: ['fortune', 'fortun', 'फॉर्च्यून'] },
  { canonical: 'Aashirvaad', patterns: ['aashirvaad', 'ashirwad', 'aashirwad', 'आशीर्वाद'] },
  { canonical: 'Amul', patterns: ['amul', 'अमूल'] },
  { canonical: 'Tata', patterns: ['tata', 'टाटा'] },
  { canonical: 'India Gate', patterns: ['india gate', 'indiagate', 'इंडिया गेट'] },
  { canonical: 'MDH', patterns: ['mdh', 'एमडीएच'] },
  { canonical: 'Maggi', patterns: ['maggi', 'मैगी'] },
  { canonical: 'Surf Excel', patterns: ['surf excel', 'surf', 'सर्फ'] },
];

const PRODUCT_HINTS: Array<{ canonical: string; patterns: string[] }> = [
  { canonical: 'Cooking Oil', patterns: ['oil', 'tel', 'तेल', 'sunlite', 'mustard', 'sarson', 'kachi ghani', 'refined'] },
  { canonical: 'Whole Wheat Atta', patterns: ['atta', 'aata', 'आटा', 'chakki', 'wheat flour', 'gehu'] },
  { canonical: 'Fresh Milk', patterns: ['milk', 'doodh', 'दूध', 'taaza', 'toned', 'full cream'] },
  { canonical: 'Basmati Rice', patterns: ['rice', 'chawal', 'चावल', 'basmati'] },
  { canonical: 'Toor Dal', patterns: ['toor', 'arhar', 'dal', 'daal', 'दाल'] },
  { canonical: 'Refined Sugar', patterns: ['sugar', 'cheeni', 'chini', 'shakkar', 'चीनी'] },
  { canonical: 'Iodized Salt', patterns: ['salt', 'namak', 'नमक'] },
  { canonical: 'Black Tea', patterns: ['tea', 'chai', 'चाय'] },
  { canonical: 'Turmeric Powder', patterns: ['haldi', 'turmeric', 'हल्दी'] },
  { canonical: 'Instant Noodles', patterns: ['noodles', 'maggi', 'मैगी'] },
  { canonical: 'Washing Detergent', patterns: ['detergent', 'surf', 'washing powder'] },
];

const UNIT_ALIASES: Record<string, UnitType> = {
  l: 'l', ltr: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
  ml: 'ml', kg: 'kg', kilo: 'kg', kilogram: 'kg',
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g',
  pcs: 'pcs', pc: 'pcs', pack: 'pack', pkt: 'pack',
};

export class ProductNormalizationService {
  normalize(row: RawIngestedRow): NormalizedProductRecord {
    const raw = row.rawName.trim();
    const lower = raw.toLowerCase();

    let brand: string | null = row.brand ? row.brand.trim() : null;
    if (!brand) {
      for (const b of KNOWN_BRANDS) {
        if (b.patterns.some((p) => lower.includes(p))) { brand = b.canonical; break; }
      }
    }

    let packageSize: number | null = row.packageSize ? Number(row.packageSize) : null;
    let unit: UnitType | null = row.unit ? UNIT_ALIASES[row.unit.toLowerCase()] ?? null : null;
    if (!packageSize || !unit) {
      const sizeMatch = lower.match(/(\d+(?:\.\d+)?)\s*(ltr|litre|litres|liter|liters|ml|l|kg|kilo|gms|gm|g|pcs|pc|pack|pkt)\b/i);
      if (sizeMatch) {
        packageSize = packageSize ?? Number(sizeMatch[1]);
        unit = unit ?? UNIT_ALIASES[sizeMatch[2].toLowerCase()] ?? null;
      }
    }

    let canonicalProductHint = 'Unknown Product';
    for (const h of PRODUCT_HINTS) {
      if (h.patterns.some((p) => lower.includes(p))) { canonicalProductHint = h.canonical; break; }
    }

    const priceNum = row.price !== undefined && row.price !== '' ? Number(row.price) : null;
    const inStock = typeof row.inStock === 'boolean' ? row.inStock : !['false', '0', 'no', 'out'].includes(String(row.inStock ?? 'true').toLowerCase());

    let confidence = 0.92;
    if (!brand) confidence -= 0.12;
    if (!packageSize || !unit) confidence -= 0.15;
    if (canonicalProductHint === 'Unknown Product') confidence -= 0.25;
    if (/\bfortun\b|\bashirwad\b|\b2ltr\b/i.test(lower)) confidence -= 0.14;

    return {
      rawName: raw,
      normalizedName: lower.replace(/\s+/g, ' ').trim(),
      canonicalProductHint,
      brand,
      packageSize: Number.isFinite(packageSize) ? packageSize : null,
      unit,
      price: priceNum !== null && Number.isFinite(priceNum) ? priceNum : null,
      inStock,
      shopId: row.shopId || 'shop-sharma',
      barcode: row.barcode,
      confidence: Math.max(0.1, Math.min(0.99, Number(confidence.toFixed(2)))),
      sourceReference: row.sourceReference,
    };
  }
}

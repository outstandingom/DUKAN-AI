import type { LanguageCode, UnitType } from '../../types/domain.ts';

export interface StructuredQuery {
  rawQuery: string;
  normalizedQuery: string;
  language: LanguageCode;
  intent: 'product_search' | 'knowledge_search' | 'hybrid_product_and_policy' | 'shop_list' | 'add_to_cart' | 'order_status';
  brand?: string;
  packageSize?: number;
  unit?: UnitType;
  requiresDelivery?: boolean;
  canonicalProductHint?: string;
}

const HINDI_NUMBER_WORDS: Record<string, number> = {
  ek: 1, एक: 1, do: 2, दो: 2, teen: 3, तीन: 3, char: 4, चार: 4,
  paanch: 5, panch: 5, पांच: 5, पाँच: 5, das: 10, दस: 10, aadha: 0.5, आधा: 0.5, half: 0.5,
};

const BRAND_PATTERNS: Array<{ canonical: string; regex: RegExp }> = [
  { canonical: 'Fortune', regex: /\b(fortune|fortun|फॉर्च्यून)\b/i },
  { canonical: 'Aashirvaad', regex: /\b(aashirvaad|ashirwad|aashirwad|आशीर्वाद)\b/i },
  { canonical: 'Amul', regex: /\b(amul|अमूल)\b/i },
  { canonical: 'Tata', regex: /\b(tata|टाटा)\b/i },
  { canonical: 'India Gate', regex: /\b(india\s*gate|indiagate|इंडिया\s*गेट)\b/i },
  { canonical: 'MDH', regex: /\b(mdh|एमडीएच)\b/i },
  { canonical: 'Maggi', regex: /\b(maggi|मैगी)\b/i },
  { canonical: 'Surf Excel', regex: /\b(surf\s*excel|surf|सर्फ)\b/i },
];

const PRODUCT_SYNONYMS: Array<{ canonical: string; regex: RegExp }> = [
  { canonical: 'Cooking Oil', regex: /\b(oil|tel|khane ka tel|sarson|mustard|sunlite)\b|तेल/i },
  { canonical: 'Whole Wheat Atta', regex: /\b(atta|aata|wheat flour|chakki|gehu)\b|आटा/i },
  { canonical: 'Fresh Milk', regex: /\b(milk|doodh|taaza|toned|full cream)\b|दूध/i },
  { canonical: 'Basmati Rice', regex: /\b(rice|chawal|basmati)\b|चावल/i },
  { canonical: 'Toor Dal', regex: /\b(toor|arhar|dal|daal)\b|दाल/i },
  { canonical: 'Refined Sugar', regex: /\b(sugar|cheeni|chini|shakkar)\b|चीनी|शक्कर/i },
  { canonical: 'Iodized Salt', regex: /\b(salt|namak)\b|नमक/i },
  { canonical: 'Black Tea', regex: /\b(tea|chai|patti)\b|चाय/i },
  { canonical: 'Turmeric Powder', regex: /\b(haldi|turmeric)\b|हल्दी/i },
  { canonical: 'Instant Noodles', regex: /\b(noodles|maggi)\b|मैगी/i },
  { canonical: 'Washing Detergent', regex: /\b(detergent|surf|kapde dhone)\b|सर्फ/i },
];

const UNIT_MAP: Record<string, UnitType> = {
  l: 'l', ltr: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l', लीटर: 'l',
  ml: 'ml', मिली: 'ml', kg: 'kg', kilo: 'kg', किलो: 'kg',
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g', ग्राम: 'g',
};

export class QueryUnderstandingService {
  extract(rawQuery: string): StructuredQuery {
    const trimmed = rawQuery.trim();
    const lower = trimmed.toLowerCase();

    const hasDevanagari = /[\u0900-\u097F]/.test(trimmed);
    const hasHinglishMarkers = /\b(mujhe|chahiye|ka|ki|ke|tel|doodh|aata|atta|cheeni|namak|chawal|kitne|hai|dukaan|waala|wala)\b/i.test(lower);
    const language: LanguageCode = hasDevanagari ? 'hi' : hasHinglishMarkers ? 'hinglish' : 'en';

    let brand: string | undefined;
    for (const b of BRAND_PATTERNS) {
      if (b.regex.test(trimmed)) { brand = b.canonical; break; }
    }

    let packageSize: number | undefined;
    let unit: UnitType | undefined;
    const numUnitMatch = lower.match(/(\d+(?:\.\d+)?)\s*(ltr|litre|litres|liter|liters|ml|l|kg|kilo|gms|gm|g|लीटर|किलो|ग्राम)/i);
    if (numUnitMatch) {
      packageSize = Number(numUnitMatch[1]);
      unit = UNIT_MAP[numUnitMatch[2].toLowerCase()];
    } else {
      const wordUnitMatch = lower.match(/\b(ek|do|teen|char|paanch|panch|das|aadha|half|एक|दो|तीन|चार|पांच|पाँच|दस|आधा)\s+(ltr|litre|litres|liter|liters|ml|l|kg|kilo|gms|gm|g|लीटर|किलो|ग्राम)\b/i);
      if (wordUnitMatch) {
        packageSize = HINDI_NUMBER_WORDS[wordUnitMatch[1].toLowerCase()];
        unit = UNIT_MAP[wordUnitMatch[2].toLowerCase()];
      }
    }

    let canonicalProductHint: string | undefined;
    for (const p of PRODUCT_SYNONYMS) {
      if (p.regex.test(trimmed)) { canonicalProductHint = p.canonical; break; }
    }

    const requiresDelivery = /\b(delivery|deliver|home delivery|डिलीवरी)\b/i.test(lower);
    const hasPolicyTerms = /\b(policy|return|refund|exchange|opening|hours|timing|pickup|delivery|वापसी|खुला|डिलीवरी)\b/i.test(lower);
    const hasShopListTerms = /\b(shop|shops|store|stores|kirana|dukaan|dukan|nearby|near me|दुकान)\b/i.test(lower);
    const hasProductTerms = Boolean(brand || canonicalProductHint || packageSize);

    let intent: StructuredQuery['intent'] = 'product_search';
    if (/\b(add to cart|cart me|basket)\b/i.test(lower)) intent = 'add_to_cart';
    else if (hasShopListTerms && !hasProductTerms && !hasPolicyTerms) intent = 'shop_list';
    else if (hasPolicyTerms && hasProductTerms) intent = 'hybrid_product_and_policy';
    else if (hasPolicyTerms && !hasProductTerms) intent = 'knowledge_search';

    return {
      rawQuery: trimmed,
      normalizedQuery: [brand ?? '', canonicalProductHint ?? '', packageSize ? `${packageSize}${unit ?? ''}` : '', lower].filter(Boolean).join(' ').trim(),
      language, intent, brand, packageSize, unit, requiresDelivery, canonicalProductHint,
    };
  }
}

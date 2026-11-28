import type { CommerceStore } from '../../db/store.ts';
import type { ProductVariant } from '../../types/domain.ts';
import type { NormalizedProductRecord } from './product-normalization.service.ts';

export interface DeduplicationMatch {
  matchedVariant: ProductVariant | null;
  matchType: 'exact_barcode' | 'exact_variant' | 'fuzzy_candidate' | 'none';
  similarity: number;
}

export class DeduplicationService {
  findMatch(store: CommerceStore, record: NormalizedProductRecord): DeduplicationMatch {
    if (record.barcode) {
      const byBarcode = store.variants.find((v) => v.barcode === record.barcode);
      if (byBarcode) return { matchedVariant: byBarcode, matchType: 'exact_barcode', similarity: 1.0 };
    }
    const brandObj = record.brand ? store.brands.find((b) => b.normalizedName === record.brand!.toLowerCase()) : undefined;
    const productObj = store.products.find((p) => p.normalizedName === record.canonicalProductHint.toLowerCase());

    if (productObj && brandObj && record.packageSize && record.unit) {
      const exact = store.variants.find((v) => v.productId === productObj.id && v.brandId === brandObj.id && v.packageSize === record.packageSize && v.unit === record.unit);
      if (exact) return { matchedVariant: exact, matchType: 'exact_variant', similarity: 0.96 };
    }
    if (productObj && record.packageSize && record.unit) {
      const candidate = store.variants.find((v) => v.productId === productObj.id && v.packageSize === record.packageSize && v.unit === record.unit);
      if (candidate) return { matchedVariant: candidate, matchType: 'fuzzy_candidate', similarity: 0.78 };
    }
    return { matchedVariant: null, matchType: 'none', similarity: 0.0 };
  }
}

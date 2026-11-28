import type { NormalizedProductRecord } from './product-normalization.service.ts';

export interface ValidationResult {
  valid: boolean;
  requiresHumanReview: boolean;
  errors: string[];
}

export class IngestionValidationService {
  validate(record: NormalizedProductRecord, dedupMatchType: string): ValidationResult {
    const errors: string[] = [];
    if (!record.rawName || record.rawName.length < 2) errors.push('Missing or invalid product name');
    if (record.price !== null && (record.price < 0 || record.price > 100000)) errors.push(`Invalid price: ${record.price}`);
    if (record.packageSize !== null && record.packageSize <= 0) errors.push(`Invalid packageSize: ${record.packageSize}`);

    const requiresHumanReview =
      record.confidence < 0.85 || dedupMatchType === 'fuzzy_candidate' || dedupMatchType === 'none' || record.canonicalProductHint === 'Unknown Product';

    return { valid: errors.length === 0, requiresHumanReview, errors };
  }
}

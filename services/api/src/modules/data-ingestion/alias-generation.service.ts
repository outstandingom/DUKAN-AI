import type { LanguageCode, ProductAlias } from '../../types/domain.ts';
import { EmbeddingGenerationService } from './embedding-generation.service.ts';

export class AliasGenerationService {
  private readonly embedder: EmbeddingGenerationService;
  constructor(embedder = new EmbeddingGenerationService()) { this.embedder = embedder; }

  generateAliases(productId: string, canonicalName: string, rawName: string, brandId?: string, language: LanguageCode = 'hinglish'): ProductAlias[] {
    const now = new Date().toISOString();
    const candidates = new Set<string>([rawName.trim()]);
    const withoutSize = rawName.replace(/\b\d+(?:\.\d+)?\s*(l|ltr|litre|ml|kg|g|gm|pcs|pack)\b/gi, '').trim();
    if (withoutSize.length >= 3) candidates.add(withoutSize);

    return Array.from(candidates).map((alias, idx) => ({
      id: `al-${productId}-${Date.now()}-${idx}`,
      productId, brandId, alias, language, region: 'IN',
      normalizedAlias: alias.toLowerCase(), source: 'ingestion_alias_gen', confidence: 0.85,
      embedding: this.embedder.encodeLocal(`${canonicalName} ${alias}`), createdAt: now,
    }));
  }
}

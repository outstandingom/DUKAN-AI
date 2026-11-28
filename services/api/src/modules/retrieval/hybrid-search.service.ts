import type { CommerceStore } from '../../db/store.ts';
import { EmbeddingGenerationService } from '../data-ingestion/embedding-generation.service.ts';
import type { ProductMatch, ProductSearchQuery } from './commerce-retrieval.interface.ts';
import { QueryUnderstandingService } from './query-understanding.service.ts';

const RRF_K = 60;

export class HybridSearchService {
  private readonly embedder: EmbeddingGenerationService;
  private readonly queryUnderstanding: QueryUnderstandingService;

  constructor(embedder = new EmbeddingGenerationService(), queryUnderstanding = new QueryUnderstandingService()) {
    this.embedder = embedder;
    this.queryUnderstanding = queryUnderstanding;
  }

  async searchProducts(store: CommerceStore, query: ProductSearchQuery): Promise<ProductMatch[]> {
    const structured = this.queryUnderstanding.extract(query.rawQuery);
    const brandLock = query.brand ?? structured.brand;
    const sizeLock = query.packageSize ?? structured.packageSize;
    const unitLock = query.unit ?? structured.unit;
    const deliveryOnly = query.deliveryOnly ?? structured.requiresDelivery ?? false;
    const limit = query.limit ?? 10;

    const eligibleVariants = store.variants.filter((v) => {
      const brand = store.brands.find((b) => b.id === v.brandId);
      if (brandLock && brand && brand.normalizedName !== brandLock.toLowerCase()) return false;
      if (sizeLock !== undefined && v.packageSize !== sizeLock) return false;
      if (unitLock !== undefined && v.unit.toLowerCase() !== unitLock.toLowerCase()) return false;
      if (query.category) {
        const product = store.products.find((p) => p.id === v.productId);
        const cat = store.categories.find((c) => c.id === product?.categoryId);
        if (cat && !cat.normalizedName.includes(query.category.toLowerCase())) return false;
      }
      return true;
    });

    if (eligibleVariants.length === 0) return [];

    const tokens = structured.normalizedQuery.toLowerCase().split(/[\s,.\-_/()?!'"]+/).filter((t) => t.length >= 2);
    const keywordScored = eligibleVariants.map((v) => {
      const product = store.products.find((p) => p.id === v.productId);
      const brand = store.brands.find((b) => b.id === v.brandId);
      const aliases = store.aliases.filter((a) => a.productId === v.productId && (!a.brandId || a.brandId === v.brandId));
      const searchable = [product?.canonicalName ?? '', product?.description ?? '', brand?.name ?? '', v.variantName, `${v.packageSize}${v.unit}`, ...aliases.map((a) => a.alias)].join(' ').toLowerCase();

      let score = 0;
      for (const tok of tokens) if (searchable.includes(tok)) score += 1;
      if (structured.canonicalProductHint && product?.canonicalName === structured.canonicalProductHint) score += 3;
      if (brandLock && brand?.normalizedName === brandLock.toLowerCase()) score += 2;
      return { variant: v, score };
    }).sort((a, b) => b.score - a.score);

    const keywordRanks = new Map<string, number>();
    keywordScored.forEach((item, idx) => { if (item.score > 0) keywordRanks.set(item.variant.id, idx + 1); });

    const queryEmbedding = await this.embedder.generateEmbedding(structured.normalizedQuery);
    const vecScored = eligibleVariants.map((v) => ({
      variant: v, sim: this.embedder.cosineSimilarity(queryEmbedding, v.embedding),
    })).sort((a, b) => b.sim - a.sim);

    const vecRanks = new Map<string, number>();
    vecScored.forEach((item, idx) => vecRanks.set(item.variant.id, idx + 1));

    const matches: ProductMatch[] = [];
    for (const v of eligibleVariants) {
      const kRank = keywordRanks.get(v.id);
      const vRank = vecRanks.get(v.id);
      const sim = vecScored.find((x) => x.variant.id === v.id)?.sim ?? 0;
      if (!kRank && sim < 0.25) continue;

      const rrfScore = (kRank ? 1 / (RRF_K + kRank) : 0) + (vRank ? 1 / (RRF_K + vRank) : 0);
      const product = store.products.find((p) => p.id === v.productId)!;
      const brand = store.brands.find((b) => b.id === v.brandId);

      for (const inv of store.inventory.filter((i) => i.variantId === v.id)) {
        const shop = store.shops.find((s) => s.id === inv.shopId);
        if (!shop || !shop.isActive) continue;
        if (query.shopId && shop.id !== query.shopId) continue;
        if (query.maxDistanceKm !== undefined && shop.distanceKm > query.maxDistanceKm) continue;
        if (deliveryOnly && !shop.deliveryAvailable) continue;

        const priceRec = store.prices.find((p) => p.shopId === shop.id && p.variantId === v.id);
        const reasons: string[] = [];
        if (brandLock) reasons.push(`brand:${brandLock}`);
        if (sizeLock !== undefined) reasons.push(`size:${sizeLock}${unitLock ?? ''}`);
        if (kRank) reasons.push(`fts_rank:${kRank}`);
        if (vRank) reasons.push(`vec_rank:${vRank}`);

        matches.push({
          variantId: v.id, productId: product.id, canonicalName: product.canonicalName,
          brandName: brand?.name ?? 'Generic', variantName: v.variantName,
          packageSize: v.packageSize, unit: v.unit, shopId: shop.id, shopName: shop.name,
          distanceKm: shop.distanceKm, deliveryAvailable: shop.deliveryAvailable,
          freeDeliveryMinOrder: shop.freeDeliveryMinOrder, estimatedDeliveryMins: shop.estimatedDeliveryMins,
          openingHours: shop.openingHours, price: priceRec?.price ?? null, inStock: inv.inStock,
          stockQuantity: inv.stockQuantity, verificationStatus: inv.verificationStatus,
          lastUpdatedAt: inv.updatedAt, rrfScore: Number(rrfScore.toFixed(6)), matchReasons: reasons,
        });
      }
    }

    matches.sort((a, b) => Math.abs(b.rrfScore - a.rrfScore) > 1e-6 ? b.rrfScore - a.rrfScore : a.distanceKm - b.distanceKm);
    return matches.slice(0, limit);
  }
}

import type { CommerceStore } from '../../db/store.ts';
import type { AvailabilityResult, CommerceRetrievalService, KnowledgeQuery, PriceResult, ProductMatch, ProductSearchQuery, RetrievedKnowledge } from './commerce-retrieval.interface.ts';
import { HybridSearchService } from './hybrid-search.service.ts';
import { KnowledgeRagService } from './knowledge-rag.service.ts';

const STALE_THRESHOLD_MS = 48 * 60 * 60 * 1000;

export class CommerceRetrievalServiceImpl implements CommerceRetrievalService {
  private readonly store: CommerceStore;
  private readonly productSearch: HybridSearchService;
  private readonly knowledgeRag: KnowledgeRagService;

  constructor(store: CommerceStore, productSearch = new HybridSearchService(), knowledgeRag = new KnowledgeRagService()) {
    this.store = store;
    this.productSearch = productSearch;
    this.knowledgeRag = knowledgeRag;
  }

  async searchProducts(query: ProductSearchQuery): Promise<ProductMatch[]> {
    return this.productSearch.searchProducts(this.store, query);
  }
  async searchKnowledge(query: KnowledgeQuery): Promise<RetrievedKnowledge[]> {
    return this.knowledgeRag.searchKnowledge(this.store, query);
  }
  async searchShopPolicies(shopId: string, query: string): Promise<RetrievedKnowledge[]> {
    return this.knowledgeRag.searchKnowledge(this.store, { rawQuery: query, shopId, limit: 5 });
  }
  async getCurrentAvailability(shopId: string, productIds: string[]): Promise<AvailabilityResult[]> {
    const now = Date.now();
    const results: AvailabilityResult[] = [];
    for (const inv of this.store.inventory) {
      if (inv.shopId !== shopId) continue;
      const variant = this.store.variants.find((v) => v.id === inv.variantId);
      if (!variant || (productIds.length > 0 && !productIds.includes(variant.productId))) continue;
      const isStale = inv.verificationStatus === 'unverified' || inv.verificationStatus === 'stale' || now - new Date(inv.updatedAt).getTime() > STALE_THRESHOLD_MS;
      results.push({ shopId, productId: variant.productId, variantId: variant.id, inStock: inv.inStock, stockQuantity: inv.stockQuantity, verificationStatus: inv.verificationStatus, verificationMethod: inv.verificationMethod, lastVerifiedAt: inv.lastVerifiedAt, isStale });
    }
    return results;
  }
  async getCurrentPrices(shopId: string, productIds: string[]): Promise<PriceResult[]> {
    const results: PriceResult[] = [];
    for (const prc of this.store.prices) {
      if (prc.shopId !== shopId) continue;
      const variant = this.store.variants.find((v) => v.id === prc.variantId);
      if (!variant || (productIds.length > 0 && !productIds.includes(variant.productId))) continue;
      results.push({ shopId, productId: variant.productId, variantId: variant.id, price: prc.price, mrp: prc.mrp, currency: prc.currency, verificationStatus: prc.verificationStatus, updatedAt: prc.updatedAt });
    }
    return results;
  }
}

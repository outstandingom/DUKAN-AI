import type { CommerceStore } from '../../db/store.ts';
import type { Shop, VerificationStatus } from '../../types/domain.ts';
import type { ProductMatch, RetrievedKnowledge } from './commerce-retrieval.interface.ts';
import { CommerceRetrievalServiceImpl } from './commerce-retrieval.service.ts';
import { GeminiService } from './gemini.service.ts';
import { haversineDistanceKm, type GeoPoint } from './geo.ts';
import { GroqService } from './groq.service.ts';
import { QueryUnderstandingService, type StructuredQuery } from './query-understanding.service.ts';

export interface RagResponse {
  structuredQuery: StructuredQuery;
  retrievedContent: string;
  sourceDocumentIds: string[];
  shopIds: string[];
  relevanceScores: number[];
  verificationStatus: VerificationStatus | 'mixed';
  lastUpdatedTimestamp: string;
  products: ProductMatch[];
  knowledge: RetrievedKnowledge[];
  nearbyShops: Shop[];
  answer: string;
  needsClarification: boolean;
  needsCallVerification: boolean;
  grounded: boolean;
}

export class RagPipelineService {
  private readonly queryUnderstanding = new QueryUnderstandingService();
  private readonly groq = new GroqService();
  private readonly gemini = new GeminiService();

  async run(
    store: CommerceStore,
    rawInput: string,
    shopId?: string,
    userLocation?: GeoPoint
  ): Promise<RagResponse> {
    const retrieval = new CommerceRetrievalServiceImpl(store);
    const structured = this.queryUnderstanding.extract(rawInput);

    // Enrich natural-language queries via Groq (primary fast LLM) or Gemini fallback
    if (!structured.canonicalProductHint && !structured.brand) {
      const llmParsed = this.groq.isConfigured()
        ? await this.groq.extractStructuredQuery(rawInput)
        : this.gemini.isConfigured()
          ? await this.gemini.extractStructuredQuery(rawInput)
          : null;
      if (llmParsed) {
        if (llmParsed.brand) structured.brand = llmParsed.brand;
        if (llmParsed.packageSize) structured.packageSize = llmParsed.packageSize;
        if (llmParsed.unit) structured.unit = llmParsed.unit;
        if (llmParsed.canonicalProductHint) structured.canonicalProductHint = llmParsed.canonicalProductHint;
        if (llmParsed.intent) structured.intent = llmParsed.intent;
      }
    }

    let products: ProductMatch[] = [];
    let knowledge: RetrievedKnowledge[] = [];
    let nearbyShops: Shop[] = [];

    if (structured.intent === 'shop_list') {
      nearbyShops = [...store.shops]
        .filter((s) => s.isActive)
        .map((s) => ({
          ...s,
          distanceKm: userLocation ? haversineDistanceKm(userLocation, { lat: s.lat, lng: s.lng }) : s.distanceKm,
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (structured.intent === 'knowledge_search') {
      knowledge = await retrieval.searchKnowledge({ rawQuery: rawInput, shopId, limit: 5 });
    } else if (structured.intent === 'hybrid_product_and_policy') {
      [products, knowledge] = await Promise.all([
        retrieval.searchProducts({ rawQuery: rawInput, shopId, userLat: userLocation?.lat, userLng: userLocation?.lng, limit: 8 }),
        retrieval.searchKnowledge({ rawQuery: rawInput, shopId, limit: 4 }),
      ]);
    } else {
      products = await retrieval.searchProducts({ rawQuery: rawInput, shopId, userLat: userLocation?.lat, userLng: userLocation?.lng, limit: 8 });
    }

    const sourceDocumentIds = knowledge.map((k) => k.documentId);
    const shopIds = Array.from(new Set([...products.map((p) => p.shopId), ...knowledge.map((k) => k.shopId).filter((id): id is string => Boolean(id))]));
    const relevanceScores = [...products.map((p) => p.rrfScore), ...knowledge.map((k) => k.relevanceScore)];
    const statuses = new Set<VerificationStatus>([...products.map((p) => p.verificationStatus), ...knowledge.map((k) => k.verificationStatus)]);
    const verificationStatus: RagResponse['verificationStatus'] = statuses.size === 1 ? Array.from(statuses)[0] : statuses.size > 1 ? 'mixed' : 'unverified';
    const timestamps = [...products.map((p) => p.lastUpdatedAt), ...knowledge.map((k) => k.lastUpdatedAt)].sort();
    const lastUpdatedTimestamp = timestamps[timestamps.length - 1] ?? new Date().toISOString();

    const contextBlocks: string[] = [
      ...products.slice(0, 5).map((p) => `[PRODUCT] ${p.variantName} (${p.packageSize}${p.unit}) at ${p.shopName} — ₹${p.price ?? 'N/A'}, stock=${p.inStock ? 'in_stock' : 'out_of_stock'}, status=${p.verificationStatus}`),
      ...knowledge.slice(0, 4).map((k) => `[DOC:${k.documentId}] ${k.title}: ${k.content} (status=${k.verificationStatus})`),
    ];

    if (products.length === 0 && knowledge.length === 0 && nearbyShops.length === 0) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'unverified', lastUpdatedTimestamp, products: [], knowledge: [], nearbyShops: [],
        answer: 'I could not find a verified matching product or shop policy for your request. Could you clarify the brand, pack size, or shop name?',
        needsClarification: true, needsCallVerification: false, grounded: true,
      };
    }

    const answerParts: string[] = [];
    if (nearbyShops.length > 0 && products.length === 0) {
      const topShop = nearbyShops[0];
      answerParts.push(
        `Found ${nearbyShops.length} nearby shops. Closest is ${topShop.name} (${topShop.distanceKm} km, ${topShop.locality}).`
      );
    }
    if (products.length > 0) {
      const top = products[0];
      const qtyNote =
        top.requestedQuantity && top.requestedQuantity > 1
          ? `${top.requestedQuantity} × ${top.packageSize}${top.unit} = ₹${top.estimatedTotal ?? top.price}`
          : `${top.packageSize}${top.unit} for ₹${top.price ?? 'N/A'}`;
      answerParts.push(
        `Best vendor: ${top.shopName} (${top.distanceKm} km) has ${top.variantName} — ${qtyNote} (${top.verificationStatus}).`
      );
    }
    if (knowledge.length > 0) answerParts.push(`${knowledge[0].title}: ${knowledge[0].content}`);

    const fallbackAnswer = answerParts.join(' ');
    const finalAnswer = this.groq.isConfigured()
      ? await this.groq.synthesizeGroundedAnswer(rawInput, contextBlocks.join('\n'), fallbackAnswer)
      : this.gemini.isConfigured()
        ? await this.gemini.synthesizeGroundedAnswer(rawInput, contextBlocks.join('\n'), fallbackAnswer)
        : fallbackAnswer;

    return {
      structuredQuery: structured, retrievedContent: contextBlocks.join('\n'), sourceDocumentIds, shopIds, relevanceScores,
      verificationStatus, lastUpdatedTimestamp, products, knowledge, nearbyShops, answer: finalAnswer,
      needsClarification: false, needsCallVerification: false, grounded: true,
    };
  }
}

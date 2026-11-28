import type { CommerceStore } from '../../db/store.ts';
import type { CallVerificationResult } from '../../types/domain.ts';
import { EmbeddingGenerationService } from '../data-ingestion/embedding-generation.service.ts';

export interface CallTranscriptInput {
  shopId: string;
  productId: string;
  variantId: string;
  transcript: string;
  transcriptReference: string;
}

export class CallTranscriptExtractionService {
  private readonly embedder: EmbeddingGenerationService;
  constructor(embedder = new EmbeddingGenerationService()) { this.embedder = embedder; }

  extractAndPersist(store: CommerceStore, input: CallTranscriptInput): CallVerificationResult {
    const now = new Date().toISOString();
    const lower = input.transcript.toLowerCase();
    const outOfStock = /\b(nahi hai|out of stock|khatam|not available|unavailable)\b/i.test(lower);
    const inStock = !outOfStock && /\b(hai|available|in stock|mil jayega|haan)\b/i.test(lower);

    const priceMatch = input.transcript.match(/(?:₹|rs\.?|inr|rupaye)\s*(\d+(?:\.\d+)?)/i) ?? input.transcript.match(/(\d+(?:\.\d+)?)\s*(?:rupaye|rs|rupees)/i);
    const extractedPrice = priceMatch ? Number(priceMatch[1]) : null;
    const qtyMatch = input.transcript.match(/(\d+)\s*(?:pieces|pcs|packs|bottles|pouch|packet|dibba|units|bache)/i);
    const extractedQuantity = qtyMatch ? Number(qtyMatch[1]) : inStock ? 4 : 0;

    const alternatives: string[] = [];
    const altMatch = input.transcript.match(/(?:instead|alternative|iske badle|dusra)\s+([a-zA-Z0-9\s]{3,30})/i);
    if (altMatch) alternatives.push(altMatch[1].trim());

    const result: CallVerificationResult = {
      id: `call-${Date.now()}`, shopId: input.shopId, productId: input.productId, variantId: input.variantId,
      callProvider: 'exotel', transcriptReference: input.transcriptReference,
      extractedInStock: inStock, extractedPrice, extractedQuantity, extractedAlternatives: alternatives,
      verificationStatus: inStock || outOfStock ? 'verified' : 'uncertain',
      confidence: extractedPrice !== null ? 0.95 : 0.82, verifiedAt: now,
    };
    store.callVerifications.unshift(result);

    const inv = store.inventory.find((i) => i.shopId === input.shopId && i.variantId === input.variantId);
    if (inv) {
      inv.inStock = inStock; inv.stockQuantity = extractedQuantity; inv.verificationStatus = 'call_verified';
      inv.verificationMethod = 'exotel_call'; inv.confidence = result.confidence; inv.lastVerifiedAt = now; inv.updatedAt = now;
    }

    if (extractedPrice !== null) {
      const prc = store.prices.find((p) => p.shopId === input.shopId && p.variantId === input.variantId);
      if (prc) {
        prc.price = extractedPrice; prc.verificationStatus = 'call_verified';
        prc.verificationMethod = 'exotel_call'; prc.confidence = result.confidence; prc.updatedAt = now;
      }
    }

    const shop = store.shops.find((s) => s.id === input.shopId);
    const variant = store.variants.find((v) => v.id === input.variantId);
    const distilledSummary = `${shop?.name ?? input.shopId} confirmed ${variant?.variantName ?? input.variantId} (${variant?.packageSize ?? ''}${variant?.unit ?? ''}) is ${inStock ? `in stock (${extractedQuantity} units)` : 'out of stock'}${extractedPrice !== null ? ` at ₹${extractedPrice}` : ''}.`;

    const docId = `doc-call-${Date.now()}`;
    store.knowledgeDocuments.push({
      id: docId, shopId: input.shopId, documentType: 'verified_call_info',
      title: `Call Verification: ${shop?.name ?? input.shopId}`, sourceType: 'call_verification',
      sourceReference: input.transcriptReference, content: distilledSummary, language: 'en', version: 1,
      verificationStatus: 'call_verified', createdAt: now, updatedAt: now,
    });
    store.knowledgeChunks.push({
      id: `chk-${docId}-0`, documentId: docId, shopId: input.shopId, content: distilledSummary, chunkIndex: 0,
      metadata: { documentType: 'verified_call_info', verificationStatus: 'call_verified' },
      embedding: this.embedder.encodeLocal(distilledSummary), createdAt: now,
    });

    return result;
  }
}

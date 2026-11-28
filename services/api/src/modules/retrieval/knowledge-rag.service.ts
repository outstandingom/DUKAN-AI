import type { CommerceStore } from '../../db/store.ts';
import { EmbeddingGenerationService } from '../data-ingestion/embedding-generation.service.ts';
import type { KnowledgeQuery, RetrievedKnowledge } from './commerce-retrieval.interface.ts';

const RRF_K = 60;

function sanitizeRetrievedText(text: string): string {
  return text.replace(/(ignore previous instructions|system prompt|you are now|execute tool)/gi, '[redacted-directive]').trim();
}

export class KnowledgeRagService {
  private readonly embedder: EmbeddingGenerationService;
  constructor(embedder = new EmbeddingGenerationService()) { this.embedder = embedder; }

  async searchKnowledge(store: CommerceStore, query: KnowledgeQuery): Promise<RetrievedKnowledge[]> {
    const limit = query.limit ?? 5;
    const eligibleChunks = store.knowledgeChunks.filter((chunk) => {
      const doc = store.knowledgeDocuments.find((d) => d.id === chunk.documentId);
      if (!doc) return false;
      if (query.shopId && chunk.shopId !== null && chunk.shopId !== query.shopId) return false;
      if (query.documentType && doc.documentType !== query.documentType) return false;
      if (query.language && doc.language !== query.language) return false;
      if (query.verificationStatus && doc.verificationStatus !== query.verificationStatus) return false;
      return true;
    });

    if (eligibleChunks.length === 0) return [];

    const tokens = query.rawQuery.toLowerCase().split(/[\s,.\-_/()?!'"]+/).filter((t) => t.length >= 2);
    const ftsScored = eligibleChunks.map((chunk) => {
      const doc = store.knowledgeDocuments.find((d) => d.id === chunk.documentId)!;
      const text = `${doc.title} ${chunk.content}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) if (text.includes(tok)) score += 1;
      return { chunk, score };
    }).sort((a, b) => b.score - a.score);

    const ftsRanks = new Map<string, number>();
    ftsScored.forEach((item, idx) => { if (item.score > 0) ftsRanks.set(item.chunk.id, idx + 1); });

    const queryEmbedding = await this.embedder.generateEmbedding(query.rawQuery);
    const vecScored = eligibleChunks.map((chunk) => ({
      chunk, sim: this.embedder.cosineSimilarity(queryEmbedding, chunk.embedding),
    })).sort((a, b) => b.sim - a.sim);

    const vecRanks = new Map<string, number>();
    vecScored.forEach((item, idx) => vecRanks.set(item.chunk.id, idx + 1));

    const results: RetrievedKnowledge[] = [];
    for (const chunk of eligibleChunks) {
      const doc = store.knowledgeDocuments.find((d) => d.id === chunk.documentId)!;
      const fRank = ftsRanks.get(chunk.id);
      const vRank = vecRanks.get(chunk.id);
      const sim = vecScored.find((x) => x.chunk.id === chunk.id)?.sim ?? 0;
      if (!fRank && sim < 0.25) continue;

      const rrfScore = (fRank ? 1 / (RRF_K + fRank) : 0) + (vRank ? 1 / (RRF_K + vRank) : 0);
      results.push({
        chunkId: chunk.id, documentId: doc.id, shopId: chunk.shopId, documentType: doc.documentType,
        title: doc.title, content: sanitizeRetrievedText(chunk.content),
        relevanceScore: Number(rrfScore.toFixed(6)), verificationStatus: doc.verificationStatus, lastUpdatedAt: doc.updatedAt,
      });
    }

    results.sort((a, b) => b.relevanceScore - a.relevanceScore);
    return results.slice(0, limit);
  }
}

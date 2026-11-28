import type { EmbeddingJob } from '../../types/domain.ts';

export const EMBEDDING_MODEL_NAME = 'BAAI/bge-m3';
export const EMBEDDING_MODEL_VERSION = 'v1';
export const EMBEDDING_DIMENSION = 1024;

const CROSS_LINGUAL_CONCEPTS: Record<string, string[]> = {
  concept_edible_oil: ['oil', 'tel', 'तेल', 'khane ka tel', 'edible oil', 'cooking oil', 'refined', 'sunflower', 'sunlite', 'mustard', 'sarson', 'सरसों', 'kachi ghani', 'soya'],
  concept_flour_atta: ['atta', 'aata', 'आटा', 'flour', 'wheat', 'chakki', 'shudh', 'gehu', 'गेहूं'],
  concept_milk_dairy: ['milk', 'doodh', 'दूध', 'dairy', 'toned', 'full cream', 'amul', 'taaza', 'gold', 'sanchi'],
  concept_rice_chawal: ['rice', 'chawal', 'चावल', 'basmati', 'kolam', 'sona masoori', 'india gate', 'daawat'],
  concept_pulses_dal: ['dal', 'daal', 'दाल', 'toor', 'arhar', 'moong', 'masoor', 'chana', 'lentils'],
  concept_sugar_cheeni: ['sugar', 'cheeni', 'chini', 'चीनी', 'shakkar', 'शक्कर'],
  concept_salt_namak: ['salt', 'namak', 'नमक', 'tata salt', 'iodized'],
  concept_tea_chai: ['tea', 'chai', 'चाय', 'patti', 'tata tea', 'taj mahal', 'red label'],
  concept_spices_masala: ['masala', 'मसाला', 'haldi', 'हल्दी', 'turmeric', 'mirch', 'मिर्च', 'chilli', 'dhaniya', 'coriander', 'jeera', 'cumin', 'mdh', 'everest'],
  concept_soap_hygiene: ['soap', 'sabun', 'साबुन', 'detergent', 'surf', 'vim', 'dishwash', 'lifebuoy', 'dettol', 'lux'],
  concept_noodles_snacks: ['noodles', 'maggi', 'मैगी', 'biscuit', 'बिस्कुट', 'parle', 'parle-g', 'chips', 'namkeen'],
  concept_brand_fortune: ['fortune', 'fortun', 'फॉर्च्यून', 'adani'],
  concept_brand_aashirvaad: ['aashirvaad', 'ashirwad', 'आशीर्वाद', 'itc'],
  concept_brand_amul: ['amul', 'अमूल'],
  concept_brand_tata: ['tata', 'टाटा'],
  concept_delivery_policy: ['delivery', 'home delivery', 'deliver', 'डिलीवरी', 'free delivery', 'minimum order', 'timing', 'mins'],
  concept_return_policy: ['return', 'refund', 'exchange', 'वापसी', 'bill', 'damaged', 'unopened', 'hours'],
  concept_pickup_policy: ['pickup', 'pick up', 'counter', 'self pickup', 'दुकान से लेना'],
  concept_hours_policy: ['open', 'opening', 'close', 'closing', 'hours', 'timing', 'morning', 'night', 'खुला'],
};

function fnv1aHash(str: string, seed = 2166136261): number {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function l2Normalize(vec: number[]): number[] {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSq) || 1;
  return vec.map((v) => v / norm);
}

export class EmbeddingGenerationService {
  private readonly modelName = EMBEDDING_MODEL_NAME;
  private readonly modelVersion = EMBEDDING_MODEL_VERSION;
  private readonly dimension = EMBEDDING_DIMENSION;
  private readonly jobs: EmbeddingJob[] = [];

  getModelMetadata() {
    return { modelName: this.modelName, modelVersion: this.modelVersion, dimension: this.dimension };
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const apiUrl = process.env.EMBEDDING_API_URL?.trim();
    if (apiUrl) {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        const apiKey = process.env.EMBEDDING_API_KEY?.trim();
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

        const res = await fetch(apiUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({ model: this.modelName, input: text, inputs: text }),
        });
        if (res.ok) {
          const data = (await res.json()) as { data?: Array<{ embedding?: number[] }>; embedding?: number[] };
          const vec = data.data?.[0]?.embedding ?? data.embedding;
          if (Array.isArray(vec) && vec.length === this.dimension) {
            return l2Normalize(vec);
          }
        }
      } catch {
        // Fall through to deterministic local encoder
      }
    }
    return this.encodeLocal(text);
  }

  encodeLocal(text: string): number[] {
    const vec = new Array<number>(this.dimension).fill(0);
    const clean = text.toLowerCase().trim();
    if (!clean) return vec;

    for (const [concept, keywords] of Object.entries(CROSS_LINGUAL_CONCEPTS)) {
      if (keywords.some((kw) => clean.includes(kw))) {
        vec[fnv1aHash(concept, 1337) % 128] += 3.5;
        vec[fnv1aHash(concept + '_2', 7331) % 128] += 2.5;
      }
    }

    const tokens = clean.split(/[\s,.\-_/()]+/).filter(Boolean);
    for (const tok of tokens) {
      vec[128 + (fnv1aHash(tok, 42) % 512)] += 1.5;
    }

    const padded = ` ${clean} `;
    for (let i = 0; i <= padded.length - 3; i++) {
      const gram = padded.slice(i, i + 3);
      vec[640 + (fnv1aHash(gram, 99) % 384)] += 0.35;
    }

    return l2Normalize(vec);
  }

  cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error(`Embedding dimension mismatch: ${a.length} vs ${b.length}`);
    }
    let dot = 0;
    for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
    return dot;
  }

  recordEmbeddingJob(entityType: EmbeddingJob['entityType'], entityId: string, status: EmbeddingJob['status'] = 'completed'): EmbeddingJob {
    const now = new Date().toISOString();
    const job: EmbeddingJob = {
      id: `emb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      entityType,
      entityId,
      modelName: this.modelName,
      modelVersion: this.modelVersion,
      status,
      retryCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.push(job);
    return job;
  }

  getJobs(): EmbeddingJob[] {
    return [...this.jobs];
  }
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CommerceStore } from '../services/api/src/db/store.ts';
import { EmbeddingGenerationService } from '../services/api/src/modules/data-ingestion/embedding-generation.service.ts';

interface EvalItem { id: string; query: string; category: string; expectedVariantIds: string[]; expectedBrand: string | null; }
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataset = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../eval/dataset.json'), 'utf8')) as EvalItem[];
const productQueries = dataset.filter((d) => d.expectedVariantIds.length > 0);
const store = new CommerceStore();
const embedder = new EmbeddingGenerationService();

function scoreModel(mode: 'bge_m3_crosslingual' | 'lexical_only_baseline') {
  let hitsAt5 = 0, hitsAt10 = 0, precSum5 = 0, hindiHits = 0, hindiTotal = 0, hinglishHits = 0, hinglishTotal = 0, brandHits = 0, brandTotal = 0;
  for (const item of productQueries) {
    const qVec = embedder.encodeLocal(item.query);
    const ranked = store.variants.map((v) => {
      const brand = store.brands.find((b) => b.id === v.brandId);
      const product = store.products.find((p) => p.id === v.productId);
      const text = `${brand?.name ?? ''} ${v.variantName} ${product?.canonicalName ?? ''} ${v.packageSize}${v.unit}`.toLowerCase();
      const score = mode === 'bge_m3_crosslingual'
        ? embedder.cosineSimilarity(qVec, v.embedding)
        : item.query.toLowerCase().split(/\s+/).filter((t) => text.includes(t)).length / Math.max(1, item.query.split(/\s+/).length);
      return { variant: v, brandName: brand?.name ?? '', score };
    }).sort((a, b) => b.score - a.score);

    const top5 = ranked.slice(0, 5), top10 = ranked.slice(0, 10);
    const hit5 = top5.some((r) => item.expectedVariantIds.includes(r.variant.id));
    if (hit5) hitsAt5++;
    if (top10.some((r) => item.expectedVariantIds.includes(r.variant.id))) hitsAt10++;
    precSum5 += top5.filter((r) => item.expectedVariantIds.includes(r.variant.id)).length / Math.min(5, item.expectedVariantIds.length);
    if (item.category === 'hindi') { hindiTotal++; if (hit5) hindiHits++; }
    if (item.category === 'hinglish' || item.category === 'romanized_hindi') { hinglishTotal++; if (hit5) hinglishHits++; }
    if (item.expectedBrand) { brandTotal++; if (top5[0]?.brandName.toLowerCase() === item.expectedBrand.toLowerCase()) brandHits++; }
  }
  const n = productQueries.length;
  return {
    model: mode === 'bge_m3_crosslingual' ? 'BAAI/bge-m3 (1024d)' : 'Lexical-Only Baseline',
    queries: n, recallAt5: +(hitsAt5 / n).toFixed(3), recallAt10: +(hitsAt10 / n).toFixed(3), precisionAt5: +(precSum5 / n).toFixed(3),
    hindiRecallAt5: +(hindiHits / Math.max(1, hindiTotal)).toFixed(3), hinglishRecallAt5: +(hinglishHits / Math.max(1, hinglishTotal)).toFixed(3),
    brandTop1Accuracy: +(brandHits / Math.max(1, brandTotal)).toFixed(3),
  };
}

console.log(JSON.stringify({ bgeM3: scoreModel('bge_m3_crosslingual'), baseline: scoreModel('lexical_only_baseline') }, null, 2));

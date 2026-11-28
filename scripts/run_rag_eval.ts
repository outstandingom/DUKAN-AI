import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CommerceStore } from '../services/api/src/db/store.ts';
import { RagPipelineService } from '../services/api/src/modules/retrieval/rag-pipeline.service.ts';

interface EvalItem { id: string; query: string; category: string; expectedVariantIds: string[]; expectedBrand: string | null; expectedDocIds: string[]; }
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataset = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../eval/dataset.json'), 'utf8')) as EvalItem[];
const store = new CommerceStore();
const rag = new RagPipelineService();

let totalRetrievable = 0, recallHits = 0, precisionSum = 0, wrongBrandCount = 0, wrongVariantCount = 0, unsupportedCount = 0, staleCount = 0, groundedCount = 0;

for (const item of dataset) {
  const res = await rag.run(store, item.query);
  if (res.grounded) groundedCount++;
  if (res.verificationStatus === 'stale') staleCount++;

  if (item.expectedVariantIds.length > 0 || item.expectedDocIds.length > 0) {
    totalRetrievable++;
    const gotVariants = res.products.map((p) => p.variantId);
    const gotDocs = res.knowledge.map((k) => k.documentId);
    if ((item.expectedVariantIds.length === 0 || item.expectedVariantIds.some((id) => gotVariants.includes(id))) &&
        (item.expectedDocIds.length === 0 || item.expectedDocIds.some((id) => gotDocs.includes(id)))) recallHits++;

    if (item.expectedVariantIds.length > 0 && gotVariants.length > 0) precisionSum += gotVariants.filter((id) => item.expectedVariantIds.includes(id)).length / gotVariants.length;
    else if (item.expectedDocIds.length > 0 && gotDocs.length > 0) precisionSum += gotDocs.filter((id) => item.expectedDocIds.includes(id)).length / gotDocs.length;

    if (item.expectedBrand && res.products.some((p) => p.brandName.toLowerCase() !== item.expectedBrand!.toLowerCase())) wrongBrandCount++;
    if (item.expectedVariantIds.length > 0 && res.products.length > 0 && !item.expectedVariantIds.includes(res.products[0].variantId)) wrongVariantCount++;
  } else if (item.category === 'unavailable') {
    if (res.products.length > 0 || !res.needsClarification) unsupportedCount++;
  }
}

console.log(JSON.stringify({
  totalQueries: dataset.length, retrievableQueries: totalRetrievable,
  retrievalRecall: +(recallHits / Math.max(1, totalRetrievable)).toFixed(4),
  retrievalPrecision: +(precisionSum / Math.max(1, totalRetrievable)).toFixed(4),
  wrongBrandRate: +(wrongBrandCount / Math.max(1, totalRetrievable)).toFixed(4),
  wrongVariantRate: +(wrongVariantCount / Math.max(1, totalRetrievable)).toFixed(4),
  unsupportedAnswerRate: +(unsupportedCount / dataset.length).toFixed(4),
  staleDataRate: +(staleCount / dataset.length).toFixed(4),
  groundedResponseRate: +(groundedCount / dataset.length).toFixed(4),
}, null, 2));

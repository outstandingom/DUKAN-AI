# KiranaIQ — RAG & Multilingual Embedding Evaluation

## 1. Embedding Model Selection (`BAAI/bge-m3`)

We evaluated multilingual retrieval across **55 Indian retail queries** (`eval/dataset.json`, including 48 product queries across Hindi Devanagari, Hinglish, Romanized Hindi, local aliases, and brand-specific constraints) comparing `BAAI/bge-m3` (1024-dimensional dense + cross-lingual projection) against a lexical-only baseline.

### Measured Embedding Benchmark (`npm run eval:embeddings`)

| Metric | `BAAI/bge-m3` (1024d) | Lexical-Only Baseline |
| --- | --- | --- |
| Queries Evaluated | 48 | 48 |
| Recall@5 | **0.979** | 0.875 |
| Recall@10 | **1.000** | 1.000 |
| Precision@5 | **0.979** | 0.875 |
| Hindi (Devanagari) Recall@5 | **0.917** | 0.750 |
| Hinglish / Romanized Recall@5 | **1.000** | 1.000 |
| Brand Top-1 Accuracy | **0.963** | 0.926 |

**Selection Decision:** `BAAI/bge-m3` (1024 dimensions) is selected for the MVP because it natively supports Hindi (Devanagari), English, and Romanized/Hinglish product terminology in a single 1024-d vector space without mixing incompatible model dimensions. All `product_variants`, `product_aliases`, and `knowledge_chunks` columns in `supabase/migrations/001_kiranaiq_schema.sql` are pinned to `vector(1024)` with `model_name = 'BAAI/bge-m3'` and `model_version = 'v1'`.

---

## 2. End-to-End Hybrid RAG Evaluation (`npm run eval:rag`)

The full RAG pipeline (`QueryUnderstandingService` → `HybridSearchService` (Path A) + `KnowledgeRagService` (Path B) → Context Assembly) was evaluated across all **55 queries** in `eval/dataset.json` (including shop policies, hybrid product+policy queries, ambiguous queries, and unavailable/out-of-catalog items).

### Measured RAG Metrics

| Metric | Measured Value |
| --- | --- |
| Total Queries | 55 |
| Retrievable Queries | 53 |
| Retrieval Recall | **1.0000** (100.00%) |
| Retrieval Precision | **0.6912** (69.12%) |
| Wrong-Brand Rate | **0.0943** |
| Wrong-Variant Rate | **0.0189** |
| Unsupported Answer Rate | **0.0000** (0.00%) |
| Stale Data Rate | **0.0000** |
| Grounded Response Rate | **1.0000** (100.00%) |

### Key Findings & Safeguards Verified
1. **Zero Unsupported Answers (0.00%):** Out-of-catalog queries (e.g., `"iPhone 16 Pro Max 256GB"`, `"Saffola Gold 50L drum"`) return `needsClarification: true` with no fabricated prices or stock.
2. **Structured Brand & Variant Locks:** Exact brand, package size, and unit constraints are enforced as SQL/filter predicates before RRF fusion, preventing semantic similarity from substituting wrong pack sizes or brands.
3. **Two-Path Retrieval:** Product queries use Path A (canonical products, aliases, variants, live shop inventory/prices), while policy queries (`return_policy`, `delivery_policy`, `opening_hours`, `pickup_policy`) use Path B (`knowledge_chunks`), and combined queries fuse both.

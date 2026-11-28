-- ============================================================================
-- KiranaIQ: Mandatory Data Intelligence, RAG & Vector Database Schema
-- Primary DB: Supabase PostgreSQL + pgvector + PostgreSQL Full-Text Search
-- Selected Embedding Model: BAAI/bge-m3 (1024 dimensions, multilingual: Hindi,
-- English, Hinglish, Romanized Hindi)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE IF NOT EXISTS data_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL CHECK (source_type IN (
    'csv', 'excel', 'pdf', 'manual', 'call_verification', 'api', 'pos_sync'
  )),
  source_name TEXT NOT NULL,
  owner_id UUID NOT NULL,
  trust_level TEXT NOT NULL CHECK (trust_level IN ('high', 'medium', 'low', 'unverified')),
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  full_name TEXT NOT NULL,
  phone_number TEXT NOT NULL UNIQUE,
  preferred_language TEXT NOT NULL DEFAULT 'hi-IN',
  city TEXT NOT NULL DEFAULT 'Bhopal',
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS retailers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  business_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  phone_number TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id UUID NOT NULL REFERENCES retailers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  locality TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  phone_number TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  delivery_available BOOLEAN NOT NULL DEFAULT TRUE,
  pickup_available BOOLEAN NOT NULL DEFAULT TRUE,
  free_delivery_min_order NUMERIC(10, 2) DEFAULT 200.00,
  estimated_delivery_mins INTEGER NOT NULL DEFAULT 25,
  opening_hours JSONB NOT NULL DEFAULT '{"mon_sun": "08:00-22:00"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  normalized_name TEXT NOT NULL UNIQUE,
  aliases TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  normalized_name TEXT NOT NULL UNIQUE,
  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_method TEXT,
  source_id UUID REFERENCES data_sources(id) ON DELETE SET NULL,
  search_tsv TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('simple', coalesce(canonical_name, '') || ' ' || coalesce(description, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brands(id) ON DELETE SET NULL,
  variant_name TEXT NOT NULL,
  package_size NUMERIC(10, 3) NOT NULL CHECK (package_size > 0),
  unit TEXT NOT NULL CHECK (unit IN ('ml', 'l', 'g', 'kg', 'pcs', 'pack')),
  barcode TEXT UNIQUE,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  embedding vector(1024),
  embedding_model TEXT NOT NULL DEFAULT 'BAAI/bge-m3',
  embedding_version TEXT NOT NULL DEFAULT 'v1',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, brand_id, variant_name, package_size, unit)
);

CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_phone TEXT,
  city TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  mrp NUMERIC(10, 2) CHECK (mrp >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  source_id UUID REFERENCES data_sources(id) ON DELETE SET NULL,
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified', 'call_verified', 'stale', 'unverified')),
  verification_method TEXT,
  confidence NUMERIC(4, 3) NOT NULL DEFAULT 1.000 CHECK (confidence >= 0 AND confidence <= 1),
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, variant_id)
);

CREATE TABLE IF NOT EXISTS shop_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  in_stock BOOLEAN NOT NULL DEFAULT FALSE,
  stock_quantity INTEGER CHECK (stock_quantity >= 0),
  source_id UUID REFERENCES data_sources(id) ON DELETE SET NULL,
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified', 'call_verified', 'stale', 'unverified')),
  verification_method TEXT,
  confidence NUMERIC(4, 3) NOT NULL DEFAULT 0.500 CHECK (confidence >= 0 AND confidence <= 1),
  last_verified_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, variant_id)
);

CREATE TABLE IF NOT EXISTS call_verification_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  call_provider TEXT NOT NULL DEFAULT 'exotel',
  external_call_id TEXT,
  transcript_reference TEXT NOT NULL,
  extracted_in_stock BOOLEAN,
  extracted_price NUMERIC(10, 2),
  extracted_quantity INTEGER,
  extracted_alternatives JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('verified', 'uncertain', 'failed')),
  confidence NUMERIC(4, 3) NOT NULL DEFAULT 0.900,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  fulfillment_type TEXT NOT NULL DEFAULT 'delivery' CHECK (fulfillment_type IN ('delivery', 'pickup')),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  verification_source TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS product_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE,
  alias TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en', 'hi', 'hinglish', 'regional')),
  region TEXT NOT NULL DEFAULT 'IN',
  normalized_alias TEXT NOT NULL,
  source TEXT NOT NULL,
  confidence NUMERIC(4, 3) NOT NULL DEFAULT 0.900 CHECK (confidence >= 0 AND confidence <= 1),
  fts TSVECTOR GENERATED ALWAYS AS (to_tsvector('simple', coalesce(normalized_alias, '') || ' ' || coalesce(alias, ''))) STORED,
  embedding vector(1024),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, brand_id, normalized_alias, language)
);

CREATE TABLE IF NOT EXISTS knowledge_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN (
    'shop_profile', 'opening_hours', 'delivery_policy', 'pickup_policy',
    'return_policy', 'product_catalog', 'supplier_catalog', 'faq', 'verified_call_info'
  )),
  title TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_reference TEXT NOT NULL,
  content TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  version INTEGER NOT NULL DEFAULT 1,
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified', 'call_verified', 'stale', 'unverified')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  chunk_index INTEGER NOT NULL CHECK (chunk_index >= 0),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  fts TSVECTOR GENERATED ALWAYS AS (to_tsvector('simple', coalesce(content, ''))) STORED,
  embedding vector(1024) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (document_id, chunk_index)
);

CREATE TABLE IF NOT EXISTS ingestion_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL CHECK (source_type IN ('csv', 'excel', 'pdf', 'call_transcript')),
  source_reference TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'awaiting_review', 'completed', 'failed')),
  total_records INTEGER NOT NULL DEFAULT 0,
  processed_records INTEGER NOT NULL DEFAULT 0,
  failed_records INTEGER NOT NULL DEFAULT 0,
  error_details JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS embedding_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('product_variant', 'product_alias', 'knowledge_chunk')),
  entity_id UUID NOT NULL,
  model_name TEXT NOT NULL DEFAULT 'BAAI/bge-m3',
  model_version TEXT NOT NULL DEFAULT 'v1',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS human_review_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ingestion_job_id UUID REFERENCES ingestion_jobs(id) ON DELETE CASCADE,
  raw_name TEXT NOT NULL,
  suggested_product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  suggested_variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  confidence NUMERIC(4, 3) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_products_tsv ON products USING GIN (search_tsv);
CREATE INDEX IF NOT EXISTS idx_product_aliases_fts ON product_aliases USING GIN (fts);
CREATE INDEX IF NOT EXISTS idx_product_aliases_trgm ON product_aliases USING GIN (normalized_alias gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_product_aliases_vec ON product_aliases USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_product_variants_vec ON product_variants USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_fts ON knowledge_chunks USING GIN (fts);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_vec ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_shop ON knowledge_chunks (shop_id);
CREATE INDEX IF NOT EXISTS idx_shop_inventory_shop_variant ON shop_inventory (shop_id, variant_id);
CREATE INDEX IF NOT EXISTS idx_product_prices_shop_variant ON product_prices (shop_id, variant_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_shop ON orders (shop_id);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE retailers ENABLE ROW LEVEL SECURITY;
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_verification_results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS customer_self_isolation ON customers;
CREATE POLICY customer_self_isolation ON customers FOR ALL USING (auth.uid() = auth_user_id);

DROP POLICY IF EXISTS retailer_shop_isolation ON shops;
CREATE POLICY retailer_shop_isolation ON shops FOR ALL USING (retailer_id IN (SELECT id FROM retailers WHERE auth_user_id = auth.uid()));

DROP POLICY IF EXISTS shops_public_read ON shops;
CREATE POLICY shops_public_read ON shops FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS shop_inventory_public_read ON shop_inventory;
CREATE POLICY shop_inventory_public_read ON shop_inventory FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS shop_inventory_owner_write ON shop_inventory;
CREATE POLICY shop_inventory_owner_write ON shop_inventory FOR ALL USING (shop_id IN (SELECT s.id FROM shops s JOIN retailers r ON r.id = s.retailer_id WHERE r.auth_user_id = auth.uid()));

DROP POLICY IF EXISTS product_prices_public_read ON product_prices;
CREATE POLICY product_prices_public_read ON product_prices FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS product_prices_owner_write ON product_prices;
CREATE POLICY product_prices_owner_write ON product_prices FOR ALL USING (shop_id IN (SELECT s.id FROM shops s JOIN retailers r ON r.id = s.retailer_id WHERE r.auth_user_id = auth.uid()));

DROP POLICY IF EXISTS orders_isolation ON orders;
CREATE POLICY orders_isolation ON orders FOR ALL USING (
  customer_id IN (SELECT id FROM customers WHERE auth_user_id = auth.uid())
  OR shop_id IN (SELECT s.id FROM shops s JOIN retailers r ON r.id = s.retailer_id WHERE r.auth_user_id = auth.uid())
);

DROP POLICY IF EXISTS knowledge_docs_read ON knowledge_documents;
CREATE POLICY knowledge_docs_read ON knowledge_documents FOR SELECT USING (
  shop_id IS NULL OR verification_status IN ('verified', 'call_verified')
  OR shop_id IN (SELECT s.id FROM shops s JOIN retailers r ON r.id = s.retailer_id WHERE r.auth_user_id = auth.uid())
);

DROP POLICY IF EXISTS knowledge_chunks_read ON knowledge_chunks;
CREATE POLICY knowledge_chunks_read ON knowledge_chunks FOR SELECT USING (document_id IN (SELECT id FROM knowledge_documents));

DROP POLICY IF EXISTS call_verification_owner_only ON call_verification_results;
CREATE POLICY call_verification_owner_only ON call_verification_results FOR SELECT USING (
  shop_id IN (SELECT s.id FROM shops s JOIN retailers r ON r.id = s.retailer_id WHERE r.auth_user_id = auth.uid())
);

CREATE OR REPLACE FUNCTION hybrid_search_products(
  query_text TEXT,
  query_embedding vector(1024),
  filter_brand TEXT DEFAULT NULL,
  filter_size NUMERIC DEFAULT NULL,
  filter_unit TEXT DEFAULT NULL,
  filter_shop_id UUID DEFAULT NULL,
  match_count INTEGER DEFAULT 10,
  rrf_k INTEGER DEFAULT 60
)
RETURNS TABLE (
  variant_id UUID, product_id UUID, canonical_name TEXT, brand_name TEXT,
  variant_name TEXT, package_size NUMERIC, unit TEXT, shop_id UUID,
  shop_name TEXT, price NUMERIC, in_stock BOOLEAN, verification_status TEXT,
  rrf_score DOUBLE PRECISION
)
LANGUAGE sql STABLE AS $$
WITH fts_candidates AS (
  SELECT pv.id AS variant_id,
    ROW_NUMBER() OVER (ORDER BY ts_rank(p.search_tsv, websearch_to_tsquery('simple', query_text)) DESC) AS rank_ix
  FROM product_variants pv
  JOIN products p ON p.id = pv.product_id
  LEFT JOIN brands b ON b.id = pv.brand_id
  LEFT JOIN product_aliases pa ON pa.product_id = p.id
  WHERE (p.search_tsv @@ websearch_to_tsquery('simple', query_text) OR pa.fts @@ websearch_to_tsquery('simple', query_text) OR pa.normalized_alias % lower(query_text))
    AND (filter_brand IS NULL OR lower(b.name) = lower(filter_brand) OR lower(filter_brand) = ANY(b.aliases))
    AND (filter_size IS NULL OR pv.package_size = filter_size)
    AND (filter_unit IS NULL OR lower(pv.unit) = lower(filter_unit))
  LIMIT 40
),
vec_candidates AS (
  SELECT pv.id AS variant_id,
    ROW_NUMBER() OVER (ORDER BY pv.embedding <=> query_embedding) AS rank_ix
  FROM product_variants pv
  LEFT JOIN brands b ON b.id = pv.brand_id
  WHERE pv.embedding IS NOT NULL
    AND (filter_brand IS NULL OR lower(b.name) = lower(filter_brand) OR lower(filter_brand) = ANY(b.aliases))
    AND (filter_size IS NULL OR pv.package_size = filter_size)
    AND (filter_unit IS NULL OR lower(pv.unit) = lower(filter_unit))
  ORDER BY pv.embedding <=> query_embedding
  LIMIT 40
),
fused AS (
  SELECT COALESCE(f.variant_id, v.variant_id) AS variant_id,
    COALESCE(1.0 / (rrf_k + f.rank_ix), 0.0) + COALESCE(1.0 / (rrf_k + v.rank_ix), 0.0) AS score
  FROM fts_candidates f FULL OUTER JOIN vec_candidates v ON f.variant_id = v.variant_id
)
SELECT pv.id, p.id, p.canonical_name, COALESCE(b.name, 'Generic'), pv.variant_name,
  pv.package_size, pv.unit, s.id, s.name, pp.price, si.in_stock, si.verification_status, fused.score
FROM fused
JOIN product_variants pv ON pv.id = fused.variant_id
JOIN products p ON p.id = pv.product_id
LEFT JOIN brands b ON b.id = pv.brand_id
JOIN shop_inventory si ON si.variant_id = pv.id
JOIN shops s ON s.id = si.shop_id
LEFT JOIN product_prices pp ON pp.variant_id = pv.id AND pp.shop_id = s.id
WHERE s.is_active = TRUE AND (filter_shop_id IS NULL OR s.id = filter_shop_id)
ORDER BY fused.score DESC
LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION hybrid_search_knowledge(
  query_text TEXT,
  query_embedding vector(1024),
  filter_shop_id UUID DEFAULT NULL,
  filter_doc_type TEXT DEFAULT NULL,
  filter_language TEXT DEFAULT NULL,
  filter_verification_status TEXT DEFAULT NULL,
  match_count INTEGER DEFAULT 6,
  rrf_k INTEGER DEFAULT 60
)
RETURNS TABLE (
  chunk_id UUID, document_id UUID, shop_id UUID, document_type TEXT,
  title TEXT, content TEXT, verification_status TEXT, updated_at TIMESTAMPTZ,
  rrf_score DOUBLE PRECISION
)
LANGUAGE sql STABLE AS $$
WITH fts_chunks AS (
  SELECT kc.id AS chunk_id, ROW_NUMBER() OVER (ORDER BY ts_rank(kc.fts, websearch_to_tsquery('simple', query_text)) DESC) AS rank_ix
  FROM knowledge_chunks kc JOIN knowledge_documents kd ON kd.id = kc.document_id
  WHERE kc.fts @@ websearch_to_tsquery('simple', query_text)
    AND (filter_shop_id IS NULL OR kc.shop_id = filter_shop_id)
    AND (filter_doc_type IS NULL OR kd.document_type = filter_doc_type)
    AND (filter_language IS NULL OR kd.language = filter_language)
    AND (filter_verification_status IS NULL OR kd.verification_status = filter_verification_status)
  LIMIT 30
),
vec_chunks AS (
  SELECT kc.id AS chunk_id, ROW_NUMBER() OVER (ORDER BY kc.embedding <=> query_embedding) AS rank_ix
  FROM knowledge_chunks kc JOIN knowledge_documents kd ON kd.id = kc.document_id
  WHERE (filter_shop_id IS NULL OR kc.shop_id = filter_shop_id)
    AND (filter_doc_type IS NULL OR kd.document_type = filter_doc_type)
    AND (filter_language IS NULL OR kd.language = filter_language)
    AND (filter_verification_status IS NULL OR kd.verification_status = filter_verification_status)
  ORDER BY kc.embedding <=> query_embedding
  LIMIT 30
),
fused AS (
  SELECT COALESCE(f.chunk_id, v.chunk_id) AS chunk_id,
    COALESCE(1.0 / (rrf_k + f.rank_ix), 0.0) + COALESCE(1.0 / (rrf_k + v.rank_ix), 0.0) AS score
  FROM fts_chunks f FULL OUTER JOIN vec_chunks v ON f.chunk_id = v.chunk_id
)
SELECT kc.id, kd.id, kc.shop_id, kd.document_type, kd.title, kc.content, kd.verification_status, kd.updated_at, fused.score
FROM fused JOIN knowledge_chunks kc ON kc.id = fused.chunk_id JOIN knowledge_documents kd ON kd.id = kc.document_id
ORDER BY fused.score DESC
LIMIT match_count;
$$;

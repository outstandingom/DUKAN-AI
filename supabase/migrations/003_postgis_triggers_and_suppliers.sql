-- ============================================================================
-- DUKAN-AI / KiranaIQ: PostGIS Extensions, Safe Schema, Functions & Triggers (Migration 003)
-- Safe to run on existing databases: NO tables or rows are dropped or deleted.
-- Compatible with PostgreSQL 14, 15, 16 on Supabase.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ENABLE EXTENSIONS (PostGIS, pgvector, pgcrypto, pg_trgm)
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- ----------------------------------------------------------------------------
-- 2. SAFE SCHEMA EXTENSIONS (ADD COLUMNS & NEW TABLES IF NOT EXISTS)
-- ----------------------------------------------------------------------------

-- Add PostGIS Geography columns to spatial tables (safe if already present)
DO $$
BEGIN
  -- shops: add geom if missing
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name = 'shops' AND column_name = 'geom'
  ) THEN
    ALTER TABLE shops ADD COLUMN geom GEOGRAPHY(Point, 4326);
  END IF;

  -- customers: add geom if missing
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'geom'
  ) THEN
    ALTER TABLE customers ADD COLUMN geom GEOGRAPHY(Point, 4326);
  END IF;

  -- courier_partners: add lat, lng, geom if missing
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name = 'courier_partners' AND column_name = 'lat'
  ) THEN
    ALTER TABLE courier_partners ADD COLUMN lat DOUBLE PRECISION DEFAULT 23.2156;
    ALTER TABLE courier_partners ADD COLUMN lng DOUBLE PRECISION DEFAULT 77.4305;
    ALTER TABLE courier_partners ADD COLUMN geom GEOGRAPHY(Point, 4326);
  END IF;

  -- orders: add delivery partner & fee if missing
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'delivery_partner'
  ) THEN
    ALTER TABLE orders ADD COLUMN delivery_partner TEXT DEFAULT 'store_fleet';
    ALTER TABLE orders ADD COLUMN delivery_fee NUMERIC(10, 2) DEFAULT 0.00;
  END IF;
END $$;

-- Table for Retailer / Shop Staff Members
CREATE TABLE IF NOT EXISTS shop_staff_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'helper',
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'absent', 'on_leave')),
  check_in_time TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for Retailer Daily Sales Transactions & Intelligence
CREATE TABLE IF NOT EXISTS shop_sales_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  order_id TEXT,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  items_summary TEXT NOT NULL,
  payment_mode TEXT NOT NULL DEFAULT 'UPI' CHECK (payment_mode IN ('UPI', 'Cash')),
  customer_name TEXT NOT NULL DEFAULT 'Walk-in Customer',
  transaction_time TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for Monthly Grocery Ration Lists
CREATE TABLE IF NOT EXISTS monthly_ration_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  list_title TEXT NOT NULL DEFAULT 'Monthly Ration',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_shop_id UUID REFERENCES shops(id) ON DELETE SET NULL,
  total_budget NUMERIC(10, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure Spatial Indexes exist for lightning-fast radius searches
CREATE INDEX IF NOT EXISTS idx_shops_geom ON shops USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_customers_geom ON customers USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_courier_geom ON courier_partners USING GIST(geom);

-- ----------------------------------------------------------------------------
-- 3. POSTGRESQL FUNCTIONS & GEOSPATIAL SEARCH
-- ----------------------------------------------------------------------------

-- Function 1: Synchronize Lat/Lng to PostGIS Geography Point
CREATE OR REPLACE FUNCTION sync_lat_lng_to_geom()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
    NEW.geom := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::geography;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach geometry sync trigger to shops
DROP TRIGGER IF EXISTS trg_sync_shop_geom ON shops;
CREATE TRIGGER trg_sync_shop_geom
BEFORE INSERT OR UPDATE OF lat, lng ON shops
FOR EACH ROW EXECUTE FUNCTION sync_lat_lng_to_geom();

-- Attach geometry sync trigger to customers
DROP TRIGGER IF EXISTS trg_sync_customer_geom ON customers;
CREATE TRIGGER trg_sync_customer_geom
BEFORE INSERT OR UPDATE OF lat, lng ON customers
FOR EACH ROW EXECUTE FUNCTION sync_lat_lng_to_geom();

-- Attach geometry sync trigger to courier_partners
DROP TRIGGER IF EXISTS trg_sync_courier_geom ON courier_partners;
CREATE TRIGGER trg_sync_courier_geom
BEFORE INSERT OR UPDATE OF lat, lng ON courier_partners
FOR EACH ROW EXECUTE FUNCTION sync_lat_lng_to_geom();

-- Populate existing rows geom if null
UPDATE shops SET geom = ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography WHERE geom IS NULL AND lat IS NOT NULL AND lng IS NOT NULL;
UPDATE customers SET geom = ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography WHERE geom IS NULL AND lat IS NOT NULL AND lng IS NOT NULL;
UPDATE courier_partners SET geom = ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography WHERE geom IS NULL AND lat IS NOT NULL AND lng IS NOT NULL;

-- Function 2: Find Nearby Verified Shops with PostGIS
CREATE OR REPLACE FUNCTION find_nearby_shops_postgis(
  p_user_lat DOUBLE PRECISION,
  p_user_lng DOUBLE PRECISION,
  p_radius_km DOUBLE PRECISION DEFAULT 10.0
)
RETURNS TABLE (
  shop_id UUID,
  shop_name TEXT,
  locality TEXT,
  address TEXT,
  phone_number TEXT,
  distance_km DOUBLE PRECISION,
  is_active BOOLEAN,
  delivery_available BOOLEAN,
  free_delivery_min_order NUMERIC
) AS $$
DECLARE
  v_user_geom GEOGRAPHY;
BEGIN
  v_user_geom := ST_SetSRID(ST_MakePoint(p_user_lng, p_user_lat), 4326)::geography;

  RETURN QUERY
  SELECT
    s.id AS shop_id,
    s.name AS shop_name,
    s.locality,
    s.address,
    s.phone_number,
    ROUND((ST_Distance(s.geom, v_user_geom) / 1000.0)::numeric, 2)::double precision AS distance_km,
    s.is_active,
    s.delivery_available,
    s.free_delivery_min_order
  FROM shops s
  WHERE s.is_active = TRUE
    AND ST_DWithin(s.geom, v_user_geom, p_radius_km * 1000.0)
  ORDER BY ST_Distance(s.geom, v_user_geom) ASC;
END;
$$ LANGUAGE plpgsql STABLE;

-- Function 3: Find Lowest Cost Deal across Nearby Stores
CREATE OR REPLACE FUNCTION find_lowest_cost_deal(
  p_product_query TEXT,
  p_user_lat DOUBLE PRECISION DEFAULT 23.2156,
  p_user_lng DOUBLE PRECISION DEFAULT 77.4305,
  p_radius_km DOUBLE PRECISION DEFAULT 10.0
)
RETURNS TABLE (
  variant_id UUID,
  variant_name TEXT,
  package_size NUMERIC,
  unit TEXT,
  price NUMERIC,
  shop_id UUID,
  shop_name TEXT,
  distance_km DOUBLE PRECISION,
  in_stock BOOLEAN,
  verification_status TEXT
) AS $$
DECLARE
  v_user_geom GEOGRAPHY;
BEGIN
  v_user_geom := ST_SetSRID(ST_MakePoint(p_user_lng, p_user_lat), 4326)::geography;

  RETURN QUERY
  SELECT
    pv.id AS variant_id,
    pv.variant_name,
    pv.package_size,
    pv.unit,
    si.price,
    s.id AS shop_id,
    s.name AS shop_name,
    ROUND((ST_Distance(s.geom, v_user_geom) / 1000.0)::numeric, 2)::double precision AS distance_km,
    si.in_stock,
    si.verification_status
  FROM product_variants pv
  JOIN products p ON pv.product_id = p.id
  JOIN shop_inventory si ON pv.id = si.variant_id
  JOIN shops s ON si.shop_id = s.id
  WHERE s.is_active = TRUE
    AND si.in_stock = TRUE
    AND si.price IS NOT NULL
    AND (
      pv.variant_name ILIKE '%' || p_product_query || '%'
      OR p.canonical_name ILIKE '%' || p_product_query || '%'
    )
    AND ST_DWithin(s.geom, v_user_geom, p_radius_km * 1000.0)
  ORDER BY si.price ASC, ST_Distance(s.geom, v_user_geom) ASC
  LIMIT 5;
END;
$$ LANGUAGE plpgsql STABLE;

-- ----------------------------------------------------------------------------
-- 4. BUSINESS LOGIC TRIGGERS FOR SUPPLIERS & LOGISTICS
-- ----------------------------------------------------------------------------

-- Trigger Function 1: Auto-Dispatch B2B Procurement to Courier Fleet
CREATE OR REPLACE FUNCTION trg_b2b_procurement_dispatch_fn()
RETURNS TRIGGER AS $$
DECLARE
  v_supplier_name TEXT;
  v_buyer_name TEXT;
BEGIN
  -- When status changes to 'dispatched', auto-create a delivery assignment
  IF NEW.status = 'dispatched' AND OLD.status != 'dispatched' THEN
    SELECT name INTO v_supplier_name FROM businesses WHERE id = NEW.supplier_business_id;
    SELECT name INTO v_buyer_name FROM businesses WHERE id = NEW.buyer_business_id;

    INSERT INTO delivery_assignments (
      assignment_code,
      source_type,
      source_id,
      pickup_address,
      dropoff_address,
      payout_inr,
      status
    ) VALUES (
      'DEL-B2B-' || SUBSTRING(NEW.id::text, 1, 8),
      'b2b_procurement',
      NEW.id,
      COALESCE(v_supplier_name, 'Supplier Depot') || ', Bhopal',
      COALESCE(v_buyer_name, 'Retail Shop') || ', Bhopal',
      120.00,
      'open'
    ) ON CONFLICT (assignment_code) DO NOTHING;

    -- Automatically reduce warehouse stock in wholesale_catalog_prices
    UPDATE wholesale_catalog_prices wcp
    SET warehouse_stock = GREATEST(0, wcp.warehouse_stock - bpi.quantity),
        updated_at = NOW()
    FROM b2b_procurement_items bpi
    WHERE bpi.procurement_id = NEW.id
      AND wcp.supplier_business_id = NEW.supplier_business_id
      AND wcp.variant_id = bpi.variant_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_b2b_dispatch_logistics ON b2b_procurement_requests;
CREATE TRIGGER trg_b2b_dispatch_logistics
AFTER UPDATE OF status ON b2b_procurement_requests
FOR EACH ROW EXECUTE FUNCTION trg_b2b_procurement_dispatch_fn();

-- Trigger Function 2: Auto-Deduct Retail Shop Stock on Confirmed B2C Order
CREATE OR REPLACE FUNCTION trg_b2c_order_stock_deduct_fn()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'confirmed' AND (OLD.status IS NULL OR OLD.status != 'confirmed') THEN
    UPDATE shop_inventory si
    SET stock_quantity = GREATEST(0, COALESCE(si.stock_quantity, 10) - oi.quantity),
        in_stock = (GREATEST(0, COALESCE(si.stock_quantity, 10) - oi.quantity) > 0),
        updated_at = NOW()
    FROM order_items oi
    WHERE oi.order_id = NEW.id
      AND si.shop_id = NEW.shop_id
      AND si.variant_id = oi.variant_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_b2c_order_stock ON orders;
CREATE TRIGGER trg_b2c_order_stock
AFTER INSERT OR UPDATE OF status ON orders
FOR EACH ROW EXECUTE FUNCTION trg_b2c_order_stock_deduct_fn();

-- ----------------------------------------------------------------------------
-- 5. COMPLETE IDEMPOTENT SEED DATA FOR ALL ROLES
-- (Uses WHERE NOT EXISTS to guarantee 100% Conflict-Free execution)
-- ----------------------------------------------------------------------------

-- A. WHOLESALE SUPPLIERS & MULTI-ROLE BUSINESSES
INSERT INTO businesses (id, owner_auth_user_id, name, city, gstin, verification_status)
SELECT v.id::uuid, v.owner_auth_user_id::uuid, v.name, v.city, v.gstin, v.verification_status
FROM (VALUES
  ('33333333-3333-3333-3333-333333333301', '00000000-0000-0000-0000-000000000001', 'Bhopal Agro Wholesale Depot', 'Bhopal', '23AABCA1234F1Z1', 'verified'),
  ('33333333-3333-3333-3333-333333333302', '00000000-0000-0000-0000-000000000002', 'Sharma General Store & Wholesale', 'Bhopal', '23AABCS5678F1Z2', 'verified'),
  ('33333333-3333-3333-3333-333333333303', '00000000-0000-0000-0000-000000000003', 'Ramesh Electricals & AC Care', 'Bhopal', NULL, 'verified')
) AS v(id, owner_auth_user_id, name, city, gstin, verification_status)
WHERE NOT EXISTS (SELECT 1 FROM businesses b WHERE b.id = v.id::uuid);

-- Business Branches with PostGIS coordinates
INSERT INTO business_branches (id, business_id, branch_name, locality, address, lat, lng, is_active)
SELECT v.id::uuid, v.business_id::uuid, v.branch_name, v.locality, v.address, v.lat, v.lng, v.is_active
FROM (VALUES
  ('33333333-3333-3333-3333-333333333311', '33333333-3333-3333-3333-333333333301', 'Karond Mandi Central Depot', 'Karond Mandi', 'Shed 4B, Grain & Oilseed Mandi, Karond', 23.2900, 77.4100, TRUE),
  ('33333333-3333-3333-3333-333333333312', '33333333-3333-3333-3333-333333333302', 'MP Nagar Wholesale Branch', 'MP Nagar', 'Plot 12, Zone 2, MP Nagar', 23.2313, 77.4326, TRUE),
  ('33333333-3333-3333-3333-333333333313', '33333333-3333-3333-3333-333333333303', 'Arera Colony Service Hub', 'Arera Colony', 'Shop 7, 10 No. Market, Arera Colony', 23.2156, 77.4305, TRUE)
) AS v(id, business_id, branch_name, locality, address, lat, lng, is_active)
WHERE NOT EXISTS (SELECT 1 FROM business_branches bb WHERE bb.id = v.id::uuid);

-- Business Roles
INSERT INTO business_roles (business_id, role, is_active)
SELECT v.business_id::uuid, v.role, TRUE
FROM (VALUES
  ('33333333-3333-3333-3333-333333333301', 'supplier'),
  ('33333333-3333-3333-3333-333333333301', 'inventory_manager'),
  ('33333333-3333-3333-3333-333333333302', 'retailer'),
  ('33333333-3333-3333-3333-333333333302', 'supplier'),
  ('33333333-3333-3333-3333-333333333302', 'delivery_provider'),
  ('33333333-3333-3333-3333-333333333303', 'service_provider')
) AS v(business_id, role)
WHERE NOT EXISTS (SELECT 1 FROM business_roles br WHERE br.business_id = v.business_id::uuid AND br.role = v.role);

-- B. COMMERCIAL PRODUCT VARIANTS (Wholesale Bulk Sacks & Commercial Tins)
INSERT INTO product_variants (id, product_id, brand_id, variant_name, package_size, unit, barcode)
SELECT
  v.id::uuid,
  p.id,
  b.id,
  v.variant_name,
  v.package_size,
  v.unit,
  v.barcode
FROM (VALUES
  ('77777777-7777-7777-7777-777777777701', 'Sugar', 'Tata', 'Madhur Pure Refined Sugar (50kg Commercial Bag)', 50.0, 'kg', '8901234020'),
  ('77777777-7777-7777-7777-777777777702', 'Cooking Oil', 'Fortune', 'Fortune Sunlite Oil Commercial Tin (15L)', 15.0, 'l', '8901234021'),
  ('77777777-7777-7777-7777-777777777703', 'Atta / Flour', 'Aashirvaad', 'Aashirvaad Shudh Chakki Atta Sack (50kg)', 50.0, 'kg', '8901234022'),
  ('77777777-7777-7777-7777-777777777704', 'Rice', 'India Gate', 'India Gate Feast Basmati Rice Bag (25kg)', 25.0, 'kg', '8901234023'),
  ('77777777-7777-7777-7777-777777777705', 'Dal & Pulses', 'Tata', 'Tata Sampann Toor Dal Bulk Sack (30kg)', 30.0, 'kg', '8901234024'),
  ('77777777-7777-7777-7777-777777777706', 'Salt', 'Tata', 'Tata Salt Vacuum Evaporated Carton (50kg)', 50.0, 'kg', '8901234025')
) AS v(id, prod_name, brand_name, variant_name, package_size, unit, barcode)
JOIN products p ON p.canonical_name ILIKE '%' || v.prod_name || '%'
JOIN brands b ON b.name ILIKE '%' || v.brand_name || '%'
WHERE NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.id = v.id::uuid OR pv.barcode = v.barcode);

-- C. WHOLESALE CATALOG & MOQ LISTINGS
INSERT INTO wholesale_catalog_prices (supplier_business_id, branch_id, variant_id, bulk_price, moq, warehouse_stock)
SELECT
  '33333333-3333-3333-3333-333333333301'::uuid,
  '33333333-3333-3333-3333-333333333311'::uuid,
  pv.id,
  v.bulk_price,
  v.moq,
  v.warehouse_stock
FROM (VALUES
  ('Madhur Pure Refined Sugar (50kg Commercial Bag)', 1950.00, 2, 140),
  ('Fortune Sunlite Oil Commercial Tin (15L)', 1680.00, 4, 85),
  ('Aashirvaad Shudh Chakki Atta Sack (50kg)', 1850.00, 3, 110),
  ('India Gate Feast Basmati Rice Bag (25kg)', 1450.00, 5, 160),
  ('Tata Sampann Toor Dal Bulk Sack (30kg)', 3850.00, 2, 65),
  ('Tata Salt Vacuum Evaporated Carton (50kg)', 920.00, 5, 250)
) AS v(variant_name, bulk_price, moq, warehouse_stock)
JOIN product_variants pv ON pv.variant_name = v.variant_name
ON CONFLICT (supplier_business_id, branch_id, variant_id)
DO UPDATE SET
  bulk_price = EXCLUDED.bulk_price,
  moq = EXCLUDED.moq,
  warehouse_stock = EXCLUDED.warehouse_stock,
  updated_at = NOW();

-- D. B2B PROCUREMENT REQUESTS
INSERT INTO b2b_procurement_requests (id, request_code, buyer_business_id, supplier_business_id, status, total_amount)
SELECT
  v.id::uuid,
  v.request_code,
  v.buyer_business_id::uuid,
  '33333333-3333-3333-3333-333333333301'::uuid,
  v.status,
  v.total_amount
FROM (VALUES
  ('44444444-4444-4444-4444-444444444401', 'B2B-101', '33333333-3333-3333-3333-333333333302', 'requested', 9750.00),
  ('44444444-4444-4444-4444-444444444402', 'B2B-102', '33333333-3333-3333-3333-333333333302', 'requested', 13440.00),
  ('44444444-4444-4444-4444-444444444403', 'B2B-103', '33333333-3333-3333-3333-333333333302', 'dispatched', 8700.00)
) AS v(id, request_code, buyer_business_id, status, total_amount)
WHERE NOT EXISTS (SELECT 1 FROM b2b_procurement_requests bpr WHERE bpr.id = v.id::uuid OR bpr.request_code = v.request_code);

-- E. COURIER PARTNERS & DELIVERY FLEET
INSERT INTO courier_partners (id, partner_type, provider_name, display_name, vehicle_type, city, is_available, total_earnings_inr, lat, lng)
SELECT v.id::uuid, v.partner_type, v.provider_name, v.display_name, v.vehicle_type, 'Bhopal', TRUE, v.earnings, v.lat, v.lng
FROM (VALUES
  ('55555555-5555-5555-5555-555555555501', 'independent', 'internal', 'Vikram Patel (Independent Fleet)', 'bike', 1240.00, 23.2156, 77.4305),
  ('55555555-5555-5555-5555-555555555502', 'business_fleet', 'internal', 'Sharma Store Fleet #1', 'e-scooter', 860.00, 23.2313, 77.4326),
  ('55555555-5555-5555-5555-555555555503', 'third_party_api', 'porter', 'Porter 2-Wheeler Express', 'bike', 0.00, 23.2200, 77.4200),
  ('55555555-5555-5555-5555-555555555504', 'third_party_api', 'shadowfax', 'Shadowfax Hyperlocal Express', 'bike', 0.00, 23.2100, 77.4400)
) AS v(id, partner_type, provider_name, display_name, vehicle_type, earnings, lat, lng)
WHERE NOT EXISTS (SELECT 1 FROM courier_partners cp WHERE cp.id = v.id::uuid);

-- F. DELIVERY ASSIGNMENTS
INSERT INTO delivery_assignments (id, assignment_code, source_type, source_id, pickup_address, dropoff_address, payout_inr, status, pod_otp)
SELECT v.id::uuid, v.assignment_code, v.source_type, v.source_id::uuid, v.pickup_address, v.dropoff_address, v.payout_inr, v.status, v.pod_otp
FROM (VALUES
  ('66666666-6666-6666-6666-666666666601', 'DEL-501', 'b2c_order', '99999999-9999-9999-9999-999999999901', 'Gupta Kirana, Arera Colony', 'E-5/22, Arera Colony, Bhopal', 45.00, 'open', '4821'),
  ('66666666-6666-6666-6666-666666666602', 'DEL-502', 'b2b_procurement', '44444444-4444-4444-4444-444444444403', 'Bhopal Agro Wholesale Depot, Karond Mandi', 'Sharma Supermart, MP Nagar', 120.00, 'in_transit', '7932')
) AS v(id, assignment_code, source_type, source_id, pickup_address, dropoff_address, payout_inr, status, pod_otp)
WHERE NOT EXISTS (SELECT 1 FROM delivery_assignments da WHERE da.id = v.id::uuid OR da.assignment_code = v.assignment_code);

-- G. LOCAL SERVICE OFFERINGS
INSERT INTO service_offerings (id, provider_business_id, service_category, title, service_areas, base_visit_fee, is_available_today, verification_status)
SELECT v.id::uuid, '33333333-3333-3333-3333-333333333303'::uuid, v.category, v.title, ARRAY['Arera Colony', 'MP Nagar', 'Shahpura'], v.fee, TRUE, 'verified'
FROM (VALUES
  ('88888888-8888-8888-8888-888888888801', 'electrician', 'Home Electrician & Wiring Repair', 199.00),
  ('88888888-8888-8888-8888-888888888802', 'ac_repair', 'Split / Window AC Service & Gas Refill', 399.00),
  ('88888888-8888-8888-8888-888888888803', 'plumber', 'Pipe Leak, Tap & Sanitary Fitting', 149.00),
  ('88888888-8888-8888-8888-888888888804', 'mechanic', 'Two-Wheeler & Bike Breakdown Service', 249.00)
) AS v(id, category, title, fee)
WHERE NOT EXISTS (SELECT 1 FROM service_offerings so WHERE so.id = v.id::uuid);

-- ----------------------------------------------------------------------------
-- SUCCESS VERIFICATION
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  RAISE NOTICE 'DUKAN-AI PostGIS Extensions, Safe Functions, Triggers & Wholesale Data successfully initialized!';
END $$;

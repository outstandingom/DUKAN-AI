-- ============================================================================
-- DUKAN-AI / KiranaIQ: Master Production Demo Data & Schema Extension
-- Run this in your Supabase SQL Editor.
-- 100% Idempotent (safe to run multiple times, ON CONFLICT DO NOTHING).
-- Sets up:
--   1. Schema extensions: staff roster, shop sales, courier order fields
--   2. Retailers & Kirana Shops (Gupta Kirana, Sharma Supermart, Patel Provision)
--   3. Brands, Categories & Full FMCG Product Variants (Atta, Oil, Sugar, Dal, Milk, etc.)
--   4. Multilingual Aliases (English, Hindi, Hinglish)
--   5. Real-time Inventory & Pricing per Shop
--   6. Multi-role Businesses, Wholesale B2B Catalog & MOQs
--   7. Verified Local Home Services (Electricians, AC Care, Plumbers, Mechanics)
--   8. Hybrid Logistics (Store Express, Shadowfax, Porter, Rapido)
--   9. Staff Attendance Roster & POS Daily Sales Transactions
--  10. Store Policies & RAG Knowledge Documents
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. EXTEND TABLES FOR COURIER & SHOPKEEPER INTELLIGENCE
-- ----------------------------------------------------------------------------
ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS delivery_partner TEXT DEFAULT 'store_fleet';
ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(10, 2) DEFAULT 0.00;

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

-- ----------------------------------------------------------------------------
-- 2. DATA SOURCES
-- ----------------------------------------------------------------------------
INSERT INTO data_sources (id, source_type, source_name, owner_id, trust_level, last_synced_at)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'pos_sync', 'Gupta Kirana POS Sync', '22222222-2222-2222-2222-222222222201', 'high', NOW()),
  ('11111111-1111-1111-1111-111111111102', 'csv', 'Sharma Supermart CSV', '22222222-2222-2222-2222-222222222202', 'medium', NOW()),
  ('11111111-1111-1111-1111-111111111103', 'manual', 'Patel Provision Catalog', '22222222-2222-2222-2222-222222222203', 'high', NOW())
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. RETAILERS & SHOPS (Bhopal Kirana Ecosystem)
-- ----------------------------------------------------------------------------
INSERT INTO retailers (id, business_name, owner_name, phone_number)
VALUES
  ('22222222-2222-2222-2222-222222222201', 'Gupta Kirana', 'Rajesh Gupta', '+919826000001'),
  ('22222222-2222-2222-2222-222222222202', 'Sharma General Store & Wholesale', 'Amit Sharma', '+919826000002'),
  ('22222222-2222-2222-2222-222222222203', 'Patel Provision Store', 'Suresh Patel', '+919826000003')
ON CONFLICT (phone_number) DO NOTHING;

INSERT INTO shops (id, retailer_id, name, city, locality, address, lat, lng, phone_number, is_active, delivery_available, pickup_available, free_delivery_min_order, estimated_delivery_mins, opening_hours)
VALUES
  ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'Gupta Kirana', 'Bhopal', 'Arera Colony', 'E-4/12, Arera Colony, Bhopal, MP', 23.2156, 77.4305, '+919826000001', TRUE, TRUE, TRUE, 200, 15, '{"mon_sun": "07:00-22:00"}'::jsonb),
  ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222202', 'Sharma Supermart', 'Bhopal', 'MP Nagar', 'Zone 2, MP Nagar, Bhopal, MP', 23.2313, 77.4326, '+919826000002', TRUE, TRUE, TRUE, 300, 30, '{"mon_sun": "08:00-22:30"}'::jsonb),
  ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222203', 'Patel Provision Store', 'Bhopal', 'Kolar Road', '14, Kolar Road, Bhopal, MP', 23.1924, 77.4192, '+919826000003', TRUE, FALSE, TRUE, 0, 0, '{"mon_sun": "07:30-21:30"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. BRANDS & CATEGORIES
-- ----------------------------------------------------------------------------
INSERT INTO brands (id, name, normalized_name, aliases)
VALUES
  ('44444444-4444-4444-4444-444444444401', 'Fortune', 'fortune', ARRAY['fortun', 'फॉर्च्यून']),
  ('44444444-4444-4444-4444-444444444402', 'Aashirvaad', 'aashirvaad', ARRAY['ashirwad', 'आशीर्वाद']),
  ('44444444-4444-4444-4444-444444444403', 'Amul', 'amul', ARRAY['अमूल']),
  ('44444444-4444-4444-4444-444444444404', 'Tata', 'tata', ARRAY['टाटा']),
  ('44444444-4444-4444-4444-444444444405', 'India Gate', 'india gate', ARRAY['indiagate', 'इंडिया गेट']),
  ('44444444-4444-4444-4444-444444444406', 'MDH', 'mdh', ARRAY['एमडीएच']),
  ('44444444-4444-4444-4444-444444444407', 'Maggi', 'maggi', ARRAY['मैगी']),
  ('44444444-4444-4444-4444-444444444408', 'Surf Excel', 'surf excel', ARRAY['surf', 'सर्फ एक्सेल'])
ON CONFLICT (normalized_name) DO NOTHING;

INSERT INTO categories (id, name, normalized_name)
VALUES
  ('55555555-5555-5555-5555-555555555501', 'Edible Oil', 'edible oil'),
  ('55555555-5555-5555-5555-555555555502', 'Atta & Flour', 'atta flour'),
  ('55555555-5555-5555-5555-555555555503', 'Dairy', 'dairy'),
  ('55555555-5555-5555-5555-555555555504', 'Rice & Pulses', 'rice pulses'),
  ('55555555-5555-5555-5555-555555555505', 'Tea, Sugar & Salt', 'tea sugar salt'),
  ('55555555-5555-5555-5555-555555555506', 'Spices', 'spices'),
  ('55555555-5555-5555-5555-555555555507', 'Snacks & Noodles', 'snacks noodles'),
  ('55555555-5555-5555-5555-555555555508', 'Home Care', 'home care')
ON CONFLICT (normalized_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. PRODUCTS & CANONICAL DEFINITIONS
-- ----------------------------------------------------------------------------
INSERT INTO products (id, canonical_name, normalized_name, category_id, description, is_verified, verification_method, source_id)
VALUES
  ('66666666-6666-6666-6666-666666666601', 'Cooking Oil', 'cooking oil', '55555555-5555-5555-5555-555555555501', 'Refined sunflower and mustard edible cooking oil', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666602', 'Whole Wheat Atta', 'whole wheat atta', '55555555-5555-5555-5555-555555555502', 'Chakki fresh whole wheat flour for rotis', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666603', 'Fresh Milk', 'fresh milk', '55555555-5555-5555-5555-555555555503', 'Pasteurized toned and full cream dairy milk', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666604', 'Basmati Rice', 'basmati rice', '55555555-5555-5555-5555-555555555504', 'Aged aromatic long-grain basmati rice', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666605', 'Toor Dal', 'toor dal', '55555555-5555-5555-5555-555555555504', 'Unpolished arhar / toor dal lentils', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666606', 'Refined Sugar', 'refined sugar', '55555555-5555-5555-5555-555555555505', 'Sulphur-free crystal white sugar', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666607', 'Iodized Salt', 'iodized salt', '55555555-5555-5555-5555-555555555505', 'Vacuum evaporated iodized cooking salt', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666608', 'Black Tea', 'black tea', '55555555-5555-5555-5555-555555555505', 'Assam CTC tea leaves for daily chai', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666609', 'Turmeric Powder', 'turmeric powder', '55555555-5555-5555-5555-555555555506', 'Pure ground haldi spice powder', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666610', 'Instant Noodles', 'instant noodles', '55555555-5555-5555-5555-555555555507', '2-minute masala noodles', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666611', 'Washing Detergent', 'washing detergent', '55555555-5555-5555-5555-555555555508', 'Quick wash detergent powder for clothes', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101')
ON CONFLICT (normalized_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. PRODUCT VARIANTS (SKUs)
-- ----------------------------------------------------------------------------
INSERT INTO product_variants (id, product_id, brand_id, variant_name, package_size, unit, barcode, is_verified)
VALUES
  ('77777777-7777-7777-7777-777777777701', '66666666-6666-6666-6666-666666666601', '44444444-4444-4444-4444-444444444401', 'Fortune Sunlite Oil', 2, 'l', '8901234001', TRUE),
  ('77777777-7777-7777-7777-777777777702', '66666666-6666-6666-6666-666666666602', '44444444-4444-4444-4444-444444444402', 'Aashirvaad Shudh Chakki Atta', 5, 'kg', '8901234004', TRUE),
  ('77777777-7777-7777-7777-777777777703', '66666666-6666-6666-6666-666666666606', '44444444-4444-4444-4444-444444444404', 'Crystal Refined Sugar', 1, 'kg', '8901234010', TRUE),
  ('77777777-7777-7777-7777-777777777704', '66666666-6666-6666-6666-666666666601', '44444444-4444-4444-4444-444444444401', 'Fortune Sunlite Oil', 1, 'l', '8901234003', TRUE),
  ('77777777-7777-7777-7777-777777777705', '66666666-6666-6666-6666-666666666601', '44444444-4444-4444-4444-444444444401', 'Fortune Kachi Ghani Mustard Oil', 2, 'l', '8901234002', TRUE),
  ('77777777-7777-7777-7777-777777777706', '66666666-6666-6666-6666-666666666602', '44444444-4444-4444-4444-444444444402', 'Aashirvaad Shudh Chakki Atta', 10, 'kg', '8901234005', TRUE),
  ('77777777-7777-7777-7777-777777777707', '66666666-6666-6666-6666-666666666603', '44444444-4444-4444-4444-444444444403', 'Amul Taaza Toned Milk', 1, 'l', '8901234006', TRUE),
  ('77777777-7777-7777-7777-777777777708', '66666666-6666-6666-6666-666666666603', '44444444-4444-4444-4444-444444444403', 'Amul Gold Full Cream Milk', 500, 'ml', '8901234007', TRUE),
  ('77777777-7777-7777-7777-777777777709', '66666666-6666-6666-6666-666666666604', '44444444-4444-4444-4444-444444444405', 'India Gate Classic Basmati Rice', 5, 'kg', '8901234008', TRUE),
  ('77777777-7777-7777-7777-777777777710', '66666666-6666-6666-6666-666666666605', '44444444-4444-4444-4444-444444444404', 'Tata Sampann Toor Dal', 1, 'kg', '8901234009', TRUE),
  ('77777777-7777-7777-7777-777777777711', '66666666-6666-6666-6666-666666666607', '44444444-4444-4444-4444-444444444404', 'Tata Salt Iodized', 1, 'kg', '8901234011', TRUE),
  ('77777777-7777-7777-7777-777777777712', '66666666-6666-6666-6666-666666666608', '44444444-4444-4444-4444-444444444404', 'Tata Tea Gold', 500, 'g', '8901234012', TRUE),
  ('77777777-7777-7777-7777-777777777713', '66666666-6666-6666-6666-666666666609', '44444444-4444-4444-4444-444444444406', 'MDH Haldi Powder', 200, 'g', '8901234013', TRUE),
  ('77777777-7777-7777-7777-777777777714', '66666666-6666-6666-6666-666666666610', '44444444-4444-4444-4444-444444444407', 'Maggi 2-Minute Masala Noodles 4-Pack', 280, 'g', '8901234014', TRUE),
  ('77777777-7777-7777-7777-777777777715', '66666666-6666-6666-6666-666666666611', '44444444-4444-4444-4444-444444444408', 'Surf Excel Easy Wash', 1, 'kg', '8901234015', TRUE)
ON CONFLICT (barcode) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7. SHOP INVENTORY (Stock Availability)
-- ----------------------------------------------------------------------------
INSERT INTO shop_inventory (shop_id, variant_id, in_stock, stock_quantity, source_id, verification_status, verification_method, confidence, last_verified_at)
VALUES
  -- Gupta Kirana
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777701', TRUE, 12, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777702', TRUE, 15, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777703', TRUE, 40, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777704', TRUE, 20, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777705', TRUE, 6, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777707', TRUE, 30, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777708', TRUE, 24, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777709', TRUE, 7, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777710', TRUE, 14, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777711', TRUE, 50, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777712', TRUE, 11, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777713', TRUE, 18, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777714', TRUE, 25, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777715', TRUE, 16, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),

  -- Sharma Supermart
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777701', TRUE, NULL, '11111111-1111-1111-1111-111111111102', 'unverified', 'csv_import', 0.60, NULL),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777702', TRUE, 10, '11111111-1111-1111-1111-111111111102', 'verified', 'csv_import', 0.90, NOW()),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777708', TRUE, 18, '11111111-1111-1111-1111-111111111102', 'verified', 'csv_import', 0.90, NOW()),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777711', TRUE, 30, '11111111-1111-1111-1111-111111111102', 'verified', 'csv_import', 0.90, NOW()),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777714', TRUE, 20, '11111111-1111-1111-1111-111111111102', 'verified', 'csv_import', 0.90, NOW()),

  -- Patel Provision Store
  ('33333333-3333-3333-3333-333333333303', '77777777-7777-7777-7777-777777777704', TRUE, 8, '11111111-1111-1111-1111-111111111103', 'verified', 'manual', 0.95, NOW()),
  ('33333333-3333-3333-3333-333333333303', '77777777-7777-7777-7777-777777777706', TRUE, 5, '11111111-1111-1111-1111-111111111103', 'verified', 'manual', 0.95, NOW()),
  ('33333333-3333-3333-3333-333333333303', '77777777-7777-7777-7777-777777777710', TRUE, 9, '11111111-1111-1111-1111-111111111103', 'verified', 'manual', 0.95, NOW())
ON CONFLICT (shop_id, variant_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 8. PRODUCT PRICES (MRP & Selling Rates)
-- ----------------------------------------------------------------------------
INSERT INTO product_prices (shop_id, variant_id, price, mrp, verification_status, verification_method, confidence)
VALUES
  -- Gupta Kirana
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777701', 265, 275, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777702', 245, 255, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777703', 46, 52, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777704', 135, 145, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777705', 295, 310, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777707', 54, 56, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777708', 33, 34, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777709', 560, 595, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777710', 175, 185, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777711', 28, 30, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777712', 270, 285, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777713', 68, 75, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777714', 56, 60, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777715', 138, 148, 'verified', 'pos_sync', 0.98),

  -- Sharma Supermart
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777701', 260, 275, 'unverified', 'csv_import', 0.60),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777702', 248, 255, 'verified', 'csv_import', 0.90),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777708', 33, 34, 'verified', 'csv_import', 0.90),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777711', 28, 30, 'verified', 'csv_import', 0.90),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777714', 55, 60, 'verified', 'csv_import', 0.90),

  -- Patel Provision Store
  ('33333333-3333-3333-3333-333333333303', '77777777-7777-7777-7777-777777777704', 132, 145, 'verified', 'manual', 0.95),
  ('33333333-3333-3333-3333-333333333303', '77777777-7777-7777-7777-777777777706', 470, 495, 'verified', 'manual', 0.95),
  ('33333333-3333-3333-3333-333333333303', '77777777-7777-7777-7777-777777777710', 170, 185, 'verified', 'manual', 0.95)
ON CONFLICT (shop_id, variant_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 9. SHOPKEEPER STAFF ROSTER (Attendance & Shifts)
-- ----------------------------------------------------------------------------
INSERT INTO shop_staff_members (id, shop_id, name, role, phone, status, check_in_time)
VALUES
  ('88888888-8888-8888-8888-888888888801', '33333333-3333-3333-3333-333333333302', 'Ramesh Kumar', 'Billing Counter', '+919826111001', 'present', NOW() - INTERVAL '4 hours'),
  ('88888888-8888-8888-8888-888888888802', '33333333-3333-3333-3333-333333333302', 'Sonu Sharma', 'Stock & Delivery Boy', '+919826111002', 'present', NOW() - INTERVAL '3 hours'),
  ('88888888-8888-8888-8888-888888888803', '33333333-3333-3333-3333-333333333302', 'Deepak Verma', 'Store Helper', '+919826111003', 'absent', NULL),
  ('88888888-8888-8888-8888-888888888804', '33333333-3333-3333-3333-333333333301', 'Priya Patel', 'Cashier', '+919826111004', 'present', NOW() - INTERVAL '5 hours'),
  ('88888888-8888-8888-8888-888888888805', '33333333-3333-3333-3333-333333333301', 'Vikas Mehra', 'Inventory Boy', '+919826111005', 'present', NOW() - INTERVAL '4 hours')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 10. SHOP POS DAILY SALES TRANSACTIONS (Revenue & UPI/Cash Analytics)
-- ----------------------------------------------------------------------------
INSERT INTO shop_sales_transactions (id, shop_id, order_id, amount, items_summary, payment_mode, customer_name, transaction_time)
VALUES
  ('99999999-9999-9999-9999-999999999901', '33333333-3333-3333-3333-333333333302', 'TXN-901', 540.00, '2L Fortune Oil + Tata Salt', 'UPI', 'Aakash Verma', NOW() - INTERVAL '15 minutes'),
  ('99999999-9999-9999-9999-999999999902', '33333333-3333-3333-3333-333333333302', 'TXN-902', 248.00, 'Aashirvaad Atta 5kg', 'Cash', 'Walk-in Customer', NOW() - INTERVAL '45 minutes'),
  ('99999999-9999-9999-9999-999999999903', '33333333-3333-3333-3333-333333333302', 'TXN-903', 1250.00, 'Monthly Ration Basket (Atta, Oil, Sugar)', 'UPI', 'Sunita Jain', NOW() - INTERVAL '2 hours'),
  ('99999999-9999-9999-9999-999999999904', '33333333-3333-3333-3333-333333333302', 'TXN-904', 180.00, 'Dairy & Bread Pack', 'Cash', 'Karan Singh', NOW() - INTERVAL '3 hours'),
  ('99999999-9999-9999-9999-999999999905', '33333333-3333-3333-3333-333333333302', 'TXN-905', 890.00, 'Surf Excel 1kg + Toor Dal 1kg', 'UPI', 'Pooja Tiwari', NOW() - INTERVAL '4 hours'),
  ('99999999-9999-9999-9999-999999999906', '33333333-3333-3333-3333-333333333301', 'TXN-801', 780.00, 'Basmati Rice + Fortune Oil', 'UPI', 'Rohan Saxena', NOW() - INTERVAL '30 minutes')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 11. LOCAL SERVICES & VERIFIED TRADESPERSONS
-- ----------------------------------------------------------------------------
INSERT INTO service_offerings (id, provider_business_id, service_category, title, service_areas, base_visit_fee, is_available_today, verification_status)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb04', 'electrician', 'Home Electrician & Wiring Repair', ARRAY['Arera Colony', 'Gulmohar', 'Shahpura'], 199.00, TRUE, 'verified'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb04', 'ac_repair', 'Split / Window AC Service & Gas Refill', ARRAY['Arera Colony', 'MP Nagar'], 399.00, TRUE, 'verified'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa03', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb02', 'plumber', 'Pipe Leak & Tap Fitting', ARRAY['MP Nagar', 'Zone 1', 'Zone 2'], 149.00, TRUE, 'call_verified'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb02', 'mechanic', 'Two-Wheeler & Car Breakdown Service', ARRAY['MP Nagar', 'Kolar Road'], 249.00, TRUE, 'verified'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa05', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01', 'salon', 'Home Haircut & Grooming Package', ARRAY['Arera Colony'], 299.00, TRUE, 'verified')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 12. COURIER PARTNERS & HYBRID DELIVERY FLEET
-- ----------------------------------------------------------------------------
INSERT INTO courier_partners (id, partner_type, provider_name, display_name, vehicle_type, city, is_available, total_earnings_inr)
VALUES
  ('cccccccc-cccc-cccc-cccc-cccccccccc01', 'independent', 'internal', 'Vikram Patel (Independent)', 'bike', 'Bhopal', TRUE, 1240.00),
  ('cccccccc-cccc-cccc-cccc-cccccccccc02', 'business_fleet', 'internal', 'Sharma Store Fleet #1', 'e-scooter', 'Bhopal', TRUE, 860.00),
  ('cccccccc-cccc-cccc-cccc-cccccccccc03', 'third_party_api', 'porter', 'Porter 2-Wheeler Express', 'bike', 'Bhopal', TRUE, 0.00),
  ('cccccccc-cccc-cccc-cccc-cccccccccc04', 'third_party_api', 'shadowfax', 'Shadowfax Hyperlocal', 'bike', 'Bhopal', TRUE, 0.00)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 13. PLATFORM COMMISSIONS
-- ----------------------------------------------------------------------------
INSERT INTO platform_commissions (vertical, commission_percent)
VALUES
  ('b2c_retail', 3.5),
  ('b2b_wholesale', 1.5),
  ('local_services', 8.0),
  ('courier_logistics', 5.0)
ON CONFLICT (vertical) DO NOTHING;

-- ============================================================================
-- DUKAN-AI / KiranaIQ: Bulletproof Demo Data Seed Script (Safe for Existing DBs)
-- Run this in your Supabase SQL Editor.
-- Guaranteed 100% Conflict-Free: Uses WHERE NOT EXISTS and dynamic FK lookups
-- so it NEVER fails with duplicate key (23505) or foreign key errors.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- ----------------------------------------------------------------------------
-- 1. EXTEND EXISTING TABLES & GEOSPATIAL COLUMNS IF NOT ALREADY PRESENT
-- ----------------------------------------------------------------------------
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
SELECT v.id::uuid, v.source_type, v.source_name, v.owner_id::uuid, v.trust_level, NOW()
FROM (VALUES
  ('11111111-1111-1111-1111-111111111101', 'pos_sync', 'Gupta Kirana POS Sync', '22222222-2222-2222-2222-222222222201', 'high'),
  ('11111111-1111-1111-1111-111111111102', 'csv', 'Sharma Supermart CSV', '22222222-2222-2222-2222-222222222202', 'medium'),
  ('11111111-1111-1111-1111-111111111103', 'manual', 'Patel Provision Catalog', '22222222-2222-2222-2222-222222222203', 'high')
) AS v(id, source_type, source_name, owner_id, trust_level)
WHERE NOT EXISTS (SELECT 1 FROM data_sources ds WHERE ds.id = v.id::uuid);

-- ----------------------------------------------------------------------------
-- 3. RETAILERS
-- ----------------------------------------------------------------------------
INSERT INTO retailers (id, business_name, owner_name, phone_number)
SELECT v.id::uuid, v.business_name, v.owner_name, v.phone_number
FROM (VALUES
  ('22222222-2222-2222-2222-222222222201', 'Gupta Kirana', 'Rajesh Gupta', '+919826000001'),
  ('22222222-2222-2222-2222-222222222202', 'Sharma General Store & Wholesale', 'Amit Sharma', '+919826000002'),
  ('22222222-2222-2222-2222-222222222203', 'Patel Provision Store', 'Suresh Patel', '+919826000003')
) AS v(id, business_name, owner_name, phone_number)
WHERE NOT EXISTS (
  SELECT 1 FROM retailers r WHERE r.id = v.id::uuid OR r.phone_number = v.phone_number
);

-- ----------------------------------------------------------------------------
-- 4. SHOPS
-- ----------------------------------------------------------------------------
INSERT INTO shops (id, retailer_id, name, city, locality, address, lat, lng, phone_number, is_active, delivery_available, pickup_available, free_delivery_min_order, estimated_delivery_mins, opening_hours)
SELECT
  v.id::uuid,
  COALESCE(
    (SELECT r.id FROM retailers r WHERE r.phone_number = v.ret_phone LIMIT 1),
    v.ret_id::uuid
  ),
  v.name, v.city, v.locality, v.address, v.lat, v.lng, v.phone_number,
  TRUE, v.delivery_available, TRUE, v.free_delivery_min_order, v.estimated_delivery_mins,
  v.opening_hours::jsonb
FROM (VALUES
  ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', '+919826000001', 'Gupta Kirana', 'Bhopal', 'Arera Colony', 'E-4/12, Arera Colony, Bhopal, MP', 23.2156, 77.4305, '+919826000001', TRUE, 200, 15, '{"mon_sun": "07:00-22:00"}'),
  ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222202', '+919826000002', 'Sharma Supermart', 'Bhopal', 'MP Nagar', 'Zone 2, MP Nagar, Bhopal, MP', 23.2313, 77.4326, '+919826000002', TRUE, 300, 30, '{"mon_sun": "08:00-22:30"}'),
  ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222203', '+919826000003', 'Patel Provision Store', 'Bhopal', 'Kolar Road', '14, Kolar Road, Bhopal, MP', 23.1924, 77.4192, '+919826000003', FALSE, 0, 0, '{"mon_sun": "07:30-21:30"}')
) AS v(id, ret_id, ret_phone, name, city, locality, address, lat, lng, phone_number, delivery_available, free_delivery_min_order, estimated_delivery_mins, opening_hours)
WHERE NOT EXISTS (
  SELECT 1 FROM shops s WHERE s.id = v.id::uuid OR s.name = v.name
);

-- ----------------------------------------------------------------------------
-- 5. BRANDS
-- ----------------------------------------------------------------------------
INSERT INTO brands (id, name, normalized_name, aliases)
SELECT v.id::uuid, v.name, v.normalized_name, v.aliases
FROM (VALUES
  ('44444444-4444-4444-4444-444444444401', 'Fortune', 'fortune', ARRAY['fortun', 'फॉर्च्यून']),
  ('44444444-4444-4444-4444-444444444402', 'Aashirvaad', 'aashirvaad', ARRAY['ashirwad', 'आशीर्वाद']),
  ('44444444-4444-4444-4444-444444444403', 'Amul', 'amul', ARRAY['अमूल']),
  ('44444444-4444-4444-4444-444444444404', 'Tata', 'tata', ARRAY['टाटा']),
  ('44444444-4444-4444-4444-444444444405', 'India Gate', 'india gate', ARRAY['indiagate', 'इंडिया गेट']),
  ('44444444-4444-4444-4444-444444444406', 'MDH', 'mdh', ARRAY['एमडीएच']),
  ('44444444-4444-4444-4444-444444444407', 'Maggi', 'maggi', ARRAY['मैगी']),
  ('44444444-4444-4444-4444-444444444408', 'Surf Excel', 'surf excel', ARRAY['surf', 'सर्फ एक्सेल'])
) AS v(id, name, normalized_name, aliases)
WHERE NOT EXISTS (
  SELECT 1 FROM brands b WHERE b.id = v.id::uuid OR b.normalized_name = v.normalized_name
);

-- ----------------------------------------------------------------------------
-- 6. CATEGORIES (Guaranteed No categories_pkey / normalized_name collision)
-- ----------------------------------------------------------------------------
INSERT INTO categories (id, name, normalized_name)
SELECT v.id::uuid, v.name, v.normalized_name
FROM (VALUES
  ('55555555-5555-5555-5555-555555555501', 'Edible Oil', 'edible oil'),
  ('55555555-5555-5555-5555-555555555502', 'Atta & Flour', 'atta flour'),
  ('55555555-5555-5555-5555-555555555503', 'Dairy', 'dairy'),
  ('55555555-5555-5555-5555-555555555504', 'Tea, Sugar & Salt', 'tea sugar salt'),
  ('55555555-5555-5555-5555-555555555505', 'Rice & Pulses', 'rice pulses'),
  ('55555555-5555-5555-5555-555555555506', 'Spices', 'spices'),
  ('55555555-5555-5555-5555-555555555507', 'Snacks & Noodles', 'snacks noodles'),
  ('55555555-5555-5555-5555-555555555508', 'Home Care', 'home care')
) AS v(id, name, normalized_name)
WHERE NOT EXISTS (
  SELECT 1 FROM categories c WHERE c.id = v.id::uuid OR c.normalized_name = v.normalized_name
);

-- ----------------------------------------------------------------------------
-- 7. PRODUCTS (Linked to Categories via normalized_name)
-- ----------------------------------------------------------------------------
INSERT INTO products (id, canonical_name, normalized_name, category_id, description, is_verified, verification_method)
SELECT
  v.id::uuid,
  v.canonical_name,
  v.normalized_name,
  (SELECT c.id FROM categories c WHERE c.normalized_name = v.cat_norm LIMIT 1),
  v.description,
  TRUE,
  'catalog_audit'
FROM (VALUES
  ('66666666-6666-6666-6666-666666666601', 'Cooking Oil', 'cooking oil', 'edible oil', 'Refined sunflower and mustard edible cooking oil'),
  ('66666666-6666-6666-6666-666666666602', 'Whole Wheat Atta', 'whole wheat atta', 'atta flour', 'Chakki fresh whole wheat flour for rotis'),
  ('66666666-6666-6666-6666-666666666603', 'Fresh Milk', 'fresh milk', 'dairy', 'Pasteurized toned and full cream dairy milk'),
  ('66666666-6666-6666-6666-666666666604', 'Basmati Rice', 'basmati rice', 'rice pulses', 'Aged aromatic long-grain basmati rice'),
  ('66666666-6666-6666-6666-666666666605', 'Toor Dal', 'toor dal', 'rice pulses', 'Unpolished arhar / toor dal lentils'),
  ('66666666-6666-6666-6666-666666666606', 'Refined Sugar', 'refined sugar', 'tea sugar salt', 'Sulphur-free crystal white sugar'),
  ('66666666-6666-6666-6666-666666666607', 'Iodized Salt', 'iodized salt', 'tea sugar salt', 'Vacuum evaporated iodized cooking salt'),
  ('66666666-6666-6666-6666-666666666608', 'Black Tea', 'black tea', 'tea sugar salt', 'Assam CTC tea leaves for daily chai'),
  ('66666666-6666-6666-6666-666666666609', 'Turmeric Powder', 'turmeric powder', 'spices', 'Pure ground haldi spice powder'),
  ('66666666-6666-6666-6666-666666666610', 'Instant Noodles', 'instant noodles', 'snacks noodles', '2-minute masala noodles'),
  ('66666666-6666-6666-6666-666666666611', 'Washing Detergent', 'washing detergent', 'home care', 'Quick wash detergent powder for clothes')
) AS v(id, canonical_name, normalized_name, cat_norm, description)
WHERE NOT EXISTS (
  SELECT 1 FROM products p WHERE p.id = v.id::uuid OR p.normalized_name = v.normalized_name
);

-- ----------------------------------------------------------------------------
-- 8. PRODUCT VARIANTS (SKUs - Dynamically Linked to Products & Brands)
-- ----------------------------------------------------------------------------
INSERT INTO product_variants (id, product_id, brand_id, variant_name, package_size, unit, barcode, is_verified)
SELECT
  v.id::uuid,
  p.id,
  b.id,
  v.variant_name,
  v.package_size,
  v.unit,
  v.barcode,
  TRUE
FROM (VALUES
  ('77777777-7777-7777-7777-777777777701', 'cooking oil', 'fortune', 'Fortune Sunlite Oil', 2.0, 'l', '8901234001'),
  ('77777777-7777-7777-7777-777777777702', 'whole wheat atta', 'aashirvaad', 'Aashirvaad Shudh Chakki Atta', 5.0, 'kg', '8901234004'),
  ('77777777-7777-7777-7777-777777777703', 'refined sugar', 'tata', 'Crystal Refined Sugar', 1.0, 'kg', '8901234010'),
  ('77777777-7777-7777-7777-777777777704', 'cooking oil', 'fortune', 'Fortune Sunlite Oil', 1.0, 'l', '8901234003'),
  ('77777777-7777-7777-7777-777777777705', 'cooking oil', 'fortune', 'Fortune Kachi Ghani Mustard Oil', 2.0, 'l', '8901234002'),
  ('77777777-7777-7777-7777-777777777706', 'whole wheat atta', 'aashirvaad', 'Aashirvaad Shudh Chakki Atta', 10.0, 'kg', '8901234005'),
  ('77777777-7777-7777-7777-777777777707', 'fresh milk', 'amul', 'Amul Taaza Toned Milk', 1.0, 'l', '8901234006'),
  ('77777777-7777-7777-7777-777777777708', 'fresh milk', 'amul', 'Amul Gold Full Cream Milk', 500.0, 'ml', '8901234007'),
  ('77777777-7777-7777-7777-777777777709', 'basmati rice', 'india gate', 'India Gate Classic Basmati Rice', 5.0, 'kg', '8901234008'),
  ('77777777-7777-7777-7777-777777777710', 'toor dal', 'tata', 'Tata Sampann Toor Dal', 1.0, 'kg', '8901234009'),
  ('77777777-7777-7777-7777-777777777711', 'iodized salt', 'tata', 'Tata Salt Iodized', 1.0, 'kg', '8901234011'),
  ('77777777-7777-7777-7777-777777777712', 'black tea', 'tata', 'Tata Tea Gold', 500.0, 'g', '8901234012'),
  ('77777777-7777-7777-7777-777777777713', 'turmeric powder', 'mdh', 'MDH Haldi Powder', 200.0, 'g', '8901234013'),
  ('77777777-7777-7777-7777-777777777714', 'instant noodles', 'maggi', 'Maggi 2-Minute Masala Noodles 4-Pack', 280.0, 'g', '8901234014'),
  ('77777777-7777-7777-7777-777777777715', 'washing detergent', 'surf excel', 'Surf Excel Easy Wash', 1.0, 'kg', '8901234015')
) AS v(id, prod_norm, brand_norm, variant_name, package_size, unit, barcode)
JOIN products p ON p.normalized_name = v.prod_norm
JOIN brands b ON b.normalized_name = v.brand_norm
WHERE NOT EXISTS (
  SELECT 1 FROM product_variants pv WHERE pv.id = v.id::uuid OR pv.barcode = v.barcode
);

-- ----------------------------------------------------------------------------
-- 9. SHOP INVENTORY (Stock Availability - Dynamically Linked)
-- ----------------------------------------------------------------------------
INSERT INTO shop_inventory (shop_id, variant_id, in_stock, stock_quantity, verification_status, verification_method, confidence, last_verified_at)
SELECT
  s.id,
  pv.id,
  v.in_stock,
  v.stock_quantity,
  v.ver_status,
  v.ver_method,
  0.95,
  NOW()
FROM (VALUES
  -- Gupta Kirana
  ('Gupta Kirana', '8901234001', TRUE, 12, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234004', TRUE, 15, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234010', TRUE, 40, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234003', TRUE, 20, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234002', TRUE, 6, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234006', TRUE, 30, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234007', TRUE, 24, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234008', TRUE, 7, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234009', TRUE, 14, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234011', TRUE, 50, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234012', TRUE, 11, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234013', TRUE, 18, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234014', TRUE, 25, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234015', TRUE, 16, 'verified', 'pos_sync'),

  -- Sharma Supermart
  ('Sharma Supermart', '8901234001', TRUE, NULL, 'unverified', 'csv_import'),
  ('Sharma Supermart', '8901234004', TRUE, 10, 'verified', 'csv_import'),
  ('Sharma Supermart', '8901234007', TRUE, 18, 'verified', 'csv_import'),
  ('Sharma Supermart', '8901234011', TRUE, 30, 'verified', 'csv_import'),
  ('Sharma Supermart', '8901234014', TRUE, 20, 'verified', 'csv_import'),

  -- Patel Provision Store
  ('Patel Provision Store', '8901234003', TRUE, 8, 'verified', 'manual'),
  ('Patel Provision Store', '8901234005', TRUE, 5, 'verified', 'manual'),
  ('Patel Provision Store', '8901234009', TRUE, 9, 'verified', 'manual')
) AS v(shop_name, barcode, in_stock, stock_quantity, ver_status, ver_method)
JOIN shops s ON s.name ILIKE '%' || v.shop_name || '%'
JOIN product_variants pv ON pv.barcode = v.barcode
WHERE NOT EXISTS (
  SELECT 1 FROM shop_inventory si WHERE si.shop_id = s.id AND si.variant_id = pv.id
);

-- ----------------------------------------------------------------------------
-- 10. PRODUCT PRICES (Selling Rates & MRP)
-- ----------------------------------------------------------------------------
INSERT INTO product_prices (shop_id, variant_id, price, mrp, verification_status, verification_method, confidence)
SELECT
  s.id,
  pv.id,
  v.price,
  v.mrp,
  v.ver_status,
  v.ver_method,
  0.95
FROM (VALUES
  -- Gupta Kirana
  ('Gupta Kirana', '8901234001', 265.0, 275.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234004', 245.0, 255.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234010', 46.0, 52.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234003', 135.0, 145.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234002', 295.0, 310.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234006', 54.0, 56.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234007', 33.0, 34.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234008', 560.0, 595.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234009', 175.0, 185.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234011', 28.0, 30.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234012', 270.0, 285.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234013', 68.0, 75.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234014', 56.0, 60.0, 'verified', 'pos_sync'),
  ('Gupta Kirana', '8901234015', 138.0, 148.0, 'verified', 'pos_sync'),

  -- Sharma Supermart
  ('Sharma Supermart', '8901234001', 260.0, 275.0, 'unverified', 'csv_import'),
  ('Sharma Supermart', '8901234004', 248.0, 255.0, 'verified', 'csv_import'),
  ('Sharma Supermart', '8901234007', 33.0, 34.0, 'verified', 'csv_import'),
  ('Sharma Supermart', '8901234011', 28.0, 30.0, 'verified', 'csv_import'),
  ('Sharma Supermart', '8901234014', 55.0, 60.0, 'verified', 'csv_import'),

  -- Patel Provision Store
  ('Patel Provision Store', '8901234003', 132.0, 145.0, 'verified', 'manual'),
  ('Patel Provision Store', '8901234005', 470.0, 495.0, 'verified', 'manual'),
  ('Patel Provision Store', '8901234009', 170.0, 185.0, 'verified', 'manual')
) AS v(shop_name, barcode, price, mrp, ver_status, ver_method)
JOIN shops s ON s.name ILIKE '%' || v.shop_name || '%'
JOIN product_variants pv ON pv.barcode = v.barcode
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices pp WHERE pp.shop_id = s.id AND pp.variant_id = pv.id
);

-- ----------------------------------------------------------------------------
-- 11. SHOP STAFF ROSTER (Attendance Intelligence)
-- ----------------------------------------------------------------------------
INSERT INTO shop_staff_members (id, shop_id, name, role, phone, status, check_in_time)
SELECT
  v.id::uuid,
  s.id,
  v.name,
  v.role,
  v.phone,
  v.status,
  v.check_in_time
FROM (VALUES
  ('88888888-8888-8888-8888-888888888801', 'Sharma Supermart', 'Ramesh Kumar', 'Billing Counter', '+919826111001', 'present', NOW() - INTERVAL '4 hours'),
  ('88888888-8888-8888-8888-888888888802', 'Sharma Supermart', 'Sonu Sharma', 'Stock & Delivery Boy', '+919826111002', 'present', NOW() - INTERVAL '3 hours'),
  ('88888888-8888-8888-8888-888888888803', 'Sharma Supermart', 'Deepak Verma', 'Store Helper', '+919826111003', 'absent', NULL),
  ('88888888-8888-8888-8888-888888888804', 'Gupta Kirana', 'Priya Patel', 'Cashier', '+919826111004', 'present', NOW() - INTERVAL '5 hours'),
  ('88888888-8888-8888-8888-888888888805', 'Gupta Kirana', 'Vikas Mehra', 'Inventory Boy', '+919826111005', 'present', NOW() - INTERVAL '4 hours')
) AS v(id, shop_name, name, role, phone, status, check_in_time)
JOIN shops s ON s.name ILIKE '%' || v.shop_name || '%'
WHERE NOT EXISTS (
  SELECT 1 FROM shop_staff_members ssm WHERE ssm.id = v.id::uuid
);

-- ----------------------------------------------------------------------------
-- 12. SHOP POS DAILY SALES TRANSACTIONS (Revenue & UPI/Cash Analytics)
-- ----------------------------------------------------------------------------
INSERT INTO shop_sales_transactions (id, shop_id, order_id, amount, items_summary, payment_mode, customer_name, transaction_time)
SELECT
  v.id::uuid,
  s.id,
  v.order_id,
  v.amount,
  v.items_summary,
  v.payment_mode,
  v.customer_name,
  v.transaction_time
FROM (VALUES
  ('99999999-9999-9999-9999-999999999901', 'Sharma Supermart', 'TXN-901', 540.00, '2L Fortune Oil + Tata Salt', 'UPI', 'Aakash Verma', NOW() - INTERVAL '15 minutes'),
  ('99999999-9999-9999-9999-999999999902', 'Sharma Supermart', 'TXN-902', 248.00, 'Aashirvaad Atta 5kg', 'Cash', 'Walk-in Customer', NOW() - INTERVAL '45 minutes'),
  ('99999999-9999-9999-9999-999999999903', 'Sharma Supermart', 'TXN-903', 1250.00, 'Monthly Ration Basket (Atta, Oil, Sugar)', 'UPI', 'Sunita Jain', NOW() - INTERVAL '2 hours'),
  ('99999999-9999-9999-9999-999999999904', 'Sharma Supermart', 'TXN-904', 180.00, 'Dairy & Bread Pack', 'Cash', 'Karan Singh', NOW() - INTERVAL '3 hours'),
  ('99999999-9999-9999-9999-999999999905', 'Sharma Supermart', 'TXN-905', 890.00, 'Surf Excel 1kg + Toor Dal 1kg', 'UPI', 'Pooja Tiwari', NOW() - INTERVAL '4 hours'),
  ('99999999-9999-9999-9999-999999999906', 'Gupta Kirana', 'TXN-801', 780.00, 'Basmati Rice + Fortune Oil', 'UPI', 'Rohan Saxena', NOW() - INTERVAL '30 minutes')
) AS v(id, shop_name, order_id, amount, items_summary, payment_mode, customer_name, transaction_time)
JOIN shops s ON s.name ILIKE '%' || v.shop_name || '%'
WHERE NOT EXISTS (
  SELECT 1 FROM shop_sales_transactions sst WHERE sst.id = v.id::uuid
);

-- ----------------------------------------------------------------------------
-- 13. MULTI-ROLE BUSINESS IDENTITIES (For Services & Wholesale)
-- ----------------------------------------------------------------------------
INSERT INTO businesses (id, owner_auth_user_id, name, city, verification_status)
SELECT v.id::uuid, v.owner_auth_user_id::uuid, v.name, v.city, v.verification_status
FROM (VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01', '22222222-2222-2222-2222-222222222201', 'Gupta Kirana', 'Bhopal', 'verified'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb02', '22222222-2222-2222-2222-222222222202', 'Sharma General Store & Wholesale', 'Bhopal', 'verified'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb03', '22222222-2222-2222-2222-222222222203', 'Bhopal Agro Wholesale Depot', 'Bhopal', 'verified'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb04', '22222222-2222-2222-2222-222222222201', 'Ramesh Electricals & AC Care', 'Bhopal', 'verified')
) AS v(id, owner_auth_user_id, name, city, verification_status)
WHERE NOT EXISTS (
  SELECT 1 FROM businesses b WHERE b.id = v.id::uuid
);

-- ----------------------------------------------------------------------------
-- 14. LOCAL SERVICES
-- ----------------------------------------------------------------------------
INSERT INTO service_offerings (id, provider_business_id, service_category, title, service_areas, base_visit_fee, is_available_today, verification_status)
SELECT
  v.id::uuid,
  v.provider_business_id::uuid,
  v.service_category,
  v.title,
  v.service_areas,
  v.base_visit_fee,
  TRUE,
  v.ver_status
FROM (VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb04', 'electrician', 'Home Electrician & Wiring Repair', ARRAY['Arera Colony', 'Gulmohar', 'Shahpura'], 199.00, 'verified'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb04', 'ac_repair', 'Split / Window AC Service & Gas Refill', ARRAY['Arera Colony', 'MP Nagar'], 399.00, 'verified'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa03', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb02', 'plumber', 'Pipe Leak & Tap Fitting', ARRAY['MP Nagar', 'Zone 1', 'Zone 2'], 149.00, 'call_verified'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb02', 'mechanic', 'Two-Wheeler & Car Breakdown Service', ARRAY['MP Nagar', 'Kolar Road'], 249.00, 'verified'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa05', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbb01', 'salon', 'Home Haircut & Grooming Package', ARRAY['Arera Colony'], 299.00, 'verified')
) AS v(id, provider_business_id, service_category, title, service_areas, base_visit_fee, ver_status)
WHERE NOT EXISTS (
  SELECT 1 FROM service_offerings so WHERE so.id = v.id::uuid
);

-- ----------------------------------------------------------------------------
-- 15. COURIER PARTNERS
-- ----------------------------------------------------------------------------
INSERT INTO courier_partners (id, partner_type, provider_name, display_name, vehicle_type, city, is_available, total_earnings_inr)
SELECT
  v.id::uuid,
  v.partner_type,
  v.provider_name,
  v.display_name,
  v.vehicle_type,
  'Bhopal',
  TRUE,
  v.earnings
FROM (VALUES
  ('cccccccc-cccc-cccc-cccc-cccccccccc01', 'independent', 'internal', 'Vikram Patel (Independent)', 'bike', 1240.00),
  ('cccccccc-cccc-cccc-cccc-cccccccccc02', 'business_fleet', 'internal', 'Sharma Store Fleet #1', 'e-scooter', 860.00),
  ('cccccccc-cccc-cccc-cccc-cccccccccc03', 'third_party_api', 'porter', 'Porter 2-Wheeler Express', 'bike', 0.00),
  ('cccccccc-cccc-cccc-cccc-cccccccccc04', 'third_party_api', 'shadowfax', 'Shadowfax Hyperlocal', 'bike', 0.00)
) AS v(id, partner_type, provider_name, display_name, vehicle_type, earnings)
WHERE NOT EXISTS (
  SELECT 1 FROM courier_partners cp WHERE cp.id = v.id::uuid
);

-- ----------------------------------------------------------------------------
-- 16. PLATFORM COMMISSIONS
-- ----------------------------------------------------------------------------
INSERT INTO platform_commissions (vertical, commission_percent)
SELECT v.vertical, v.commission_percent
FROM (VALUES
  ('b2c_retail', 3.5),
  ('b2b_wholesale', 1.5),
  ('local_services', 8.0),
  ('courier_logistics', 5.0)
) AS v(vertical, commission_percent)
WHERE NOT EXISTS (
  SELECT 1 FROM platform_commissions pc WHERE pc.vertical = v.vertical
);

-- ----------------------------------------------------------------------------
-- 17. POSTGIS GEOMETRY SYNC & SPATIAL SEARCH FUNCTIONS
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
-- 18. BUSINESS LOGIC TRIGGERS FOR SUPPLIERS & LOGISTICS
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

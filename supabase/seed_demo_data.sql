-- ============================================================================
-- DUKAN-AI / KiranaIQ: Idempotent Demo Data Seed Script
-- Run this in Supabase SQL Editor AFTER 001_kiranaiq_schema.sql and
-- 002_multi_role_city_commerce.sql.
-- ============================================================================

INSERT INTO data_sources (id, source_type, source_name, owner_id, trust_level, last_synced_at)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'pos_sync', 'Gupta Kirana POS Sync', '22222222-2222-2222-2222-222222222201', 'high', NOW()),
  ('11111111-1111-1111-1111-111111111102', 'csv', 'Sharma Supermart CSV', '22222222-2222-2222-2222-222222222202', 'medium', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO retailers (id, business_name, owner_name, phone_number)
VALUES
  ('22222222-2222-2222-2222-222222222201', 'Gupta Kirana', 'Rajesh Gupta', '+919826000001'),
  ('22222222-2222-2222-2222-222222222202', 'Sharma General Store & Wholesale', 'Amit Sharma', '+919826000002'),
  ('22222222-2222-2222-2222-222222222203', 'Patel Provision Store', 'Suresh Patel', '+919826000003')
ON CONFLICT (phone_number) DO NOTHING;

INSERT INTO shops (id, retailer_id, name, city, locality, address, lat, lng, phone_number, is_active, delivery_available, pickup_available, free_delivery_min_order, estimated_delivery_mins)
VALUES
  ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'Gupta Kirana', 'Bhopal', 'Arera Colony', 'E-4/12, Arera Colony, Bhopal', 23.2156, 77.4305, '+919826000001', TRUE, TRUE, TRUE, 200, 15),
  ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222202', 'Sharma Supermart', 'Bhopal', 'MP Nagar', 'Zone 2, MP Nagar, Bhopal', 23.2313, 77.4326, '+919826000002', TRUE, TRUE, TRUE, 300, 30),
  ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222203', 'Patel Provision Store', 'Bhopal', 'Kolar Road', '14, Kolar Road, Bhopal', 23.1924, 77.4192, '+919826000003', TRUE, FALSE, TRUE, 0, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO brands (id, name, normalized_name, aliases)
VALUES
  ('44444444-4444-4444-4444-444444444401', 'Fortune', 'fortune', ARRAY['fortun', 'फॉर्च्यून']),
  ('44444444-4444-4444-4444-444444444402', 'Aashirvaad', 'aashirvaad', ARRAY['ashirwad', 'आशीर्वाद']),
  ('44444444-4444-4444-4444-444444444403', 'Amul', 'amul', ARRAY['अमूल']),
  ('44444444-4444-4444-4444-444444444404', 'Tata', 'tata', ARRAY['टाटा'])
ON CONFLICT (normalized_name) DO NOTHING;

INSERT INTO categories (id, name, normalized_name)
VALUES
  ('55555555-5555-5555-5555-555555555501', 'Edible Oil', 'edible oil'),
  ('55555555-5555-5555-5555-555555555502', 'Atta & Flour', 'atta flour'),
  ('55555555-5555-5555-5555-555555555503', 'Dairy', 'dairy'),
  ('55555555-5555-5555-5555-555555555504', 'Tea, Sugar & Salt', 'tea sugar salt')
ON CONFLICT (normalized_name) DO NOTHING;

INSERT INTO products (id, canonical_name, normalized_name, category_id, description, is_verified, verification_method, source_id)
VALUES
  ('66666666-6666-6666-6666-666666666601', 'Cooking Oil', 'cooking oil', '55555555-5555-5555-5555-555555555501', 'Refined sunflower and mustard edible cooking oil', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666602', 'Whole Wheat Atta', 'whole wheat atta', '55555555-5555-5555-5555-555555555502', 'Chakki fresh whole wheat flour', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666603', 'Refined Sugar', 'refined sugar', '55555555-5555-5555-5555-555555555504', 'Sulphur-free crystal white sugar', TRUE, 'catalog_audit', '11111111-1111-1111-1111-111111111101')
ON CONFLICT (normalized_name) DO NOTHING;

INSERT INTO product_variants (id, product_id, brand_id, variant_name, package_size, unit, barcode, is_verified)
VALUES
  ('77777777-7777-7777-7777-777777777701', '66666666-6666-6666-6666-666666666601', '44444444-4444-4444-4444-444444444401', 'Fortune Sunlite Oil', 2, 'l', '8901234001', TRUE),
  ('77777777-7777-7777-7777-777777777702', '66666666-6666-6666-6666-666666666602', '44444444-4444-4444-4444-444444444402', 'Aashirvaad Shudh Chakki Atta', 5, 'kg', '8901234004', TRUE),
  ('77777777-7777-7777-7777-777777777703', '66666666-6666-6666-6666-666666666603', '44444444-4444-4444-4444-444444444404', 'Crystal Refined Sugar', 1, 'kg', '8901234010', TRUE)
ON CONFLICT (barcode) DO NOTHING;

INSERT INTO shop_inventory (shop_id, variant_id, in_stock, stock_quantity, source_id, verification_status, verification_method, confidence, last_verified_at)
VALUES
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777701', TRUE, 12, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777701', TRUE, NULL, '11111111-1111-1111-1111-111111111102', 'unverified', 'csv_import', 0.60, NULL),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777702', TRUE, 15, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW()),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777703', TRUE, 40, '11111111-1111-1111-1111-111111111101', 'verified', 'pos_sync', 0.98, NOW())
ON CONFLICT (shop_id, variant_id) DO NOTHING;

INSERT INTO product_prices (shop_id, variant_id, price, mrp, verification_status, verification_method, confidence)
VALUES
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777701', 265, 275, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333302', '77777777-7777-7777-7777-777777777701', 260, 275, 'unverified', 'csv_import', 0.60),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777702', 245, 255, 'verified', 'pos_sync', 0.98),
  ('33333333-3333-3333-3333-333333333301', '77777777-7777-7777-7777-777777777703', 46, 52, 'verified', 'pos_sync', 0.98)
ON CONFLICT (shop_id, variant_id) DO NOTHING;

INSERT INTO platform_commissions (vertical, commission_percent)
VALUES
  ('b2c_retail', 3.5),
  ('b2b_wholesale', 1.5),
  ('local_services', 8.0),
  ('courier_logistics', 5.0)
ON CONFLICT (vertical) DO NOTHING;

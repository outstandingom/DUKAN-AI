-- ============================================================================
-- DUKAN-AI / KiranaIQ: Multi-Sided City Commerce Ecosystem Schema (Migration 002)
-- Supports: Multi-role businesses, B2C Retail, B2B Wholesale/Procurement,
-- Local Services, Hybrid Courier Logistics (Independent + 3PL), & Admin Ops.
-- ============================================================================

-- 1. MULTI-ROLE BUSINESS IDENTITY & BRANCHES
CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_auth_user_id UUID NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Bhopal',
  gstin TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  branch_name TEXT NOT NULL,
  locality TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  opening_hours JSONB NOT NULL DEFAULT '{"mon_sun": "08:00-22:00"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN (
    'retailer', 'supplier', 'delivery_provider', 'service_provider', 'inventory_manager'
  )),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (business_id, role)
);

-- 2. WHOLESALE CATALOG & MOQ (Independent from Retail Prices)
CREATE TABLE IF NOT EXISTS wholesale_catalog_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES business_branches(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  bulk_price NUMERIC(10, 2) NOT NULL CHECK (bulk_price >= 0),
  moq INTEGER NOT NULL DEFAULT 5 CHECK (moq > 0),
  warehouse_stock INTEGER NOT NULL DEFAULT 0 CHECK (warehouse_stock >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (supplier_business_id, branch_id, variant_id)
);

-- 3. B2B PROCUREMENT REQUESTS (Separate Lifecycle from B2C Orders)
CREATE TABLE IF NOT EXISTS b2b_procurement_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code TEXT NOT NULL UNIQUE,
  buyer_business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT,
  supplier_business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'quoted', 'accepted', 'rejected', 'dispatched', 'received')),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  fulfillment_mode TEXT NOT NULL DEFAULT 'delivery' CHECK (fulfillment_mode IN ('delivery', 'pickup')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS b2b_procurement_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  procurement_id UUID NOT NULL REFERENCES b2b_procurement_requests(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_bulk_price NUMERIC(10, 2) NOT NULL CHECK (unit_bulk_price >= 0)
);

-- 4. LOCAL SERVICES & BOOKINGS (Separate Availability & Lifecycle)
CREATE TABLE IF NOT EXISTS service_offerings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  service_category TEXT NOT NULL CHECK (service_category IN (
    'electrician', 'plumber', 'mechanic', 'salon', 'cleaning', 'photographer', 'ac_repair', 'home_maintenance'
  )),
  title TEXT NOT NULL,
  service_areas TEXT[] NOT NULL DEFAULT '{}',
  base_visit_fee NUMERIC(10, 2) NOT NULL DEFAULT 199.00,
  is_available_today BOOLEAN NOT NULL DEFAULT TRUE,
  verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('verified', 'call_verified', 'unverified')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  service_offering_id UUID NOT NULL REFERENCES service_offerings(id) ON DELETE RESTRICT,
  provider_business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT,
  scheduled_slot TEXT NOT NULL,
  address TEXT NOT NULL,
  estimated_fee NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. COURIER PARTNERS (Independent + Business Fleet + 3PL APIs) & ASSIGNMENTS
CREATE TABLE IF NOT EXISTS courier_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID,
  business_id UUID REFERENCES businesses(id) ON DELETE SET NULL,
  partner_type TEXT NOT NULL CHECK (partner_type IN ('independent', 'business_fleet', 'third_party_api')),
  provider_name TEXT NOT NULL DEFAULT 'internal', -- internal | porter | dunzo | shadowfax
  display_name TEXT NOT NULL,
  vehicle_type TEXT NOT NULL DEFAULT 'bike',
  city TEXT NOT NULL DEFAULT 'Bhopal',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  total_earnings_inr NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_code TEXT NOT NULL UNIQUE,
  source_type TEXT NOT NULL CHECK (source_type IN ('b2c_order', 'b2b_procurement')),
  source_id UUID NOT NULL,
  courier_partner_id UUID REFERENCES courier_partners(id) ON DELETE SET NULL,
  pickup_address TEXT NOT NULL,
  dropoff_address TEXT NOT NULL,
  payout_inr NUMERIC(10, 2) NOT NULL DEFAULT 45.00,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'assigned', 'picked_up', 'in_transit', 'delivered', 'failed')),
  pod_otp TEXT,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ADMIN: DISPUTES & PLATFORM COMMISSIONS
CREATE TABLE IF NOT EXISTS platform_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical TEXT NOT NULL UNIQUE CHECK (vertical IN ('b2c_retail', 'b2b_wholesale', 'local_services', 'courier_logistics')),
  commission_percent NUMERIC(5, 2) NOT NULL CHECK (commission_percent >= 0 AND commission_percent <= 50),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL,
  raised_by TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved')),
  resolution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS POLICIES FOR MULTI-ROLE ISOLATION
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE b2b_procurement_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY business_owner_isolation ON businesses
  FOR ALL USING (auth.uid() = owner_auth_user_id);

CREATE POLICY business_public_verified_read ON businesses
  FOR SELECT USING (verification_status = 'verified');

CREATE POLICY b2b_participant_isolation ON b2b_procurement_requests
  FOR ALL USING (
    buyer_business_id IN (SELECT id FROM businesses WHERE owner_auth_user_id = auth.uid())
    OR supplier_business_id IN (SELECT id FROM businesses WHERE owner_auth_user_id = auth.uid())
  );

CREATE POLICY service_booking_isolation ON service_bookings
  FOR ALL USING (
    customer_id IN (SELECT id FROM customers WHERE auth_user_id = auth.uid())
    OR provider_business_id IN (SELECT id FROM businesses WHERE owner_auth_user_id = auth.uid())
  );

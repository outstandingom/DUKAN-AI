import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const url = process.env.SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !serviceKey) {
  console.error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.\n' +
      'To seed Supabase directly from CLI, set SUPABASE_SERVICE_ROLE_KEY (sb_secret_...), OR run supabase/seed_demo_data.sql in the Supabase SQL Editor.'
  );
  process.exit(1);
}

const sb = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

async function seed() {
  const ds = await sb.from('data_sources').upsert(
    [
      { id: '11111111-1111-1111-1111-111111111101', source_type: 'pos_sync', source_name: 'Gupta Kirana POS Sync', owner_id: '22222222-2222-2222-2222-222222222201', trust_level: 'high' },
      { id: '11111111-1111-1111-1111-111111111102', source_type: 'csv', source_name: 'Sharma Supermart CSV', owner_id: '22222222-2222-2222-2222-222222222202', trust_level: 'medium' },
    ],
    { onConflict: 'id' }
  );
  if (ds.error) throw new Error(`data_sources: ${ds.error.message}`);

  const ret = await sb.from('retailers').upsert(
    [
      { id: '22222222-2222-2222-2222-222222222201', business_name: 'Gupta Kirana', owner_name: 'Rajesh Gupta', phone_number: '+919826000001' },
      { id: '22222222-2222-2222-2222-222222222202', business_name: 'Sharma General Store & Wholesale', owner_name: 'Amit Sharma', phone_number: '+919826000002' },
      { id: '22222222-2222-2222-2222-222222222203', business_name: 'Patel Provision Store', owner_name: 'Suresh Patel', phone_number: '+919826000003' },
    ],
    { onConflict: 'phone_number' }
  );
  if (ret.error) throw new Error(`retailers: ${ret.error.message}`);

  const shops = await sb.from('shops').upsert(
    [
      { id: '33333333-3333-3333-3333-333333333301', retailer_id: '22222222-2222-2222-2222-222222222201', name: 'Gupta Kirana', city: 'Bhopal', locality: 'Arera Colony', address: 'E-4/12, Arera Colony, Bhopal', lat: 23.2156, lng: 77.4305, phone_number: '+919826000001', is_active: true, delivery_available: true, pickup_available: true, free_delivery_min_order: 200, estimated_delivery_mins: 15 },
      { id: '33333333-3333-3333-3333-333333333302', retailer_id: '22222222-2222-2222-2222-222222222202', name: 'Sharma Supermart', city: 'Bhopal', locality: 'MP Nagar', address: 'Zone 2, MP Nagar, Bhopal', lat: 23.2313, lng: 77.4326, phone_number: '+919826000002', is_active: true, delivery_available: true, pickup_available: true, free_delivery_min_order: 300, estimated_delivery_mins: 30 },
      { id: '33333333-3333-3333-3333-333333333303', retailer_id: '22222222-2222-2222-2222-222222222203', name: 'Patel Provision Store', city: 'Bhopal', locality: 'Kolar Road', address: '14, Kolar Road, Bhopal', lat: 23.1924, lng: 77.4192, phone_number: '+919826000003', is_active: true, delivery_available: false, pickup_available: true, free_delivery_min_order: 0, estimated_delivery_mins: 0 },
    ],
    { onConflict: 'id' }
  );
  if (shops.error) throw new Error(`shops: ${shops.error.message}`);

  const brands = await sb.from('brands').upsert(
    [
      { id: '44444444-4444-4444-4444-444444444401', name: 'Fortune', normalized_name: 'fortune', aliases: ['fortun', 'फॉर्च्यून'] },
      { id: '44444444-4444-4444-4444-444444444402', name: 'Aashirvaad', normalized_name: 'aashirvaad', aliases: ['ashirwad', 'आशीर्वाद'] },
      { id: '44444444-4444-4444-4444-444444444403', name: 'Amul', normalized_name: 'amul', aliases: ['अमूल'] },
      { id: '44444444-4444-4444-4444-444444444404', name: 'Tata', normalized_name: 'tata', aliases: ['टाटा'] },
    ],
    { onConflict: 'normalized_name' }
  );
  if (brands.error) throw new Error(`brands: ${brands.error.message}`);

  const cats = await sb.from('categories').upsert(
    [
      { id: '55555555-5555-5555-5555-555555555501', name: 'Edible Oil', normalized_name: 'edible oil' },
      { id: '55555555-5555-5555-5555-555555555502', name: 'Atta & Flour', normalized_name: 'atta flour' },
      { id: '55555555-5555-5555-5555-555555555503', name: 'Dairy', normalized_name: 'dairy' },
      { id: '55555555-5555-5555-5555-555555555504', name: 'Tea, Sugar & Salt', normalized_name: 'tea sugar salt' },
    ],
    { onConflict: 'normalized_name' }
  );
  if (cats.error) throw new Error(`categories: ${cats.error.message}`);

  console.log('Supabase demo data seeded successfully!');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});

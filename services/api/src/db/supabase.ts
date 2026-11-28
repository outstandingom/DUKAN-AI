import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedAdminClient: SupabaseClient | null = null;

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim() || '';
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.SUPABASE_ANON_KEY?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  return {
    url,
    key,
    serviceRoleKey,
    isConfigured: Boolean(url && key),
    serviceRoleConfigured: Boolean(url && serviceRoleKey),
  };
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, key, isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return cachedClient;
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const { url, serviceRoleKey, serviceRoleConfigured } = getSupabaseConfig();
  if (!serviceRoleConfigured) return null;
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return cachedAdminClient;
}

export function createUserSupabaseClient(accessToken: string): SupabaseClient | null {
  const { url, key, isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;
  return createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function checkSupabaseConnection(): Promise<{
  configured: boolean;
  serviceRoleConfigured: boolean;
  reachable: boolean;
  schemaReady: boolean;
  error?: string;
}> {
  const { serviceRoleConfigured } = getSupabaseConfig();
  const client = getSupabaseAdminClient() ?? getSupabaseClient();
  if (!client) {
    return { configured: false, serviceRoleConfigured, reachable: false, schemaReady: false };
  }

  try {
    const { error } = await client.from('shops').select('id').limit(1);
    if (!error) {
      return { configured: true, serviceRoleConfigured, reachable: true, schemaReady: true };
    }
    const schemaMissing = error.code === '42P01' || /relation .* does not exist/i.test(error.message);
    return {
      configured: true,
      serviceRoleConfigured,
      reachable: true,
      schemaReady: !schemaMissing,
      error: error.message,
    };
  } catch (err) {
    return {
      configured: true,
      serviceRoleConfigured,
      reachable: false,
      schemaReady: false,
      error: (err as Error).message,
    };
  }
}

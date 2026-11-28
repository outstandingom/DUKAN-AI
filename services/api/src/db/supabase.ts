import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim() || '';
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.SUPABASE_ANON_KEY?.trim() || '';
  return { url, key, isConfigured: Boolean(url && key) };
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
  reachable: boolean;
  schemaReady: boolean;
  error?: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { configured: false, reachable: false, schemaReady: false };
  }

  try {
    const { error } = await client.from('shops').select('id').limit(1);
    if (!error) {
      return { configured: true, reachable: true, schemaReady: true };
    }
    // Reachable, but migration 001_kiranaiq_schema.sql may not be applied yet
    const schemaMissing = error.code === '42P01' || /relation .* does not exist/i.test(error.message);
    return {
      configured: true,
      reachable: true,
      schemaReady: !schemaMissing,
      error: error.message,
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      schemaReady: false,
      error: (err as Error).message,
    };
  }
}

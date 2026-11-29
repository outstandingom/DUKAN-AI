import { createUserSupabaseClient, getSupabaseClient } from '../../db/supabase.ts';

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export class AuthService {
  async register(input: { email: string; password: string; fullName?: string; phoneNumber?: string; role?: string }) {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured');

    const role = input.role === 'retailer' ? 'retailer' : 'customer';
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName || input.email.split('@')[0],
          phone_number: input.phoneNumber || '',
          role,
        },
      },
    });
    if (error) throw new Error(error.message);

    if (data.session?.access_token && data.user && role === 'customer' && input.phoneNumber) {
      const userClient = createUserSupabaseClient(data.session.access_token);
      if (userClient) {
        await userClient.from('customers').upsert(
          {
            auth_user_id: data.user.id,
            full_name: input.fullName || input.email.split('@')[0],
            phone_number: input.phoneNumber,
            city: 'Bhopal',
          },
          { onConflict: 'auth_user_id' }
        );
      }
    }

    return {
      user: data.user
        ? { id: data.user.id, email: data.user.email, fullName: input.fullName || data.user.user_metadata?.full_name, role }
        : null,
      session: data.session
        ? { accessToken: data.session.access_token, refreshToken: data.session.refresh_token, expiresAt: data.session.expires_at }
        : null,
      requiresEmailConfirmation: !data.session,
    };
  }

  async login(email: string, password: string) {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured');

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) {
      throw new Error(error?.message || 'Invalid login credentials');
    }

    return {
      user: {
        id: data.user.id,
        email: data.user.email,
        fullName: data.user.user_metadata?.full_name || data.user.email?.split('@')[0],
        role: data.user.user_metadata?.role || 'customer',
      },
      session: {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: data.session.expires_at,
      },
    };
  }

  async getUserFromToken(token: string) {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured');

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) throw new Error(error?.message || 'Invalid or expired session');

    return {
      id: data.user.id,
      email: data.user.email,
      fullName: data.user.user_metadata?.full_name || data.user.email?.split('@')[0],
      role: data.user.user_metadata?.role || 'customer',
    };
  }

  async logout(token: string) {
    const userClient = createUserSupabaseClient(token);
    if (userClient) await userClient.auth.signOut();
  }
}

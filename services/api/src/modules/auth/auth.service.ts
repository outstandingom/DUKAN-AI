import type { CommerceStore } from '../../db/store.ts';
import { createUserSupabaseClient, getSupabaseClient } from '../../db/supabase.ts';

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export interface RegisterInput {
  email: string;
  password: string;
  fullName?: string;
  phoneNumber?: string;
  role?: 'customer' | 'retailer' | 'courier' | 'supplier' | 'services' | 'admin';
  shopName?: string;
  locality?: string;
  address?: string;
  lat?: number;
  lng?: number;
  vehicleType?: 'bike' | 'e-scooter' | 'van';
  serviceCategory?: 'electrician' | 'plumber' | 'mechanic' | 'salon' | 'ac_repair' | 'cleaning';
  baseVisitFee?: number;
}

export class AuthService {
  private readonly store?: CommerceStore;

  constructor(store?: CommerceStore) {
    this.store = store;
  }

  async register(input: RegisterInput) {
    const supabase = getSupabaseClient();
    const role = input.role || 'customer';
    const fullName = input.fullName || input.email.split('@')[0];
    const phoneNumber = input.phoneNumber || '';
    const lat = typeof input.lat === 'number' ? input.lat : 23.2156;
    const lng = typeof input.lng === 'number' ? input.lng : 77.4305;
    const locality = input.locality || 'Bhopal';
    const shopName = input.shopName || `${fullName}'s Store`;

    // 1. Immediately register in the in-memory engine so nearby search and orders work right away
    if (this.store) {
      if (role === 'retailer') {
        this.store.registerRetailShop({
          retailerName: fullName,
          shopName,
          locality,
          address: input.address,
          lat,
          lng,
          phoneNumber,
        });
      } else if (role === 'courier') {
        this.store.registerCourier({
          name: fullName,
          vehicleType: input.vehicleType,
          city: locality,
          lat,
          lng,
        });
      } else if (role === 'services') {
        this.store.registerService({
          providerName: fullName,
          category: input.serviceCategory || 'electrician',
          locality,
          baseVisitFee: input.baseVisitFee || 199,
          lat,
          lng,
        });
      }
    }

    // 2. If Supabase is configured, sync to Supabase Auth & DB tables
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          data: {
            full_name: fullName,
            phone_number: phoneNumber,
            role,
            shop_name: shopName,
            locality,
            address: input.address,
            lat,
            lng,
            vehicle_type: input.vehicleType,
            service_category: input.serviceCategory,
          },
        },
      });
      if (error) throw new Error(error.message);

      if (data.session?.access_token && data.user) {
        const userClient = createUserSupabaseClient(data.session.access_token);
        if (userClient) {
          if (role === 'customer' && phoneNumber) {
            await userClient.from('customers').upsert(
              {
                auth_user_id: data.user.id,
                full_name: fullName,
                phone_number: phoneNumber,
                city: locality,
                lat,
                lng,
              },
              { onConflict: 'auth_user_id' }
            );
          } else if (role === 'retailer') {
            await userClient.from('retailers').upsert(
              {
                auth_user_id: data.user.id,
                business_name: shopName,
                owner_name: fullName,
                phone_number: phoneNumber || '+91' + Date.now().toString().slice(-10),
              },
              { onConflict: 'auth_user_id' }
            );
          }
        }
      }

      return {
        user: data.user
          ? {
              id: data.user.id,
              email: data.user.email,
              fullName,
              phoneNumber,
              role,
              shopName: role === 'retailer' ? shopName : undefined,
              locality,
              lat,
              lng,
              vehicleType: input.vehicleType,
              serviceCategory: input.serviceCategory,
            }
          : null,
        session: data.session
          ? { accessToken: data.session.access_token, refreshToken: data.session.refresh_token, expiresAt: data.session.expires_at }
          : null,
        requiresEmailConfirmation: !data.session,
      };
    }

    // 3. Fallback demo session if Supabase is offline or not configured in environment
    const demoId = `usr-${Date.now().toString().slice(-6)}`;
    const demoUser = {
      id: demoId,
      email: input.email,
      fullName,
      phoneNumber,
      role,
      shopName: role === 'retailer' ? shopName : undefined,
      locality,
      lat,
      lng,
      vehicleType: input.vehicleType,
      serviceCategory: input.serviceCategory,
    };
    const demoToken = `demo_token_${Buffer.from(JSON.stringify(demoUser)).toString('base64url')}`;

    return {
      user: demoUser,
      session: {
        accessToken: demoToken,
        refreshToken: 'demo_refresh_token',
        expiresAt: Math.floor(Date.now() / 1000) + 86400 * 30,
      },
      requiresEmailConfirmation: false,
    };
  }

  async demoLogin(rawRole: string = 'customer', customName?: string) {
    const role = (['retailer', 'courier', 'services', 'supplier', 'admin', 'customer'].includes(rawRole)
      ? rawRole
      : 'customer') as 'customer' | 'retailer' | 'courier' | 'supplier' | 'services' | 'admin';

    let demoUser: {
      id: string;
      email: string;
      fullName: string;
      phoneNumber: string;
      role: string;
      shopName?: string;
      locality: string;
      address?: string;
      lat: number;
      lng: number;
      vehicleType?: 'bike' | 'e-scooter' | 'van';
      serviceCategory?: 'electrician' | 'plumber' | 'mechanic' | 'salon' | 'ac_repair' | 'cleaning';
      baseVisitFee?: number;
    };

    switch (role) {
      case 'retailer':
        demoUser = {
          id: 'usr-demo-retailer',
          email: 'retailer@dukan.ai',
          fullName: customName || 'Amit Sharma (Kirana Owner)',
          phoneNumber: '+91 98260 12345',
          role: 'retailer',
          shopName: 'Sharma Supermart',
          locality: 'MP Nagar Zone 2',
          address: 'Shop 12, Main Market, MP Nagar, Bhopal',
          lat: 23.2313,
          lng: 77.4326,
        };
        if (this.store) {
          this.store.registerRetailShop({
            retailerName: demoUser.fullName,
            shopName: demoUser.shopName!,
            locality: demoUser.locality,
            address: demoUser.address,
            lat: demoUser.lat,
            lng: demoUser.lng,
            phoneNumber: demoUser.phoneNumber,
          });
        }
        break;

      case 'courier':
        demoUser = {
          id: 'usr-demo-courier',
          email: 'courier@dukan.ai',
          fullName: customName || 'Vikram Patel (Delivery Partner)',
          phoneNumber: '+91 98260 54321',
          role: 'courier',
          vehicleType: 'bike',
          locality: 'Bhopal Central',
          address: 'Delivery Hub, Zone 1, Bhopal',
          lat: 23.2156,
          lng: 77.4305,
        };
        if (this.store) {
          this.store.registerCourier({
            name: demoUser.fullName,
            vehicleType: demoUser.vehicleType,
            city: demoUser.locality,
            lat: demoUser.lat,
            lng: demoUser.lng,
          });
        }
        break;

      case 'services':
        demoUser = {
          id: 'usr-demo-services',
          email: 'electrician@dukan.ai',
          fullName: customName || 'Ramesh Sharma (Senior Electrician)',
          phoneNumber: '+91 98260 99887',
          role: 'services',
          serviceCategory: 'electrician',
          baseVisitFee: 199,
          locality: 'Arera Colony',
          address: 'Near 10 No. Market, Arera Colony, Bhopal',
          lat: 23.2156,
          lng: 77.4305,
        };
        if (this.store) {
          this.store.registerService({
            providerName: demoUser.fullName,
            category: demoUser.serviceCategory || 'electrician',
            locality: demoUser.locality,
            baseVisitFee: demoUser.baseVisitFee || 199,
            lat: demoUser.lat,
            lng: demoUser.lng,
          });
        }
        break;

      case 'supplier':
        demoUser = {
          id: 'usr-demo-supplier',
          email: 'supplier@dukan.ai',
          fullName: customName || 'Bhopal Agro Wholesale Depot',
          phoneNumber: '+91 98260 77665',
          role: 'supplier',
          locality: 'Karond Mandi',
          address: 'Shed 4B, Grain & Oilseed Mandi, Karond, Bhopal',
          lat: 23.2900,
          lng: 77.4100,
        };
        break;

      case 'admin':
        demoUser = {
          id: 'usr-demo-admin',
          email: 'admin@dukan.ai',
          fullName: customName || 'Platform Administrator',
          phoneNumber: '+91 98260 00000',
          role: 'admin',
          locality: 'Bhopal Head Office',
          lat: 23.2156,
          lng: 77.4305,
        };
        break;

      case 'customer':
      default:
        demoUser = {
          id: 'usr-demo-customer',
          email: 'customer@dukan.ai',
          fullName: customName || 'Rahul Verma (Customer)',
          phoneNumber: '+91 98260 11223',
          role: 'customer',
          locality: 'Arera Colony',
          address: 'E-4/200, Arera Colony, Bhopal',
          lat: 23.2156,
          lng: 77.4305,
        };
        break;
    }

    const demoToken = `demo_token_${Buffer.from(JSON.stringify(demoUser)).toString('base64url')}`;

    return {
      user: demoUser,
      session: {
        accessToken: demoToken,
        refreshToken: 'demo_refresh_token',
        expiresAt: Math.floor(Date.now() / 1000) + 86400 * 30,
      },
    };
  }

  async login(email: string, password?: string) {
    const isDemoEmail =
      email.toLowerCase().endsWith('@dukan.ai') ||
      !password ||
      password === 'dukan123' ||
      password === 'demo';

    if (isDemoEmail) {
      const detectedRole =
        email.includes('retailer') || email.includes('shop')
          ? 'retailer'
          : email.includes('courier') || email.includes('delivery')
            ? 'courier'
            : email.includes('service') || email.includes('electric')
              ? 'services'
              : email.includes('supplier') || email.includes('wholesale')
                ? 'supplier'
                : email.includes('admin')
                  ? 'admin'
                  : 'customer';
      return this.demoLogin(detectedRole);
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: password || '' });
      if (error || !data.session || !data.user) {
        throw new Error(error?.message || 'Invalid login credentials');
      }

      const meta = data.user.user_metadata || {};
      return {
        user: {
          id: data.user.id,
          email: data.user.email,
          fullName: meta.full_name || data.user.email?.split('@')[0],
          phoneNumber: meta.phone_number,
          role: meta.role || 'customer',
          shopName: meta.shop_name,
          locality: meta.locality,
          lat: meta.lat,
          lng: meta.lng,
          vehicleType: meta.vehicle_type,
          serviceCategory: meta.service_category,
        },
        session: {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresAt: data.session.expires_at,
        },
      };
    }

    // Demo fallback login if Supabase is offline
    const detectedRole =
      email.includes('retailer') || email.includes('shop')
        ? 'retailer'
        : email.includes('courier') || email.includes('delivery')
          ? 'courier'
          : email.includes('service') || email.includes('electric')
            ? 'services'
            : email.includes('supplier') || email.includes('wholesale')
              ? 'supplier'
              : 'customer';

    return this.demoLogin(detectedRole);
  }

  async getUserFromToken(token: string) {
    if (token.startsWith('demo_token_')) {
      try {
        const json = Buffer.from(token.replace('demo_token_', ''), 'base64url').toString('utf8');
        return JSON.parse(json);
      } catch {
        return { id: 'usr-demo', email: 'user@dukan.ai', fullName: 'Demo User', role: 'customer' };
      }
    }

    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured');

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) throw new Error(error?.message || 'Invalid or expired session');

    const meta = data.user.user_metadata || {};
    return {
      id: data.user.id,
      email: data.user.email,
      fullName: meta.full_name || data.user.email?.split('@')[0],
      phoneNumber: meta.phone_number,
      role: meta.role || 'customer',
      shopName: meta.shop_name,
      locality: meta.locality,
      lat: meta.lat,
      lng: meta.lng,
      vehicleType: meta.vehicle_type,
      serviceCategory: meta.service_category,
    };
  }

  async logout(token: string) {
    if (token.startsWith('demo_token_')) return;
    const userClient = createUserSupabaseClient(token);
    if (userClient) await userClient.auth.signOut();
  }
}

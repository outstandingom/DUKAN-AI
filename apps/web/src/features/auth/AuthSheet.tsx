import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch, setStoredToken } from '../../lib/api';
import type { AuthUser, RoleMode } from '../../types/api';

interface AuthSheetProps {
  open: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser | null) => void;
  onSwitchWorkspace?: (role: RoleMode) => void;
}

const REGISTRATION_ROLES: Array<{
  id: RoleMode;
  title: string;
  sub: string;
  icon: string;
  bg: string;
  color: string;
}> = [
  { id: 'customer', title: 'Normal Customer', sub: 'Buy groceries & track orders', icon: 'shopping_bag', bg: '#EFF6FF', color: '#1D4ED8' },
  { id: 'retailer', title: 'Retail Shop / Kirana', sub: 'Manage catalog, stock & sales', icon: 'storefront', bg: '#EAF5EF', color: '#146C43' },
  { id: 'courier', title: 'Courier Partner', sub: 'Hyperlocal delivery & payouts', icon: 'two_wheeler', bg: '#FEF3C7', color: '#D97706' },
  { id: 'services', title: 'Service Provider', sub: 'Electrician, Plumber, AC Repair', icon: 'handyman', bg: '#FDF2F8', color: '#BE185D' },
  { id: 'supplier', title: 'Wholesale Supplier', sub: 'B2B bulk supply & MOQs', icon: 'warehouse', bg: '#F3E8FF', color: '#7E22CE' },
];

const SERVICE_CATEGORIES = [
  { id: 'electrician', label: 'Electrician (इलेक्ट्रीशियन)' },
  { id: 'plumber', label: 'Plumber (नलसाज)' },
  { id: 'ac_repair', label: 'AC Service & Repair (एसी रिपेयर)' },
  { id: 'mechanic', label: 'Auto / Bike Mechanic (मैकेनिक)' },
  { id: 'salon', label: 'Home Grooming / Salon (सैलून)' },
  { id: 'cleaning', label: 'Home Deep Cleaning (सफाई)' },
];

const VEHICLE_OPTIONS = [
  { id: 'bike', label: 'Motorbike / Scooter' },
  { id: 'e-scooter', label: 'Electric Scooter (EV)' },
  { id: 'bicycle', label: 'Bicycle' },
  { id: 'van', label: 'Cargo 3-Wheeler / Van' },
];

const DEMO_ACCOUNTS: Array<{
  role: RoleMode;
  title: string;
  badge: string;
  sub: string;
  icon: string;
  bg: string;
  color: string;
  border: string;
}> = [
  {
    role: 'retailer',
    title: 'Shopkeeper / Retailer',
    badge: 'Sharma Supermart',
    sub: 'Manage catalog, stock & pricing, daily sales & staff',
    icon: 'storefront',
    bg: '#EAF5EF',
    color: '#146C43',
    border: '#A7F3D0',
  },
  {
    role: 'courier',
    title: 'Courier Partner',
    badge: 'Shadowfax Fleet',
    sub: 'Hyperlocal orders, route directions & real-time delivery',
    icon: 'two_wheeler',
    bg: '#FEF3C7',
    color: '#92400E',
    border: '#FDE68A',
  },
  {
    role: 'services',
    title: 'Service Provider',
    badge: 'Electrician & Repair',
    sub: 'Receive home service bookings, visit fees & dispatch',
    icon: 'handyman',
    bg: '#FDF2F8',
    color: '#9D174D',
    border: '#FBCFE8',
  },
  {
    role: 'supplier',
    title: 'Wholesale Supplier',
    badge: 'Bhopal Agro Depot',
    sub: 'B2B bulk orders, inventory supplies & bulk MOQs',
    icon: 'warehouse',
    bg: '#F3E8FF',
    color: '#7E22CE',
    border: '#E9D5FF',
  },
  {
    role: 'customer',
    title: 'Normal Customer',
    badge: 'Verified Buyer',
    sub: 'Compare local shops, monthly ration order, voice shopping & cart',
    icon: 'shopping_bag',
    bg: '#EFF6FF',
    color: '#1D4ED8',
    border: '#BFDBFE',
  },
];

export function AuthSheet({ open, user, onClose, onAuthenticated, onSwitchWorkspace }: AuthSheetProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [selectedRole, setSelectedRole] = useState<RoleMode>('customer');

  // Common credentials
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Retail Shop specific fields
  const [shopName, setShopName] = useState('');
  const [locality, setLocality] = useState('Arera Colony');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<{ text: string; ok: boolean } | null>(null);

  // Courier specific fields
  const [vehicleType, setVehicleType] = useState<'bike' | 'e-scooter' | 'van'>('bike');

  // Services specific fields
  const [serviceCategory, setServiceCategory] = useState<'electrician' | 'plumber' | 'mechanic' | 'salon' | 'ac_repair' | 'cleaning'>('electrician');
  const [baseVisitFee, setBaseVisitFee] = useState('199');

  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleDetectGps() {
    if (!('geolocation' in navigator)) {
      setGpsStatus({ text: 'GPS not supported on this browser', ok: false });
      return;
    }
    setGpsStatus({ text: 'Detecting GPS coordinates...', ok: true });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dLat = Number(pos.coords.latitude.toFixed(6));
        const dLng = Number(pos.coords.longitude.toFixed(6));
        setLat(dLat);
        setLng(dLng);
        setGpsStatus({
          text: `GPS Verified: Lat ${dLat}, Lng ${dLng}`,
          ok: true,
        });
      },
      (err) => {
        const fallbackLat = 23.2156;
        const fallbackLng = 77.4305;
        setLat(fallbackLat);
        setLng(fallbackLng);
        setGpsStatus({
          text: `GPS note (${err.message}). Set to Bhopal default: ${fallbackLat}, ${fallbackLng}`,
          ok: false,
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleSubmit() {
    setMessage(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setMessage({ text: 'Enter a valid email address.', ok: false });
      return;
    }
    if (password.length < 6) {
      setMessage({ text: 'Password must contain at least 6 characters.', ok: false });
      return;
    }
    if (mode === 'register' && !fullName.trim()) {
      setMessage({ text: 'Enter your full name to create an account.', ok: false });
      return;
    }
    if (mode === 'register' && selectedRole === 'retailer' && !shopName.trim()) {
      setMessage({ text: 'Enter your shop or store name.', ok: false });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        email: normalizedEmail,
        password,
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        role: selectedRole,
        shopName: selectedRole === 'retailer' ? shopName.trim() : undefined,
        locality: locality.trim() || 'Arera Colony',
        address: address.trim(),
        lat: lat ?? 23.2156,
        lng: lng ?? 77.4305,
        vehicleType: selectedRole === 'courier' ? vehicleType : undefined,
        serviceCategory: selectedRole === 'services' ? serviceCategory : undefined,
        baseVisitFee: selectedRole === 'services' ? Number(baseVisitFee) || 199 : undefined,
      };

      const data = await apiFetch<{
        user: AuthUser | null;
        session: { accessToken: string } | null;
        requiresEmailConfirmation?: boolean;
      }>(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(mode === 'login' ? { email: normalizedEmail, password } : payload),
      });

      if (data.requiresEmailConfirmation) {
        setMessage({ text: 'Account created! Check your email to confirm, then sign in.', ok: true });
        return;
      }
      if (data.session?.accessToken) {
        setStoredToken(data.session.accessToken);
      }
      onAuthenticated(data.user);
      onClose();
    } catch (err) {
      const errorMessage = (err as Error).message || 'Authentication request failed.';
      setMessage({ text: errorMessage, ok: false });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogout() {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    setStoredToken(null);
    onAuthenticated(null);
  }

  async function handleInstantDemoLogin(demoRole: RoleMode) {
    setMessage(null);
    setIsSubmitting(true);
    try {
      const data = await apiFetch<{
        user: AuthUser;
        session: { accessToken: string };
      }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: demoRole }),
      });

      if (data.session?.accessToken) {
        setStoredToken(data.session.accessToken);
      }
      onAuthenticated(data.user);
      if (onSwitchWorkspace) {
        onSwitchWorkspace(demoRole);
      }
      onClose();
    } catch (err) {
      const errorMessage = (err as Error).message || 'Demo login failed.';
      setMessage({ text: errorMessage, ok: false });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={user ? 'Your Account & Identity' : mode === 'login' ? 'Sign In to DUKAN-AI' : 'Register on DUKAN-AI'}
    >
      {user ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: '#EAF5EF',
                  color: '#146C43',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
              </div>
              <div>
                <div className="title" style={{ fontSize: '1.05rem', fontWeight: 700 }}>{user.fullName}</div>
                <div className="sub" style={{ fontSize: '0.8rem' }}>{user.email} {user.phoneNumber ? `• ${user.phoneNumber}` : ''}</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              <Badge tone="ok" icon="verified">
                Role: {user.role ? String(user.role).toUpperCase() : 'CUSTOMER'}
              </Badge>
              {user.shopName && (
                <Badge tone="info" icon="storefront">{user.shopName}</Badge>
              )}
              {user.locality && (
                <Badge tone="info" icon="location_on">{user.locality}</Badge>
              )}
            </div>

            {user.lat && user.lng && (
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)', background: '#F8FAFC', padding: '6px 10px', borderRadius: 8, marginTop: 4 }}>
                📍 Coordinates: {user.lat.toFixed(4)}, {user.lng.toFixed(4)} (GPS Linked)
              </div>
            )}
          </Card>

          {onSwitchWorkspace && (
            <Button
              variant="primary"
              icon="dashboard"
              onClick={() => {
                const targetRole = (user.role as RoleMode) || 'customer';
                onSwitchWorkspace(targetRole);
              }}
            >
              Switch to My {user.role ? String(user.role).toUpperCase() : 'APP'} Workspace
            </Button>
          )}

          {/* Switch Demo Role (1-Click, No Password) */}
          <div style={{ marginTop: 4, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 10 }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <span className="material-symbols-rounded" style={{ color: '#D97706', fontSize: 18 }}>bolt</span>
              Switch Demo Role (1-Click, No Password)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {DEMO_ACCOUNTS.filter(d => d.role !== user.role).map((demo) => (
                <button
                  key={demo.role}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleInstantDemoLogin(demo.role)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    fontSize: '0.76rem',
                    textAlign: 'left',
                    background: demo.bg,
                    border: `1px solid ${demo.border}`,
                    color: demo.color,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 600,
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: 18 }}>{demo.icon}</span>
                  <span>{demo.title.split(' / ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <Button variant="outline" icon="logout" onClick={handleLogout}>
            Sign Out
          </Button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Instant Demo Access (No Password Required) */}
          <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem', color: '#0F172A' }}>
                <span className="material-symbols-rounded" style={{ color: '#D97706', fontSize: 20 }}>bolt</span>
                Instant Demo Access (No Password)
              </div>
              <span style={{ fontSize: '0.68rem', color: '#16A34A', background: '#DCFCE7', padding: '2px 8px', borderRadius: 99, fontWeight: 700 }}>
                1-CLICK LOGIN
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--muted)', marginBottom: 8 }}>
              Click any role below to immediately enter the app as that user without passwords:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {DEMO_ACCOUNTS.map((demo) => (
                <button
                  key={demo.role}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleInstantDemoLogin(demo.role)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: `1px solid ${demo.border}`,
                    background: demo.bg,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: '#FFFFFF',
                        color: demo.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                      }}
                    >
                      <span className="material-symbols-rounded" style={{ fontSize: 18 }}>{demo.icon}</span>
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0F172A' }}>{demo.title}</span>
                        <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: 4, background: '#FFFFFF', color: demo.color, fontWeight: 600 }}>
                          {demo.badge}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.71rem', color: '#475569', marginTop: 1 }}>{demo.sub}</div>
                    </div>
                  </div>
                  <span className="material-symbols-rounded" style={{ color: demo.color, fontSize: 18 }}>
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--muted)', margin: '4px 0', fontWeight: 600 }}>
            ── OR SIGN IN / REGISTER WITH CUSTOM EMAIL ──
          </div>

          {/* Mode Switcher */}
          <div className="seg" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <button className={`seg-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>
              Sign In
            </button>
            <button className={`seg-btn ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>
              Create Account
            </button>
          </div>

          {mode === 'register' && (
            <>
              {/* Role Selector */}
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)', marginTop: 4 }}>
                Choose Your Account Type:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {REGISTRATION_ROLES.map((r) => {
                  const isSelected = selectedRole === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      className={`dept-tile ${isSelected ? 'active' : ''}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        textAlign: 'left',
                        borderRadius: 10,
                        border: isSelected ? '1.5px solid var(--brand)' : '1px solid var(--line)',
                        background: isSelected ? '#F0FDF4' : 'var(--card)',
                      }}
                      onClick={() => setSelectedRole(r.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            background: r.bg,
                            color: r.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <span className="material-symbols-rounded" style={{ fontSize: 18 }}>
                            {r.icon}
                          </span>
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{r.title}</div>
                          <div className="sub" style={{ fontSize: '0.72rem' }}>{r.sub}</div>
                        </div>
                      </div>
                      <span className="material-symbols-rounded" style={{ color: isSelected ? 'var(--brand)' : 'var(--line)', fontSize: 20 }}>
                        {isSelected ? 'radio_button_checked' : 'radio_button_unchecked'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Personal Info */}
              <input
                className="search-bar"
                style={{ width: '100%', fontSize: '0.86rem' }}
                placeholder="Full Name (आपका पूरा नाम)"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <input
                className="search-bar"
                style={{ width: '100%', fontSize: '0.86rem' }}
                placeholder="Phone Number (+91 98260 00000)"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />

              {/* Role-Specific Fields */}
              {selectedRole === 'retailer' && (
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="material-symbols-rounded" style={{ fontSize: 18, color: '#16A34A' }}>storefront</span>
                    Retail Shop & Location Setup
                  </div>
                  <input
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.84rem', background: '#FFFFFF' }}
                    placeholder="Shop / Store Name (e.g. Gupta Kirana)"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                  />
                  <input
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.84rem', background: '#FFFFFF' }}
                    placeholder="Market Locality (e.g. Arera Colony, MP Nagar)"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                  />
                  <input
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.84rem', background: '#FFFFFF' }}
                    placeholder="Full Address / Shop Number"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />

                  {/* GPS Coordinates Section */}
                  <div style={{ borderTop: '1px dashed #CBD5E1', paddingTop: 8, marginTop: 2 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>Shop GPS Coordinates:</span>
                      <button
                        type="button"
                        onClick={handleDetectGps}
                        style={{
                          background: '#EAF5EF',
                          border: '1px solid #146C43',
                          color: '#146C43',
                          padding: '4px 8px',
                          borderRadius: 6,
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <span className="material-symbols-rounded" style={{ fontSize: 14 }}>my_location</span>
                        Detect Live GPS
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <input
                        className="search-bar"
                        style={{ width: '100%', fontSize: '0.8rem', background: '#FFFFFF' }}
                        type="number"
                        step="0.0001"
                        placeholder="Latitude (e.g. 23.2156)"
                        value={lat ?? ''}
                        onChange={(e) => setLat(Number(e.target.value) || null)}
                      />
                      <input
                        className="search-bar"
                        style={{ width: '100%', fontSize: '0.8rem', background: '#FFFFFF' }}
                        type="number"
                        step="0.0001"
                        placeholder="Longitude (e.g. 77.4305)"
                        value={lng ?? ''}
                        onChange={(e) => setLng(Number(e.target.value) || null)}
                      />
                    </div>
                    {gpsStatus && (
                      <div style={{ fontSize: '0.72rem', marginTop: 4, color: gpsStatus.ok ? '#16A34A' : '#D97706' }}>
                        {gpsStatus.text}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedRole === 'courier' && (
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="material-symbols-rounded" style={{ fontSize: 18, color: '#D97706' }}>two_wheeler</span>
                    Courier Partner Vehicle & Base
                  </div>
                  <select
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.84rem', background: '#FFFFFF' }}
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value as any)}
                  >
                    {VEHICLE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>{v.label}</option>
                    ))}
                  </select>
                  <input
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.84rem', background: '#FFFFFF' }}
                    placeholder="Operating City / Hub Area"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={handleDetectGps}
                    style={{
                      background: '#FEF3C7',
                      border: '1px solid #D97706',
                      color: '#92400E',
                      padding: '6px 10px',
                      borderRadius: 6,
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <span className="material-symbols-rounded" style={{ fontSize: 16 }}>my_location</span>
                    {lat && lng ? `GPS Set: ${lat.toFixed(4)}, ${lng.toFixed(4)}` : 'Set Current Delivery Hub Location GPS'}
                  </button>
                </div>
              )}

              {selectedRole === 'services' && (
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="material-symbols-rounded" style={{ fontSize: 18, color: '#BE185D' }}>handyman</span>
                    Service Category & Visit Fee
                  </div>
                  <select
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.84rem', background: '#FFFFFF' }}
                    value={serviceCategory}
                    onChange={(e) => setServiceCategory(e.target.value as any)}
                  >
                    {SERVICE_CATEGORIES.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                  <input
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.84rem', background: '#FFFFFF' }}
                    placeholder="Base Visit Fee in ₹ (e.g. 199)"
                    type="number"
                    value={baseVisitFee}
                    onChange={(e) => setBaseVisitFee(e.target.value)}
                  />
                  <input
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.84rem', background: '#FFFFFF' }}
                    placeholder="Service Area (e.g. Arera Colony, MP Nagar)"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                  />
                </div>
              )}
            </>
          )}

          {/* Email and Password */}
          <input
            className="search-bar"
            style={{ width: '100%', fontSize: '0.86rem' }}
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="search-bar"
            style={{ width: '100%', fontSize: '0.86rem' }}
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {message && (
            <div className="sub" style={{ color: message.ok ? 'var(--green)' : 'var(--amber)', fontSize: '0.8rem' }}>
              {message.text}
            </div>
          )}

          <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : mode === 'login' ? 'Sign In' : `Register as ${REGISTRATION_ROLES.find(r => r.id === selectedRole)?.title}`}
          </Button>

          {/* Fast Demo Shortcuts for Testing */}
          {mode === 'login' && (
            <div style={{ marginTop: 8, borderTop: '1px solid var(--line)', paddingTop: 10 }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--muted)', marginBottom: 6, fontWeight: 600 }}>
                Instant Demo Access (1-Click, No Password):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleInstantDemoLogin('retailer')}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 8,
                    fontSize: '0.74rem',
                    textAlign: 'left',
                    background: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    color: '#166534',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: 16 }}>storefront</span>
                  Shopkeeper
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleInstantDemoLogin('courier')}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 8,
                    fontSize: '0.74rem',
                    textAlign: 'left',
                    background: '#FEF3C7',
                    border: '1px solid #FDE68A',
                    color: '#92400E',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: 16 }}>two_wheeler</span>
                  Courier Boy
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleInstantDemoLogin('services')}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 8,
                    fontSize: '0.74rem',
                    textAlign: 'left',
                    background: '#FDF2F8',
                    border: '1px solid #FBCFE8',
                    color: '#9D174D',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: 16 }}>handyman</span>
                  Services
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleInstantDemoLogin('customer')}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 8,
                    fontSize: '0.74rem',
                    textAlign: 'left',
                    background: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    color: '#1E40AF',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: 16 }}>shopping_bag</span>
                  Customer
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

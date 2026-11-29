import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch, setStoredToken } from '../../lib/api';
import type { AuthUser } from '../../types/api';

interface AuthSheetProps {
  open: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser | null) => void;
}

export function AuthSheet({ open, user, onClose, onAuthenticated }: AuthSheetProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    setIsSubmitting(true);
    try {
      const data = await apiFetch<{
        user: AuthUser | null;
        session: { accessToken: string } | null;
        requiresEmailConfirmation?: boolean;
      }>(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: normalizedEmail, password, fullName: fullName.trim(), phoneNumber: phoneNumber.trim() }),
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
      const friendlyMessage = /supabase is not configured/i.test(errorMessage)
        ? 'Login and registration are unavailable because backend Supabase settings are missing. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or SUPABASE_ANON_KEY) on the backend host, then redeploy.'
        : /failed to fetch|network error/i.test(errorMessage)
          ? 'Cannot reach the DUKAN-AI API. Check the backend deployment and VITE_API_BASE_URL, then try again.'
          : errorMessage;
      setMessage({ text: friendlyMessage, ok: false });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogout() {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    setStoredToken(null);
    onAuthenticated(null);
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={user ? 'Your Account' : mode === 'login' ? 'Sign In to DUKAN-AI' : 'Register on DUKAN-AI'}
    >
      {user ? (
        <>
          <Card>
            <div className="title">{user.fullName}</div>
            <div className="sub">{user.email}</div>
            <Badge tone="ok" icon="verified">Supabase Auth Active</Badge>
          </Card>
          <Button variant="outline" onClick={handleLogout}>Sign Out</Button>
        </>
      ) : (
        <>
          <div className="seg" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <button className={`seg-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>
              Login
            </button>
            <button className={`seg-btn ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>
              Register
            </button>
          </div>
          {mode === 'register' && (
            <>
              <input className="search-bar" style={{ width: '100%', fontSize: '0.86rem' }} placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <input className="search-bar" style={{ width: '100%', fontSize: '0.86rem' }} placeholder="Phone Number" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
            </>
          )}
          <input className="search-bar" style={{ width: '100%', fontSize: '0.86rem' }} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="search-bar" style={{ width: '100%', fontSize: '0.86rem' }} type="password" placeholder="Password (min 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} />
          {message && (
            <div className="sub" style={{ color: message.ok ? 'var(--green)' : 'var(--amber)' }}>
              {message.text}
            </div>
          )}
          <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </Button>
        </>
      )}
    </BottomSheet>
  );
}

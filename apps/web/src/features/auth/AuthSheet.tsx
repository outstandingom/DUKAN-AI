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

  async function handleSubmit() {
    setMessage(null);
    try {
      const data = await apiFetch<{
        user: AuthUser | null;
        session: { accessToken: string } | null;
        requiresEmailConfirmation?: boolean;
      }>(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, fullName, phoneNumber }),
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
      setMessage({ text: (err as Error).message, ok: false });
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
          <Button variant="primary" onClick={handleSubmit}>
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </Button>
        </>
      )}
    </BottomSheet>
  );
}

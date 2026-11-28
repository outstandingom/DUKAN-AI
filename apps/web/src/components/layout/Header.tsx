import type { AuthUser } from '../../types/api';

interface HeaderProps {
  user: AuthUser | null;
  hindi: boolean;
  onOpenAuth: () => void;
  onToggleLang: () => void;
}

export function Header({ user, hindi, onOpenAuth, onToggleLang }: HeaderProps) {
  return (
    <header className="header">
      <div className="loc">
        <div className="loc-badge">
          <span className="material-symbols-rounded">storefront</span>
        </div>
        <div>
          <div className="loc-main">DUKAN-AI</div>
          <div className="loc-sub">Bhopal • City Commerce Network</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button className="lang-btn" onClick={onOpenAuth}>
          {user ? user.fullName.split(' ')[0] : 'Login'}
        </button>
        <button className="lang-btn" onClick={onToggleLang}>
          {hindi ? 'English' : 'हिन्दी'}
        </button>
      </div>
    </header>
  );
}

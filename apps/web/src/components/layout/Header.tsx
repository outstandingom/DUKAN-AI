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
        <span className="material-symbols-rounded">location_on</span>
        <div>
          <div className="loc-main">DUKAN-AI • Bhopal</div>
          <div className="loc-sub">City Commerce &amp; Voice Network</div>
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

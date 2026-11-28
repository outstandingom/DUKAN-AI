import type { AuthUser } from '../../types/api';
import type { UiStrings } from '../../lib/i18n';

interface HeaderProps {
  user: AuthUser | null;
  strings: UiStrings;
  onOpenAuth: () => void;
  onOpenLanguage: () => void;
}

export function Header({ user, strings, onOpenAuth, onOpenLanguage }: HeaderProps) {
  return (
    <header className="header">
      <div className="loc">
        <div className="loc-badge">
          <span className="material-symbols-rounded">storefront</span>
        </div>
        <div>
          <div className="loc-main">DUKAN-AI</div>
          <div className="loc-sub">{strings.networkSub}</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button className="lang-btn" onClick={onOpenAuth}>
          {user ? user.fullName.split(' ')[0] : strings.login}
        </button>
        <button
          className="icon-btn"
          onClick={onOpenLanguage}
          aria-label="Translate language"
          title="Translate language"
          style={{ borderRadius: '999px', background: 'var(--surface)' }}
        >
          <span className="material-symbols-rounded" style={{ fontSize: 18, color: 'var(--brand)' }}>
            translate
          </span>
        </button>
      </div>
    </header>
  );
}

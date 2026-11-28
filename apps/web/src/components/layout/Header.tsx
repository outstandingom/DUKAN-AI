import type { AuthUser } from '../../types/api';
import type { UiStrings } from '../../lib/i18n';

interface HeaderProps {
  user: AuthUser | null;
  strings: UiStrings;
  gpsActive: boolean;
  onRequestGps: () => void;
  onOpenAuth: () => void;
  onOpenLanguage: () => void;
}

export function Header({ user, strings, gpsActive, onRequestGps, onOpenAuth, onOpenLanguage }: HeaderProps) {
  return (
    <header className="header">
      <div className="loc" style={{ cursor: 'pointer' }} onClick={onRequestGps} title="Use current GPS location">
        <div className="loc-badge">
          <span className="material-symbols-rounded">{gpsActive ? 'my_location' : 'location_on'}</span>
        </div>
        <div>
          <div className="loc-main">DUKAN-AI</div>
          <div className="loc-sub">{gpsActive ? 'GPS Active • Live Distance' : strings.networkSub}</div>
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

import { BottomSheet } from './BottomSheet';
import { LANGUAGES, type AppLanguage } from '../../lib/i18n';

interface LanguageSheetProps {
  open: boolean;
  current: AppLanguage;
  title?: string;
  onClose: () => void;
  onSelect: (lang: AppLanguage) => void;
}

export function LanguageSheet({ open, current, title = 'Translate App Language', onClose, onSelect }: LanguageSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div className="dept-grid">
        {LANGUAGES.map((l) => {
          const active = l.code === current;
          return (
            <button
              key={l.code}
              className={`dept-tile ${active ? 'active' : ''}`}
              style={{ alignItems: 'flex-start', textAlign: 'left', padding: '12px' }}
              onClick={() => {
                onSelect(l.code);
                onClose();
              }}
            >
              <div className="row" style={{ width: '100%' }}>
                <span className="dept-title">{l.native}</span>
                {active && (
                  <span className="material-symbols-rounded" style={{ fontSize: 16, color: 'var(--brand)' }}>
                    check_circle
                  </span>
                )}
              </div>
              <div className="dept-sub">{l.name}</div>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

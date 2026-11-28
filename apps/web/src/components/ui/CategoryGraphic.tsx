interface CategoryGraphicProps {
  kind: 'oil' | 'atta' | 'delivery' | 'service' | 'default';
  priceLabel: string;
  tagLabel: string;
}

export function CategoryGraphic({ kind, priceLabel, tagLabel }: CategoryGraphicProps) {
  const accent = kind === 'service' ? '#1D4ED8' : kind === 'delivery' ? '#E65100' : '#0C831F';
  const softBg = kind === 'service' ? '#EFF6FF' : kind === 'delivery' ? '#FFF7ED' : '#EBF7ED';

  return (
    <div className="feed-media" style={{ background: `linear-gradient(135deg, ${softBg} 0%, #FFFFFF 100%)` }}>
      <svg width="120" height="84" viewBox="0 0 120 84" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="14" y="14" width="92" height="56" rx="12" fill="#FFFFFF" stroke={accent} strokeWidth="2" />
        <circle cx="42" cy="42" r="16" fill={softBg} stroke={accent} strokeWidth="2" />
        {kind === 'oil' && (
          <path d="M42 31C42 31 35 39 35 44C35 47.866 38.134 51 42 51C45.866 51 49 47.866 49 44C49 39 42 31 42 31Z" fill={accent} />
        )}
        {kind === 'atta' && (
          <rect x="34" y="34" width="16" height="16" rx="3" fill={accent} />
        )}
        {kind === 'delivery' && (
          <path d="M33 44H51M45 38L51 44L45 50" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {kind === 'service' && (
          <path d="M44 33L36 43H43L40 51L48 41H41L44 33Z" fill={accent} />
        )}
        {kind === 'default' && (
          <path d="M35 42L40 47L49 37" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        )}
        <rect x="66" y="31" width="30" height="7" rx="3.5" fill={accent} fillOpacity="0.22" />
        <rect x="66" y="43" width="22" height="7" rx="3.5" fill={accent} fillOpacity="0.14" />
      </svg>

      <div className="feed-media-overlay-top">
        <span className="feed-chip">{tagLabel}</span>
      </div>
      <div className="feed-media-overlay-bottom">
        <span className="feed-price-badge">{priceLabel}</span>
      </div>
    </div>
  );
}

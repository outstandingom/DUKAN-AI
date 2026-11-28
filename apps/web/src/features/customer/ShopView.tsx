import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { FeedPostCard } from '../../components/ui/FeedPostCard';
import { SearchBar } from '../../components/ui/SearchBar';
import type { UiStrings } from '../../lib/i18n';
import type { ProductMatch, RetrievedKnowledge } from '../../types/api';

interface ShopViewProps {
  query: string;
  strings: UiStrings;
  products: ProductMatch[];
  knowledge: RetrievedKnowledge[];
  answer: string;
  onQueryChange: (q: string) => void;
  onSearch: (q: string) => void;
  onAddToCart: (p: ProductMatch) => void;
  onOpenCall: (p: ProductMatch) => void;
  onOpenVoice: () => void;
  onOpenOrders: () => void;
  onOpenServices: (query?: string) => void;
  onOpenWholesale: () => void;
  onOpenCourier: () => void;
}

const CITY_DEPARTMENTS = [
  { id: 'kirana', title: 'Kirana & Oil', sub: 'दैनिक किराना', icon: 'storefront', bg: '#EAF5EF', color: '#146C43', query: '2L Fortune oil', kind: 'product' as const },
  { id: 'atta', title: 'Atta & Staples', sub: 'आटा और अनाज', icon: 'bakery_dining', bg: '#FEF5E7', color: '#9A5B13', query: 'Aashirvaad Atta 5kg', kind: 'product' as const },
  { id: 'wholesale', title: 'Wholesale B2B', sub: 'थोक और सप्लाई', icon: 'warehouse', bg: '#EFF6FF', color: '#1D4ED8', query: '', kind: 'wholesale' as const },
  { id: 'services', title: 'Home Services', sub: 'इलेक्ट्रीशियन • AC', icon: 'handyman', bg: '#FDF3EC', color: '#C2591B', query: 'electrician', kind: 'service' as const },
];

export function ShopView({
  query,
  strings,
  products,
  knowledge,
  answer,
  onQueryChange,
  onSearch,
  onAddToCart,
  onOpenCall,
  onOpenVoice,
  onOpenOrders,
  onOpenServices,
  onOpenWholesale,
}: ShopViewProps) {
  const [activeDept, setActiveDept] = useState('kirana');

  return (
    <>
      <div className="editorial-hero">
        <div className="hero-pill">
          <span className="hero-pill-dot" />
          {strings.heroPill}
        </div>
        <h1 className="editorial-h1">
          {strings.heroTitleA} <span>{strings.heroTitleB}</span>
        </h1>
        <p className="editorial-sub">{strings.heroSub}</p>
      </div>

      <SearchBar
        value={query}
        onChange={onQueryChange}
        onSubmit={onSearch}
        submitLabel={strings.searchBtn}
        placeholder={strings.searchPlaceholder}
      />

      <button className="action-card-dark" onClick={onOpenVoice}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="action-icon-box">
            <span className="material-symbols-rounded">mic</span>
          </div>
          <div>
            <div className="title">{strings.speakToOrder}</div>
            <div className="sub">{strings.speakSub}</div>
          </div>
        </div>
        <span className="material-symbols-rounded" style={{ color: '#FFFFFF' }}>north_east</span>
      </button>

      <button className="action-card-light" onClick={onOpenOrders}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="shop-avatar">
            <span className="material-symbols-rounded">receipt_long</span>
          </div>
          <div>
            <div className="title">{strings.trackOrders}</div>
            <div className="sub">{strings.liveStatus}</div>
          </div>
        </div>
        <span className="material-symbols-rounded" style={{ color: 'var(--muted)' }}>chevron_right</span>
      </button>

      <div className="sec-label">
        <span>{strings.cityCategories}</span>
        <span>{strings.verticals}</span>
      </div>

      <div className="dept-grid">
        {[
          { ...CITY_DEPARTMENTS[0], title: strings.deptKirana },
          { ...CITY_DEPARTMENTS[1], title: strings.deptAtta },
          { ...CITY_DEPARTMENTS[2], title: strings.deptWholesale },
          { ...CITY_DEPARTMENTS[3], title: strings.deptServices },
        ].map((d) => (
          <button
            key={d.id}
            className={`dept-tile ${activeDept === d.id ? 'active' : ''}`}
            onClick={() => {
              setActiveDept(d.id);
              if (d.kind === 'service') onOpenServices(d.query);
              else if (d.kind === 'wholesale') onOpenWholesale();
              else {
                onQueryChange(d.query);
                onSearch(d.query);
              }
            }}
          >
            <div className="dept-icon" style={{ background: d.bg, color: d.color }}>
              <span className="material-symbols-rounded">{d.icon}</span>
            </div>
            <div>
              <div className="dept-title">{d.title}</div>
              <div className="dept-sub">{d.sub}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="sec-label">
        <span>{strings.verifiedFeed}</span>
        <span>{products.length} {strings.results}</span>
      </div>

      {answer && products.length > 0 && (
        <Badge tone="ok" icon="auto_awesome">{answer}</Badge>
      )}

      {products.length === 0 && knowledge.length === 0 && (
        <Card>
          <div className="title">No verified match found</div>
          <div className="sub">{answer || 'Try specifying brand and pack size.'}</div>
        </Card>
      )}

      {products.map((p) => (
        <FeedPostCard
          key={`${p.shopId}-${p.variantId}`}
          product={p}
          addLabel={strings.addBtn}
          verifyLabel={strings.verifyStockBtn}
          onAddToCart={onAddToCart}
          onOpenCall={onOpenCall}
        />
      ))}

      {knowledge.map((k) => (
        <Card key={k.documentId}>
          <div className="row">
            <span className="title">{k.title}</span>
            <Badge tone="ok" icon="verified">{k.verificationStatus}</Badge>
          </div>
          <div className="sub">{k.content}</div>
        </Card>
      ))}
    </>
  );
}

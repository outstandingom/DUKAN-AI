import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { FeedPostCard } from '../../components/ui/FeedPostCard';
import { SearchBar } from '../../components/ui/SearchBar';
import type { UiStrings } from '../../lib/i18n';
import type { NearbyShop, ProductMatch, RetrievedKnowledge, ShopBasketComparison } from '../../types/api';
import { MonthlyBasketView } from './MonthlyBasketView';

interface ShopViewProps {
  query: string;
  strings: UiStrings;
  products: ProductMatch[];
  knowledge: RetrievedKnowledge[];
  nearbyShops: NearbyShop[];
  monthlyBaskets?: ShopBasketComparison[] | null;
  answer: string;
  onQueryChange: (q: string) => void;
  onSearch: (q: string, shopId?: string) => void;
  onAddToCart: (p: ProductMatch) => void;
  onBuyAllFromShop?: (basket: ShopBasketComparison) => void;
  onCloseMonthlyBaskets?: () => void;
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
  nearbyShops,
  monthlyBaskets,
  answer,
  onQueryChange,
  onSearch,
  onAddToCart,
  onBuyAllFromShop,
  onCloseMonthlyBaskets,
  onOpenVoice,
  onOpenOrders,
  onOpenServices,
  onOpenWholesale,
}: ShopViewProps) {
  const [activeDept, setActiveDept] = useState('kirana');
  const [rationInput, setRationInput] = useState('5kg atta, 5kg sugar, 2L fortune oil, 1kg toor dal');
  const [showRationPlanner, setShowRationPlanner] = useState(false);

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

      {/* Monthly Ration / महीने का राशन Planner Card */}
      <div style={{ marginBottom: 12 }}>
        <button
          className="action-card-light"
          style={{ width: '100%', border: '1px solid #CBD5E1', background: '#F8FAFC' }}
          onClick={() => setShowRationPlanner(!showRationPlanner)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="shop-avatar" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <span className="material-symbols-rounded">inventory_2</span>
            </div>
            <div style={{ textAlign: 'left' }}>
              <div className="title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                महीने का राशन • Monthly Grocery List
                <Badge tone="ok" style={{ fontSize: '0.68rem', padding: '1px 6px' }}>Compare Stores</Badge>
              </div>
              <div className="sub">Compare stock and prices across Gupta Kirana, Sharma & Patel</div>
            </div>
          </div>
          <span className="material-symbols-rounded" style={{ color: 'var(--muted)' }}>
            {showRationPlanner ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {showRationPlanner && (
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0 0 12px 12px', padding: 12, marginTop: -4 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: '#334155' }}>
              Enter or speak items (comma separated):
            </div>
            <textarea
              value={rationInput}
              onChange={(e) => setRationInput(e.target.value)}
              rows={2}
              style={{
                width: '100%',
                borderRadius: 8,
                border: '1px solid var(--line)',
                padding: '8px 10px',
                fontSize: '0.85rem',
                fontFamily: 'inherit',
                resize: 'none',
                boxSizing: 'border-box',
                outline: 'none',
              }}
              placeholder="e.g. 5kg atta, 5kg sugar, 2L fortune oil, 1kg toor dal"
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <Button
                variant="primary"
                icon="compare_arrows"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  onQueryChange(rationInput);
                  onSearch(rationInput);
                }}
              >
                Compare Nearby Shops (दुकानों की तुलना करें)
              </Button>
              <Button
                variant="outline"
                icon="mic"
                onClick={onOpenVoice}
                title="Speak ration list"
              >
                Speak
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Render comparison when monthlyBaskets is available */}
      {monthlyBaskets && monthlyBaskets.length > 0 && (
        <MonthlyBasketView
          baskets={monthlyBaskets}
          strings={strings}
          onBuyAllFromShop={onBuyAllFromShop || (() => {})}
          onClose={onCloseMonthlyBaskets}
        />
      )}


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

      <div id="feed-results" className="sec-label">
        <span>{strings.verifiedFeed}</span>
        <span>{products.length || nearbyShops.length} {strings.results}</span>
      </div>

      {answer && (
        <Badge tone={products.length > 0 || nearbyShops.length > 0 || knowledge.length > 0 ? 'ok' : 'warn'} icon="auto_awesome">
          {answer}
        </Badge>
      )}

      {products.length === 0 && knowledge.length === 0 && nearbyShops.length === 0 && (
        <Card>
          <div className="title">No verified match found</div>
          <div className="sub">{answer || 'Try specifying brand and pack size.'}</div>
        </Card>
      )}

      {nearbyShops.map((shop) => (
        <Card key={shop.id}>
          <div className="row">
            <div className="shop-meta">
              <div className="shop-avatar">
                <span className="material-symbols-rounded">storefront</span>
              </div>
              <div>
                <div className="title">{shop.name}</div>
                <div className="sub">
                  {shop.locality} • {shop.distanceKm} km • {shop.openingHours}
                </div>
              </div>
            </div>
            <Badge tone="ok">{shop.deliveryAvailable ? `${shop.estimatedDeliveryMins}m` : 'Pickup'}</Badge>
          </div>
          <Button
            variant="add"
            icon="store"
            onClick={() => {
              onQueryChange('oil');
              onSearch('oil', shop.id);
            }}
          >
            Browse Shop Stock
          </Button>
        </Card>
      ))}

      {products.map((p) => (
        <FeedPostCard
          key={`${p.shopId}-${p.variantId}`}
          product={p}
          addLabel={strings.addBtn}
          onAddToCart={onAddToCart}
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

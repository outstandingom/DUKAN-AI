import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { HeroBanner } from '../../components/ui/HeroBanner';
import { SearchBar } from '../../components/ui/SearchBar';
import type { ProductMatch, RetrievedKnowledge } from '../../types/api';

interface ShopViewProps {
  query: string;
  hindi: boolean;
  products: ProductMatch[];
  knowledge: RetrievedKnowledge[];
  answer: string;
  onQueryChange: (q: string) => void;
  onSearch: (q: string) => void;
  onAddToCart: (p: ProductMatch) => void;
  onOpenCall: (p: ProductMatch) => void;
  onOpenServices: () => void;
}

const CATEGORIES = [
  { id: 'oil', label: 'Oil', icon: 'water_drop', query: '2L Fortune oil' },
  { id: 'atta', label: 'Atta', icon: 'bakery_dining', query: 'Aashirvaad Atta 5kg' },
  { id: 'delivery', label: 'Delivery', icon: 'local_shipping', query: '1L Fortune oil + delivery' },
];

export function ShopView({
  query,
  hindi,
  products,
  knowledge,
  answer,
  onQueryChange,
  onSearch,
  onAddToCart,
  onOpenCall,
  onOpenServices,
}: ShopViewProps) {
  const [activeCat, setActiveCat] = useState('oil');

  return (
    <>
      <HeroBanner />
      <SearchBar
        value={query}
        onChange={onQueryChange}
        onSubmit={onSearch}
        placeholder={hindi ? 'तेल, आटा, दूध या दुकान खोजें...' : 'Search oil, atta, electrician, policy...'}
      />

      <div className="cat-grid">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`cat-tile ${activeCat === c.id ? 'active' : ''}`}
            onClick={() => {
              setActiveCat(c.id);
              onQueryChange(c.query);
              onSearch(c.query);
            }}
          >
            <div className="cat-icon">
              <span className="material-symbols-rounded">{c.icon}</span>
            </div>
            <span>{c.label}</span>
          </button>
        ))}
        <button className="cat-tile" onClick={onOpenServices}>
          <div className="cat-icon">
            <span className="material-symbols-rounded">handyman</span>
          </div>
          <span>Services</span>
        </button>
      </div>

      {products.length === 0 && knowledge.length === 0 && (
        <Card>
          <div className="title">No verified match found</div>
          <div className="sub">{answer || 'Try specifying brand and pack size.'}</div>
        </Card>
      )}

      {products.map((p) => {
        const verified = p.verificationStatus === 'verified' || p.verificationStatus === 'call_verified';
        const label = `${p.variantName} (${p.packageSize}${p.unit})`;
        return (
          <Card key={`${p.shopId}-${p.variantId}`}>
            <div className="row">
              <div className="shop-meta">
                <div
                  className="shop-avatar"
                  style={verified ? undefined : { background: 'var(--amber-soft)', color: 'var(--amber)' }}
                >
                  <span className="material-symbols-rounded">{verified ? 'store' : 'storefront'}</span>
                </div>
                <div>
                  <div className="title">{p.shopName}</div>
                  <div className="sub">{label} • {p.distanceKm} km</div>
                </div>
              </div>
              <div className="price">₹{p.price ?? '--'}</div>
            </div>
            <div className="row">
              <Badge tone={verified ? 'ok' : 'warn'} icon={verified ? 'verified' : 'schedule'}>
                {p.verificationStatus}
              </Badge>
              {verified && (
                <Button variant="add" onClick={() => onAddToCart(p)}>
                  ADD
                </Button>
              )}
            </div>
            {!verified && (
              <Button variant="call" icon="call" onClick={() => onOpenCall(p)}>
                Verify Live Stock
              </Button>
            )}
          </Card>
        );
      })}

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

import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { CategoryStories } from '../../components/ui/CategoryStories';
import { FeedPostCard } from '../../components/ui/FeedPostCard';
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
  onOpenServices: (query?: string) => void;
  onOpenWholesale: () => void;
  onOpenCourier: () => void;
}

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
  onOpenWholesale,
  onOpenCourier,
}: ShopViewProps) {
  const [activeStory, setActiveStory] = useState('kirana');

  return (
    <>
      <CategoryStories
        activeId={activeStory}
        onSelect={(story) => {
          setActiveStory(story.id);
          if (story.kind === 'service') {
            onOpenServices(story.query);
          } else if (story.kind === 'wholesale') {
            onOpenWholesale();
          } else if (story.kind === 'courier') {
            onOpenCourier();
          } else {
            onQueryChange(story.query);
            onSearch(story.query);
          }
        }}
      />

      <SearchBar
        value={query}
        onChange={onQueryChange}
        onSubmit={onSearch}
        placeholder={hindi ? 'तेल, आटा, दूध या दुकान खोजें...' : 'Search kirana, wholesale, electrician...'}
      />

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

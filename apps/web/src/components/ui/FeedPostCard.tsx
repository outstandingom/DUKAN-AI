import { useState } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { CategoryGraphic } from './CategoryGraphic';
import type { ProductMatch } from '../../types/api';

interface FeedPostCardProps {
  product: ProductMatch;
  onAddToCart: (p: ProductMatch) => void;
  onOpenCall: (p: ProductMatch) => void;
}

export function FeedPostCard({ product, onAddToCart, onOpenCall }: FeedPostCardProps) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);

  const verified = product.verificationStatus === 'verified' || product.verificationStatus === 'call_verified';
  const label = `${product.variantName} (${product.packageSize}${product.unit})`;
  const lower = label.toLowerCase();
  const kind = lower.includes('oil') ? 'oil' : lower.includes('atta') ? 'atta' : 'default';

  return (
    <article className="feed-post">
      {/* Instagram-style Post Header */}
      <div className="feed-header">
        <div className="shop-meta">
          <div
            className="feed-avatar"
            style={verified ? undefined : { background: 'var(--amber-soft)', color: 'var(--amber)' }}
          >
            <span className="material-symbols-rounded">{verified ? 'storefront' : 'store'}</span>
          </div>
          <div>
            <div className="title" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {product.shopName}
              {verified && (
                <span className="material-symbols-rounded" style={{ fontSize: 15, color: 'var(--green)' }}>
                  verified
                </span>
              )}
            </div>
            <div className="sub">
              {product.distanceKm} km • {product.deliveryAvailable ? 'Delivery Available' : 'Pickup Only'}
            </div>
          </div>
        </div>
        <Badge tone={verified ? 'ok' : 'warn'}>{product.verificationStatus}</Badge>
      </div>

      {/* Visual Category Graphic */}
      <CategoryGraphic
        kind={kind}
        priceLabel={`₹${product.price ?? '--'}`}
        tagLabel={`${product.brandName} • ${product.packageSize}${product.unit}`}
      />

      {/* Instagram-style Action Row */}
      <div className="feed-actions">
        <div className="feed-action-icons">
          <button className="icon-btn" onClick={() => setLiked((v) => !v)} aria-label="Like">
            <span className="material-symbols-rounded" style={{ color: liked ? 'var(--mic)' : 'var(--text)' }}>
              {liked ? 'favorite' : 'favorite_border'}
            </span>
          </button>
          <button className="icon-btn" onClick={() => onOpenCall(product)} aria-label="Verify by AI Call">
            <span className="material-symbols-rounded">call</span>
          </button>
          <button className="icon-btn" onClick={() => setSaved((v) => !v)} aria-label="Save">
            <span className="material-symbols-rounded" style={{ color: saved ? 'var(--green)' : 'var(--text)' }}>
              {saved ? 'bookmark' : 'bookmark_border'}
            </span>
          </button>
        </div>

        {verified ? (
          <Button variant="add" icon="add_shopping_cart" onClick={() => onAddToCart(product)}>
            ADD • ₹{product.price ?? '--'}
          </Button>
        ) : (
          <Button variant="call" icon="call" style={{ width: 'auto' }} onClick={() => onOpenCall(product)}>
            Verify Stock
          </Button>
        )}
      </div>

      {/* Caption */}
      <div className="feed-caption">
        <strong>{product.shopName}</strong> {label} — {product.canonicalName}.{' '}
        {verified ? 'Live verified stock ready for order.' : 'Tap Verify Stock to confirm via AI call.'}
      </div>
    </article>
  );
}

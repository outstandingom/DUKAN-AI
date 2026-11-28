import { useState } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import type { ProductMatch } from '../../types/api';

interface FeedPostCardProps {
  product: ProductMatch;
  addLabel?: string;
  verifyLabel?: string;
  onAddToCart: (p: ProductMatch) => void;
  onOpenCall: (p: ProductMatch) => void;
}

export function FeedPostCard({
  product,
  addLabel = 'ADD',
  verifyLabel = 'Verify Stock',
  onAddToCart,
  onOpenCall,
}: FeedPostCardProps) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);

  const verified = product.verificationStatus === 'verified' || product.verificationStatus === 'call_verified';
  const label = `${product.variantName} (${product.packageSize}${product.unit})`;

  return (
    <article className="feed-post">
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

      <div className="feed-product-strip">
        <div>
          <div className="title">{label}</div>
          <div className="sub">
            {product.brandName} • {product.canonicalName}
            {product.requestedQuantity && product.requestedQuantity > 1
              ? ` • ${product.requestedQuantity} packs = ₹${product.estimatedTotal ?? product.price}`
              : ''}
          </div>
        </div>
        <div className="price">
          ₹{product.requestedQuantity && product.requestedQuantity > 1
            ? (product.estimatedTotal ?? product.price ?? '--')
            : (product.price ?? '--')}
        </div>
      </div>

      <div className="feed-actions">
        <div className="feed-action-icons">
          <button className="icon-btn" onClick={() => setLiked((v) => !v)} aria-label="Like">
            <span className="material-symbols-rounded" style={{ color: liked ? 'var(--accent)' : 'var(--muted)' }}>
              {liked ? 'favorite' : 'favorite_border'}
            </span>
          </button>
          <button className="icon-btn" onClick={() => onOpenCall(product)} aria-label="Verify by AI Call">
            <span className="material-symbols-rounded" style={{ color: 'var(--muted)' }}>call</span>
          </button>
          <button className="icon-btn" onClick={() => setSaved((v) => !v)} aria-label="Save">
            <span className="material-symbols-rounded" style={{ color: saved ? 'var(--brand)' : 'var(--muted)' }}>
              {saved ? 'bookmark' : 'bookmark_border'}
            </span>
          </button>
        </div>

        {verified ? (
          <Button variant="add" icon="add_shopping_cart" onClick={() => onAddToCart(product)}>
            {addLabel}
          </Button>
        ) : (
          <Button variant="call" icon="call" style={{ width: 'auto' }} onClick={() => onOpenCall(product)}>
            {verifyLabel}
          </Button>
        )}
      </div>
    </article>
  );
}

import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { UiStrings } from '../../lib/i18n';
import type { ShopBasketComparison } from '../../types/api';

interface MonthlyBasketViewProps {
  baskets: ShopBasketComparison[];
  strings: UiStrings;
  onBuyAllFromShop: (basket: ShopBasketComparison) => void;
  onClose?: () => void;
}

export function MonthlyBasketView({ baskets, onBuyAllFromShop, onClose }: MonthlyBasketViewProps) {
  const [expandedShopId, setExpandedShopId] = useState<string | null>(baskets[0]?.shopId ?? null);

  if (!baskets || baskets.length === 0) return null;

  return (
    <div style={{ marginBottom: 16 }}>
      <div className="sec-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>महीने का राशन • Shop Comparison</span>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted)',
              display: 'flex',
              alignItems: 'center',
              fontSize: '0.8rem',
            }}
          >
            <span className="material-symbols-rounded" style={{ fontSize: 16 }}>close</span>
            Dismiss
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {baskets.map((basket, idx) => {
          const isBest = idx === 0;
          const isExpanded = expandedShopId === basket.shopId;
          const isFull = basket.availableItemsCount === basket.totalItemsCount;

          return (
            <Card key={basket.shopId} style={{ border: isBest ? '1.5px solid var(--brand)' : '1px solid var(--line)' }}>
              {isBest && (
                <div style={{ marginBottom: 6 }}>
                  <Badge tone="ok" icon="star">Best Value Basket • All In-Stock</Badge>
                </div>
              )}

              <div className="row" style={{ alignItems: 'flex-start' }}>
                <div className="shop-meta">
                  <div className="shop-avatar" style={{ background: isBest ? '#EAF5EF' : '#F1F5F9', color: isBest ? '#146C43' : '#334155' }}>
                    <span className="material-symbols-rounded">storefront</span>
                  </div>
                  <div>
                    <div className="title" style={{ fontSize: '1rem', fontWeight: 700 }}>{basket.shopName}</div>
                    <div className="sub" style={{ fontSize: '0.78rem' }}>
                      {basket.locality} • {basket.distanceKm.toFixed(1)} km away • {basket.deliveryAvailable ? `${basket.estimatedDeliveryMins}m delivery` : 'Pickup only'}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div className="price" style={{ fontSize: '1.25rem', color: 'var(--brand)' }}>₹{basket.totalAmount}</div>
                  <Badge tone={isFull ? 'ok' : 'warn'} style={{ fontSize: '0.7rem' }}>
                    {basket.availableItemsCount}/{basket.totalItemsCount} items
                  </Badge>
                </div>
              </div>

              {/* Items toggle */}
              <button
                onClick={() => setExpandedShopId(isExpanded ? null : basket.shopId)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '6px 0',
                  color: 'var(--brand)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  marginTop: 6,
                }}
              >
                <span>{isExpanded ? 'Hide item breakdown' : `View ${basket.items.length} items breakdown`}</span>
                <span className="material-symbols-rounded" style={{ fontSize: 16 }}>
                  {isExpanded ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              {isExpanded && (
                <div style={{ background: '#F8FAFC', borderRadius: 8, padding: 8, marginTop: 4, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {basket.items.map((it, itemIdx) => (
                    <div
                      key={itemIdx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.78rem',
                        borderBottom: itemIdx < basket.items.length - 1 ? '1px dashed #E2E8F0' : 'none',
                        paddingBottom: 4,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          className="material-symbols-rounded"
                          style={{
                            fontSize: 16,
                            color: it.inStock ? '#16A34A' : '#DC2626',
                          }}
                        >
                          {it.inStock ? 'check_circle' : 'cancel'}
                        </span>
                        <div>
                          <span style={{ fontWeight: 600 }}>{it.requestedItem}</span>
                          {it.variantName && (
                            <span className="sub" style={{ marginLeft: 4 }}>({it.variantName})</span>
                          )}
                        </div>
                      </div>
                      <div style={{ fontWeight: 600 }}>
                        {it.inStock && it.price ? `₹${it.price}` : <span style={{ color: '#DC2626' }}>Out of stock</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Button
                variant="primary"
                icon="shopping_cart_checkout"
                style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
                onClick={() => onBuyAllFromShop(basket)}
              >
                Buy All from {basket.shopName} (₹{basket.totalAmount})
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

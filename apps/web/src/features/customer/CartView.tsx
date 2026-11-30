import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { UiStrings } from '../../lib/i18n';
import type { CartItem, ProductMatch } from '../../types/api';

const COURIER_OPTIONS = [
  { id: 'store_fleet', name: 'Store Express Delivery', eta: '15-20 min', fee: 0, icon: 'electric_moped', desc: 'Direct delivery by store staff' },
  { id: 'shadowfax', name: 'Shadowfax Hyperlocal', eta: '20-25 min', fee: 35, icon: 'two_wheeler', desc: 'Fast on-demand bike courier' },
  { id: 'porter', name: 'Porter 2-Wheeler', eta: '25-30 min', fee: 40, icon: 'local_shipping', desc: 'Citywide tracked dispatch' },
  { id: 'rapido', name: 'Rapido / Dunzo Express', eta: '15-20 min', fee: 45, icon: 'motorcycle', desc: 'Priority instant rider pickup' },
  { id: 'pickup', name: 'Store Counter Pickup', eta: 'Ready in 10 min', fee: 0, icon: 'storefront', desc: 'Instant self pickup at store' },
];

interface CartViewProps {
  items: CartItem[];
  strings: UiStrings;
  pendingVoiceItem?: ProductMatch | null;
  onConfirmVoiceAdd?: () => void;
  onCancelVoiceAdd?: () => void;
  onPlaceOrder: (deliveryPartner?: string, deliveryFee?: number) => void;
}

export function CartView({ items, strings, pendingVoiceItem, onConfirmVoiceAdd, onCancelVoiceAdd, onPlaceOrder }: CartViewProps) {
  const [selectedCourier, setSelectedCourier] = useState('store_fleet');
  const courier = COURIER_OPTIONS.find((c) => c.id === selectedCourier) ?? COURIER_OPTIONS[0];
  const itemsTotal = items.reduce((sum, item) => sum + item.price, 0);
  const deliveryFee = itemsTotal >= 200 && selectedCourier === 'store_fleet' ? 0 : courier.fee;
  const finalTotal = itemsTotal + deliveryFee;

  return (
    <>
      <div className="sec-label">
        <span>{strings.yourBasket}</span>
        <span>{strings.liveStatus}</span>
      </div>
      {pendingVoiceItem && (
        <Card>
          <Badge tone="warn" icon="mic">Voice request — confirmation required</Badge>
          <div className="title">{pendingVoiceItem.variantName} ({pendingVoiceItem.packageSize}{pendingVoiceItem.unit})</div>
          <div className="sub">{pendingVoiceItem.shopName} • Verified in-stock offer</div>
          <div className="price">₹{pendingVoiceItem.price}</div>
          <div className="row">
            <Button variant="primary" onClick={onConfirmVoiceAdd}>Confirm add to cart</Button>
            <Button variant="outline" onClick={onCancelVoiceAdd}>Cancel</Button>
          </div>
        </Card>
      )}
      {items.length === 0 && !pendingVoiceItem && (
        <Card centered>{strings.emptyBasket}</Card>
      )}
      {items.length > 0 && (
        <>
          {items.map((c, idx) => (
            <Card key={`${c.shopId}-${c.variantId}-${idx}`}>
              <div className="row">
                <span className="title">{c.name}</span>
                <span className="title">₹{c.price}</span>
              </div>
              <div className="row">
                <span className="sub">{c.shop}</span>
                <Badge tone="ok">{c.status}</Badge>
              </div>
            </Card>
          ))}
          <div className="sec-label" style={{ marginTop: 12 }}>
            <span>Choose Delivery / Courier Partner</span>
            <span>{courier.eta}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
            {COURIER_OPTIONS.map((c) => {
              const active = selectedCourier === c.id;
              const feeText = itemsTotal >= 200 && c.id === 'store_fleet' ? 'FREE' : c.fee === 0 ? 'FREE' : `+₹${c.fee}`;
              return (
                <button
                  key={c.id}
                  className={`dept-tile ${active ? 'active' : ''}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    textAlign: 'left',
                    borderRadius: 10,
                    border: active ? '1.5px solid var(--brand)' : '1px solid var(--line)',
                    background: active ? '#F0FDF4' : 'var(--card)',
                  }}
                  onClick={() => setSelectedCourier(c.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="material-symbols-rounded" style={{ fontSize: 20, color: active ? 'var(--brand)' : 'var(--muted)' }}>
                      {c.icon}
                    </span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{c.name}</div>
                      <div className="sub" style={{ fontSize: '0.72rem' }}>{c.desc} • {c.eta}</div>
                    </div>
                  </div>
                  <Badge tone={c.fee === 0 || (itemsTotal >= 200 && c.id === 'store_fleet') ? 'ok' : 'warn'}>
                    {feeText}
                  </Badge>
                </button>
              );
            })}
          </div>

          <Card>
            <div className="row" style={{ fontSize: '0.85rem', marginBottom: 4 }}>
              <span className="sub">Items Subtotal:</span>
              <span>₹{itemsTotal}</span>
            </div>
            <div className="row" style={{ fontSize: '0.85rem', marginBottom: 6 }}>
              <span className="sub">Delivery ({courier.name}):</span>
              <span style={{ color: deliveryFee === 0 ? 'var(--green)' : undefined }}>
                {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
              </span>
            </div>
            <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 8, marginTop: 4 }}>
              <span className="title" style={{ fontSize: '1rem' }}>{strings.totalPayable}</span>
              <span className="price" style={{ fontSize: '1.2rem' }}>₹{finalTotal}</span>
            </div>
            <Button
              variant="primary"
              icon="check_circle"
              style={{ marginTop: 8 }}
              onClick={() => onPlaceOrder(selectedCourier, deliveryFee)}
            >
              {strings.placeOrder} (₹{finalTotal})
            </Button>
          </Card>
        </>
      )}
    </>
  );
}

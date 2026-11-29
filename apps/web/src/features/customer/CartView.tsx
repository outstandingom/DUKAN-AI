import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { UiStrings } from '../../lib/i18n';
import type { CartItem, ProductMatch } from '../../types/api';

interface CartViewProps {
  items: CartItem[];
  strings: UiStrings;
  pendingVoiceItem?: ProductMatch | null;
  onConfirmVoiceAdd?: () => void;
  onCancelVoiceAdd?: () => void;
  onPlaceOrder: () => void;
}

export function CartView({ items, strings, pendingVoiceItem, onConfirmVoiceAdd, onCancelVoiceAdd, onPlaceOrder }: CartViewProps) {
  const total = items.reduce((sum, item) => sum + item.price, 0);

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
          <Card>
            <div className="row">
              <span className="sub">{strings.totalPayable}</span>
              <span className="price">₹{total}</span>
            </div>
            <Button variant="primary" icon="check_circle" onClick={onPlaceOrder}>
              {strings.placeOrder}
            </Button>
          </Card>
        </>
      )}
    </>
  );
}

import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { UiStrings } from '../../lib/i18n';
import type { CartItem } from '../../types/api';

interface CartViewProps {
  items: CartItem[];
  strings: UiStrings;
  onPlaceOrder: () => void;
}

export function CartView({ items, strings, onPlaceOrder }: CartViewProps) {
  const total = items.reduce((sum, item) => sum + item.price, 0);

  return (
    <>
      <div className="sec-label">
        <span>{strings.yourBasket}</span>
        <span>{strings.liveStatus}</span>
      </div>
      {items.length === 0 ? (
        <Card centered>{strings.emptyBasket}</Card>
      ) : (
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

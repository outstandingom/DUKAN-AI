import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import type { UiStrings } from '../../lib/i18n';
import type { OrderRecord, ServiceBooking } from '../../types/api';

interface OrdersViewProps {
  orders: OrderRecord[];
  bookings: ServiceBooking[];
  strings: UiStrings;
}

export function OrdersView({ orders, bookings, strings }: OrdersViewProps) {
  return (
    <>
      <div className="sec-label">
        <span>{strings.myOrdersTitle}</span>
      </div>
      {orders.map((o) => (
        <Card key={o.id}>
          <div className="row">
            <span className="title">#{o.orderCode}</span>
            <Badge tone="ok" icon="check_circle">{o.status} • ₹{o.totalAmount}</Badge>
          </div>
          <div className="sub">
            {o.shopName} • {o.items.map((i) => i.label).join(', ')}
          </div>
        </Card>
      ))}
      {bookings.map((b) => (
        <Card key={b.id}>
          <div className="row">
            <span className="title">#{b.bookingCode}</span>
            <Badge tone="info" icon="handyman">{b.status} • ₹{b.estimatedFee}</Badge>
          </div>
          <div className="sub">
            {b.serviceTitle} ({b.providerName}) • {b.scheduledSlot}
          </div>
        </Card>
      ))}
    </>
  );
}

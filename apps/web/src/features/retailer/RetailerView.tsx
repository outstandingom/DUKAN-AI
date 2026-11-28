import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { BusinessProfile, OrderRecord, WholesaleItem } from '../../types/api';

export function RetailerView() {
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [wholesale, setWholesale] = useState<WholesaleItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    const [bRes, oRes, wRes] = await Promise.all([
      apiFetch<{ businesses: BusinessProfile[] }>('/api/businesses'),
      apiFetch<{ orders: OrderRecord[] }>('/api/orders'),
      apiFetch<{ items: WholesaleItem[] }>('/api/businesses/wholesale/catalog'),
    ]);
    setBusiness(bRes.businesses.find((b) => b.id === 'biz-sharma') ?? bRes.businesses[0] ?? null);
    setOrders(oRes.orders);
    setWholesale(wRes.items);
  }

  useEffect(() => { void load(); }, []);

  async function updateOrder(id: string, status: 'accepted' | 'rejected') {
    await apiFetch(`/api/orders/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
    void load();
  }

  async function requestProcurement(item: WholesaleItem) {
    await apiFetch('/api/procurement', {
      method: 'POST',
      body: JSON.stringify({ buyerBusinessId: 'biz-gupta', wholesaleItemId: item.id, quantity: item.moq }),
    });
    setNotice(`B2B request sent for ${item.variantLabel} (Qty ${item.moq})`);
  }

  return (
    <>
      <div className="sec-label">
        <span>Retailer Workspace</span>
        <span>Multi-Role Account</span>
      </div>
      {business && (
        <Card>
          <div className="row">
            <span className="title">{business.name}</span>
            <Badge tone="ok" icon="verified">{business.verificationStatus}</Badge>
          </div>
          <div className="sub">Active Roles: {business.roles.join(' · ')}</div>
        </Card>
      )}
      {notice && <Badge tone="ok" icon="check_circle">{notice}</Badge>}
      <div className="sec-label"><span>Incoming B2C Orders</span></div>
      {orders.slice(0, 4).map((o) => (
        <Card key={o.id}>
          <div className="row">
            <span className="title">#{o.orderCode} • ₹{o.totalAmount}</span>
            <Badge tone="info">{o.status}</Badge>
          </div>
          <div className="sub">{o.items.map((i) => i.label).join(', ')}</div>
          {o.status === 'confirmed' && (
            <div className="row">
              <Button variant="add" style={{ flex: 1 }} onClick={() => updateOrder(o.id, 'accepted')}>Accept &amp; Dispatch</Button>
              <Button variant="outline" style={{ flex: 1 }} onClick={() => updateOrder(o.id, 'rejected')}>Reject</Button>
            </div>
          )}
        </Card>
      ))}
      <div className="sec-label"><span>Replenish Stock (B2B Wholesale)</span></div>
      {wholesale.map((w) => (
        <Card key={w.id}>
          <div className="row">
            <span className="title">{w.variantLabel}</span>
            <span className="price">₹{w.bulkPrice}/u</span>
          </div>
          <div className="row">
            <span className="sub">{w.supplierName} • MOQ {w.moq}</span>
            <Button variant="add" onClick={() => requestProcurement(w)}>Order {w.moq}</Button>
          </div>
        </Card>
      ))}
    </>
  );
}

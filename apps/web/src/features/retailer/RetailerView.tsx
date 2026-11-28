import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { BusinessProfile, OrderRecord, WholesaleItem } from '../../types/api';

const CAPABILITY_ROLES = [
  { id: 'retailer', label: 'Retailer', desc: 'Sell B2C to local customers' },
  { id: 'supplier', label: 'Supplier', desc: 'Supply bulk stock to shops' },
  { id: 'delivery_provider', label: 'Delivery Fleet', desc: 'Deliver own & nearby orders' },
  { id: 'inventory_manager', label: 'Inventory', desc: 'Track stock & auto-reorder' },
];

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

  async function toggleRole(roleId: string, currentlyActive: boolean) {
    if (!business) return;
    const res = await apiFetch<{ business: BusinessProfile }>(`/api/businesses/${business.id}/roles`, {
      method: 'POST',
      body: JSON.stringify({ role: roleId, active: !currentlyActive }),
    });
    setBusiness(res.business);
    setNotice(`Updated ${roleId} capability`);
  }

  async function updateOrder(id: string, status: 'accepted' | 'rejected') {
    await apiFetch(`/api/orders/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
    setNotice(status === 'accepted' ? 'Order accepted & dispatched to Courier pool' : 'Order rejected');
    void load();
  }

  async function requestProcurement(item: WholesaleItem) {
    await apiFetch('/api/procurement', {
      method: 'POST',
      body: JSON.stringify({ buyerBusinessId: 'biz-gupta', wholesaleItemId: item.id, quantity: item.moq }),
    });
    setNotice(`B2B purchase request sent to ${item.supplierName} (Qty ${item.moq})`);
  }

  const pendingOrders = orders.filter((o) => o.status === 'confirmed').length;

  return (
    <>
      <div className="editorial-hero">
        <div className="hero-pill">
          <span className="hero-pill-dot" />
          Retail Supply • Multi-Role Store
        </div>
        <h1 className="editorial-h1">
          Manage Store, <span>Fulfil Orders.</span>
        </h1>
        <p className="editorial-sub">
          Accept customer orders, toggle multi-role business capabilities, and replenish low stock from wholesale suppliers.
        </p>
      </div>

      <div className="metrics">
        <div className="metric">
          <div className="sub">Pending B2C Orders</div>
          <div className="metric-val">{pendingOrders}</div>
        </div>
        <div className="metric">
          <div className="sub">Active Roles</div>
          <div className="metric-val">{business?.roles.length ?? 0}</div>
        </div>
      </div>

      {notice && <Badge tone="ok" icon="check_circle">{notice}</Badge>}

      {business && (
        <>
          <div className="sec-label">
            <span>Business Identity &amp; Capabilities</span>
            <span>{business.verificationStatus}</span>
          </div>
          <Card>
            <div className="row">
              <div>
                <div className="title">{business.name}</div>
                <div className="sub">{business.locality} • One identity, multiple roles</div>
              </div>
              <Badge tone="ok" icon="verified">Verified</Badge>
            </div>
            <div className="dept-grid">
              {CAPABILITY_ROLES.map((cap) => {
                const active = business.roles.includes(cap.id);
                return (
                  <button
                    key={cap.id}
                    className={`dept-tile ${active ? 'active' : ''}`}
                    style={{ alignItems: 'flex-start', textAlign: 'left', padding: '10px' }}
                    onClick={() => toggleRole(cap.id, active)}
                  >
                    <div className="row" style={{ width: '100%' }}>
                      <span className="dept-title">{cap.label}</span>
                      <span className="material-symbols-rounded" style={{ fontSize: 16, color: active ? 'var(--brand)' : 'var(--muted)' }}>
                        {active ? 'toggle_on' : 'toggle_off'}
                      </span>
                    </div>
                    <div className="dept-sub">{cap.desc}</div>
                  </button>
                );
              })}
            </div>
          </Card>
        </>
      )}

      <div className="sec-label">
        <span>Incoming Customer Orders</span>
        <span>{orders.length} Total</span>
      </div>
      {orders.slice(0, 5).map((o) => (
        <Card key={o.id}>
          <div className="row">
            <span className="title">#{o.orderCode} • ₹{o.totalAmount}</span>
            <Badge tone={o.status === 'confirmed' ? 'warn' : 'ok'}>{o.status}</Badge>
          </div>
          <div className="sub">{o.shopName} • {o.items.map((i) => i.label).join(', ')}</div>
          {o.status === 'confirmed' && (
            <div className="row">
              <Button variant="primary" style={{ flex: 1, height: 36 }} onClick={() => updateOrder(o.id, 'accepted')}>
                Accept &amp; Dispatch
              </Button>
              <Button variant="outline" style={{ flex: 1 }} onClick={() => updateOrder(o.id, 'rejected')}>
                Reject
              </Button>
            </div>
          )}
        </Card>
      ))}

      <div className="sec-label">
        <span>Replenish Stock (B2B Wholesale)</span>
        <span>Compare MOQ</span>
      </div>
      {wholesale.map((w) => (
        <Card key={w.id}>
          <div className="row">
            <div>
              <div className="title">{w.variantLabel}</div>
              <div className="sub">{w.supplierName} • MOQ {w.moq} units</div>
            </div>
            <div className="price">₹{w.bulkPrice}/u</div>
          </div>
          <Button variant="add" icon="inventory_2" onClick={() => requestProcurement(w)}>
            Request Bulk Replenishment ({w.moq} units)
          </Button>
        </Card>
      ))}
    </>
  );
}

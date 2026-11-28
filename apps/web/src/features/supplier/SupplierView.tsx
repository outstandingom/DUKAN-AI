import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { B2BRequest, WholesaleItem } from '../../types/api';

export function SupplierView() {
  const [catalog, setCatalog] = useState<WholesaleItem[]>([]);
  const [requests, setRequests] = useState<B2BRequest[]>([]);

  async function load() {
    const [wRes, rRes] = await Promise.all([
      apiFetch<{ items: WholesaleItem[] }>('/api/businesses/wholesale/catalog'),
      apiFetch<{ requests: B2BRequest[] }>('/api/procurement'),
    ]);
    setCatalog(wRes.items);
    setRequests(rRes.requests);
  }

  useEffect(() => { void load(); }, []);

  async function updateB2B(id: string, status: 'dispatched' | 'rejected') {
    await apiFetch(`/api/procurement/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
    void load();
  }

  return (
    <>
      <div className="sec-label"><span>Supplier / Wholesale Depot</span><span>Bulk &amp; MOQ</span></div>
      {catalog.map((w) => (
        <Card key={w.id}>
          <div className="row">
            <span className="title">{w.variantLabel}</span>
            <span className="price">₹{w.bulkPrice}</span>
          </div>
          <div className="sub">{w.supplierName} • MOQ {w.moq} • Stock {w.warehouseStock}</div>
        </Card>
      ))}
      <div className="sec-label"><span>Incoming B2B Purchase Requests</span></div>
      {requests.map((r) => (
        <Card key={r.id}>
          <div className="row">
            <span className="title">#{r.requestCode} • {r.buyerName}</span>
            <Badge tone="warn">{r.status}</Badge>
          </div>
          <div className="sub">{r.variantLabel} × {r.quantity} = ₹{r.totalAmount}</div>
          {r.status === 'requested' && (
            <div className="row">
              <Button variant="add" style={{ flex: 1 }} onClick={() => updateB2B(r.id, 'dispatched')}>Accept &amp; Dispatch</Button>
              <Button variant="outline" style={{ flex: 1 }} onClick={() => updateB2B(r.id, 'rejected')}>Reject</Button>
            </div>
          )}
        </Card>
      ))}
    </>
  );
}

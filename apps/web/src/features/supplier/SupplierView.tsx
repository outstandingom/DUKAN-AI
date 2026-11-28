import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { B2BRequest, WholesaleItem } from '../../types/api';

export function SupplierView() {
  const [catalog, setCatalog] = useState<WholesaleItem[]>([]);
  const [requests, setRequests] = useState<B2BRequest[]>([]);
  const [bulkPrice, setBulkPrice] = useState('235');
  const [moq, setMoq] = useState('10');
  const [stock, setStock] = useState('120');
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    const [wRes, rRes] = await Promise.all([
      apiFetch<{ items: WholesaleItem[] }>('/api/businesses/wholesale/catalog'),
      apiFetch<{ requests: B2BRequest[] }>('/api/procurement'),
    ]);
    setCatalog(wRes.items);
    setRequests(rRes.requests);
  }

  useEffect(() => { void load(); }, []);

  async function addWholesaleSku() {
    await apiFetch('/api/businesses/wholesale/catalog', {
      method: 'POST',
      body: JSON.stringify({
        supplierBusinessId: 'biz-agro',
        variantId: 'var-fortune-1l',
        bulkPrice: Number(bulkPrice),
        moq: Number(moq),
        warehouseStock: Number(stock),
      }),
    });
    setNotice('Published wholesale SKU to B2B catalog');
    void load();
  }

  async function updateB2B(id: string, status: 'dispatched' | 'rejected') {
    await apiFetch(`/api/procurement/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
    setNotice(status === 'dispatched' ? 'B2B Order accepted & dispatched to logistics' : 'B2B Request rejected');
    void load();
  }

  const totalUnits = catalog.reduce((s, c) => s + c.warehouseStock, 0);
  const openRequests = requests.filter((r) => r.status === 'requested').length;

  return (
    <>
      <div className="editorial-hero">
        <div className="hero-pill">
          <span className="hero-pill-dot" />
          Bulk Supply • Wholesale Depot
        </div>
        <h1 className="editorial-h1">
          Bulk Catalog, <span>B2B Dispatch.</span>
        </h1>
        <p className="editorial-sub">
          Set wholesale bulk pricing and MOQ, manage warehouse inventory, and fulfil retailer purchase requests.
        </p>
      </div>

      <div className="metrics">
        <div className="metric">
          <div className="sub">Pending B2B Requests</div>
          <div className="metric-val">{openRequests}</div>
        </div>
        <div className="metric">
          <div className="sub">Warehouse Stock</div>
          <div className="metric-val">{totalUnits}</div>
        </div>
      </div>

      {notice && <Badge tone="ok" icon="check_circle">{notice}</Badge>}

      <div className="sec-label">
        <span>Publish Wholesale SKU</span>
        <span>Fortune Oil (1L)</span>
      </div>
      <Card>
        <div className="row">
          <input className="search-bar" style={{ flex: 1, fontSize: '0.82rem' }} placeholder="Bulk ₹" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)} />
          <input className="search-bar" style={{ flex: 1, fontSize: '0.82rem' }} placeholder="MOQ" value={moq} onChange={(e) => setMoq(e.target.value)} />
          <input className="search-bar" style={{ flex: 1, fontSize: '0.82rem' }} placeholder="Stock" value={stock} onChange={(e) => setStock(e.target.value)} />
        </div>
        <Button variant="primary" icon="add_business" onClick={addWholesaleSku}>
          Publish to Wholesale Catalog
        </Button>
      </Card>

      <div className="sec-label">
        <span>Incoming Retailer Purchase Requests</span>
        <span>{requests.length} Requests</span>
      </div>
      {requests.map((r) => (
        <Card key={r.id}>
          <div className="row">
            <span className="title">#{r.requestCode} • {r.buyerName}</span>
            <Badge tone={r.status === 'requested' ? 'warn' : 'ok'}>{r.status}</Badge>
          </div>
          <div className="sub">{r.variantLabel} × {r.quantity} units = ₹{r.totalAmount}</div>
          {r.status === 'requested' && (
            <div className="row">
              <Button variant="primary" style={{ flex: 1, height: 36 }} onClick={() => updateB2B(r.id, 'dispatched')}>
                Accept &amp; Dispatch
              </Button>
              <Button variant="outline" style={{ flex: 1 }} onClick={() => updateB2B(r.id, 'rejected')}>
                Reject
              </Button>
            </div>
          )}
        </Card>
      ))}

      <div className="sec-label">
        <span>Active Wholesale Catalog</span>
        <span>{catalog.length} SKUs</span>
      </div>
      {catalog.map((w) => (
        <Card key={w.id}>
          <div className="row">
            <div>
              <div className="title">{w.variantLabel}</div>
              <div className="sub">{w.supplierName} • MOQ {w.moq} • Stock {w.warehouseStock}</div>
            </div>
            <div className="price">₹{w.bulkPrice}</div>
          </div>
        </Card>
      ))}
    </>
  );
}

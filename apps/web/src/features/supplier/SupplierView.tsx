import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { UiStrings } from '../../lib/i18n';
import type { B2BRequest, WholesaleItem } from '../../types/api';

const WHOLESALE_PRESETS = [
  { label: 'Madhur Sugar (50kg Commercial Bag)', variantId: 'var-sugar-50kg', bulkPrice: '1950', moq: '2', stock: '140' },
  { label: 'Fortune Sunlite Oil (15L Commercial Tin)', variantId: 'var-fortune-15l', bulkPrice: '1680', moq: '4', stock: '85' },
  { label: 'Aashirvaad Shudh Chakki Atta (50kg Sack)', variantId: 'var-aashirvaad-50kg', bulkPrice: '1850', moq: '3', stock: '110' },
  { label: 'India Gate Basmati Rice (25kg Bag)', variantId: 'var-indiagate-25kg', bulkPrice: '1450', moq: '5', stock: '160' },
  { label: 'Tata Sampann Toor Dal (30kg Sack)', variantId: 'var-toor-30kg', bulkPrice: '3850', moq: '2', stock: '65' },
  { label: 'Tata Salt Vacuum Evaporated (50kg Carton)', variantId: 'var-tata-salt-1kg', bulkPrice: '920', moq: '5', stock: '250' },
];

export function SupplierView({ strings }: { strings: UiStrings }) {
  const [catalog, setCatalog] = useState<WholesaleItem[]>([]);
  const [requests, setRequests] = useState<B2BRequest[]>([]);
  const [selectedPreset, setSelectedPreset] = useState(WHOLESALE_PRESETS[0]);
  const [bulkPrice, setBulkPrice] = useState(WHOLESALE_PRESETS[0].bulkPrice);
  const [moq, setMoq] = useState(WHOLESALE_PRESETS[0].moq);
  const [stock, setStock] = useState(WHOLESALE_PRESETS[0].stock);
  const [customSkuLabel, setCustomSkuLabel] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [requestFilter, setRequestFilter] = useState<'all' | 'requested' | 'dispatched' | 'received'>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function load() {
    const [wRes, rRes] = await Promise.all([
      apiFetch<{ items: WholesaleItem[] }>('/api/businesses/wholesale/catalog'),
      apiFetch<{ requests: B2BRequest[] }>('/api/procurement'),
    ]);
    setCatalog(wRes.items);
    setRequests(rRes.requests);
  }

  useEffect(() => {
    void load();
  }, []);

  function handleSelectPreset(preset: typeof WHOLESALE_PRESETS[0]) {
    setSelectedPreset(preset);
    setBulkPrice(preset.bulkPrice);
    setMoq(preset.moq);
    setStock(preset.stock);
    setCustomSkuLabel(preset.label);
  }

  async function addWholesaleSku() {
    setIsSubmitting(true);
    try {
      await apiFetch('/api/businesses/wholesale/catalog', {
        method: 'POST',
        body: JSON.stringify({
          supplierBusinessId: 'biz-agro',
          variantId: selectedPreset.variantId,
          bulkPrice: Number(bulkPrice),
          moq: Number(moq),
          warehouseStock: Number(stock),
        }),
      });
      setNotice(`Published ${customSkuLabel || selectedPreset.label} to Wholesale Catalog!`);
      setTimeout(() => setNotice(null), 4000);
      void load();
    } catch (err) {
      setNotice((err as Error).message || 'Failed to publish wholesale SKU');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function updateB2B(id: string, status: 'dispatched' | 'received' | 'rejected') {
    await apiFetch(`/api/procurement/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    if (status === 'dispatched') {
      setNotice('B2B order dispatched & courier delivery route auto-generated!');
    } else if (status === 'received') {
      setNotice('B2B order marked as received and settled.');
    } else {
      setNotice('B2B request rejected.');
    }
    setTimeout(() => setNotice(null), 4000);
    void load();
  }

  const totalStockUnits = catalog.reduce((s, c) => s + c.warehouseStock, 0);
  const totalStockValue = catalog.reduce((s, c) => s + (c.warehouseStock * c.bulkPrice), 0);
  const openRequests = requests.filter((r) => r.status === 'requested').length;
  const dispatchedRequests = requests.filter((r) => r.status === 'dispatched').length;

  const filteredRequests = requests.filter((r) => {
    if (requestFilter === 'all') return true;
    return r.status === requestFilter;
  });

  const filteredCatalog = catalog.filter((w) => {
    if (!catalogSearch) return true;
    const q = catalogSearch.toLowerCase();
    return w.variantLabel.toLowerCase().includes(q) || w.supplierName.toLowerCase().includes(q);
  });

  return (
    <>
      <div className="editorial-hero">
        <div className="hero-pill">
          <span className="hero-pill-dot" />
          {strings.supplierPill} • Karond Mandi Hub
        </div>
        <h1 className="editorial-h1">
          {strings.supplierTitleA} <span>{strings.supplierTitleB}</span>
        </h1>
        <p className="editorial-sub">
          Wholesale Mandi supplier dashboard for bulk supplies, B2B MOQs, and retailer procurement orders across Bhopal.
        </p>
      </div>

      {/* Supplier Identity Card */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: '#F3E8FF',
                color: '#7E22CE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 20,
              }}
            >
              <span className="material-symbols-rounded">warehouse</span>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>Bhopal Agro Wholesale Depot</div>
              <div className="sub" style={{ fontSize: '0.76rem' }}>
                📍 Shed 4B, Karond Mandi, Bhopal • Mandi License #AGRO-781
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <Badge tone="ok" icon="verified">Verified Supplier</Badge>
            <Badge tone="info" icon="local_shipping">Bulk Freight</Badge>
          </div>
        </div>
      </Card>

      {/* High-Level Supplier Metrics */}
      <div className="metrics" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="metric">
          <div className="sub">Pending B2B Orders</div>
          <div className="metric-val" style={{ color: openRequests > 0 ? '#D97706' : undefined }}>{openRequests}</div>
        </div>
        <div className="metric">
          <div className="sub">Dispatched In-Transit</div>
          <div className="metric-val" style={{ color: '#2563EB' }}>{dispatchedRequests}</div>
        </div>
        <div className="metric">
          <div className="sub">Warehouse Stock</div>
          <div className="metric-val">{totalStockUnits.toLocaleString()}</div>
        </div>
        <div className="metric">
          <div className="sub">Inventory Value</div>
          <div className="metric-val">₹{(totalStockValue / 1000).toFixed(1)}k</div>
        </div>
      </div>

      {notice && (
        <div style={{ margin: '8px 0' }}>
          <Badge tone="ok" icon="check_circle">{notice}</Badge>
        </div>
      )}

      {/* Publish Wholesale SKU Section */}
      <div className="sec-label">
        <span>Publish Wholesale SKU to Mandi Catalog</span>
        <span>Quick Presets</span>
      </div>
      <Card>
        {/* Preset Selector Chips */}
        <div style={{ fontSize: '0.74rem', color: 'var(--muted)', fontWeight: 600, marginBottom: 6 }}>
          1-Click Presets for Fast Bulk Listing:
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {WHOLESALE_PRESETS.map((p) => {
            const isSelected = selectedPreset.variantId === p.variantId;
            return (
              <button
                key={p.variantId}
                type="button"
                onClick={() => handleSelectPreset(p)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 8,
                  fontSize: '0.74rem',
                  border: isSelected ? '1.5px solid var(--brand)' : '1px solid var(--line)',
                  background: isSelected ? '#F0FDF4' : '#F8FAFC',
                  color: isSelected ? '#166534' : '#334155',
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {p.label.split(' (')[0]} (₹{p.bulkPrice})
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input
            className="search-bar"
            style={{ width: '100%', fontSize: '0.82rem' }}
            placeholder="Product / Variant Title"
            value={customSkuLabel || selectedPreset.label}
            onChange={(e) => setCustomSkuLabel(e.target.value)}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 600 }}>Bulk Unit Price (₹)</label>
              <input
                className="search-bar"
                style={{ width: '100%', fontSize: '0.84rem', marginTop: 2 }}
                placeholder="Bulk ₹"
                type="number"
                value={bulkPrice}
                onChange={(e) => setBulkPrice(e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 600 }}>Min Order Qty (MOQ)</label>
              <input
                className="search-bar"
                style={{ width: '100%', fontSize: '0.84rem', marginTop: 2 }}
                placeholder="MOQ units"
                type="number"
                value={moq}
                onChange={(e) => setMoq(e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 600 }}>Warehouse Stock</label>
              <input
                className="search-bar"
                style={{ width: '100%', fontSize: '0.84rem', marginTop: 2 }}
                placeholder="Stock units"
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
          </div>

          <Button variant="primary" icon="add_business" onClick={addWholesaleSku} disabled={isSubmitting}>
            {isSubmitting ? 'Publishing…' : 'Publish / Update in Wholesale Catalog'}
          </Button>
        </div>
      </Card>

      {/* Incoming B2B Procurement Requests */}
      <div className="sec-label" style={{ marginTop: 16 }}>
        <span>Incoming Retailer B2B Orders</span>
        <span>{requests.length} Total</span>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 8, overflowX: 'auto', paddingBottom: 2 }}>
        {(['all', 'requested', 'dispatched', 'received'] as const).map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setRequestFilter(filter)}
            style={{
              padding: '4px 10px',
              borderRadius: 99,
              fontSize: '0.74rem',
              fontWeight: requestFilter === filter ? 700 : 500,
              background: requestFilter === filter ? 'var(--brand)' : 'var(--surface)',
              color: requestFilter === filter ? '#FFFFFF' : 'var(--text)',
              border: '1px solid var(--line)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              textTransform: 'capitalize',
            }}
          >
            {filter === 'requested' ? `Pending (${openRequests})` : filter}
          </button>
        ))}
      </div>

      {filteredRequests.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: '16px 8px', color: 'var(--muted)', fontSize: '0.85rem' }}>
            No {requestFilter === 'all' ? '' : requestFilter} B2B requests at this moment.
          </div>
        </Card>
      ) : (
        filteredRequests.map((r) => (
          <Card key={r.id}>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="title" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                  #{r.requestCode} • {r.buyerName}
                </div>
                <div className="sub" style={{ fontSize: '0.78rem', marginTop: 2 }}>
                  Requested item: <strong>{r.variantLabel}</strong>
                </div>
              </div>
              <Badge tone={r.status === 'requested' ? 'warn' : r.status === 'dispatched' ? 'info' : 'ok'}>
                {r.status === 'requested' ? 'PENDING DISPATCH' : r.status === 'dispatched' ? 'IN TRANSIT' : 'DELIVERED'}
              </Badge>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                background: '#F8FAFC',
                padding: '8px 10px',
                borderRadius: 8,
                margin: '8px 0',
                fontSize: '0.8rem',
              }}
            >
              <div>
                Quantity: <strong>{r.quantity} units</strong> (Rate: ₹{r.unitBulkPrice ?? Math.round(r.totalAmount / r.quantity)}/unit)
              </div>
              <div style={{ fontWeight: 700, color: '#166534', fontSize: '0.9rem' }}>
                Total: ₹{r.totalAmount.toLocaleString()}
              </div>
            </div>

            {r.status === 'requested' && (
              <div className="row" style={{ marginTop: 8 }}>
                <Button variant="primary" style={{ flex: 1, height: 36 }} onClick={() => updateB2B(r.id, 'dispatched')}>
                  <span className="material-symbols-rounded" style={{ fontSize: 16 }}>local_shipping</span>
                  Accept &amp; Dispatch to Logistics
                </Button>
                <Button variant="outline" style={{ flex: 0.6 }} onClick={() => updateB2B(r.id, 'rejected')}>
                  Reject
                </Button>
              </div>
            )}

            {r.status === 'dispatched' && (
              <div className="row" style={{ marginTop: 6 }}>
                <Button variant="outline" style={{ flex: 1, height: 34 }} onClick={() => updateB2B(r.id, 'received')}>
                  <span className="material-symbols-rounded" style={{ fontSize: 16 }}>check_circle</span>
                  Confirm Delivery Complete
                </Button>
              </div>
            )}
          </Card>
        ))
      )}

      {/* Active Wholesale Catalog */}
      <div className="sec-label" style={{ marginTop: 20 }}>
        <span>Active Wholesale Catalog &amp; Mandi Stock</span>
        <span>{filteredCatalog.length} SKUs</span>
      </div>

      <input
        className="search-bar"
        style={{ width: '100%', fontSize: '0.84rem', marginBottom: 8 }}
        placeholder="Filter catalog by product name (e.g. sugar, oil, atta)..."
        value={catalogSearch}
        onChange={(e) => setCatalogSearch(e.target.value)}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filteredCatalog.map((w) => (
          <Card key={w.id}>
            <div className="row">
              <div style={{ flex: 1 }}>
                <div className="title" style={{ fontWeight: 700, fontSize: '0.92rem' }}>{w.variantLabel}</div>
                <div className="sub" style={{ fontSize: '0.78rem' }}>
                  {w.supplierName} • MOQ: <strong>{w.moq} units</strong>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="price" style={{ fontSize: '1.05rem', fontWeight: 800 }}>₹{w.bulkPrice}</div>
                <div className="sub" style={{ fontSize: '0.72rem' }}>bulk / unit</div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 8,
                paddingTop: 8,
                borderTop: '1px solid var(--line)',
                fontSize: '0.78rem',
              }}
            >
              <div>
                Warehouse Stock:{' '}
                <strong style={{ color: w.warehouseStock < 50 ? '#D97706' : '#166534' }}>
                  {w.warehouseStock} units
                </strong>
                {w.warehouseStock < 50 && (
                  <span style={{ fontSize: '0.68rem', background: '#FEF3C7', color: '#92400E', padding: '1px 6px', borderRadius: 4, marginLeft: 6 }}>
                    LOW STOCK
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  style={{
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontSize: '0.72rem',
                    background: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                    cursor: 'pointer',
                  }}
                  onClick={async () => {
                    await apiFetch('/api/businesses/wholesale/catalog', {
                      method: 'POST',
                      body: JSON.stringify({
                        supplierBusinessId: w.supplierBusinessId,
                        variantId: w.variantId || 'var-fortune-2l',
                        bulkPrice: w.bulkPrice,
                        moq: w.moq,
                        warehouseStock: w.warehouseStock + 50,
                      }),
                    });
                    setNotice(`Added +50 stock units to ${w.variantLabel}`);
                    setTimeout(() => setNotice(null), 3000);
                    void load();
                  }}
                >
                  +50 Restock
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

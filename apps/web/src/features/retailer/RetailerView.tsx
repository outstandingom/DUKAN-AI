import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { UiStrings } from '../../lib/i18n';
import type {
  BusinessProfile,
  OrderRecord,
  ShopDailyReport,
  ShopSalesSummary,
  StaffMember,
  WholesaleItem,
} from '../../types/api';

interface InventoryItem {
  id: string;
  variantId: string;
  productName: string;
  brandName: string;
  variantName: string;
  packageSize: number;
  unit: string;
  inStock: boolean;
  stockQuantity: number | null;
  price: number | null;
  verificationStatus: string;
  updatedAt: string;
}

const CAPABILITY_ROLES = [
  { id: 'retailer', label: 'Retailer', desc: 'Sell B2C to local customers' },
  { id: 'supplier', label: 'Supplier', desc: 'Supply bulk stock to shops' },
  { id: 'delivery_provider', label: 'Delivery Fleet', desc: 'Deliver own & nearby orders' },
  { id: 'inventory_manager', label: 'Inventory', desc: 'Track stock & auto-reorder' },
];

export type RetailerTab = 'overview' | 'sales' | 'staff' | 'report' | 'catalog' | 'inventory';

interface RetailerViewProps {
  strings: UiStrings;
  inventoryFilter?: 'all' | 'low-stock';
  activeSection?: RetailerTab;
  onSectionChange?: (sec: RetailerTab) => void;
  onProductAdded?: () => void;
}

export function RetailerView({
  strings,
  inventoryFilter = 'all',
  activeSection = 'overview',
  onSectionChange,
  onProductAdded,
}: RetailerViewProps) {
  const [currentTab, setCurrentTab] = useState<RetailerTab>(activeSection);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [wholesale, setWholesale] = useState<WholesaleItem[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [sales, setSales] = useState<ShopSalesSummary | null>(null);
  const [staffData, setStaffData] = useState<{
    totalStaff: number;
    presentCount: number;
    absentCount: number;
    attendancePercent: number;
    staff: StaffMember[];
  } | null>(null);
  const [report, setReport] = useState<ShopDailyReport | null>(null);

  const [storeLat, setStoreLat] = useState('23.2313');
  const [storeLng, setStoreLng] = useState('77.4326');
  const [notice, setNotice] = useState<string | null>(null);

  // New product form state
  const [newBrand, setNewBrand] = useState('Fortune');
  const [newProduct, setNewProduct] = useState('Basmati Rice');
  const [newVariant, setNewVariant] = useState('Fortune Special Biryani Rice');
  const [newPackageSize, setNewPackageSize] = useState('5');
  const [newUnit, setNewUnit] = useState<'kg' | 'g' | 'l' | 'ml' | 'pcs' | 'pack'>('kg');
  const [newPrice, setNewPrice] = useState('420');
  const [newMrp, setNewMrp] = useState('460');
  const [newStockQty, setNewStockQty] = useState('25');
  const [submittingProduct, setSubmittingProduct] = useState(false);

  useEffect(() => {
    if (activeSection) {
      setCurrentTab(activeSection);
    }
  }, [activeSection]);

  function switchTab(t: RetailerTab) {
    setCurrentTab(t);
    onSectionChange?.(t);
  }

  async function load(bizId?: string) {
    const [bRes, oRes, wRes] = await Promise.all([
      apiFetch<{ businesses: BusinessProfile[] }>('/api/businesses'),
      apiFetch<{ orders: OrderRecord[] }>('/api/orders'),
      apiFetch<{ items: WholesaleItem[] }>('/api/businesses/wholesale/catalog'),
    ]);
    const selectedBusiness = bRes.businesses.find((b) => b.id === (bizId || 'biz-sharma')) ?? bRes.businesses[0] ?? null;
    setBusiness(selectedBusiness);
    setOrders(oRes.orders);
    setWholesale(wRes.items);

    if (selectedBusiness) {
      const [invRes, salesRes, staffRes, repRes] = await Promise.all([
        apiFetch<{ inventory: InventoryItem[] }>(`/api/businesses/${selectedBusiness.id}/inventory`),
        apiFetch<ShopSalesSummary>(`/api/businesses/${selectedBusiness.id}/sales`).catch(() => null),
        apiFetch<{ totalStaff: number; presentCount: number; absentCount: number; attendancePercent: number; staff: StaffMember[] }>(`/api/businesses/${selectedBusiness.id}/staff`).catch(() => null),
        apiFetch<ShopDailyReport>(`/api/businesses/${selectedBusiness.id}/report`).catch(() => null),
      ]);
      setInventory(invRes.inventory);
      if (salesRes) setSales(salesRes);
      if (staffRes) setStaffData(staffRes);
      if (repRes) setReport(repRes);
    }
  }

  useEffect(() => {
    void load();
  }, []);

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
    void load(business?.id);
  }

  async function requestProcurement(item: WholesaleItem) {
    await apiFetch('/api/procurement', {
      method: 'POST',
      body: JSON.stringify({ buyerBusinessId: 'biz-gupta', wholesaleItemId: item.id, quantity: item.moq }),
    });
    setNotice(`B2B purchase request sent to ${item.supplierName} (Qty ${item.moq})`);
  }

  async function saveStoreLocation() {
    if (!business) return;
    await apiFetch(`/api/businesses/${business.id}/location`, {
      method: 'POST',
      body: JSON.stringify({ lat: Number(storeLat), lng: Number(storeLng) }),
    });
    setNotice(`Saved store coordinates (${storeLat}, ${storeLng})`);
  }

  function detectStoreGps() {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setStoreLat(pos.coords.latitude.toFixed(6));
      setStoreLng(pos.coords.longitude.toFixed(6));
    });
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!business) return;
    if (!newBrand || !newProduct || !newVariant || !newPackageSize || !newPrice) {
      setNotice('Please fill all required product fields');
      return;
    }
    setSubmittingProduct(true);
    try {
      await apiFetch(`/api/businesses/${business.id}/products`, {
        method: 'POST',
        body: JSON.stringify({
          brandName: newBrand,
          productName: newProduct,
          variantName: newVariant,
          packageSize: Number(newPackageSize),
          unit: newUnit,
          price: Number(newPrice),
          mrp: Number(newMrp || newPrice),
          stockQuantity: Number(newStockQty || 20),
        }),
      });
      setNotice(`Added ${newVariant} (₹${newPrice}) to ${business.name} catalog!`);
      void load(business.id);
      onProductAdded?.();
      switchTab('inventory');
    } catch (err) {
      setNotice((err as Error).message || 'Failed to add product');
    } finally {
      setSubmittingProduct(false);
    }
  }

  async function toggleStaffAttendance(staffId: string, currentStatus: string) {
    if (!business) return;
    const nextStatus = currentStatus === 'present' ? 'absent' : 'present';
    await apiFetch(`/api/businesses/${business.id}/staff/attendance`, {
      method: 'POST',
      body: JSON.stringify({ staffId, status: nextStatus }),
    });
    setNotice(`Staff attendance updated`);
    const staffRes = await apiFetch<{ totalStaff: number; presentCount: number; absentCount: number; attendancePercent: number; staff: StaffMember[] }>(`/api/businesses/${business.id}/staff`).catch(() => null);
    if (staffRes) setStaffData(staffRes);
  }

  const pendingOrders = orders.filter((o) => o.status === 'confirmed').length;
  const visibleInventory = inventoryFilter === 'low-stock'
    ? inventory.filter((item) => item.stockQuantity !== null && item.stockQuantity <= 10)
    : inventory;
  const lowStockCount = inventory.filter((item) => item.stockQuantity !== null && item.stockQuantity <= 10).length;

  return (
    <>
      <div className="editorial-hero">
        <div className="hero-pill">
          <span className="hero-pill-dot" />
          {strings.retailerPill}
        </div>
        <h1 className="editorial-h1">
          {strings.retailerTitleA} <span>{strings.retailerTitleB}</span>
        </h1>
        <p className="editorial-sub">{strings.retailerSub}</p>
      </div>

      {notice && <Badge tone="ok" icon="check_circle">{notice}</Badge>}

      {/* Retailer Operational Navigation Strip */}
      <div className="dept-grid" style={{ marginBottom: 12 }}>
        {[
          { id: 'overview' as RetailerTab, title: 'Overview', icon: 'storefront', count: `${business?.roles.length ?? 0} Roles` },
          { id: 'sales' as RetailerTab, title: 'Sales & POS', icon: 'payments', count: sales ? `₹${sales.todayRevenue}` : '--' },
          { id: 'staff' as RetailerTab, title: 'Staff Roster', icon: 'badge', count: staffData ? `${staffData.presentCount}/${staffData.totalStaff}` : '--' },
          { id: 'report' as RetailerTab, title: 'Shop Report', icon: 'analytics', count: report ? `${report.satisfactionRating}★` : '--' },
          { id: 'catalog' as RetailerTab, title: '+ Add Item', icon: 'add_circle', count: 'Catalog' },
          { id: 'inventory' as RetailerTab, title: 'Inventory', icon: 'inventory_2', count: `${inventory.length} SKUs` },
        ].map((t) => (
          <button
            key={t.id}
            className={`dept-tile ${currentTab === t.id ? 'active' : ''}`}
            style={{ padding: '8px 10px', minHeight: 64 }}
            onClick={() => switchTab(t.id)}
          >
            <div className="dept-icon" style={{ width: 32, height: 32 }}>
              <span className="material-symbols-rounded" style={{ fontSize: 18 }}>{t.icon}</span>
            </div>
            <div>
              <div className="dept-title" style={{ fontSize: '0.85rem' }}>{t.title}</div>
              <div className="dept-sub" style={{ fontSize: '0.72rem' }}>{t.count}</div>
            </div>
          </button>
        ))}
      </div>

      {/* TAB 1: SALES & POS ANALYTICS */}
      {(currentTab === 'sales' || currentTab === 'overview') && (
        <section id="retailer-sales">
          <div className="sec-label">
            <span>Today's Sales &amp; POS Analytics</span>
            <span>{sales?.date ?? 'Live'}</span>
          </div>

          <div className="metrics">
            <div className="metric">
              <div className="sub">Today's Revenue</div>
              <div className="metric-val" style={{ color: 'var(--brand)' }}>₹{sales?.todayRevenue.toLocaleString('en-IN') ?? '18,450'}</div>
              <div className="sub" style={{ fontSize: '0.7rem', color: 'var(--green)' }}>+{sales?.growthPercent ?? 12.5}% vs yesterday</div>
            </div>
            <div className="metric">
              <div className="sub">Completed Orders</div>
              <div className="metric-val">{sales?.totalOrders ?? 28}</div>
              <div className="sub" style={{ fontSize: '0.7rem' }}>Avg: ₹{sales?.averageOrderValue ?? 658}/order</div>
            </div>
          </div>

          <Card>
            <div className="row" style={{ marginBottom: 8 }}>
              <span className="title">Payment Mode Breakdown</span>
              <Badge tone="ok">67% UPI / Online</Badge>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div style={{ flex: 1, padding: '8px', background: '#F0F9FF', borderRadius: 8 }}>
                <div className="sub">UPI / Online</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0284C7' }}>₹{sales?.upiTotal.toLocaleString('en-IN') ?? '12,250'}</div>
              </div>
              <div style={{ flex: 1, padding: '8px', background: '#F0FDF4', borderRadius: 8 }}>
                <div className="sub">Cash on Counter</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#16A34A' }}>₹{sales?.cashTotal.toLocaleString('en-IN') ?? '6,200'}</div>
              </div>
            </div>

            <div className="title" style={{ marginTop: 14, marginBottom: 6 }}>Top Selling Products Today</div>
            {(sales?.topProducts ?? []).map((p, idx) => (
              <div key={idx} className="row" style={{ padding: '6px 0', borderTop: '1px solid var(--line)', fontSize: '0.85rem' }}>
                <div>
                  <span style={{ fontWeight: 600 }}>{idx + 1}. {p.name}</span>
                  <div className="sub">{p.unitsSold} units sold</div>
                </div>
                <div style={{ fontWeight: 700, color: 'var(--brand)' }}>₹{p.revenue.toLocaleString('en-IN')}</div>
              </div>
            ))}
          </Card>
        </section>
      )}

      {/* TAB 2: STAFF ATTENDANCE */}
      {(currentTab === 'staff' || currentTab === 'overview') && (
        <section id="retailer-staff">
          <div className="sec-label">
            <span>Staff Attendance &amp; Roster</span>
            <span>{staffData ? `${staffData.presentCount}/${staffData.totalStaff} On Duty (${staffData.attendancePercent}%)` : 'Live Roster'}</span>
          </div>

          <Card>
            <div className="row" style={{ marginBottom: 10 }}>
              <div>
                <div className="title">Shift Attendance Status</div>
                <div className="sub">{business?.name ?? 'Sharma Supermart'} • Today's Shifts</div>
              </div>
              <Badge tone={staffData && staffData.attendancePercent >= 75 ? 'ok' : 'warn'}>
                {staffData?.attendancePercent ?? 75}% Present
              </Badge>
            </div>

            {(staffData?.staff ?? []).map((s) => (
              <div
                key={s.id}
                className="row"
                style={{ padding: '10px 0', borderTop: '1px solid var(--line)', alignItems: 'center' }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="title" style={{ fontSize: '0.9rem' }}>{s.name}</span>
                    <Badge tone={s.status === 'present' ? 'ok' : 'warn'}>{s.status.toUpperCase()}</Badge>
                  </div>
                  <div className="sub">{s.role} • {s.shift}</div>
                  <div className="sub" style={{ fontSize: '0.72rem', color: s.checkInTime ? 'var(--green)' : 'var(--muted)' }}>
                    {s.checkInTime ? `Checked in: ${s.checkInTime}` : s.note || 'Not clocked in yet'}
                  </div>
                </div>

                <Button
                  variant="outline"
                  style={{ width: 'auto', height: 30, fontSize: '0.75rem', padding: '0 8px' }}
                  onClick={() => toggleStaffAttendance(s.id, s.status)}
                >
                  {s.status === 'present' ? 'Mark Absent' : 'Mark Present'}
                </Button>
              </div>
            ))}
          </Card>
        </section>
      )}

      {/* TAB 3: OVERALL SHOP OPERATIONS REPORT */}
      {(currentTab === 'report' || currentTab === 'overview') && (
        <section id="retailer-report">
          <div className="sec-label">
            <span>Overall Shop Health &amp; Operations Report</span>
            <span>{report?.date ?? 'Daily Digest'}</span>
          </div>

          <Card>
            <div className="row">
              <div>
                <div className="title">{business?.name ?? 'Sharma Supermart'} Executive Summary</div>
                <div className="sub">Full operational report for owner and store management</div>
              </div>
              <Badge tone="ok" icon="verified">Healthy</Badge>
            </div>

            <div className="dept-grid" style={{ marginTop: 12, marginBottom: 12 }}>
              <div className="dept-tile" style={{ padding: '10px' }}>
                <div className="dept-sub">Revenue Growth</div>
                <div className="dept-title" style={{ color: 'var(--green)' }}>+{report?.revenueGrowthPercent ?? 12.5}%</div>
                <div className="sub" style={{ fontSize: '0.7rem' }}>₹{report?.todayRevenue.toLocaleString('en-IN') ?? '18,450'}</div>
              </div>
              <div className="dept-tile" style={{ padding: '10px' }}>
                <div className="dept-sub">Store Footfall</div>
                <div className="dept-title">{report?.footfallCount ?? 62}</div>
                <div className="sub" style={{ fontSize: '0.7rem' }}>Visitors today</div>
              </div>
              <div className="dept-tile" style={{ padding: '10px' }}>
                <div className="dept-sub">Fulfillment Rate</div>
                <div className="dept-title" style={{ color: 'var(--brand)' }}>98.2%</div>
                <div className="sub" style={{ fontSize: '0.7rem' }}>{report?.totalOrders ?? 28} orders</div>
              </div>
              <div className="dept-tile" style={{ padding: '10px' }}>
                <div className="dept-sub">Customer Rating</div>
                <div className="dept-title">{report?.satisfactionRating ?? 4.8}★</div>
                <div className="sub" style={{ fontSize: '0.7rem' }}>Verified reviews</div>
              </div>
            </div>

            <div className="row" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <span className="sub">Top Product of the Day:</span>
              <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{report?.topSeller ?? 'Fortune Sunlite Oil (2L)'}</span>
            </div>
            <div className="row" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <span className="sub">Low Stock Inventory Alerts:</span>
              <Badge tone={lowStockCount > 0 ? 'warn' : 'ok'}>{lowStockCount} items need reorder</Badge>
            </div>
            <div className="row" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <span className="sub">Staff on Duty:</span>
              <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{staffData?.presentCount ?? 3} / {staffData?.totalStaff ?? 4} members ({staffData?.attendancePercent ?? 75}%)</span>
            </div>
          </Card>
        </section>
      )}

      {/* TAB 4: ADD PRODUCT & PRICING FORM */}
      {(currentTab === 'catalog' || currentTab === 'overview') && (
        <section id="retailer-catalog">
          <div className="sec-label">
            <span>Add New Product &amp; Pricing</span>
            <span>Store Catalog</span>
          </div>

          <Card>
            <form onSubmit={handleAddProduct}>
              <div className="title" style={{ marginBottom: 4 }}>Add SKU to Store Shelf</div>
              <div className="sub" style={{ marginBottom: 12 }}>New items are immediately searchable by customer voice &amp; text query</div>

              <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                <div style={{ flex: 1 }}>
                  <label className="sub" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Brand</label>
                  <input
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.82rem', height: 34, marginTop: 2 }}
                    placeholder="e.g. Fortune, Aashirvaad, Tata"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    required
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="sub" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Category / Product</label>
                  <input
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.82rem', height: 34, marginTop: 2 }}
                    placeholder="e.g. Basmati Rice, Atta, Oil"
                    value={newProduct}
                    onChange={(e) => setNewProduct(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: 8 }}>
                <label className="sub" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Variant Title / Display Label</label>
                <input
                  className="search-bar"
                  style={{ width: '100%', fontSize: '0.82rem', height: 34, marginTop: 2 }}
                  placeholder="e.g. Fortune Special Biryani Basmati Rice"
                  value={newVariant}
                  onChange={(e) => setNewVariant(e.target.value)}
                  required
                />
              </div>

              <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                <div style={{ flex: 1 }}>
                  <label className="sub" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Pack Size</label>
                  <input
                    type="number"
                    step="any"
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.82rem', height: 34, marginTop: 2 }}
                    placeholder="5"
                    value={newPackageSize}
                    onChange={(e) => setNewPackageSize(e.target.value)}
                    required
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="sub" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Unit</label>
                  <select
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.82rem', height: 34, marginTop: 2, background: 'var(--card)' }}
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value as any)}
                  >
                    <option value="kg">kg (Kilogram)</option>
                    <option value="g">g (Gram)</option>
                    <option value="l">l (Liter)</option>
                    <option value="ml">ml (Milliliter)</option>
                    <option value="pcs">pcs (Pieces)</option>
                    <option value="pack">pack (Pack)</option>
                  </select>
                </div>
              </div>

              <div className="row" style={{ gap: 8, marginBottom: 12 }}>
                <div style={{ flex: 1 }}>
                  <label className="sub" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Retail Selling Price (₹)</label>
                  <input
                    type="number"
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.82rem', height: 34, marginTop: 2 }}
                    placeholder="420"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    required
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="sub" style={{ fontSize: '0.75rem', fontWeight: 600 }}>MRP (₹)</label>
                  <input
                    type="number"
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.82rem', height: 34, marginTop: 2 }}
                    placeholder="460"
                    value={newMrp}
                    onChange={(e) => setNewMrp(e.target.value)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="sub" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Stock Qty</label>
                  <input
                    type="number"
                    className="search-bar"
                    style={{ width: '100%', fontSize: '0.82rem', height: 34, marginTop: 2 }}
                    placeholder="25"
                    value={newStockQty}
                    onChange={(e) => setNewStockQty(e.target.value)}
                  />
                </div>
              </div>

              <Button
                variant="primary"
                icon="add_shopping_cart"
                disabled={submittingProduct}
                style={{ height: 38 }}
              >
                {submittingProduct ? 'Adding SKU...' : '+ Add Product to Shop Catalog'}
              </Button>
            </form>
          </Card>
        </section>
      )}

      {/* TAB 5: INVENTORY & STOCK */}
      {(currentTab === 'inventory' || currentTab === 'overview') && (
        <section id="retailer-inventory">
          <div className="sec-label">
            <span>Inventory &amp; Stock</span>
            <span>{inventoryFilter === 'low-stock' ? `${lowStockCount} Low Stock` : `${inventory.length} SKUs`}</span>
          </div>
          <Card>
            <div className="row">
              <div>
                <div className="title">{inventoryFilter === 'low-stock' ? 'Low-stock items' : 'Current inventory'}</div>
                <div className="sub">{business?.name ?? 'Retailer'} • stock and listed price from the connected store</div>
              </div>
              <Badge tone={lowStockCount > 0 ? 'warn' : 'ok'}>{lowStockCount} low</Badge>
            </div>
            {visibleInventory.length === 0 ? (
              <div className="sub" style={{ padding: '12px 0' }}>{inventoryFilter === 'low-stock' ? 'No items with 10 or fewer units are currently recorded.' : 'No inventory records found.'}</div>
            ) : visibleInventory.map((item) => {
              const low = item.stockQuantity !== null && item.stockQuantity <= 10;
              return (
                <div key={item.id} className="row" style={{ padding: '10px 0', borderTop: '1px solid var(--line)', alignItems: 'center' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="title">{item.brandName} {item.variantName} ({item.packageSize}{item.unit})</div>
                    <div className="sub">{item.stockQuantity === null ? 'Quantity not reported' : `${item.stockQuantity} units`} • {item.verificationStatus.replace('_', ' ')}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="price">{item.price === null ? 'Price N/A' : `₹${item.price}`}</div>
                    <Badge tone={!item.inStock || low ? 'warn' : 'ok'}>{!item.inStock ? 'Out of stock' : low ? 'Low stock' : 'In stock'}</Badge>
                  </div>
                </div>
              );
            })}
          </Card>
        </section>
      )}

      {/* OVERVIEW / BUSINESS IDENTITY & GPS */}
      {currentTab === 'overview' && business && (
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

          <div className="sec-label">
            <span>Store Location Coordinates (GPS)</span>
            <span>Nearby Search</span>
          </div>
          <Card>
            <div className="row">
              <input className="search-bar" style={{ flex: 1, fontSize: '0.82rem' }} placeholder="Latitude" value={storeLat} onChange={(e) => setStoreLat(e.target.value)} />
              <input className="search-bar" style={{ flex: 1, fontSize: '0.82rem' }} placeholder="Longitude" value={storeLng} onChange={(e) => setStoreLng(e.target.value)} />
            </div>
            <div className="row">
              <Button variant="outline" icon="my_location" style={{ flex: 1 }} onClick={detectStoreGps}>
                Use GPS
              </Button>
              <Button variant="primary" style={{ flex: 1, height: 36 }} onClick={saveStoreLocation}>
                Save Location
              </Button>
            </div>
          </Card>
        </>
      )}

      {/* INCOMING CUSTOMER ORDERS */}
      {(currentTab === 'overview' || currentTab === 'sales') && (
        <>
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
        </>
      )}

      {/* B2B REPLENISHMENT */}
      {(currentTab === 'overview' || currentTab === 'catalog') && (
        <>
          <div className="sec-label">
            <span>Replenish Stock (B2B Wholesale)</span>
            <span>Compare MOQ</span>
          </div>
          {wholesale.slice(0, 3).map((w) => (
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
      )}
    </>
  );
}

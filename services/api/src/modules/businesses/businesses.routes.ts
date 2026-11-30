import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import type { BusinessRoleType } from '../../types/domain.ts';

const VALID_ROLES: BusinessRoleType[] = ['retailer', 'supplier', 'delivery_provider', 'service_provider', 'inventory_manager'];

export function createBusinessesRouter(store: CommerceStore): Router {
  const router = Router();

  router.get('/', (_req, res) => res.json({ businesses: store.businesses }));

  // Toggle activated capabilities on a single business identity
  router.post('/:id/roles', (req, res) => {
    const biz = store.businesses.find((b) => b.id === req.params.id);
    if (!biz) return res.status(404).json({ error: 'Business not found' });

    const role = req.body?.role as BusinessRoleType;
    const active = req.body?.active !== false;
    if (!VALID_ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role' });

    if (active && !biz.roles.includes(role)) biz.roles.push(role);
    if (!active) biz.roles = biz.roles.filter((r) => r !== role);
    res.json({ business: biz });
  });

  // Update store location coordinates (lat, lng) for nearby search
  router.post('/:id/location', (req, res) => {
    const biz = store.businesses.find((b) => b.id === req.params.id);
    if (!biz) return res.status(404).json({ error: 'Business not found' });

    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ error: 'Valid numeric lat and lng coordinates are required' });
    }

    const shop = store.shops.find((s) => s.id === biz.linkedShopId);
    if (shop) {
      shop.lat = lat;
      shop.lng = lng;
    }
    res.json({ business: biz, shop: shop ?? null, coordinates: { lat, lng } });
  });

  // Demo inventory read model. Production must scope this route with requireAuth + requireRole
  // and derive the business identity from the authenticated user.
  router.get('/:id/inventory', (req, res) => {
    const business = store.businesses.find((b) => b.id === req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    if (!business.linkedShopId) return res.status(404).json({ error: 'No linked shop inventory found' });
    const shop = store.shops.find((s) => s.id === business.linkedShopId);
    const inventory = store.inventory.filter((item) => item.shopId === business.linkedShopId).map((item) => {
      const variant = store.variants.find((v) => v.id === item.variantId);
      const product = variant ? store.products.find((v) => v.id === variant.productId) : undefined;
      const brand = variant ? store.brands.find((v) => v.id === variant.brandId) : undefined;
      const price = store.prices.find((v) => v.shopId === item.shopId && v.variantId === item.variantId);
      if (!variant) return null;
      return { id: item.id, variantId: variant.id, productName: product?.canonicalName ?? variant.variantName,
        brandName: brand?.name ?? '', variantName: variant.variantName, packageSize: variant.packageSize,
        unit: variant.unit, inStock: item.inStock, stockQuantity: item.stockQuantity, price: price?.price ?? null,
        verificationStatus: item.verificationStatus, updatedAt: item.updatedAt };
    }).filter((item) => item !== null);
    res.json({ shopId: business.linkedShopId, shopName: shop?.name ?? business.name, inventory });
  });

  // Shopkeeper Sales & POS Analytics
  router.get('/:id/sales', (req, res) => {
    const business = store.businesses.find((b) => b.id === req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    const shopId = business.linkedShopId ?? 'shop-sharma';
    const sales = store.getShopSales(shopId);
    res.json(sales);
  });

  // Shopkeeper Staff Attendance Roster
  router.get('/:id/staff', (req, res) => {
    const business = store.businesses.find((b) => b.id === req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    const shopId = business.linkedShopId ?? 'shop-sharma';
    const staff = store.getShopStaff(shopId);
    res.json(staff);
  });

  // Toggle or mark staff attendance
  router.post('/:id/staff/attendance', (req, res) => {
    const { staffId, status } = req.body ?? {};
    const member = store.staffMembers.find((s) => s.id === staffId);
    if (!member) return res.status(404).json({ error: 'Staff member not found' });
    if (status && ['present', 'late', 'absent'].includes(status)) {
      member.status = status;
      if (status === 'present' && !member.checkInTime) {
        const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
        member.checkInTime = timeStr;
      }
    }
    res.json({ success: true, member });
  });

  // Shopkeeper Overall Health & Operations Report
  router.get('/:id/report', (req, res) => {
    const business = store.businesses.find((b) => b.id === req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    const shopId = business.linkedShopId ?? 'shop-sharma';
    const report = store.getShopReport(shopId);
    res.json(report);
  });

  // Shopkeeper Add Product & Pricing to Store Catalog
  router.post('/:id/products', (req, res) => {
    const business = store.businesses.find((b) => b.id === req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    const shopId = business.linkedShopId ?? 'shop-sharma';
    const { brandName, productName, variantName, packageSize, unit, price, mrp, stockQuantity } = req.body ?? {};

    if (!brandName || !productName || !variantName || !packageSize || !unit || price === undefined) {
      return res.status(400).json({ error: 'brandName, productName, variantName, packageSize, unit, and price are required' });
    }

    const created = store.addShopProduct(shopId, {
      brandName: String(brandName).trim(),
      productName: String(productName).trim(),
      variantName: String(variantName).trim(),
      packageSize: Number(packageSize),
      unit: unit,
      price: Number(price),
      mrp: mrp ? Number(mrp) : undefined,
      stockQuantity: stockQuantity !== undefined ? Number(stockQuantity) : 20,
    });

    res.status(201).json({ success: true, item: created });
  });

  // Wholesale catalog & MOQ management (Supplier role)
  router.get('/wholesale/catalog', (req, res) => {
    const q = String(req.query.q ?? '').toLowerCase().trim();
    const items = q
      ? store.wholesaleCatalog.filter((w) => w.variantLabel.toLowerCase().includes(q) || w.supplierName.toLowerCase().includes(q))
      : store.wholesaleCatalog;
    res.json({ items });
  });

  router.post('/wholesale/catalog', (req, res) => {
    const { supplierBusinessId, variantId, bulkPrice, moq, warehouseStock } = req.body ?? {};
    const biz = store.businesses.find((b) => b.id === supplierBusinessId);
    if (!biz || !biz.roles.includes('supplier')) {
      return res.status(403).json({ error: 'Business does not have active supplier role' });
    }
    const variant = store.variants.find((v) => v.id === variantId);
    if (!variant) return res.status(404).json({ error: 'Variant not found' });

    const item = {
      id: `wh-${Date.now()}`,
      supplierBusinessId,
      supplierName: biz.name,
      variantId,
      variantLabel: `${variant.variantName} (${variant.packageSize}${variant.unit})`,
      bulkPrice: Number(bulkPrice),
      moq: Number(moq) || 5,
      warehouseStock: Number(warehouseStock) || 50,
      updatedAt: new Date().toISOString(),
    };
    store.wholesaleCatalog.unshift(item);
    res.status(201).json({ item });
  });

  return router;
}

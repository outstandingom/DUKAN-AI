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

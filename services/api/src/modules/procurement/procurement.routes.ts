import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { SupabaseRepository } from '../../db/supabase-repo.ts';

export function createProcurementRouter(store: CommerceStore, repo = new SupabaseRepository()): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({ requests: store.procurementRequests });
  });

  // Retailer creates B2B purchase request from supplier wholesale catalog (enforcing MOQ)
  router.post('/', (req, res) => {
    const { buyerBusinessId, wholesaleItemId, quantity } = req.body ?? {};
    const buyer = store.businesses.find((b) => b.id === buyerBusinessId);
    const whItem = store.wholesaleCatalog.find((w) => w.id === wholesaleItemId);
    if (!buyer || !whItem) return res.status(404).json({ error: 'Buyer business or wholesale item not found' });

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty < whItem.moq) {
      return res.status(400).json({ error: `Minimum order quantity (MOQ) is ${whItem.moq}` });
    }
    if (qty > whItem.warehouseStock) {
      return res.status(400).json({ error: `Insufficient warehouse stock (${whItem.warehouseStock} available)` });
    }

    const request = {
      id: `b2b-${Date.now()}`,
      requestCode: `B2B-${Math.floor(100 + Math.random() * 900)}`,
      buyerBusinessId: buyer.id,
      buyerName: buyer.name,
      supplierBusinessId: whItem.supplierBusinessId,
      supplierName: whItem.supplierName,
      variantId: whItem.variantId,
      variantLabel: whItem.variantLabel,
      quantity: qty,
      unitBulkPrice: whItem.bulkPrice,
      totalAmount: qty * whItem.bulkPrice,
      status: 'requested' as const,
      createdAt: new Date().toISOString(),
    };
    store.procurementRequests.unshift(request);
    void repo.persistProcurement(request);
    res.status(201).json({ request });
  });

  // Supplier accepts, rejects, or dispatches B2B procurement request
  router.post('/:id/status', (req, res) => {
    const reqObj = store.procurementRequests.find((r) => r.id === req.params.id);
    if (!reqObj) return res.status(404).json({ error: 'Procurement request not found' });

    const status = req.body?.status;
    if (!['accepted', 'rejected', 'dispatched', 'received'].includes(status)) {
      return res.status(400).json({ error: 'Invalid procurement status' });
    }
    reqObj.status = status;

    if (status === 'dispatched') {
      store.deliveryAssignments.unshift({
        id: `del-${Date.now()}`,
        assignmentCode: `DEL-${Math.floor(500 + Math.random() * 499)}`,
        sourceType: 'b2b_procurement',
        sourceId: reqObj.id,
        courierPartnerId: null,
        courierName: null,
        providerMode: 'third_party_api',
        pickupAddress: `${reqObj.supplierName}, Bhopal`,
        dropoffAddress: `${reqObj.buyerName}, Bhopal`,
        payoutInr: 120,
        status: 'open',
        podOtp: String(Math.floor(1000 + Math.random() * 9000)),
        createdAt: new Date().toISOString(),
      });
    }

    res.json({ request: reqObj });
  });

  return router;
}

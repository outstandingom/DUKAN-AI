import type { CommerceStore } from '../../db/store.ts';
import type { OrderRecord } from '../../types/domain.ts';

export interface CreateOrderInput {
  customerId?: string;
  deliveryPartner?: string;
  deliveryFee?: number;
  items: Array<{ shopId: string; variantId: string; quantity: number }>;
}

export class OrderService {
  createOrder(store: CommerceStore, input: CreateOrderInput): OrderRecord[] {
    if (!input.items.length) throw new Error('Cannot create an empty order');

    const byShop = new Map<string, CreateOrderInput['items']>();
    for (const item of input.items) {
      const list = byShop.get(item.shopId) ?? [];
      list.push(item);
      byShop.set(item.shopId, list);
    }

    const created: OrderRecord[] = [];
    const now = new Date().toISOString();

    for (const [shopId, shopItems] of byShop.entries()) {
      const shop = store.shops.find((s) => s.id === shopId);
      if (!shop) throw new Error(`Shop not found: ${shopId}`);

      const orderItems: OrderRecord['items'] = [];
      let total = 0;

      for (const reqItem of shopItems) {
        const variant = store.variants.find((v) => v.id === reqItem.variantId);
        const inv = store.inventory.find((i) => i.shopId === shopId && i.variantId === reqItem.variantId);
        const prc = store.prices.find((p) => p.shopId === shopId && p.variantId === reqItem.variantId);

        if (!variant || !inv || !prc) throw new Error(`Missing structured record for variant ${reqItem.variantId} at ${shop.name}`);
        if (!inv.inStock) throw new Error(`${variant.variantName} is out of stock at ${shop.name}`);
        if (inv.verificationStatus === 'unverified' || inv.verificationStatus === 'stale') {
          throw new Error(`${variant.variantName} at ${shop.name} requires verification before ordering`);
        }

        total += prc.price * reqItem.quantity;
        orderItems.push({ variantId: variant.id, label: `${variant.variantName} (${variant.packageSize}${variant.unit})`, quantity: reqItem.quantity, unitPrice: prc.price, verificationSource: inv.verificationMethod });
      }

      const order: OrderRecord = {
        id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        orderCode: `KIQ-${Math.floor(1000 + Math.random() * 9000)}`,
        customerId: input.customerId ?? 'cust-1', shopId: shop.id, shopName: shop.name,
        items: orderItems, totalAmount: total + (input.deliveryFee ?? 0),
        deliveryPartner: input.deliveryPartner ?? 'store_fleet',
        deliveryFee: input.deliveryFee ?? 0,
        status: 'confirmed', createdAt: now,
      };
      store.orders.unshift(order);
      created.push(order);

      // Automatically dispatch to courier assignment pool if 3PL or express fleet chosen
      if (input.deliveryPartner && input.deliveryPartner !== 'pickup') {
        const partnerName = input.deliveryPartner === 'shadowfax' ? 'Shadowfax Hyperlocal'
          : input.deliveryPartner === 'porter' ? 'Porter 2-Wheeler'
          : input.deliveryPartner === 'rapido' ? 'Rapido / Dunzo Express'
          : `${shop.name} Express Fleet`;
        store.deliveryAssignments.unshift({
          id: `del-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          assignmentCode: `DEL-${Math.floor(500 + Math.random() * 499)}`,
          sourceType: 'b2c_order',
          sourceId: order.id,
          courierPartnerId: null,
          courierName: partnerName,
          providerMode: input.deliveryPartner === 'store_fleet' ? 'independent' : 'third_party_api',
          pickupAddress: `${shop.name}, ${shop.locality}, Bhopal`,
          dropoffAddress: 'Customer Delivery Address, Bhopal',
          payoutInr: input.deliveryFee || 35,
          status: 'open',
          podOtp: String(Math.floor(1000 + Math.random() * 9000)),
          createdAt: now,
        });
      }
    }

    return created;
  }
}

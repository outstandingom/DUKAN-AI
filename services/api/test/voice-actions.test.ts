import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CommerceStore } from '../src/db/store.ts';
import { RagPipelineService } from '../src/modules/retrieval/rag-pipeline.service.ts';

describe('Voice-to-action navigation', () => {
  it('opens retailer inventory from English and Hinglish commands', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    for (const phrase of ['Open my inventory', 'Show my stock', 'Meri inventory kholo', 'स्टॉक दिखाओ']) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, 'OPEN_INVENTORY_TAB', phrase);
      assert.equal(result.uiAction.targetRole, 'retailer', phrase);
    }
  });
  it('highlights low-stock inventory when requested', async () => {
    const result = await new RagPipelineService().run(new CommerceStore(), 'Show low stock items');
    assert.equal(result.uiAction.type, 'OPEN_INVENTORY_TAB');
    assert.equal(result.uiAction.filterQuery, 'low-stock');
  });
  it('asks which product to compare when the best-deal request is incomplete', async () => {
    const result = await new RagPipelineService().run(new CommerceStore(), 'Find the best deal for me');
    assert.equal(result.needsClarification, true);
    assert.match(result.answer, /which product/i);
  });

  it('previews a verified in-stock product before voice add-to-cart confirmation', async () => {
    const rag = new RagPipelineService();
    for (const phrase of ['Add 2L Fortune oil to my cart', 'Cart mein Fortune oil add karo']) {
      const result = await rag.run(new CommerceStore(), phrase);
      assert.equal(result.uiAction.type, 'PREVIEW_ADD_TO_CART', phrase);
      assert.equal(result.products.length, 1, phrase);
      assert.equal(result.products[0].inStock, true, phrase);
      assert.ok(result.products[0].price !== null, phrase);
    }
  });

  it('opens customer cart and order history from natural phrasing', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    const cases = [
      ['Open my cart', 'OPEN_CART_TAB'],
      ['Show my recent orders', 'OPEN_ORDERS_TAB'],
      ['Track last order', 'OPEN_ORDERS_TAB'],
      ['Mera cart kholo', 'OPEN_CART_TAB'],
      ['Mere orders dikhao', 'OPEN_ORDERS_TAB'],
    ] as const;
    for (const [phrase, expected] of cases) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, expected, phrase);
    }
  });

  it('opens customer home, nearby shops, and service discovery', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    const home = await rag.run(store, 'Open home');
    assert.equal(home.uiAction.type, 'OPEN_HOME_SHOP');
    const shops = await rag.run(store, 'Show nearby shops');
    assert.equal(shops.uiAction.type, 'OPEN_NEARBY_SHOPS');
    const services = await rag.run(store, 'Find an electrician');
    assert.equal(services.uiAction.type, 'OPEN_SERVICES_TAB');
  });

  it('opens retailer, supplier, and courier workspaces', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    const cases = [
      ['Open my shop dashboard', 'OPEN_RETAILER_TAB'],
      ['Show pending orders', 'OPEN_RETAILER_TAB'],
      ['Show my dashboard', 'OPEN_RETAILER_TAB'],
      ['Open supplier workspace', 'OPEN_SUPPLIER_TAB'],
      ['Show courier jobs', 'OPEN_COURIER_TAB'],
    ] as const;
    for (const [phrase, expected] of cases) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, expected, phrase);
    }
  });
});

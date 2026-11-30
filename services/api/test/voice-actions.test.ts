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

  it('answers sales analytics questions and opens retailer sales dashboard', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    for (const phrase of ['What are my current sales today?', 'Aaj ki bikri dikhao', 'Today sales report']) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, 'OPEN_RETAILER_SALES', phrase);
      assert.equal(result.uiAction.targetRole, 'retailer');
      assert.match(result.answer, /₹18,450|₹21,340|sales/i, phrase);
    }
  });

  it('answers staff attendance questions and opens staff roster', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    for (const phrase of ['What is staff attendance today?', 'Staff attendance dikhao', 'Who is present in staff?']) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, 'OPEN_RETAILER_STAFF', phrase);
      assert.equal(result.uiAction.targetRole, 'retailer');
      assert.match(result.answer, /present|attendance/i, phrase);
    }
  });

  it('answers overall shop report questions and opens executive summary', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    for (const phrase of ['Show overall report of the shop', 'Dukan ki overall report', 'Shop performance report']) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, 'OPEN_RETAILER_REPORT', phrase);
      assert.equal(result.uiAction.targetRole, 'retailer');
      assert.match(result.answer, /overall|revenue|footfall/i, phrase);
    }
  });

  it('opens catalog manager and allows adding new products and pricing', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    const result = await rag.run(store, 'Add new product to catalog');
    assert.equal(result.uiAction.type, 'OPEN_RETAILER_CATALOG');

    // Test programmatically adding product & pricing
    const created = store.addShopProduct('shop-sharma', {
      brandName: 'Dawaat',
      productName: 'Basmati Rice',
      variantName: 'Daawat Rozana Super Basmati Rice',
      packageSize: 5,
      unit: 'kg',
      price: 385,
      mrp: 440,
      stockQuantity: 30,
    });
    assert.equal(created.variant.variantName, 'Daawat Rozana Super Basmati Rice');
    assert.equal(created.price, 385);
    assert.equal(created.stockQuantity, 30);

    // Verify it is immediately searchable in the hybrid catalog
    const searchRes = await rag.run(store, 'Daawat 5kg');
    assert.ok(searchRes.products.length > 0);
    assert.equal(searchRes.products[0].variantName, 'Daawat Rozana Super Basmati Rice');
    assert.equal(searchRes.products[0].price, 385);
  });

  it('directly adds product to cart when customer asks to buy from a specific shop', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    for (const phrase of [
      'Buy 5 kg sugar from Gupta Kirana',
      'Gupta Kirana se 5 kg chini khareedo',
      'Buy 1L oil from Patel Provision Store',
    ]) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, 'ADD_TO_CART_DIRECT', phrase);
      assert.equal(result.uiAction.targetRole, 'customer', phrase);
      assert.equal(result.uiAction.targetTab, 'cart', phrase);
      assert.ok(result.products.length > 0, phrase);
      assert.equal(result.products[0].inStock, true, phrase);
      assert.match(result.answer, /added/i, phrase);
    }
  });

  it('adds all products from a shop into cart at once', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    for (const phrase of [
      'Buy all products from Gupta Kirana',
      'Gupta Kirana se saare product khareedo',
      'Buy all from Sharma Supermart',
    ]) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, 'ADD_ALL_TO_CART', phrase);
      assert.equal(result.uiAction.targetRole, 'customer', phrase);
      assert.equal(result.uiAction.targetTab, 'cart', phrase);
      assert.ok(result.products.length >= 3, phrase);
      assert.match(result.answer, /added all/i, phrase);
    }
  });

  it('extracts monthly ration list and compares availability & basket prices across all nearby shops', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    for (const phrase of [
      '5kg atta, 5kg sugar, 2L fortune oil',
      'महीने का राशन',
      'Compare ration: 5kg atta, 1kg salt, 2L oil',
    ]) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, 'OPEN_MONTHLY_BASKET', phrase);
      assert.ok(result.monthlyBaskets && result.monthlyBaskets.length > 0, phrase);
      assert.ok(result.monthlyBaskets[0].availableItemsCount > 0, phrase);
      assert.ok(result.monthlyBaskets[0].totalAmount > 0, phrase);
      assert.match(result.answer, /monthly ration|availability/i, phrase);
    }
  });
});


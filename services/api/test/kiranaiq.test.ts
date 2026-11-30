import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CommerceStore } from '../src/db/store.ts';
import { SupabaseRepository } from '../src/db/supabase-repo.ts';
import { requireRole, type AuthenticatedRequest } from '../src/modules/auth/rbac.middleware.ts';
import { AuthService } from '../src/modules/auth/auth.service.ts';
import { IngestionOrchestratorService } from '../src/modules/data-ingestion/ingestion-orchestrator.service.ts';
import { ThreePlService } from '../src/modules/logistics/threepl.service.ts';
import { OrderService } from '../src/modules/orders/order.service.ts';
import { GeminiService } from '../src/modules/retrieval/gemini.service.ts';
import { QueryUnderstandingService } from '../src/modules/retrieval/query-understanding.service.ts';
import { RagPipelineService } from '../src/modules/retrieval/rag-pipeline.service.ts';
import { mapAppLangToSarvam, SarvamVoiceService } from '../src/modules/voice/sarvam.service.ts';

describe('KiranaIQ Data Intelligence & RAG Platform', () => {
  it('extracts Hinglish quantity, brand, and product from natural speech', () => {
    const qu = new QueryUnderstandingService();
    const res = qu.extract('Mujhe do litre Fortune ka tel chahiye.');
    assert.equal(res.brand, 'Fortune');
    assert.equal(res.packageSize, 2);
    assert.equal(res.unit, 'l');
    assert.equal(res.canonicalProductHint, 'Cooking Oil');
    assert.equal(res.language, 'hinglish');
  });

  it('enforces brand & variant locks in hybrid search (never overridden by semantic similarity)', async () => {
    const store = new CommerceStore();
    const rag = new RagPipelineService();
    const res = await rag.run(store, 'Mujhe do litre Fortune ka tel chahiye');
    assert.ok(res.products.length >= 1);
    for (const p of res.products) {
      assert.equal(p.brandName, 'Fortune');
      assert.equal(p.packageSize, 2);
      assert.equal(p.unit, 'l');
    }
  });

  it('combines Path A (products) and Path B (shop policies) for hybrid queries', async () => {
    const store = new CommerceStore();
    const rag = new RagPipelineService();
    const res = await rag.run(store, 'Which nearby shop has a 1L pack of Fortune oil and offers delivery?');
    assert.ok(res.products.some((p) => p.variantId === 'var-fortune-1l' && p.deliveryAvailable));
    assert.ok(res.knowledge.some((k) => k.documentType === 'delivery_policy'));
  });

  it('never fabricates answers for unavailable products', async () => {
    const store = new CommerceStore();
    const rag = new RagPipelineService();
    const res = await rag.run(store, 'iPhone 16 Pro Max 256GB');
    assert.equal(res.products.length, 0);
    assert.equal(res.needsClarification, true);
    assert.equal(res.grounded, true);
  });

  it('routes uncertain CSV rows to human review without overwriting verified records', async () => {
    const store = new CommerceStore();
    const orchestrator = new IngestionOrchestratorService();
    const csv = [
      'product_name,brand,package_size,unit,price,in_stock,shop_id',
      'Fortune Sunlite Oil,Fortune,2,l,265,true,shop-gupta',
      'Fortun Tel 2Ltr,,,,255,true,shop-sharma',
    ].join('\n');

    const beforeQueueLen = store.reviewQueue.length;
    const summary = await orchestrator.ingestCsv(store, csv, 'csv://test-batch');
    assert.equal(summary.syncedCount, 1);
    assert.equal(summary.queuedForReviewCount, 1);
    assert.equal(store.reviewQueue.length, beforeQueueLen + 1);
  });

  it('rejects unverified items on order creation and succeeds on verified records', () => {
    const store = new CommerceStore();
    const orderService = new OrderService();

    assert.throws(() => {
      orderService.createOrder(store, {
        items: [{ shopId: 'shop-sharma', variantId: 'var-fortune-2l', quantity: 1 }],
      });
    }, /requires verification/);

    const orders = orderService.createOrder(store, {
      items: [{ shopId: 'shop-gupta', variantId: 'var-fortune-2l', quantity: 1 }],
    });
    assert.equal(orders.length, 1);
    assert.equal(orders[0].totalAmount, 265);
    assert.equal(orders[0].status, 'confirmed');
  });

  it('supports multi-role businesses, wholesale MOQ, local services, and hybrid courier logistics', async () => {
    const store = new CommerceStore();
    const threePl = new ThreePlService();

    const sharma = store.businesses.find((b) => b.id === 'biz-sharma')!;
    assert.ok(sharma.roles.includes('retailer'));
    assert.ok(sharma.roles.includes('supplier'));
    assert.ok(sharma.roles.includes('delivery_provider'));

    const wh = store.wholesaleCatalog.find((w) => w.supplierBusinessId === 'biz-agro' && w.variantId === 'var-fortune-2l')!;
    assert.equal(wh.bulkPrice, 238);
    assert.equal(wh.moq, 10);

    const electrician = store.serviceOfferings.find((s) => s.category === 'electrician');
    assert.ok(electrician && electrician.availableToday);

    const dispatch = await threePl.dispatch('porter', store.deliveryAssignments[0]);
    assert.equal(dispatch.provider, 'porter');
    assert.ok(dispatch.trackingUrl.includes('DEL-501'));
  });

  it('enforces server-side RBAC role checks', () => {
    const mw = requireRole('admin');
    let statusCode = 0;
    let nextCalled = false;

    const req = { authUser: { id: 'u1', fullName: 'User', role: 'customer' } } as unknown as AuthenticatedRequest;
    const res = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json() {
        return this;
      },
    } as unknown as import('express').Response;

    mw(req, res, () => {
      nextCalled = true;
    });
    assert.equal(statusCode, 403);
    assert.equal(nextCalled, false);

    req.authUser!.role = 'admin';
    mw(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  });

  it('resolves natural voice request "I want 5 kg sugar" to the best vendor with pack multiplier', async () => {
    const store = new CommerceStore();
    const rag = new RagPipelineService();
    const res = await rag.run(store, 'I want 5 kg sugar');
    assert.ok(res.products.length >= 1);
    assert.equal(res.products[0].shopName, 'Gupta Kirana');
    assert.equal(res.products[0].canonicalName, 'Refined Sugar');
    assert.equal(res.products[0].requestedQuantity, 5);
    assert.equal(res.products[0].estimatedTotal, 230);
    assert.ok(res.answer.includes('Gupta Kirana'));
  });

  it('maps app languages to Sarvam codes and falls back cleanly when API keys are unset', async () => {
    const sarvam = new SarvamVoiceService();
    const gemini = new GeminiService();
    const repo = new SupabaseRepository();
    assert.equal(mapAppLangToSarvam('hi'), 'hi-IN');
    assert.equal(mapAppLangToSarvam('mr'), 'mr-IN');
    const msg = sarvam.personalizeAnswer('Best vendor: Gupta Kirana', 'Aarav Sharma', 'en');
    assert.equal(msg, 'Aarav, Best vendor: Gupta Kirana');
    const tts = await sarvam.textToSpeech({ text: msg, languageCode: 'hi-IN' });
    assert.equal(tts.languageCode, 'hi-IN');
    if (!gemini.isConfigured()) {
      assert.equal(await gemini.synthesizeGroundedAnswer('q', 'c', 'fb'), 'fb');
    }
    assert.equal(typeof repo.isEnabled(), 'boolean');
  });

  it('lists nearby shops sorted by distance when user asks for shops near me', async () => {
    const store = new CommerceStore();
    const rag = new RagPipelineService();
    const res = await rag.run(store, 'Show nearby shops near me');
    assert.equal(res.structuredQuery.intent, 'shop_list');
    assert.ok(res.nearbyShops.length >= 3);
    assert.equal(res.nearbyShops[0].name, 'Gupta Kirana');
    assert.ok(res.nearbyShops[0].distanceKm <= res.nearbyShops[1].distanceKm);
  });

  it('computes dynamic Haversine distances from user GPS coordinates to store coordinates', async () => {
    const store = new CommerceStore();
    const rag = new RagPipelineService();
    // Coordinates right next to Patel Provision Store (23.1924, 77.4192)
    const res = await rag.run(store, 'Show nearby shops near me', undefined, { lat: 23.1925, lng: 77.4193 });
    assert.equal(res.nearbyShops[0].name, 'Patel Provision Store');
    assert.equal(res.nearbyShops[0].distanceKm, 0);
  });

  it('returns backend-driven uiAction triggers for services, orders, products, and policy answers', async () => {
    const store = new CommerceStore();
    const rag = new RagPipelineService();

    const srv = await rag.run(store, 'electrician near me');
    assert.equal(srv.uiAction.type, 'OPEN_SERVICES_TAB');
    assert.equal(srv.uiAction.targetRole, 'services');

    const ord = await rag.run(store, 'track my orders');
    assert.equal(ord.uiAction.type, 'OPEN_ORDERS_TAB');
    assert.equal(ord.uiAction.targetTab, 'orders');

    const prod = await rag.run(store, 'I want 5 kg sugar');
    assert.equal(prod.uiAction.type, 'OPEN_PRODUCT_RESULTS');
    assert.equal(prod.uiAction.scrollToFeed, true);

    const pol = await rag.run(store, 'Return policy for Gupta Kirana');
    assert.equal(pol.uiAction.type, 'ANSWER_ONLY');

    const prof = await rag.run(store, 'open my profile');
    assert.equal(prof.uiAction.type, 'OPEN_PROFILE_SHEET');

    const srvSec = await rag.run(store, 'open service section');
    assert.equal(srvSec.uiAction.type, 'OPEN_SERVICES_TAB');
    assert.equal(srvSec.uiAction.filterQuery, '');
  });

  it('supports 1-click passwordless demo logins for all platform roles without credentials', async () => {
    const store = new CommerceStore();
    const auth = new AuthService(store);

    // Retailer demo login
    const retailerRes = await auth.demoLogin('retailer');
    assert.equal(retailerRes.user.role, 'retailer');
    assert.equal(retailerRes.user.shopName, 'Sharma Supermart');
    assert.ok(retailerRes.session.accessToken.startsWith('demo_token_'));

    // Check store registered the retailer shop for nearby searches
    const registeredShop = store.shops.find((s) => s.name === 'Sharma Supermart');
    assert.ok(registeredShop);
    assert.equal(registeredShop.locality, 'MP Nagar Zone 2');

    // Courier demo login
    const courierRes = await auth.demoLogin('courier');
    assert.equal(courierRes.user.role, 'courier');
    assert.equal(courierRes.user.vehicleType, 'bike');

    // Services demo login
    const servicesRes = await auth.demoLogin('services');
    assert.equal(servicesRes.user.role, 'services');
    assert.equal(servicesRes.user.serviceCategory, 'electrician');

    // Customer demo login
    const customerRes = await auth.demoLogin('customer');
    assert.equal(customerRes.user.role, 'customer');

    // Token inspection via getUserFromToken
    const userFromToken = await auth.getUserFromToken(retailerRes.session.accessToken);
    assert.equal(userFromToken.role, 'retailer');
    assert.equal(userFromToken.shopName, 'Sharma Supermart');

    // Demo email login without password
    const emailRes = await auth.login('retailer@dukan.ai');
    assert.equal(emailRes.user.role, 'retailer');
  });
});

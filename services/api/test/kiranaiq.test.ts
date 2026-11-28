import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CommerceStore } from '../src/db/store.ts';
import { SupabaseRepository } from '../src/db/supabase-repo.ts';
import { CallTranscriptExtractionService } from '../src/modules/calling/call-transcript-extraction.service.ts';
import { IngestionOrchestratorService } from '../src/modules/data-ingestion/ingestion-orchestrator.service.ts';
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

  it('extracts structured availability/price from shopkeeper call and enables verified ordering', () => {
    const store = new CommerceStore();
    const orderService = new OrderService();
    const extractor = new CallTranscriptExtractionService();

    // Unverified Sharma Supermart Fortune 2L must be rejected before call verification
    assert.throws(() => {
      orderService.createOrder(store, {
        items: [{ shopId: 'shop-sharma', variantId: 'var-fortune-2l', quantity: 1 }],
      });
    }, /requires verification/);

    // Call verification updates structured inventory & price
    const callRes = extractor.extractAndPersist(store, {
      shopId: 'shop-sharma',
      productId: 'prod-oil',
      variantId: 'var-fortune-2l',
      transcript: 'Haan ji Fortune Sunlite 2L oil available hai, 4 bottles bache hain, 262 rupaye.',
      transcriptReference: 'exotel://test-call-1',
    });
    assert.equal(callRes.extractedInStock, true);
    assert.equal(callRes.extractedPrice, 262);

    // Now order succeeds with call-verified structured record
    const orders = orderService.createOrder(store, {
      items: [{ shopId: 'shop-sharma', variantId: 'var-fortune-2l', quantity: 1 }],
    });
    assert.equal(orders.length, 1);
    assert.equal(orders[0].totalAmount, 262);
    assert.equal(orders[0].status, 'confirmed');
  });

  it('supports multi-role businesses, wholesale MOQ, local services, and hybrid courier logistics', () => {
    const store = new CommerceStore();

    // One business identity with multiple simultaneous roles
    const sharma = store.businesses.find((b) => b.id === 'biz-sharma')!;
    assert.ok(sharma.roles.includes('retailer'));
    assert.ok(sharma.roles.includes('supplier'));
    assert.ok(sharma.roles.includes('delivery_provider'));

    // Separate wholesale catalog & MOQ vs retail prices
    const wh = store.wholesaleCatalog.find((w) => w.supplierBusinessId === 'biz-agro' && w.variantId === 'var-fortune-2l')!;
    assert.equal(wh.bulkPrice, 238);
    assert.equal(wh.moq, 10);

    // Local services (separate availability from product inventory)
    const electrician = store.serviceOfferings.find((s) => s.category === 'electrician');
    assert.ok(electrician && electrician.availableToday);

    // Hybrid courier pool: both independent & third-party API (Porter / Shadowfax)
    assert.ok(store.courierPartners.some((c) => c.partnerType === 'independent'));
    assert.ok(store.courierPartners.some((c) => c.partnerType === 'third_party_api' && c.providerName === 'porter'));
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

  it('maps app languages to Sarvam codes and personalizes voice replies', async () => {
    const sarvam = new SarvamVoiceService();
    assert.equal(mapAppLangToSarvam('hi'), 'hi-IN');
    assert.equal(mapAppLangToSarvam('mr'), 'mr-IN');
    assert.equal(mapAppLangToSarvam('ta'), 'ta-IN');
    const msg = sarvam.personalizeAnswer('Best vendor: Gupta Kirana', 'Aarav Sharma', 'en');
    assert.equal(msg, 'Aarav, Best vendor: Gupta Kirana');
    const tts = await sarvam.textToSpeech({ text: msg, languageCode: 'hi-IN' });
    assert.equal(tts.languageCode, 'hi-IN');
  });

  it('gracefully falls back when GEMINI_API_KEY and SUPABASE_SERVICE_ROLE_KEY are unset', async () => {
    const gemini = new GeminiService();
    const repo = new SupabaseRepository();
    if (!gemini.isConfigured()) {
      const answer = await gemini.synthesizeGroundedAnswer('test', 'ctx', 'fallback answer');
      assert.equal(answer, 'fallback answer');
    }
    assert.equal(typeof repo.isEnabled(), 'boolean');
  });
});

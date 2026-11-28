import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { checkSupabaseConnection } from '../../db/supabase.ts';

export function createHealthRouter(store: CommerceStore): Router {
  const router = Router();

  router.get('/ping', (_req, res) => {
    res.json({
      status: 'pong',
      service: 'dukan-ai-backend',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/health', async (_req, res) => {
    const supabase = await checkSupabaseConnection();
    res.json({
      status: 'ok',
      embeddingModel: 'BAAI/bge-m3',
      embeddingDimension: 1024,
      shops: store.shops.length,
      products: store.products.length,
      variants: store.variants.length,
      knowledgeDocs: store.knowledgeDocuments.length,
      services: store.serviceOfferings.length,
      businesses: store.businesses.length,
      couriers: store.courierPartners.length,
      supabase,
    });
  });

  router.post('/seed-demo', async (_req, res) => {
    const supabase = await checkSupabaseConnection();
    res.json({
      seeded: true,
      counts: {
        shops: store.shops.length,
        products: store.products.length,
        variants: store.variants.length,
        aliases: store.aliases.length,
        knowledgeDocs: store.knowledgeDocuments.length,
        businesses: store.businesses.length,
        wholesaleItems: store.wholesaleCatalog.length,
        services: store.serviceOfferings.length,
        couriers: store.courierPartners.length,
      },
      supabase,
    });
  });

  return router;
}

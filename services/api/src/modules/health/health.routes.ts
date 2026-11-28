import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { checkSupabaseConnection } from '../../db/supabase.ts';

export function createHealthRouter(store: CommerceStore): Router {
  const router = Router();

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
      supabase,
    });
  });

  return router;
}

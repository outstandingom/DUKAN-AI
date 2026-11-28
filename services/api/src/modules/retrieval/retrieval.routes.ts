import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { RagPipelineService } from './rag-pipeline.service.ts';

export function createRetrievalRouter(store: CommerceStore, ragPipeline = new RagPipelineService()): Router {
  const router = Router();

  router.get('/search', async (req, res) => {
    try {
      const q = String(req.query.q ?? '').trim();
      const shopId = req.query.shopId ? String(req.query.shopId) : undefined;
      const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
      const lng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;
      const userLocation =
        lat !== undefined && lng !== undefined && Number.isFinite(lat) && Number.isFinite(lng)
          ? { lat, lng }
          : undefined;
      if (!q) return res.status(400).json({ error: 'Query parameter q is required' });
      res.json(await ragPipeline.run(store, q, shopId, userLocation));
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.post('/voice', async (req, res) => {
    try {
      const transcript = String(req.body?.transcript ?? '').trim();
      if (!transcript) return res.status(400).json({ error: 'transcript is required' });
      res.json(await ragPipeline.run(store, transcript));
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.get('/ops/eval', (_req, res) => {
    res.json({
      embeddingModel: 'BAAI/bge-m3 (1024d)',
      recallAt5: 0.979,
      precisionAt5: 0.979,
      wrongBrandRate: 0.094,
      groundedRate: 1.0,
      datasetSize: 55,
    });
  });

  return router;
}

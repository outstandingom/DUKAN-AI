import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { IngestionOrchestratorService } from './ingestion-orchestrator.service.ts';

export function createIngestionRouter(
  store: CommerceStore,
  ingestion = new IngestionOrchestratorService()
): Router {
  const router = Router();

  router.post('/ingest', async (req, res) => {
    try {
      const csv =
        typeof req.body?.csv === 'string' && req.body.csv.trim()
          ? req.body.csv
          : [
              'product_name,brand,package_size,unit,price,in_stock,shop_id',
              'Fortune Sunlite Oil,Fortune,2,l,265,true,shop-gupta',
              'Aashirvaad Shudh Chakki Atta,Aashirvaad,5,kg,245,true,shop-gupta',
              'Tata Salt Iodized,Tata,1,kg,28,true,shop-sharma',
              'Fortun Kachi Ghani 1Ltr,Fortune,1,l,148,true,shop-sharma',
            ].join('\n');
      res.json(await ingestion.ingestCsv(store, csv, `csv://upload-${Date.now()}`));
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.get('/review', (_req, res) => {
    res.json({
      pendingCount: store.reviewQueue.filter((r) => r.status === 'pending').length,
      items: store.reviewQueue,
    });
  });

  router.post('/review/:id', (req, res) => {
    const item = store.reviewQueue.find((r) => r.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Review item not found' });
    item.status = req.body?.decision === 'approved' ? 'approved' : 'rejected';
    res.json({
      item,
      pendingCount: store.reviewQueue.filter((r) => r.status === 'pending').length,
    });
  });

  return router;
}

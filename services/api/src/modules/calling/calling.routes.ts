import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { CallTranscriptExtractionService } from './call-transcript-extraction.service.ts';

export function createCallingRouter(
  store: CommerceStore,
  callExtractor = new CallTranscriptExtractionService()
): Router {
  const router = Router();

  router.post('/verify', (req, res) => {
    try {
      const { shopId, productId, variantId, transcript } = req.body ?? {};
      if (!shopId || !variantId) {
        return res.status(400).json({ error: 'shopId and variantId are required' });
      }
      const variant = store.variants.find((v) => v.id === variantId);
      const verification = callExtractor.extractAndPersist(store, {
        shopId,
        productId: productId || variant?.productId || 'prod-oil',
        variantId,
        transcript:
          transcript ||
          'Haan ji, Fortune Sunlite 2 litre oil available hai, 4 bottles bache hain, price 262 rupaye hai.',
        transcriptReference: `exotel://call-${Date.now()}`,
      });
      res.json({
        verification,
        updatedPrice: verification.extractedPrice ?? 262,
        updatedStock: verification.extractedQuantity ?? 4,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}

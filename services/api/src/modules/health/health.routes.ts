import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { checkSupabaseConnection } from '../../db/supabase.ts';
import { GeminiService } from '../retrieval/gemini.service.ts';
import { GroqService } from '../retrieval/groq.service.ts';
import { SarvamVoiceService } from '../voice/sarvam.service.ts';

export function createHealthRouter(store: CommerceStore): Router {
  const router = Router();
  const groq = new GroqService();
  const gemini = new GeminiService();
  const sarvam = new SarvamVoiceService();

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
      integrations: {
        sarvamConfigured: sarvam.isConfigured(),
        groqConfigured: groq.isConfigured(),
        geminiConfigured: gemini.isConfigured(),
        embeddingServerConfigured: Boolean(process.env.EMBEDDING_API_URL?.trim()),
        threePlConfigured: Boolean(
          process.env.PORTER_API_KEY?.trim() ||
            process.env.SHADOWFAX_API_KEY?.trim() ||
            process.env.DUNZO_API_KEY?.trim()
        ),
      },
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

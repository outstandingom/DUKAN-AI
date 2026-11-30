import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CommerceStore } from './db/store.ts';
import { createAdminRouter } from './modules/admin/admin.routes.ts';
import { createAuthRouter } from './modules/auth/auth.routes.ts';
import { createBusinessesRouter } from './modules/businesses/businesses.routes.ts';
import { createIngestionRouter } from './modules/data-ingestion/ingestion.routes.ts';
import { createHealthRouter } from './modules/health/health.routes.ts';
import { createLogisticsRouter } from './modules/logistics/logistics.routes.ts';
import { createOrdersRouter } from './modules/orders/orders.routes.ts';
import { createProcurementRouter } from './modules/procurement/procurement.routes.ts';
import { createRetrievalRouter } from './modules/retrieval/retrieval.routes.ts';
import { createServicesRouter } from './modules/services/services.routes.ts';
import { createVoiceRouter } from './modules/voice/voice.routes.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');
const envPath = path.join(repoRoot, '.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const webRoot = path.resolve(repoRoot, 'public');

export function createApp() {
  const app = express();
  const store = new CommerceStore();

  // CORS for Vercel frontend -> Render backend cross-origin calls
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const configuredOrigin = process.env.CORS_ORIGIN?.trim().replace(/\/+$/, '');

    let allowed = '*';
    if (origin) {
      // Strip trailing slash if present on incoming origin
      const cleanOrigin = origin.replace(/\/+$/, '');
      if (!configuredOrigin || configuredOrigin === '*' || cleanOrigin === configuredOrigin || cleanOrigin.endsWith('.vercel.app') || cleanOrigin.includes('localhost')) {
        allowed = cleanOrigin;
      } else {
        allowed = configuredOrigin;
      }
    } else if (configuredOrigin) {
      allowed = configuredOrigin;
    }

    res.setHeader('Access-Control-Allow-Origin', allowed);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  app.use(express.json({ limit: '5mb' }));
  const apiOnly = process.env.API_ONLY === 'true' || process.env.RENDER === 'true';
  if (!apiOnly) {
    app.use(express.static(webRoot));
  } else {
    app.get('/', (_req, res) => {
      res.json({
        service: 'DUKAN-AI City Commerce Backend API',
        status: 'ok',
        endpoints: {
          ping: '/ping',
          health: '/api/health',
          search: '/api/search?q=2L+Fortune+oil',
          sarvamVoice: '/api/voice/sarvam',
          seedDemo: '/api/seed-demo',
        },
      });
    });
  }

  // Root /ping for Render health check & UptimeRobot keep-alive
  app.get('/ping', (_req, res) => {
    res.json({
      status: 'pong',
      service: 'dukan-ai-backend',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // 12-Module Multi-Sided City Commerce API
  app.use('/api', createHealthRouter(store));
  app.use('/api/auth', createAuthRouter(store));
  app.use('/api', createRetrievalRouter(store));
  app.use('/api/voice', createVoiceRouter(store));
  app.use('/api/orders', createOrdersRouter(store));
  app.use('/api/ops', createIngestionRouter(store));
  app.use('/api/businesses', createBusinessesRouter(store));
  app.use('/api/procurement', createProcurementRouter(store));
  app.use('/api/logistics', createLogisticsRouter(store));
  app.use('/api/services', createServicesRouter(store));
  app.use('/api/admin', createAdminRouter(store));

  return { app, store };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4100);
  const { app } = createApp();
  app.listen(port, () => console.log(`KiranaIQ / DUKAN-AI City Commerce Platform listening on http://localhost:${port}`));
}

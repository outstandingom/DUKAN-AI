import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CommerceStore } from './db/store.ts';
import { createAdminRouter } from './modules/admin/admin.routes.ts';
import { createAuthRouter } from './modules/auth/auth.routes.ts';
import { createBusinessesRouter } from './modules/businesses/businesses.routes.ts';
import { createCallingRouter } from './modules/calling/calling.routes.ts';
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

  app.use(express.json({ limit: '2mb' }));
  app.use(express.static(webRoot));

  // 12-Module Multi-Sided City Commerce API
  app.use('/api', createHealthRouter(store));
  app.use('/api/auth', createAuthRouter());
  app.use('/api', createRetrievalRouter(store));
  app.use('/api/voice', createVoiceRouter(store));
  app.use('/api/call', createCallingRouter(store));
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

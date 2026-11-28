import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CommerceStore } from './db/store.ts';
import { createAuthRouter } from './modules/auth/auth.routes.ts';
import { createCallingRouter } from './modules/calling/calling.routes.ts';
import { createIngestionRouter } from './modules/data-ingestion/ingestion.routes.ts';
import { createHealthRouter } from './modules/health/health.routes.ts';
import { createOrdersRouter } from './modules/orders/orders.routes.ts';
import { createRetrievalRouter } from './modules/retrieval/retrieval.routes.ts';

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

  // Feature-modular API routers
  app.use('/api', createHealthRouter(store));
  app.use('/api/auth', createAuthRouter());
  app.use('/api', createRetrievalRouter(store));
  app.use('/api/call', createCallingRouter(store));
  app.use('/api/orders', createOrdersRouter(store));
  app.use('/api/ops', createIngestionRouter(store));

  return { app, store };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4100);
  const { app } = createApp();
  app.listen(port, () => console.log(`KiranaIQ API & Web UI listening on http://localhost:${port}`));
}

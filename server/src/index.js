import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { createApp } from './app.js';
import { createMemoryStore } from './store/memoryStore.js';
import { createMongoStore } from './store/mongoStore.js';

const PORT = Number(process.env.PORT) || 5050;
const {
  MONGODB_URI,
  MONGODB_USER,
  MONGODB_PASSWORD,
  CORS_ORIGINS = '',
  TRUST_PROXY,
  JWT_SECRET,
  NODE_ENV,
} = process.env;

let store;
if (MONGODB_URI) {
  store = await createMongoStore(MONGODB_URI, { username: MONGODB_USER, password: MONGODB_PASSWORD });
  console.log('✓ Connected to MongoDB');
} else {
  store = createMemoryStore();
  console.warn('⚠ MONGODB_URI is not set — using an in-memory store. Accounts and data are lost on restart.');
}

let jwtSecret = JWT_SECRET;
if (!jwtSecret) {
  jwtSecret = randomBytes(32).toString('hex');
  console.warn('⚠ JWT_SECRET is not set — using a random one for this process. Sessions will not survive a restart.');
}

const app = createApp({
  store,
  jwtSecret,
  corsOrigins: CORS_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  trustProxy: TRUST_PROXY ? Number(TRUST_PROXY) || TRUST_PROXY : false,
  secureCookies: NODE_ENV === 'production',
});

const server = app.listen(PORT, () => {
  console.log(`✓ PlacementPal API listening on http://localhost:${PORT}`);
});

async function shutdown(signal) {
  console.log(`${signal} received, shutting down…`);
  server.close();
  await store.close();
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

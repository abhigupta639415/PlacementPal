import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import { authRouter } from './routes/auth.js';
import { applicationsRouter } from './routes/applications.js';
import { practiceRouter } from './routes/practice.js';
import { requireAuth } from './auth.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CLIENT_DIST = path.resolve(here, '../../client/dist');

/**
 * @param {object} options
 * @param {object} options.store           memory or MongoDB store
 * @param {string} options.jwtSecret       secret used to sign session cookies
 * @param {string[]} [options.corsOrigins] allowed browser origins; empty = same-origin only
 * @param {string|false} [options.clientDist] folder with the built React app to serve
 * @param {number|boolean} [options.trustProxy]
 * @param {boolean} [options.rateLimits]
 * @param {boolean} [options.secureCookies] mark the session cookie Secure (set true in production/HTTPS)
 */
export function createApp({
  store,
  jwtSecret,
  corsOrigins = [],
  clientDist = DEFAULT_CLIENT_DIST,
  trustProxy = false,
  rateLimits = true,
  secureCookies = false,
} = {}) {
  if (!jwtSecret) throw new Error('createApp requires a jwtSecret');
  const app = express();

  app.disable('x-powered-by');
  if (trustProxy) app.set('trust proxy', trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          upgradeInsecureRequests: null,
          'img-src': ["'self'", 'data:', 'blob:'],
        },
      },
    }),
  );
  app.use(compression());
  if (corsOrigins.length) app.use('/api', cors({ origin: corsOrigins, credentials: true, maxAge: 600 }));
  app.use('/api', express.json({ limit: '1mb' }));
  app.use('/api', cookieParser());

  if (rateLimits) {
    const limiter = (limit) =>
      rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: 'draft-7', legacyHeaders: false });
    app.use('/api', limiter(900));
    // Login/signup guessing must stay slow.
    app.use('/api/auth/login', limiter(20));
    app.use('/api/auth/signup', limiter(20));
  }

  app.get('/api/health', async (_req, res) => {
    let db = 'ok';
    try {
      await store.ping();
    } catch {
      db = 'down';
    }
    res.status(db === 'ok' ? 200 : 503).json({ ok: db === 'ok', db, time: Date.now() });
  });

  app.use('/api/auth', authRouter({ store, jwtSecret, secureCookies }));
  app.use('/api/applications', requireAuth(jwtSecret), applicationsRouter({ store }));
  app.use('/api/practice', requireAuth(jwtSecret), practiceRouter({ store }));

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // Serve the built SPA from the same origin, so one deploy runs the whole app.
  if (clientDist && existsSync(path.join(clientDist, 'index.html'))) {
    const noCache = new Set(['/index.html']);
    app.use(
      express.static(clientDist, {
        index: false,
        setHeaders(res, filePath) {
          const rel = '/' + path.relative(clientDist, filePath).split(path.sep).join('/');
          if (noCache.has(rel)) res.setHeader('Cache-Control', 'no-cache');
          else if (rel.startsWith('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
      }),
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof ZodError) {
      const issue = err.issues[0];
      return res.status(400).json({ error: `${issue.path.join('.') || 'body'}: ${issue.message}` });
    }
    if (err.status) return res.status(err.status).json({ error: err.message });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });

  return app;
}

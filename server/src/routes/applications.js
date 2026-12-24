import { Router } from 'express';
import { applicationCreateSchema, applicationUpdateSchema } from '../validation.js';

export function applicationsRouter({ store }) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      res.json({ applications: await store.applications.list(req.userId) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const data = applicationCreateSchema.parse(req.body);
      if (!data.stageHistory.length) data.stageHistory = [{ stage: data.stage, at: new Date().toISOString() }];
      const app = await store.applications.create(req.userId, data);
      res.status(201).json({ application: app });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const app = await store.applications.get(req.userId, req.params.id);
      if (!app) return res.status(404).json({ error: 'Application not found' });
      res.json({ application: app });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const patch = applicationUpdateSchema.parse(req.body);
      const existing = await store.applications.get(req.userId, req.params.id);
      if (!existing) return res.status(404).json({ error: 'Application not found' });
      // Changing stage appends to history so the funnel/insights have a trail to read.
      if (patch.stage && patch.stage !== existing.stage) {
        patch.stageHistory = [...(existing.stageHistory ?? []), { stage: patch.stage, at: new Date().toISOString() }];
      }
      const app = await store.applications.update(req.userId, req.params.id, patch);
      res.json({ application: app });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const ok = await store.applications.remove(req.userId, req.params.id);
      if (!ok) return res.status(404).json({ error: 'Application not found' });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

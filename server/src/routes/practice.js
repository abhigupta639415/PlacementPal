import { Router } from 'express';
import { practiceEntrySchema } from '../validation.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function practiceRouter({ store }) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      res.json({ entries: await store.practice.list(req.userId) });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:date', async (req, res, next) => {
    try {
      if (!DATE_RE.test(req.params.date)) return res.status(400).json({ error: 'Date must be YYYY-MM-DD' });
      const data = practiceEntrySchema.parse(req.body);
      const entry = await store.practice.upsert(req.userId, req.params.date, data);
      res.json({ entry });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:date', async (req, res, next) => {
    try {
      await store.practice.remove(req.userId, req.params.date);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

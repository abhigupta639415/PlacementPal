import { Router } from 'express';
import { signupSchema, loginSchema } from '../validation.js';
import {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  setSessionCookie,
  clearSessionCookie,
  COOKIE_NAME,
} from '../auth.js';

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt };
}

export function authRouter({ store, jwtSecret, secureCookies }) {
  const router = Router();

  router.post('/signup', async (req, res, next) => {
    try {
      const data = signupSchema.parse(req.body);
      const passwordHash = await hashPassword(data.password);
      const user = await store.users.create({ name: data.name, email: data.email, passwordHash });
      const token = signToken(user.id, jwtSecret);
      setSessionCookie(res, token, { secure: secureCookies });
      res.status(201).json({ user: publicUser(user) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const data = loginSchema.parse(req.body);
      const user = await store.users.findByEmail(data.email);
      const ok = user && (await verifyPassword(data.password, user.passwordHash));
      if (!ok) return res.status(401).json({ error: 'Incorrect email or password' });
      const token = signToken(user.id, jwtSecret);
      setSessionCookie(res, token, { secure: secureCookies });
      res.json({ user: publicUser(user) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', (req, res) => {
    clearSessionCookie(res, { secure: secureCookies });
    res.status(204).end();
  });

  router.get('/me', async (req, res, next) => {
    try {
      // A missing or expired cookie just means "no user" — not an error.
      const token = req.cookies?.[COOKIE_NAME];
      const userId = token && verifyToken(token, jwtSecret);
      const user = userId && (await store.users.findById(userId));
      res.json({ user: user ? publicUser(user) : null });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

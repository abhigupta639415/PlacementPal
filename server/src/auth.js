import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const COOKIE_NAME = 'pp_session';
const TOKEN_TTL = '30d';

export function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signToken(userId, secret) {
  return jwt.sign({ sub: userId }, secret, { expiresIn: TOKEN_TTL });
}

export function verifyToken(token, secret) {
  try {
    const payload = jwt.verify(token, secret);
    return payload.sub;
  } catch {
    return null;
  }
}

export function setSessionCookie(res, token, { secure }) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: 30 * 24 * 3600 * 1000,
    path: '/',
  });
}

export function clearSessionCookie(res, { secure }) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: 'lax', secure, path: '/' });
}

/** Express middleware: attaches req.userId or responds 401. */
export function requireAuth(secret) {
  return (req, res, next) => {
    const token = req.cookies?.[COOKIE_NAME];
    const userId = token && verifyToken(token, secret);
    if (!userId) return res.status(401).json({ error: 'Not signed in' });
    req.userId = userId;
    next();
  };
}

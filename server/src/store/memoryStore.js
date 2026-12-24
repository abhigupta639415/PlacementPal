import { randomUUID } from 'node:crypto';

/** In-memory store with the same shape as mongoStore.js. Used when no MONGODB_URI is set. */
export function createMemoryStore() {
  const users = new Map(); // id -> user
  const usersByEmail = new Map(); // email -> id
  const applications = new Map(); // id -> application
  const practice = new Map(); // `${userId}:${date}` -> entry

  return {
    users: {
      async create({ name, email, passwordHash }) {
        if (usersByEmail.has(email)) {
          const err = new Error('Email already in use');
          err.status = 409;
          throw err;
        }
        const user = { id: randomUUID(), name, email, passwordHash, createdAt: new Date().toISOString() };
        users.set(user.id, user);
        usersByEmail.set(email, user.id);
        return user;
      },
      async findByEmail(email) {
        const id = usersByEmail.get(email);
        return id ? users.get(id) ?? null : null;
      },
      async findById(id) {
        return users.get(id) ?? null;
      },
    },

    applications: {
      async list(userId) {
        return [...applications.values()]
          .filter((a) => a.userId === userId)
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      },
      async create(userId, data) {
        const now = new Date().toISOString();
        const app = { id: randomUUID(), userId, ...data, createdAt: now, updatedAt: now };
        applications.set(app.id, app);
        return app;
      },
      async get(userId, id) {
        const app = applications.get(id);
        return app && app.userId === userId ? app : null;
      },
      async update(userId, id, patch) {
        const app = applications.get(id);
        if (!app || app.userId !== userId) return null;
        const updated = { ...app, ...patch, id: app.id, userId: app.userId, updatedAt: new Date().toISOString() };
        applications.set(id, updated);
        return updated;
      },
      async remove(userId, id) {
        const app = applications.get(id);
        if (!app || app.userId !== userId) return false;
        applications.delete(id);
        return true;
      },
    },

    practice: {
      async list(userId) {
        return [...practice.values()].filter((p) => p.userId === userId).sort((a, b) => (a.date < b.date ? -1 : 1));
      },
      async upsert(userId, date, data) {
        const key = `${userId}:${date}`;
        const entry = { userId, date, ...data, updatedAt: new Date().toISOString() };
        practice.set(key, entry);
        return entry;
      },
      async remove(userId, date) {
        return practice.delete(`${userId}:${date}`);
      },
    },

    async ping() {
      return true;
    },
    async close() {},
  };
}

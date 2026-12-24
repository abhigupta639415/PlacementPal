import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const { Schema } = mongoose;

const UserSchema = new Schema({
  _id: { type: String, default: () => randomUUID() },
  name: String,
  email: { type: String, unique: true, index: true },
  passwordHash: String,
  createdAt: { type: String, default: () => new Date().toISOString() },
});

const EventSchema = new Schema(
  { id: String, type: String, at: String, done: Boolean, notes: String },
  { _id: false },
);
const StageHistorySchema = new Schema({ stage: String, at: String }, { _id: false });
const OfferSchema = new Schema(
  {
    ctc: Number,
    variable: Number,
    joiningBonus: Number,
    basicPct: Number,
    pfMode: String,
    gratuityInCtc: Boolean,
    professionalTax: Number,
  },
  { _id: false },
);

const ApplicationSchema = new Schema({
  _id: { type: String, default: () => randomUUID() },
  userId: { type: String, index: true },
  company: String,
  role: String,
  source: String,
  stage: String,
  ctcText: String,
  notes: String,
  offer: { type: OfferSchema, default: null },
  events: { type: [EventSchema], default: [] },
  stageHistory: { type: [StageHistorySchema], default: [] },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() },
});

const PracticeSchema = new Schema({
  _id: String, // `${userId}:${date}`
  userId: { type: String, index: true },
  date: String,
  count: Number,
  topics: { type: [String], default: [] },
  notes: String,
  updatedAt: { type: String, default: () => new Date().toISOString() },
});

function toPlain(doc) {
  if (!doc) return null;
  const o = doc.toObject ? doc.toObject() : doc;
  const { _id, __v, ...rest } = o;
  return { id: _id, ...rest };
}

export async function createMongoStore(uri, { username, password } = {}) {
  const conn = mongoose.createConnection(uri, {
    ...(username && password ? { auth: { username, password } } : {}),
  });
  await conn.asPromise();

  const User = conn.model('User', UserSchema);
  const Application = conn.model('Application', ApplicationSchema);
  const Practice = conn.model('Practice', PracticeSchema);

  return {
    users: {
      async create({ name, email, passwordHash }) {
        try {
          const doc = await User.create({ name, email, passwordHash });
          return toPlain(doc);
        } catch (e) {
          if (e?.code === 11000) {
            const err = new Error('Email already in use');
            err.status = 409;
            throw err;
          }
          throw e;
        }
      },
      async findByEmail(email) {
        return toPlain(await User.findOne({ email }));
      },
      async findById(id) {
        return toPlain(await User.findById(id));
      },
    },

    applications: {
      async list(userId) {
        const docs = await Application.find({ userId }).sort({ updatedAt: -1 });
        return docs.map(toPlain);
      },
      async create(userId, data) {
        const now = new Date().toISOString();
        const doc = await Application.create({ userId, ...data, createdAt: now, updatedAt: now });
        return toPlain(doc);
      },
      async get(userId, id) {
        const doc = await Application.findOne({ _id: id, userId });
        return toPlain(doc);
      },
      async update(userId, id, patch) {
        const doc = await Application.findOneAndUpdate(
          { _id: id, userId },
          { ...patch, updatedAt: new Date().toISOString() },
          { new: true },
        );
        return toPlain(doc);
      },
      async remove(userId, id) {
        const res = await Application.deleteOne({ _id: id, userId });
        return res.deletedCount > 0;
      },
    },

    practice: {
      async list(userId) {
        const docs = await Practice.find({ userId }).sort({ date: 1 });
        return docs.map(toPlain);
      },
      async upsert(userId, date, data) {
        const doc = await Practice.findOneAndUpdate(
          { _id: `${userId}:${date}` },
          { _id: `${userId}:${date}`, userId, date, ...data, updatedAt: new Date().toISOString() },
          { new: true, upsert: true },
        );
        return toPlain(doc);
      },
      async remove(userId, date) {
        const res = await Practice.deleteOne({ _id: `${userId}:${date}` });
        return res.deletedCount > 0;
      },
    },

    async ping() {
      await conn.db.admin().ping();
      return true;
    },
    async close() {
      await conn.close();
    },
  };
}

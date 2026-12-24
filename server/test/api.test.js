import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createMemoryStore } from '../src/store/memoryStore.js';

let app;

beforeEach(() => {
  app = createApp({ store: createMemoryStore(), clientDist: false, rateLimits: false, jwtSecret: 'test-secret' });
});

async function signup(agent, overrides = {}) {
  const body = { name: 'Abhishek', email: 'abhi@example.com', password: 'hunter22', ...overrides };
  const res = await agent.post('/api/auth/signup').send(body);
  return res;
}

test('signup creates an account and returns the public user', async () => {
  const agent = request.agent(app);
  const res = await signup(agent);
  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, 'abhi@example.com');
  assert.equal(res.body.user.passwordHash, undefined);
});

test('signup rejects a duplicate email', async () => {
  const agent = request.agent(app);
  await signup(agent);
  const res = await signup(request.agent(app));
  assert.equal(res.status, 409);
});

test('signup rejects a short password', async () => {
  const res = await signup(request.agent(app), { password: 'short' });
  assert.equal(res.status, 400);
});

test('login succeeds with the right password and fails with the wrong one', async () => {
  await signup(request.agent(app));
  const ok = await request(app).post('/api/auth/login').send({ email: 'abhi@example.com', password: 'hunter22' });
  assert.equal(ok.status, 200);
  const bad = await request(app).post('/api/auth/login').send({ email: 'abhi@example.com', password: 'wrong' });
  assert.equal(bad.status, 401);
});

test('me reports null when signed out and the user when signed in', async () => {
  const anon = await request(app).get('/api/auth/me');
  assert.equal(anon.body.user, null);

  const agent = request.agent(app);
  await signup(agent);
  const me = await agent.get('/api/auth/me');
  assert.equal(me.body.user.email, 'abhi@example.com');
});

test('logout clears the session', async () => {
  const agent = request.agent(app);
  await signup(agent);
  await agent.post('/api/auth/logout');
  const me = await agent.get('/api/auth/me');
  assert.equal(me.body.user, null);
});

test('applications and practice require being signed in', async () => {
  const noAuth = request(app);
  assert.equal((await noAuth.get('/api/applications')).status, 401);
  assert.equal((await noAuth.post('/api/applications').send({ company: 'Acme' })).status, 401);
  assert.equal((await noAuth.get('/api/practice')).status, 401);
  assert.equal((await noAuth.put('/api/practice/2026-12-24').send({ count: 1 })).status, 401);
});

test('create, list, patch and delete an application', async () => {
  const agent = request.agent(app);
  await signup(agent);

  const create = await agent.post('/api/applications').send({ company: 'Acme Corp', role: 'SDE Intern' });
  assert.equal(create.status, 201);
  const app1 = create.body.application;
  assert.equal(app1.stage, 'wishlist');
  assert.equal(app1.stageHistory.length, 1);

  const list = await agent.get('/api/applications');
  assert.equal(list.body.applications.length, 1);

  const patch = await agent.patch(`/api/applications/${app1.id}`).send({ stage: 'applied' });
  assert.equal(patch.status, 200);
  assert.equal(patch.body.application.stage, 'applied');
  assert.equal(patch.body.application.stageHistory.length, 2, 'stage change appends to history');

  const del = await agent.delete(`/api/applications/${app1.id}`);
  assert.equal(del.status, 204);
  const listAfter = await agent.get('/api/applications');
  assert.equal(listAfter.body.applications.length, 0);
});

test('an application cannot be read or changed by a different user', async () => {
  const owner = request.agent(app);
  await signup(owner);
  const created = await owner.post('/api/applications').send({ company: 'Acme Corp' });
  const id = created.body.application.id;

  const stranger = request.agent(app);
  await signup(stranger, { email: 'stranger@example.com' });
  assert.equal((await stranger.get(`/api/applications/${id}`)).status, 404);
  assert.equal((await stranger.patch(`/api/applications/${id}`).send({ stage: 'offer' })).status, 404);
  assert.equal((await stranger.delete(`/api/applications/${id}`)).status, 404);

  // The owner can still see it.
  assert.equal((await owner.get(`/api/applications/${id}`)).status, 200);
});

test('rejects an unknown stage or source', async () => {
  const agent = request.agent(app);
  await signup(agent);
  const res = await agent.post('/api/applications').send({ company: 'Acme', stage: 'ghosted' });
  assert.equal(res.status, 400);
});

test('an offer can be attached and read back through breakdown-friendly fields', async () => {
  const agent = request.agent(app);
  await signup(agent);
  const res = await agent.post('/api/applications').send({
    company: 'Acme',
    stage: 'offer',
    offer: { ctc: 12_00_000, variable: 1_00_000, basicPct: 50, pfMode: 'capped' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.application.offer.ctc, 12_00_000);
});

test('DSA practice log upserts by date and lists in order', async () => {
  const agent = request.agent(app);
  await signup(agent);

  const put1 = await agent.put('/api/practice/2026-12-22').send({ count: 3, topics: ['Arrays'] });
  assert.equal(put1.status, 200);
  const put2 = await agent.put('/api/practice/2026-12-23').send({ count: 1 });
  assert.equal(put2.status, 200);

  const list = await agent.get('/api/practice');
  assert.equal(list.body.entries.length, 2);
  assert.equal(list.body.entries[0].date, '2026-12-22');

  // Upserting the same date again replaces it rather than duplicating it.
  await agent.put('/api/practice/2026-12-22').send({ count: 5 });
  const after = await agent.get('/api/practice');
  assert.equal(after.body.entries.length, 2);
  assert.equal(after.body.entries.find((e) => e.date === '2026-12-22').count, 5);

  const del = await agent.delete('/api/practice/2026-12-23');
  assert.equal(del.status, 204);
  const afterDel = await agent.get('/api/practice');
  assert.equal(afterDel.body.entries.length, 1);
});

test('rejects a malformed practice date', async () => {
  const agent = request.agent(app);
  await signup(agent);
  const res = await agent.put('/api/practice/22-12-2026').send({ count: 1 });
  assert.equal(res.status, 400);
});

test('health endpoint reports store status', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});

test('unknown API route is a clean 404', async () => {
  const res = await request(app).get('/api/nope');
  assert.equal(res.status, 404);
});

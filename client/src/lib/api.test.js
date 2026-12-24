import { describe, it, expect, vi, afterEach } from 'vitest';
import { api, ApiError } from './api.js';

function mockFetch(status, body, contentType = 'application/json') {
  const headers = new Map(contentType ? [['content-type', contentType]] : []);
  global.fetch = vi.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (k) => headers.get(k.toLowerCase()) ?? null },
    json: async () => body,
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('api client', () => {
  it('sends credentials and a JSON body on post', async () => {
    mockFetch(201, { ok: true });
    await api.post('/applications', { company: 'Acme' });
    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toBe('/api/applications');
    expect(opts.credentials).toBe('include');
    expect(opts.method).toBe('POST');
    expect(JSON.parse(opts.body)).toEqual({ company: 'Acme' });
  });

  it('returns null for a 204 response without reading the body', async () => {
    mockFetch(204, null, null);
    const result = await api.del('/applications/1');
    expect(result).toBeNull();
  });

  it('throws an ApiError with the server message on failure', async () => {
    mockFetch(409, { error: 'Email already in use' });
    await expect(api.post('/auth/signup', {})).rejects.toMatchObject({
      message: 'Email already in use',
      status: 409,
    });
  });

  it('ApiError carries the HTTP status', () => {
    const err = new ApiError('nope', 404);
    expect(err).toBeInstanceOf(Error);
    expect(err.status).toBe(404);
  });

  it('falls back to a generic message when the error body has no message', async () => {
    mockFetch(500, {});
    await expect(api.get('/applications')).rejects.toThrow('Request failed (500)');
  });
});

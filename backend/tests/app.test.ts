import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

describe('security basics', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nothing');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Route not found.');
  });

  it('sets security headers and hides the Express signature', async () => {
    const res = await request(app).get('/api/v1/nothing');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rejects a broken JSON body with 400, not 500', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad json');
    expect(res.status).toBe(400);
  });

  it('treats a malformed client review token as not found', async () => {
    const res = await request(app).get('/api/v1/review/abc');
    expect(res.status).toBe(404);
  });

  it('blocks repeated failed logins with 429', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 25; i++) {
      const res = await request(app).post('/api/v1/auth/login').send({});
      statuses.push(res.status);
    }
    expect(statuses).toContain(429);
  });
});

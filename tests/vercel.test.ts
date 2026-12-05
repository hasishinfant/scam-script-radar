import request from 'supertest';
import { describe, expect, it } from 'vitest';
import handler from '../api/index';

describe('Vercel serverless entry', () => {
  it('serves the health check', async () => {
    const res = await request(handler).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('validates input on /api/extract', async () => {
    const res = await request(handler).post('/api/extract').send({ text: '' });
    expect(res.status).toBe(400);
  });
});

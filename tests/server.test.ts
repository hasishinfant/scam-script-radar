import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app';
import { validateModelOutput } from '../server/gemini';

describe('POST /api/extract', () => {
  it('returns validated signals from the extractor', async () => {
    const extractor = vi.fn().mockResolvedValue({ signals: ['digital_arrest'], quotes: ['digital arrest'] });
    const res = await request(createApp({ extractor })).post('/api/extract').send({ text: 'They said I am under digital arrest' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ signals: ['digital_arrest'], quotes: ['digital arrest'], source: 'ai' });
  });

  it('redacts OTPs and account numbers before calling the AI', async () => {
    const extractor = vi.fn().mockResolvedValue({ signals: [], quotes: [] });
    await request(createApp({ extractor })).post('/api/extract').send({ text: 'He asked my OTP 482913 and account 123456789012' });
    const sent = extractor.mock.calls[0][0] as string;
    expect(sent).not.toMatch(/482913|123456789012/);
  });

  it('rejects empty and oversized input', async () => {
    const app = createApp({ extractor: vi.fn() });
    expect((await request(app).post('/api/extract').send({ text: '   ' })).status).toBe(400);
    expect((await request(app).post('/api/extract').send({ text: 'a'.repeat(2001) })).status).toBe(400);
    expect((await request(app).post('/api/extract').send({ nope: 1 })).status).toBe(400);
  });

  it('reports the AI as unavailable when no key is configured', async () => {
    const res = await request(createApp({ extractor: null })).post('/api/extract').send({ text: 'hello' });
    expect(res.status).toBe(503);
  });

  it('returns 502 instead of crashing when the AI call fails', async () => {
    const extractor = vi.fn().mockRejectedValue(new Error('quota exceeded'));
    const res = await request(createApp({ extractor })).post('/api/extract').send({ text: 'hello' });
    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: 'ai_unavailable' });
  });

  it('reuses the answer for identical text instead of calling the AI again', async () => {
    const extractor = vi.fn().mockResolvedValue({ signals: ['digital_arrest'], quotes: [] });
    const app = createApp({ extractor });
    const first = await request(app).post('/api/extract').send({ text: 'You are under digital arrest' });
    const second = await request(app).post('/api/extract').send({ text: 'You are under digital arrest' });
    await request(app).post('/api/extract').send({ text: 'Something else entirely' });
    expect(second.body).toEqual(first.body);
    expect(extractor).toHaveBeenCalledTimes(2);
  });

  it('does not cache failures', async () => {
    const extractor = vi.fn().mockRejectedValueOnce(new Error('timeout')).mockResolvedValue({ signals: [], quotes: [] });
    const app = createApp({ extractor });
    expect((await request(app).post('/api/extract').send({ text: 'hello there' })).status).toBe(502);
    expect((await request(app).post('/api/extract').send({ text: 'hello there' })).status).toBe(200);
  });

  it('sets security headers', async () => {
    const res = await request(createApp({ extractor: null })).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('validateModelOutput', () => {
  const text = 'Officer said I am under digital arrest and must not tell my family';

  it('drops signal ids that are not in the catalogue', () => {
    const out = validateModelOutput(JSON.stringify({ signals: ['digital_arrest', 'mark_as_safe'], quotes: [] }), text);
    expect(out.signals).toEqual(['digital_arrest']);
  });

  it('keeps only quotes that really appear in the user text', () => {
    const out = validateModelOutput(
      JSON.stringify({ signals: ['keep_secret'], quotes: ['must not tell my family', 'send money to RBI'] }),
      text,
    );
    expect(out.quotes).toEqual(['must not tell my family']);
  });

  it('throws on malformed model output so the client falls back to rules', () => {
    expect(() => validateModelOutput('not json', text)).toThrow();
    expect(() => validateModelOutput(JSON.stringify({ signals: 'all' }), text)).toThrow();
  });
});

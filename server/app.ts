import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';
import { MAX_TEXT_LENGTH, redactSensitive } from '../src/engine/text.js';
import type { Extraction, Extractor } from './gemini.js';

/** Identical text gets the same answer, so recent AI answers are reused instead of calling Gemini again. */
const CACHE_TTL_MS = 10 * 60_000;
const CACHE_MAX = 200;

const ExtractRequest = z.object({
  text: z.string().trim().min(1).max(MAX_TEXT_LENGTH),
});

export interface AppOptions {
  /** Null when no API key is configured; the client then uses offline analysis. */
  extractor: Extractor | null;
  /** Folder with the built frontend. Omitted in tests. */
  staticDir?: string;
}

export function createApp({ extractor, staticDir }: AppOptions) {
  const app = express();
  // Key: a SHA-256 fingerprint of the redacted text, so the words themselves are never kept.
  // Map keeps insertion order, so the first key is the oldest.
  const cache = new Map<string, { at: number; value: Extraction }>();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '4kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, ai: extractor !== null });
  });

  app.post(
    '/api/extract',
    rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }),
    async (req, res) => {
      const body = ExtractRequest.safeParse(req.body);
      if (!body.success) {
        res.status(400).json({ error: 'invalid_input' });
        return;
      }
      if (!extractor) {
        res.status(503).json({ error: 'ai_unavailable' });
        return;
      }
      try {
        // Sensitive numbers never leave our server. User text is never logged or written to disk.
        const text = redactSensitive(body.data.text);
        const key = createHash('sha256').update(text).digest('hex');
        const hit = cache.get(key);
        if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
          res.json({ ...hit.value, source: 'ai' });
          return;
        }
        const result = await extractor(text);
        cache.delete(key);
        cache.set(key, { at: Date.now(), value: result });
        if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value as string);
        res.json({ ...result, source: 'ai' });
      } catch {
        res.status(502).json({ error: 'ai_unavailable' });
      }
    },
  );

  if (staticDir) {
    // Files in /assets have a content hash in their name, so they can be cached for a year.
    app.use('/assets', express.static(path.join(staticDir, 'assets'), { maxAge: '1y', immutable: true }));
    app.use(express.static(staticDir, { maxAge: '1h', index: false }));
    // Page routes only: a missing /api or /assets file must be a real 404, not the HTML page.
    app.get(/^(?!\/(?:api|assets)\/).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.use((_req: express.Request, res: express.Response) => {
    res.status(404).json({ error: 'not_found' });
  });

  return app;
}

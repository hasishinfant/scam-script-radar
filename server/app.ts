import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { z } from 'zod';
import { MAX_TEXT_LENGTH, redactSensitive } from '../src/engine/text.js';
import type { Extractor } from './gemini.js';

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
        // Sensitive numbers never leave our server. User text is not logged or stored.
        const result = await extractor(redactSensitive(body.data.text));
        res.json({ ...result, source: 'ai' });
      } catch {
        res.status(502).json({ error: 'ai_unavailable' });
      }
    },
  );

  if (staticDir) {
    app.use(express.static(staticDir, { maxAge: '1h', index: false }));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.use((_req: express.Request, res: express.Response) => {
    res.status(404).json({ error: 'not_found' });
  });

  return app;
}

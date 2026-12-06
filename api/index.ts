import { createApp } from '../server/app.js';
import { extractorFromEnv } from '../server/gemini.js';

/**
 * Vercel serverless entry. The static site is served by Vercel from dist/;
 * this function handles /api/* with the same Express app used on Cloud Run.
 * GEMINI_API_KEY is read from Vercel project environment variables.
 */
export default createApp({ extractor: extractorFromEnv() });

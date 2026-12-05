import { createApp } from '../server/app.js';
import { createGeminiExtractor } from '../server/gemini.js';

/**
 * Vercel serverless entry. The static site is served by Vercel from dist/;
 * this function handles /api/* with the same Express app used on Cloud Run.
 * GEMINI_API_KEY is read from Vercel project environment variables.
 */
const apiKey = process.env.GEMINI_API_KEY?.trim();
const model = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-latest';

export default createApp({ extractor: apiKey ? createGeminiExtractor(apiKey, model) : null });

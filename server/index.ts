import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createGeminiExtractor } from './gemini.js';

const apiKey = process.env.GEMINI_API_KEY?.trim();
const model = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-latest';
const port = Number(process.env.PORT) || 8080;
const staticDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

if (!apiKey) {
  console.warn('GEMINI_API_KEY is not set. The app will run with offline analysis only.');
}

const app = createApp({
  extractor: apiKey ? createGeminiExtractor(apiKey, model) : null,
  staticDir,
});

app.listen(port, () => {
  console.log(`Scam Script Radar listening on port ${port}`);
});

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { extractorFromEnv } from './gemini.js';

const extractor = extractorFromEnv();
const port = Number(process.env.PORT) || 8080;
const staticDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

if (!extractor) {
  console.warn('GEMINI_API_KEY is not set. The app will run with offline analysis only.');
}

const app = createApp({
  extractor,
  staticDir,
});

app.listen(port, () => {
  console.log(`Scam Script Radar listening on port ${port}`);
});

import { SIGNALS } from './script.js';

/** Longest text the app accepts. Keeps requests small and bounded. */
export const MAX_TEXT_LENGTH = 2000;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const KEYWORD_PATTERNS = SIGNALS.filter((s) => s.keywords.length > 0).map((s) => ({
  id: s.id,
  pattern: new RegExp(
    s.keywords.map((k) => `(?<![a-z])${escapeRegExp(k.trim().toLowerCase())}(?![a-z])`).join('|'),
    'i',
  ),
}));

/**
 * Offline signal extraction by whole-word keyword match. Used on every check,
 * and as the only extractor when the AI service is unavailable.
 */
export function extractSignalsByKeyword(text: string): string[] {
  const normalized = text.toLowerCase().replace(/[’`]/g, "'").slice(0, MAX_TEXT_LENGTH);
  return KEYWORD_PATTERNS.filter(({ pattern }) => pattern.test(normalized)).map(({ id }) => id);
}

/**
 * Remove numbers that could be an OTP, account, card or phone number, plus
 * emails and UPI ids. Runs in the browser before text leaves the device, and
 * again on the server before anything is sent to the AI. Amounts written with a
 * currency marker (Rs, INR, ₹) are kept because they help the analysis.
 */
export function redactSensitive(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)*/g, '[id removed]')
    .replace(/(?<!(?:₹|\brs\.?|\binr)\s?)(?<![\d,])\d(?:[\s-]?\d){3,}(?!\d)/gi, '[number removed]');
}

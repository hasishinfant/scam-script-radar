import { SIGNALS } from './script.js';

/** Longest text the app accepts. Keeps requests small and bounded. */
export const MAX_TEXT_LENGTH = 2000;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const KEYWORD_PATTERNS = SIGNALS.filter((s) => s.keywords.length > 0).map((s) => ({
  id: s.id,
  // Stage 6 signals are requests ("share the OTP"). "They did not ask me to share the OTP" is not one.
  request: s.stage === 6,
  pattern: new RegExp(
    s.keywords.map((k) => `(?<![a-z])${escapeRegExp(k.trim().toLowerCase())}(?![a-z])`).join('|'),
    'gi',
  ),
}));

/** Text right before a match that turns it around: "never …", "do not …", "did not ask me to …". */
const NEGATED = /(?:\b(?:not|never|nobody|no one)|n't)(?:\s+(?:ask|asked|asking|want|wanted|say|said|tell|told|request|requested)\b[^.!?,;]{0,20})?\s*$/;

/**
 * Offline signal extraction by whole-word keyword match. Used on every check,
 * and as the only extractor when the AI service is unavailable.
 */
export function extractSignalsByKeyword(text: string): string[] {
  const normalized = text.toLowerCase().replace(/[’`]/g, "'").slice(0, MAX_TEXT_LENGTH);
  return KEYWORD_PATTERNS.filter(({ pattern, request }) =>
    [...normalized.matchAll(pattern)].some((m) => !request || !NEGATED.test(normalized.slice(Math.max(0, m.index - 40), m.index))),
  ).map(({ id }) => id);
}

/**
 * Remove numbers that could be an OTP, account, card or phone number, plus
 * emails and UPI ids. Runs in the browser before text leaves the device, and
 * again on the server before anything is sent to the AI. Amounts written with a
 * currency marker (Rs, INR, ₹) are kept because they help the analysis.
 */
const CURRENCY_BEFORE = /(?:₹|\brs\.?|\binr)\s?$/i;

export function redactSensitive(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)*/g, '[id removed]')
    .replace(/(?<![\d,])\d(?:[\s-]?\d){3,}(?!\d)/g, (num: string, at: number, all: string) => {
      // Keep "Rs 75000", but not a phone number written after it ("Rs 98765 43210"): amounts have no gaps.
      const amount = CURRENCY_BEFORE.test(all.slice(Math.max(0, at - 8), at)) && !/[\s-]/.test(num);
      return amount ? num : '[number removed]';
    });
}

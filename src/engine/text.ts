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
const NEGATED =
  /(?:\b(?:not|never|nobody|no one)|n't)(?:\s+(?:ask|asked|asking|want|wanted|say|said|tell|told|request|requested|to|me|him|her|us|them|you|i|for|any|my|your|the|a|ever|again|will|would|should))*\s*$/;
const NEGATION_WORD = /\b(?:not|never|nobody|no one)\b|n't/;

const words = (list: string[]) => list.map((w) => escapeRegExp(w.toLowerCase())).join('|');

/** "<asking word> … <thing>" within one clause, e.g. "he asked for my OTP". Group 1 is the words in between. */
const REQUEST_PATTERNS = SIGNALS.filter((s) => s.asks).map((s) => ({
  id: s.id,
  pattern: new RegExp(`(?<![a-z])(?:${words(s.asks!.verbs)})(?![a-z])([^.!?;]{0,30}?)(?<![a-z])(?:${words(s.asks!.things)})(?![a-z])`, 'g'),
}));

const notNegated = (text: string, at: number, between = '') =>
  !NEGATED.test(text.slice(Math.max(0, at - 40), at)) && !NEGATION_WORD.test(between);

/**
 * Offline signal extraction by whole-word keyword match, plus request patterns
 * for the money / OTP / details / app signals. Used on every check, and as the
 * only extractor when the AI service is unavailable.
 */
export function extractSignalsByKeyword(text: string): string[] {
  const normalized = text.toLowerCase().replace(/[’`]/g, "'").slice(0, MAX_TEXT_LENGTH);
  const found = new Set<string>();
  for (const { id, pattern, request } of KEYWORD_PATTERNS) {
    if ([...normalized.matchAll(pattern)].some((m) => !request || notNegated(normalized, m.index))) found.add(id);
  }
  for (const { id, pattern } of REQUEST_PATTERNS) {
    if ([...normalized.matchAll(pattern)].some((m) => notNegated(normalized, m.index, m[1]))) found.add(id);
  }
  return SIGNALS.filter((s) => found.has(s.id)).map((s) => s.id);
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

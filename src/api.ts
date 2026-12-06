import { analyze } from './engine/radar';
import { extractSignalsByKeyword, MAX_TEXT_LENGTH, redactSensitive } from './engine/text';
import type { RadarResult } from './engine/types';

export interface CheckOutcome {
  result: RadarResult;
  /** Exact phrases from the user's text that the AI linked to scam signals. */
  quotes: string[];
  /** Whether Gemini helped, or the app worked offline with keyword rules only. */
  mode: 'ai' | 'offline' | 'taps';
}

interface ExtractResponse {
  signals: string[];
  quotes: string[];
}

/** Set once our server says no AI key is configured, so later checks skip the request. */
let aiDisabled = false;

async function extractWithAi(text: string): Promise<ExtractResponse | null> {
  if (aiDisabled) return null;
  try {
    const res = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Remove OTP, account and phone numbers before the text leaves the device.
      body: JSON.stringify({ text: redactSensitive(text) }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json().catch(() => ({}))) as Partial<ExtractResponse> & { error?: string };
    // Our server answers 503 + ai_unavailable only when no key is set. A 503 from the
    // hosting platform (a brief overload) has a different body and must not turn AI off.
    if (res.status === 503 && data.error === 'ai_unavailable') aiDisabled = true;
    if (!res.ok) return null;
    return {
      signals: Array.isArray(data.signals) ? data.signals.filter((s) => typeof s === 'string') : [],
      quotes: Array.isArray(data.quotes) ? data.quotes.filter((q) => typeof q === 'string') : [],
    };
  } catch {
    return null;
  }
}

/**
 * Combine what the user tapped, offline keyword rules and (when available)
 * Gemini's reading of their words, then run the deterministic radar engine.
 */
export async function checkCall(tapped: string[], rawText: string): Promise<CheckOutcome> {
  const text = rawText.trim().slice(0, MAX_TEXT_LENGTH);
  if (!text) {
    return { result: analyze(tapped), quotes: [], mode: 'taps' };
  }
  const keywordSignals = extractSignalsByKeyword(text);
  const ai = await extractWithAi(text);
  const all = [...tapped, ...keywordSignals, ...(ai?.signals ?? [])];
  return {
    result: analyze(all),
    quotes: ai?.quotes ?? [],
    mode: ai ? 'ai' : 'offline',
  };
}

import { FACTS, SIGNALS, STAGES, getSignal } from './script.js';
import type { Fact, FactId, RadarResult, Signal, StageNumber } from './types.js';

const NEED_INFO_PROMPT =
  'Tell us a little more: who do they say they are, and what are they asking you to do?';

/**
 * Rules that need two signals together. A courier that hands you to "police",
 * or an "officer" who insists on video, matches the scam script even when no
 * single signal does.
 */
const COMBINATION_RULES: { all: string[]; anyOf?: string[]; fact: FactId }[] = [
  { all: ['parcel_illegal'], anyOf: ['transfer_to_officer', 'claims_authority'], fact: 'courier_no_police' },
  { all: ['video_call'], anyOf: ['claims_authority', 'transfer_to_officer'], fact: 'police_no_video' },
];

/** Deduplicate ids, drop unknown ones and return signals in catalogue order. */
function resolveSignals(ids: Iterable<string>): Signal[] {
  const wanted = new Set(ids);
  return SIGNALS.filter((s) => wanted.has(s.id) && getSignal(s.id));
}

function findContradictions(signals: Signal[]): Fact[] {
  const ids = new Set(signals.map((s) => s.id));
  const factIds = new Set<FactId>();
  for (const s of signals) {
    if (s.contradiction) factIds.add(s.contradiction);
  }
  for (const rule of COMBINATION_RULES) {
    const allPresent = rule.all.every((id) => ids.has(id));
    const anyPresent = !rule.anyOf || rule.anyOf.some((id) => ids.has(id));
    if (allPresent && anyPresent) factIds.add(rule.fact);
  }
  return [...factIds].map((id) => FACTS[id]);
}

/**
 * Map what the caller is doing onto the digital-arrest script and decide what
 * the user should do. Pure and deterministic: same signals, same answer.
 */
export function analyze(signalIds: Iterable<string>): RadarResult {
  const signals = resolveSignals(signalIds);
  const scamSignals = signals.filter((s) => s.stage !== 0);
  const signalIds_ = signals.map((s) => s.id);

  if (signals.length === 0) {
    return {
      verdict: 'NEED_INFO',
      stage: null,
      stagesSeen: [],
      nextPrediction: null,
      reasons: [],
      facts: [],
      sayThis: NEED_INFO_PROMPT,
      confidence: 'low',
      signalIds: [],
    };
  }

  if (scamSignals.length === 0) {
    return {
      verdict: 'LOW_RISK',
      stage: null,
      stagesSeen: [],
      nextPrediction: null,
      reasons: signals.map((s) => s.label),
      facts: [],
      sayThis: 'If you are unsure, hang up and call back on the official number yourself.',
      confidence: 'medium',
      signalIds: signalIds_,
    };
  }

  const stagesSeen = [...new Set(scamSignals.map((s) => s.stage as StageNumber))].sort((a, b) => a - b);
  const stage = stagesSeen[stagesSeen.length - 1];
  const facts = findContradictions(scamSignals);
  const hasAuthority = scamSignals.some((s) => s.authority);

  const isStop = facts.length > 0 || stage >= 5 || (stage >= 4 && hasAuthority);
  const verdict = isStop ? 'STOP' : 'CAUTION';

  return {
    verdict,
    stage,
    stagesSeen,
    nextPrediction: STAGES[stage].next,
    reasons: scamSignals.map((s) => s.label),
    facts,
    sayThis: STAGES[stage].sayThis,
    confidence: facts.length > 0 ? 'high' : 'medium',
    signalIds: scamSignals.map((s) => s.id),
  };
}

/** Pre-filled message for a trusted person. Contains no numbers or personal data. */
export function buildFamilyMessage(result: RadarResult, helperMode: boolean): string {
  const who = helperMode ? 'Someone I know is' : 'I am';
  const lines = [
    `${who} on a suspicious call with someone claiming to be an officer.`,
  ];
  if (result.reasons.length > 0) {
    lines.push(`Warning signs: ${result.reasons.slice(0, 3).join('; ')}.`);
  }
  if (result.stage) {
    lines.push(`Scam Script Radar says this matches stage ${result.stage} of 6 of the "digital arrest" scam.`);
  }
  lines.push(helperMode ? 'Please help me reach them now.' : 'Please call me right now.');
  return lines.join('\n');
}

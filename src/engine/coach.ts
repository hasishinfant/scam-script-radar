import { analyze } from './radar.js';
import type { RadarResult, StageNumber } from './types.js';

export interface CoachOption {
  label: string;
  /** Signal ids this answer adds. Empty = "no" / "not sure". */
  signals: string[];
}

export interface CoachQuestion {
  id: string;
  /** The script stage this question checks for. */
  stage: StageNumber;
  ask: string;
  options: CoachOption[];
  /** Said when the user answers "no": warns them what to watch for. */
  warnAhead: string;
}

const NOT_YET: CoachOption = { label: 'No, not this', signals: [] };

/**
 * One question per script stage. The coach always asks about the stage the
 * scammer is predicted to reach next, so every question is also a warning.
 */
export const QUESTIONS: CoachQuestion[] = [
  {
    id: 'bait',
    stage: 1,
    ask: 'How did the call start? What problem did they say you have?',
    options: [
      { label: '📦 A parcel in my name has drugs or illegal items', signals: ['parcel_illegal'] },
      { label: '📱 My SIM, number or Aadhaar is being misused', signals: ['sim_aadhaar_misuse'] },
      { label: '✂️ My phone number will be cut off', signals: ['number_disconnect'] },
      { label: '🏦 My bank account or KYC has a problem', signals: ['account_problem'] },
      { label: '👮 They said straight away they are police / CBI', signals: ['claims_authority'] },
      { label: 'None of these', signals: [] },
    ],
    warnAhead: 'Scam calls usually start with a scary "problem": a parcel, your SIM, Aadhaar or bank. Watch for that.',
  },
  {
    id: 'officer',
    stage: 2,
    ask: 'Did they say they are police, CBI, ED, customs or TRAI, or transfer your call to an "officer"?',
    options: [
      { label: '🔁 Yes, they transferred my call to an officer', signals: ['transfer_to_officer', 'claims_authority'] },
      { label: '👮 Yes, the caller says they are an officer', signals: ['claims_authority'] },
      NOT_YET,
    ],
    warnAhead: 'Good. But watch out: if they "transfer" you to police or CBI, that is the scam. Couriers and phone companies never do that.',
  },
  {
    id: 'proof',
    stage: 3,
    ask: 'Do they want a video call, or are they showing a uniform, ID card or "official" papers?',
    options: [
      { label: '🎥 They want me on WhatsApp / Skype video', signals: ['video_call'] },
      { label: '🪪 Showing a uniform, ID or police station', signals: ['shows_uniform', 'video_call'] },
      { label: '📄 Sent an arrest warrant, FIR or court order', signals: ['sends_documents'] },
      NOT_YET,
    ],
    warnAhead: 'Good. Remember: real police never question or arrest anyone over a video call. If they ask for one, hang up.',
  },
  {
    id: 'fear',
    stage: 4,
    ask: 'Are they saying you are part of a crime, or threatening arrest?',
    options: [
      { label: '⚖️ They say I am involved in money laundering, drugs or a crime', signals: ['accuses_crime'] },
      { label: '🚔 They threaten arrest, jail or police at my home', signals: ['threatens_arrest'] },
      NOT_YET,
    ],
    warnAhead: 'Good. If they start saying you did a crime and will be arrested, that is fear to rush you. Real cases come with a written notice.',
  },
  {
    id: 'isolate',
    stage: 5,
    ask: 'Are they trying to keep you alone on the call?',
    options: [
      { label: '🔒 They say I am under "digital arrest"', signals: ['digital_arrest'] },
      { label: '📞 Do not hang up / keep the camera on', signals: ['stay_on_call'] },
      { label: '🤫 Do not tell my family or anyone', signals: ['keep_secret'] },
      { label: '🚪 Go to a room alone or lock the door', signals: ['stay_alone'] },
      NOT_YET,
    ],
    warnAhead: 'Good. If they say "digital arrest" or "don\'t tell anyone", hang up. Digital arrest does not exist in Indian law.',
  },
  {
    id: 'money',
    stage: 6,
    ask: 'What are they asking you to do?',
    options: [
      { label: '💸 Transfer money (safe / RBI / verification account, fine, bail)', signals: ['transfer_money'] },
      { label: '🔢 Share an OTP, PIN or password', signals: ['share_otp'] },
      { label: '🧾 Share bank, Aadhaar or PAN details', signals: ['share_bank_details'] },
      { label: '📲 Install an app or share my screen', signals: ['install_app'] },
      { label: 'They have not asked for anything', signals: ['asked_nothing'] },
    ],
    warnAhead: 'Good. No police, CBI or RBI officer will ever ask you to move money or share an OTP.',
  },
];

/**
 * Pick the next question from what we know so far. The coach follows the
 * scam script: it asks about the stage just after the furthest stage seen,
 * skipping questions already answered. Returns null when there is nothing
 * left to ask (all answered, or the scam has reached the money stage).
 */
export function nextQuestion(signalIds: Iterable<string>, askedIds: Iterable<string>): CoachQuestion | null {
  const asked = new Set(askedIds);
  const stage = analyze(signalIds).stage ?? 0;
  if (stage >= 6) return null;
  return QUESTIONS.find((q) => q.stage > stage && !asked.has(q.id)) ?? null;
}

export interface SignalMerge {
  merged: string[];
  /** Only the ids that were not known before, in arrival order. */
  added: string[];
  prev: RadarResult;
  next: RadarResult;
  /** True only on the update that first turns the verdict to STOP (fires the alert once). */
  turnedStop: boolean;
}

/**
 * Add new signals to what the coach already knows. Always pass the latest list,
 * not one captured before waiting for Gemini: the user may tap answers while
 * the AI is reading, and those taps must be kept.
 */
export function mergeSignals(latest: readonly string[], incoming: readonly string[]): SignalMerge {
  const added = [...new Set(incoming)].filter((id) => !latest.includes(id));
  const merged = [...latest, ...added];
  const prev = analyze(latest);
  const next = analyze(merged);
  return { merged, added, prev, next, turnedStop: next.verdict === 'STOP' && prev.verdict !== 'STOP' };
}

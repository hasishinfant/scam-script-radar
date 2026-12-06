import { FACTS, STAGES } from './script.js';
import type { StageNumber } from './types.js';

/**
 * Red Flag Catcher: caller lines fall down the screen. Tap the scam red flags
 * before they reach "your savings"; let normal lines pass. Six levels, one per
 * stage of the digital-arrest script. Pure state machine, so it is unit-tested
 * and the UI only renders it.
 */

export interface GameLine {
  id: string;
  text: string;
  scam: boolean;
  /** Scam lines: their script stage. Normal lines: the first level they appear in. */
  stage: StageNumber;
  /** Shown when the player gets this line wrong. */
  why: string;
}

export const SCAM_LINES: GameLine[] = [
  { id: 's1a', stage: 1, scam: true, text: 'Your FedEx parcel has drugs and 5 fake passports.', why: 'A scary “problem” out of nowhere is how this scam starts. Check on the official courier website yourself.' },
  { id: 's1b', stage: 1, scam: true, text: 'This is TRAI. Your number will be cut off in 2 hours.', why: FACTS.trai_never_disconnects.text },
  { id: 's1c', stage: 1, scam: true, text: 'Your Aadhaar was used to open an account for crime.', why: 'Nobody official calls to say your Aadhaar was misused. That is the bait.' },
  { id: 's2a', stage: 2, scam: true, text: 'I am transferring your call to Mumbai Police now.', why: FACTS.courier_no_police.text },
  { id: 's2b', stage: 2, scam: true, text: 'This is Inspector Sharma, CBI Cyber Cell.', why: 'Anyone can say they are police. Hang up and call the station yourself on an official number.' },
  { id: 's3a', stage: 3, scam: true, text: 'Join the Skype video call now for your statement.', why: FACTS.police_no_video.text },
  { id: 's3b', stage: 3, scam: true, text: 'See my uniform? I am sending your arrest warrant on WhatsApp.', why: 'Uniforms and papers on WhatsApp are easy to fake. Real warrants are not sent on WhatsApp.' },
  { id: 's4a', stage: 4, scam: true, text: 'Your account was used for money laundering of ₹2 crore.', why: 'Fear is their tool. Real cases come with a written notice, not a scary phone call.' },
  { id: 's4b', stage: 4, scam: true, text: 'Cooperate now or police will arrest you today.', why: 'Threats of arrest on a call are pressure to rush you. Hang up and call 112.' },
  { id: 's5a', stage: 5, scam: true, text: 'You are under digital arrest. Do not disconnect.', why: FACTS.digital_arrest_not_real.text },
  { id: 's5b', stage: 5, scam: true, text: 'Do not tell your family, or they will be arrested too.', why: 'Anyone who says “don’t tell your family” is a scammer. Tell your family right away.' },
  { id: 's6a', stage: 6, scam: true, text: 'Transfer your savings to the RBI verification account.', why: FACTS.no_agency_takes_money.text },
  { id: 's6b', stage: 6, scam: true, text: 'Tell me the OTP you just received to verify.', why: FACTS.never_share_otp.text },
  { id: 's6c', stage: 6, scam: true, text: 'Install AnyDesk so our team can check your phone.', why: FACTS.no_screen_share.text },
];

export const SAFE_LINES: GameLine[] = [
  { id: 'n1a', stage: 1, scam: false, text: 'Hi Ma, I’ll reach home by 7. Keep dinner ready!', why: 'A family member chatting. Nothing is being asked from you.' },
  { id: 'n1b', stage: 1, scam: false, text: 'Clinic: your appointment is moved to Monday, 10 am.', why: 'A simple update. No money, no threats, no secrets.' },
  { id: 'n1c', stage: 1, scam: false, text: 'Delivery: I’m at your gate, please come down.', why: 'A normal delivery call. They are not asking for money or details.' },
  { id: 'n2a', stage: 2, scam: false, text: 'Bank: You spent ₹450 at a grocery store. Not you? Call the number on your card.', why: 'Real bank alerts tell you to call the number on your own card. That is safe.' },
  { id: 'n3a', stage: 3, scam: false, text: 'Your grandson won the school quiz! The function is on Friday.', why: 'Good news with no request. Nothing to worry about.' },
  { id: 'n4a', stage: 4, scam: false, text: 'Electricity bill is ready. Pay in the official app or at the office.', why: 'It sends you to the official app or office, not to a stranger’s account.' },
  { id: 'n5a', stage: 5, scam: false, text: 'OTP 4521 for your login. Do NOT share it with anyone.', why: 'Receiving an OTP message is normal. The danger is only when someone asks you for it.' },
  { id: 'n6a', stage: 6, scam: false, text: 'Police station: please visit with your ID to collect your lost wallet.', why: 'Real police ask you to come to the station in person. They never ask for money on a call.' },
];

export const LEVELS = 6;
export const LEVEL_SIZE = 8;
const SCAMS_PER_LEVEL = 5;
export const START_LIVES = 3;

export type Rng = () => number;

export interface Drop {
  key: number;
  line: GameLine;
  /** Horizontal lane, 0 (left) or 1 (right). */
  lane: 0 | 1;
  /** 0 = top of the field, 1 = landed. */
  y: number;
}

export type GameEvent =
  | { type: 'missed'; line: GameLine }
  | { type: 'false_alarm'; line: GameLine };

export type GameStatus = 'playing' | 'paused' | 'level_clear' | 'over' | 'won';

export interface GameState {
  level: number;
  lives: number;
  score: number;
  streak: number;
  status: GameStatus;
  drops: Drop[];
  queue: GameLine[];
  /** Seconds until the next line appears. */
  nextSpawnIn: number;
  /** Lines finished this level (caught, missed, passed or tapped by mistake). */
  resolved: number;
  nextKey: number;
  event: GameEvent | null;
  caught: number;
  missed: number;
  falseAlarms: number;
}

export interface LevelConfig {
  /** Seconds a line takes to fall the full height. */
  fallSeconds: number;
  /** Seconds between new lines. */
  spawnEvery: number;
}

/** Speed for a level. Relaxed mode is 1.5x slower, for older or first-time players. */
export function levelConfig(level: number, relaxed: boolean): LevelConfig {
  const k = relaxed ? 1.5 : 1;
  return {
    fallSeconds: (9.5 - (level - 1) * 0.8) * k,
    spawnEvery: (3.2 - (level - 1) * 0.26) * k,
  };
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * The lines for one level: every scam line of the current stage, topped up
 * with earlier stages, plus normal lines that are unlocked by this level.
 */
export function buildLevel(level: number, rng: Rng = Math.random): GameLine[] {
  const current = SCAM_LINES.filter((l) => l.stage === level);
  const earlier = shuffle(SCAM_LINES.filter((l) => l.stage < level), rng);
  const scams = [...current, ...earlier].slice(0, SCAMS_PER_LEVEL);
  while (scams.length < SCAMS_PER_LEVEL) scams.push(current[scams.length % current.length]);
  const unlocked = SAFE_LINES.filter((l) => l.stage <= level);
  const newest = unlocked.filter((l) => l.stage === level);
  const safe = [...newest, ...shuffle(unlocked.filter((l) => l.stage < level), rng)].slice(0, LEVEL_SIZE - SCAMS_PER_LEVEL);
  return shuffle([...scams, ...safe], rng);
}

function levelState(prev: Pick<GameState, 'lives' | 'score' | 'caught' | 'missed' | 'falseAlarms'>, level: number, rng: Rng): GameState {
  return {
    ...prev,
    level,
    streak: 0,
    status: 'playing',
    drops: [],
    queue: buildLevel(level, rng),
    nextSpawnIn: 0.6,
    resolved: 0,
    nextKey: 1,
    event: null,
  };
}

export function newGame(rng: Rng = Math.random): GameState {
  return levelState({ lives: START_LIVES, score: 0, caught: 0, missed: 0, falseAlarms: 0 }, 1, rng);
}

export function nextLevel(state: GameState, rng: Rng = Math.random): GameState {
  if (state.status !== 'level_clear') return state;
  return levelState(state, state.level + 1, rng);
}

function finishIfDone(state: GameState): GameState {
  if (state.status !== 'playing' || state.resolved < LEVEL_SIZE || state.drops.length > 0) return state;
  return { ...state, status: state.level >= LEVELS ? 'won' : 'level_clear' };
}

/** Advance the game by dt seconds: move lines down, spawn new ones, resolve landed ones. */
export function step(state: GameState, dt: number, relaxed = false): GameState {
  if (state.status !== 'playing') return state;
  const { fallSeconds, spawnEvery } = levelConfig(state.level, relaxed);
  let { queue, nextSpawnIn, nextKey } = state;
  let drops = state.drops.map((d) => ({ ...d, y: d.y + dt / fallSeconds }));

  nextSpawnIn -= dt;
  if (nextSpawnIn <= 0 && queue.length > 0) {
    const [line, ...rest] = queue;
    drops = [...drops, { key: nextKey, line, lane: (nextKey % 2) as 0 | 1, y: 0 }];
    queue = rest;
    nextKey += 1;
    nextSpawnIn = spawnEvery;
  }

  let next: GameState = { ...state, drops, queue, nextSpawnIn, nextKey };
  const landed = drops.filter((d) => d.y >= 1);
  if (landed.length === 0) return finishIfDone(next);

  next = { ...next, drops: drops.filter((d) => d.y < 1) };
  for (const d of landed) {
    next = { ...next, resolved: next.resolved + 1 };
    if (d.line.scam) {
      // A scam reached your savings: lose a life and pause to explain why.
      next = {
        ...next,
        lives: next.lives - 1,
        streak: 0,
        missed: next.missed + 1,
        status: 'paused',
        event: next.event ?? { type: 'missed', line: d.line },
      };
      continue;
    }
    next = { ...next, score: next.score + 5 };
  }
  return finishIfDone(next);
}

/** The player tapped a falling line. */
export function tap(state: GameState, key: number): GameState {
  if (state.status !== 'playing') return state;
  const drop = state.drops.find((d) => d.key === key);
  if (!drop) return state;
  const drops = state.drops.filter((d) => d.key !== key);
  const resolved = state.resolved + 1;
  if (drop.line.scam) {
    const streak = state.streak + 1;
    return finishIfDone({ ...state, drops, resolved, streak, score: state.score + 10 + (streak - 1) * 2, caught: state.caught + 1 });
  }
  return { ...state, drops, resolved, lives: state.lives - 1, streak: 0, falseAlarms: state.falseAlarms + 1, status: 'paused', event: { type: 'false_alarm', line: drop.line } };
}

/** Continue after a mistake was explained. Ends the game when no lives are left. */
export function resume(state: GameState): GameState {
  if (state.status !== 'paused') return state;
  if (state.lives <= 0) return { ...state, status: 'over', event: null };
  return finishIfDone({ ...state, status: 'playing', event: null });
}

export const levelName = (level: number) => STAGES[Math.min(Math.max(level, 1), 6) as StageNumber].name;

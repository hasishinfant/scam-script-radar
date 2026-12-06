import { describe, expect, it } from 'vitest';
import {
  buildLevel,
  LEVEL_SIZE,
  LEVELS,
  levelConfig,
  newGame,
  nextLevel,
  resume,
  SAFE_LINES,
  SCAM_LINES,
  START_LIVES,
  step,
  tap,
  type GameLine,
  type GameState,
} from '../src/engine/game';
import { CALLER_LINES } from '../src/engine/callerLines';
import { SIGNALS } from '../src/engine/script';

/** Deterministic random numbers so levels are reproducible in tests. */
function seeded(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return s / 2 ** 32;
  };
}

const scam = SCAM_LINES[0];
const safe = SAFE_LINES[0];

/** A game with one line already falling at height y. */
function withDrop(line: GameLine, y: number, extra: Partial<GameState> = {}): GameState {
  return { ...newGame(seeded()), queue: [], nextSpawnIn: 99, drops: [{ key: 1, line, lane: 0, y }], ...extra };
}

describe('Red Flag Catcher content', () => {
  it('has at least two scam lines for every stage of the script', () => {
    for (let stage = 1; stage <= 6; stage++) {
      expect(SCAM_LINES.filter((l) => l.stage === stage).length, `stage ${stage}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('uses the shared caller lines, and every scam signal has one', () => {
    for (const l of SCAM_LINES) expect(l.text, l.id).toBe(CALLER_LINES[l.id]);
    for (const sig of SIGNALS.filter((x) => x.stage > 0)) expect(CALLER_LINES[sig.id], sig.id).toBeTruthy();
  });

  it('explains every line, and ids are unique', () => {
    const all = [...SCAM_LINES, ...SAFE_LINES];
    for (const l of all) expect(l.why.length, l.id).toBeGreaterThan(20);
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length);
  });

  it('builds each level from its own stage plus unlocked normal lines', () => {
    for (let level = 1; level <= LEVELS; level++) {
      const lines = buildLevel(level, seeded(level));
      expect(lines).toHaveLength(LEVEL_SIZE);
      expect(lines.filter((l) => l.scam)).toHaveLength(5);
      expect(lines.some((l) => l.scam && l.stage === level)).toBe(true);
      expect(lines.filter((l) => l.scam).every((l) => l.stage <= level)).toBe(true);
      expect(lines.filter((l) => !l.scam).every((l) => l.stage <= level)).toBe(true);
    }
  });

  it('gets faster each level, and relaxed mode is slower', () => {
    expect(levelConfig(6, false).fallSeconds).toBeLessThan(levelConfig(1, false).fallSeconds);
    expect(levelConfig(1, true).fallSeconds).toBeGreaterThan(levelConfig(1, false).fallSeconds);
  });
});

describe('Red Flag Catcher rules', () => {
  it('starts on level 1 with full lives and spawns lines over time', () => {
    let g = newGame(seeded());
    expect(g).toMatchObject({ level: 1, lives: START_LIVES, score: 0, status: 'playing' });
    g = step(g, 1);
    expect(g.drops).toHaveLength(1);
    expect(g.queue).toHaveLength(LEVEL_SIZE - 1);
  });

  it('rewards catching a scam line, with a streak bonus', () => {
    let g = tap(withDrop(scam, 0.5), 1);
    expect(g.score).toBe(10);
    expect(g.caught).toBe(1);
    g = tap({ ...g, drops: [{ key: 2, line: scam, lane: 1, y: 0.3 }] }, 2);
    expect(g.score).toBe(10 + 12);
  });

  it('costs a life and pauses to explain when a scam reaches your savings', () => {
    const g = step(withDrop(scam, 0.99), 1);
    expect(g.lives).toBe(START_LIVES - 1);
    expect(g.status).toBe('paused');
    expect(g.event).toEqual({ type: 'missed', line: scam });
  });

  it('gives points for letting a normal line pass', () => {
    const g = step(withDrop(safe, 0.99), 1);
    expect(g.lives).toBe(START_LIVES);
    expect(g.score).toBe(5);
  });

  it('treats tapping a normal line as a false alarm', () => {
    const g = tap(withDrop(safe, 0.4), 1);
    expect(g.lives).toBe(START_LIVES - 1);
    expect(g.event).toEqual({ type: 'false_alarm', line: safe });
  });

  it('freezes while paused, then resumes', () => {
    const paused = tap(withDrop(safe, 0.4), 1);
    expect(step(paused, 5)).toBe(paused);
    expect(resume(paused).status).toBe('playing');
  });

  it('ends the game when the last life is lost', () => {
    const g = resume(step(withDrop(scam, 0.99, { lives: 1 }), 1));
    expect(g.status).toBe('over');
  });

  it('clears a level once every line is resolved, then moves to the next stage', () => {
    const cleared = tap(withDrop(scam, 0.5, { resolved: LEVEL_SIZE - 1 }), 1);
    expect(cleared.status).toBe('level_clear');
    const next = nextLevel(cleared, seeded());
    expect(next).toMatchObject({ level: 2, status: 'playing', resolved: 0, score: cleared.score });
  });

  it('wins after the last level', () => {
    const g = tap(withDrop(scam, 0.5, { level: LEVELS, resolved: LEVEL_SIZE - 1 }), 1);
    expect(g.status).toBe('won');
  });

  it('a full game played perfectly is won with all lives', () => {
    let g = newGame(seeded(7));
    for (let i = 0; i < 5000 && g.status !== 'won'; i++) {
      if (g.status === 'level_clear') g = nextLevel(g, seeded(i));
      for (const d of g.drops) if (d.line.scam) g = tap(g, d.key);
      g = step(g, 0.1);
    }
    expect(g.status).toBe('won');
    expect(g.lives).toBe(START_LIVES);
    expect(g.missed + g.falseAlarms).toBe(0);
    expect(g.caught).toBe(LEVELS * 5);
  });
});

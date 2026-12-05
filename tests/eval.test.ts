import { describe, expect, it } from 'vitest';
import { baselineIsScam } from '../src/engine/baseline';
import { analyze } from '../src/engine/radar';
import { extractSignalsByKeyword } from '../src/engine/text';
import { SCENARIOS } from './eval/scenarios';

/**
 * Offline evaluation: the radar engine with keyword extraction only (no AI),
 * compared with a naive scam-word detector on the same synthetic scenarios.
 * Gemini is not called here, so these numbers are a floor for the full app.
 */
function radarFlags(text: string): { flag: boolean; stage: number | null } {
  const r = analyze(extractSignalsByKeyword(text));
  return { flag: r.verdict === 'STOP' || r.verdict === 'CAUTION', stage: r.stage };
}

function score(predict: (text: string) => boolean) {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  for (const s of SCENARIOS) {
    const p = predict(s.text);
    if (p && s.expectFlag) tp++;
    else if (p && !s.expectFlag) fp++;
    else if (!p && !s.expectFlag) tn++;
    else fn++;
  }
  return { tp, fp, tn, fn, correct: tp + tn, total: SCENARIOS.length };
}

describe('evaluation on synthetic scenarios (simulated, not real-world accuracy)', () => {
  const radar = score((t) => radarFlags(t).flag);
  const baseline = score(baselineIsScam);

  it('prints a comparison table', () => {
    console.table({ radar, baseline });
    expect(radar.total).toBe(SCENARIOS.length);
  });

  it('catches every fraud and adversarial scenario', () => {
    const missed = SCENARIOS.filter((s) => s.expectFlag && !radarFlags(s.text).flag).map((s) => s.name);
    expect(missed).toEqual([]);
  });

  it('does not warn on any legitimate scenario', () => {
    const falseAlarms = SCENARIOS.filter((s) => s.kind === 'legit' && radarFlags(s.text).flag).map((s) => s.name);
    expect(falseAlarms).toEqual([]);
  });

  it('places each scam at the expected stage of the script', () => {
    for (const s of SCENARIOS.filter((x) => x.expectStage)) {
      expect(radarFlags(s.text).stage, s.name).toBe(s.expectStage);
    }
  });

  it('beats the naive keyword baseline on the same scenarios', () => {
    expect(radar.correct).toBeGreaterThan(baseline.correct);
  });
});

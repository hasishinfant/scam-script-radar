import { describe, expect, it } from 'vitest';
import { mergeSignals, nextQuestion, QUESTIONS } from '../src/engine/coach';
import { analyze } from '../src/engine/radar';
import { getSignal } from '../src/engine/script';

describe('adaptive coach', () => {
  it('starts by asking how the call began', () => {
    expect(nextQuestion([], [])?.id).toBe('bait');
  });

  it('asks about the predicted next stage, not a fixed order', () => {
    // Courier bait (stage 1) -> next asks about the officer hand-off (stage 2).
    expect(nextQuestion(['parcel_illegal'], ['bait'])?.id).toBe('officer');
    // Caller jumps straight to video (stage 3) -> skip ahead to the accusation (stage 4).
    expect(nextQuestion(['video_call'], ['bait'])?.id).toBe('fear');
  });

  it('keeps going when the user says "no", without repeating questions', () => {
    expect(nextQuestion([], ['bait'])?.id).toBe('officer');
    expect(nextQuestion([], ['bait', 'officer'])?.id).toBe('proof');
  });

  it('stops asking once the money stage is reached', () => {
    expect(nextQuestion(['transfer_money'], ['bait'])).toBeNull();
  });

  it('stops after every question is answered', () => {
    expect(nextQuestion(['asked_nothing'], QUESTIONS.map((q) => q.id))).toBeNull();
  });

  it('only uses real catalogue signals, at the stage the question checks', () => {
    for (const q of QUESTIONS) {
      for (const o of q.options) {
        for (const id of o.signals) {
          const s = getSignal(id);
          expect(s, id).toBeDefined();
          if (q.id !== 'bait' && s?.stage !== 0) expect(s?.stage, id).toBe(q.stage);
        }
      }
    }
  });

  it('a typical walk-through ends in STOP before money is asked for', () => {
    const answers = ['parcel_illegal', 'transfer_to_officer', 'claims_authority'];
    expect(analyze(answers).verdict).toBe('STOP');
  });
});

describe('mergeSignals', () => {
  it('keeps an answer tapped while the AI was still reading', () => {
    let latest = mergeSignals([], ['parcel_illegal']).merged; // before tapping Send
    latest = mergeSignals(latest, ['transfer_to_officer']).merged; // tapped during "Reading…"
    const ai = mergeSignals(latest, ['digital_arrest', 'parcel_illegal']); // AI reply arrives
    expect(ai.merged).toEqual(['parcel_illegal', 'transfer_to_officer', 'digital_arrest']);
    expect(ai.added).toEqual(['digital_arrest']);
  });

  it('reports turning STOP only once', () => {
    const first = mergeSignals(['parcel_illegal'], ['transfer_to_officer']);
    expect(first.turnedStop).toBe(true);
    expect(mergeSignals(first.merged, ['video_call']).turnedStop).toBe(false);
  });
});

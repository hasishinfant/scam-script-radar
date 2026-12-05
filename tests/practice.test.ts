import { describe, expect, it } from 'vitest';
import { PRACTICE } from '../src/engine/practice';

describe('practice scam call', () => {
  it('walks through all 6 script stages in order', () => {
    expect(PRACTICE.map((t) => t.stage)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('has exactly one safe reply per turn, each with feedback', () => {
    for (const t of PRACTICE) {
      expect(t.replies.filter((r) => r.safe)).toHaveLength(1);
      for (const r of t.replies) expect(r.feedback.length).toBeGreaterThan(10);
    }
  });

  it('never teaches the user to share an OTP or pay', () => {
    for (const t of PRACTICE) {
      const safe = t.replies.find((r) => r.safe)!;
      expect(safe.text.toLowerCase()).not.toMatch(/\botp\b|i will transfer|share my/);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { analyze, buildFamilyMessage } from '../src/engine/radar';
import { SIGNALS, STAGES } from '../src/engine/script';
import { extractSignalsByKeyword, redactSensitive } from '../src/engine/text';
import { SAFE_LINES, SCAM_LINES } from '../src/engine/game';

describe('analyze', () => {
  it('asks for more information when nothing is selected', () => {
    const r = analyze([]);
    expect(r.verdict).toBe('NEED_INFO');
    expect(r.stage).toBeNull();
    expect(r.confidence).toBe('low');
  });

  it('ignores unknown signal ids', () => {
    expect(analyze(['not_a_signal']).verdict).toBe('NEED_INFO');
  });

  it('treats a call that only confirms your own payment as low risk, never "safe"', () => {
    const r = analyze(['confirm_own_payment', 'asked_nothing']);
    expect(r.verdict).toBe('LOW_RISK');
    expect(r.sayThis).toMatch(/official number/);
  });

  it('gives CAUTION for early-stage signals without a contradiction', () => {
    const r = analyze(['account_problem']);
    expect(r.verdict).toBe('CAUTION');
    expect(r.stage).toBe(1);
    expect(r.nextPrediction).toBe(STAGES[1].next);
  });

  it('predicts the next move from the furthest stage reached', () => {
    const r = analyze(['parcel_illegal', 'shows_uniform']);
    expect(r.stage).toBe(3);
    expect(r.stagesSeen).toEqual([1, 3]);
    expect(r.nextPrediction).toBe(STAGES[3].next);
  });

  it('says STOP when a courier hands the call to "police"', () => {
    const r = analyze(['parcel_illegal', 'transfer_to_officer']);
    expect(r.verdict).toBe('STOP');
    expect(r.facts.map((f) => f.id)).toContain('courier_no_police');
  });

  it('says STOP when an "officer" insists on a video call', () => {
    const r = analyze(['claims_authority', 'video_call']);
    expect(r.verdict).toBe('STOP');
    expect(r.facts.map((f) => f.id)).toContain('police_no_video');
  });

  it('says STOP for "digital arrest" with a high-confidence fact', () => {
    const r = analyze(['digital_arrest']);
    expect(r.verdict).toBe('STOP');
    expect(r.confidence).toBe('high');
    expect(r.facts[0].id).toBe('digital_arrest_not_real');
  });

  it('says STOP when an authority threatens arrest even with no single contradiction', () => {
    const r = analyze(['claims_authority', 'threatens_arrest']);
    expect(r.verdict).toBe('STOP');
    expect(r.stage).toBe(4);
  });

  it('lets scam signals override "normal call" signals', () => {
    const r = analyze(['asked_nothing', 'share_otp']);
    expect(r.verdict).toBe('STOP');
    expect(r.signalIds).toEqual(['share_otp']);
  });

  it('is deterministic and order-independent', () => {
    const a = analyze(['transfer_money', 'claims_authority', 'keep_secret']);
    const b = analyze(['keep_secret', 'transfer_money', 'claims_authority', 'keep_secret']);
    expect(a).toEqual(b);
  });

  it('has a stage entry for every scam signal', () => {
    for (const s of SIGNALS) {
      if (s.stage !== 0) expect(STAGES[s.stage]).toBeDefined();
    }
  });
});

describe('buildFamilyMessage', () => {
  it('writes a first-person message for the person on the call', () => {
    const msg = buildFamilyMessage(analyze(['digital_arrest']), false);
    expect(msg).toMatch(/^I am on a suspicious call/);
    expect(msg).toMatch(/stage 5 of 6/);
    expect(msg).toMatch(/call me right now/);
  });

  it('writes a third-person message in helper mode', () => {
    const msg = buildFamilyMessage(analyze(['digital_arrest']), true);
    expect(msg).toMatch(/^Someone I know is/);
  });
});

describe('extractSignalsByKeyword', () => {
  it('finds the classic courier to police script', () => {
    const ids = extractSignalsByKeyword(
      'FedEx said my parcel has MDMA drugs. They are transferring my call to Mumbai police. Do not tell your family.',
    );
    expect(ids).toEqual(expect.arrayContaining(['parcel_illegal', 'transfer_to_officer', 'claims_authority', 'keep_secret']));
  });

  it('matches whole words only', () => {
    expect(extractSignalsByKeyword('I was happening to be at the pinnacle mall')).not.toContain('share_otp');
    expect(extractSignalsByKeyword('I received the payment receipt')).not.toContain('transfer_money');
  });

  it('does not confuse a call transfer with a money transfer', () => {
    expect(extractSignalsByKeyword('I will transfer your call to the senior officer')).not.toContain('transfer_money');
  });

  it('returns nothing for an ordinary message', () => {
    expect(extractSignalsByKeyword('Hi, are we still meeting for lunch tomorrow?')).toEqual([]);
  });
});

describe('redactSensitive', () => {
  it('still removes numbers that follow words ending in "rs" or "inr"', () => {
    for (const text of ['He wanted my numbers 9876543210', 'I told the officers 482913', 'Call back in 2 hours 482913', 'Ask the Mrs 482913']) {
      expect(redactSensitive(text), text).not.toMatch(/9876543210|482913/);
    }
  });

  it('removes OTPs, account numbers and phone numbers', () => {
    const out = redactSensitive('OTP is 482913, account 1234 5678 9012, call 98450-12345');
    expect(out).not.toMatch(/482913|1234|98450/);
    expect(out).toMatch(/\[number removed\]/);
  });

  it('removes emails and UPI ids', () => {
    expect(redactSensitive('pay to officer@okaxis or mail cbi@fake.in')).not.toMatch(/okaxis|fake\.in/);
  });

  it('keeps rupee amounts that help the analysis', () => {
    expect(redactSensitive('transfer Rs 50000 now')).toContain('50000');
    expect(redactSensitive('pay INR 75000')).toContain('75000');
    expect(redactSensitive('transfer ₹2,50,000 now')).toContain('2,50,000');
  });
});

describe('keyword rules read requests, not mentions', () => {
  it('ignores a request that the user says did not happen', () => {
    expect(extractSignalsByKeyword('They did not ask me to share the OTP')).toEqual([]);
    expect(extractSignalsByKeyword("Bank SMS: never share your OTP with anyone")).toEqual([]);
    expect(extractSignalsByKeyword("He didn't ask me to transfer money")).toEqual([]);
  });

  it('reads a request however the victim words it', () => {
    expect(extractSignalsByKeyword('Bank told me never to share my PIN, but the officer asked for my PIN')).toContain('share_otp');
    expect(extractSignalsByKeyword('Asked me to download AnyDesk app')).toContain('install_app');
    expect(extractSignalsByKeyword('I told him I will not share any OTP')).toEqual([]);
    expect(extractSignalsByKeyword('Bank told me never to share my PIN with anyone')).toEqual([]);
    expect(extractSignalsByKeyword('I need to pay my electricity bill and install the bank app')).toEqual([]);
  });

  it('agrees with the game: its normal lines raise no warning, its scam lines are caught', () => {
    for (const l of SAFE_LINES) expect(['NEED_INFO', 'LOW_RISK'], l.text).toContain(analyze(extractSignalsByKeyword(l.text)).verdict);
    for (const l of SCAM_LINES) expect(extractSignalsByKeyword(l.text), l.text).toContain(l.id);
  });

  it('still catches the request itself', () => {
    expect(extractSignalsByKeyword('Officer said share the OTP now')).toContain('share_otp');
    expect(extractSignalsByKeyword('Do not panic, just transfer money to the safe account')).toContain('transfer_money');
    expect(extractSignalsByKeyword('You must not tell your family')).toContain('keep_secret');
  });
});

describe('redaction next to currency words', () => {
  it('keeps amounts but removes a phone number written after "Rs"', () => {
    expect(redactSensitive('they want Rs 75000 today')).toContain('75000');
    expect(redactSensitive('Rs 98765 43210 is his number')).not.toContain('98765');
  });
});


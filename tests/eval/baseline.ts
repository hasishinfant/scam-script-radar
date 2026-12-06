/**
 * A naive keyword "scam detector", used only as a comparison baseline in the
 * evaluation tests. It mirrors what generic detectors do: flag a message if it
 * contains common scam words, with no notion of who is asking for what.
 */
const SCAM_WORDS = ['scam', 'fraud', 'lottery', 'prize', 'won', 'otp', 'urgent', 'click', 'link', 'reward'];

export function baselineIsScam(text: string): boolean {
  const lower = text.toLowerCase();
  return SCAM_WORDS.some((w) => new RegExp(`(?<![a-z])${w}(?![a-z])`).test(lower));
}

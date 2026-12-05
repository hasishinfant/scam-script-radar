import { useEffect, useState } from 'react';

const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Remove emojis and symbols so the voice reads only words. */
const clean = (text: string) => text.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();

/**
 * Reads text aloud with the phone's built-in voice (no network, nothing sent
 * anywhere). Prefers an Indian English voice and speaks a little slower.
 */
export function speak(text: string, onEnd?: () => void) {
  if (!supported) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean(text));
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find((v) => v.lang === 'en-IN') ?? voices.find((v) => v.lang.startsWith('en'));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-IN';
  u.rate = 0.9;
  if (onEnd) {
    u.onend = onEnd;
    u.onerror = onEnd;
  }
  window.speechSynthesis.speak(u);
}

interface Props {
  text: string;
  label?: string;
  tone?: 'dark' | 'light';
}

export function ReadAloud({ text, label = 'Read aloud', tone = 'dark' }: Props) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => {
    if (supported) window.speechSynthesis.cancel();
  }, []);

  if (!supported) return null;

  const toggle = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(text, () => setSpeaking(false));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={speaking}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-base font-bold focus-visible:outline-4 focus-visible:outline-offset-2 ${
        tone === 'dark'
          ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100 focus-visible:outline-blue-500'
          : 'bg-white/90 text-slate-900 ring-1 ring-slate-300 hover:bg-white focus-visible:outline-slate-900'
      }`}
    >
      <span aria-hidden="true">{speaking ? '⏹' : '🔊'}</span>
      {speaking ? 'Stop' : label}
    </button>
  );
}

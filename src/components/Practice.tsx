import { useEffect, useRef, useState } from 'react';
import { PRACTICE, type PracticeReply } from '../engine/practice';
import { analyze } from '../engine/radar';
import { SIGNALS } from '../engine/script';
import type { StageNumber } from '../engine/types';
import { LiveRadar } from './LiveRadar';
import { ReadAloud } from './ReadAloud';
import { confetti, sounds } from '../celebrate';
import type { CallLine } from './PhoneMock';
import type { RadarResult } from '../engine/types';

interface Props {
  onDone: () => void;
  onUpdate?: (result: RadarResult, lines: CallLine[]) => void;
}

/** One signal per stage, so the radar can show how far the practice call has gone. */
const stageSignals = (upTo: number) => SIGNALS.filter((s) => s.stage >= 1 && s.stage <= upTo && !s.contradiction).map((s) => s.id);

export function Practice({ onDone, onUpdate }: Props) {
  const [lines, setLines] = useState<CallLine[]>([{ who: 'caller', text: PRACTICE[0].scammer }]);
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<PracticeReply | null>(null);
  const [score, setScore] = useState(0);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const finished = turn >= PRACTICE.length;
  const current = PRACTICE[Math.min(turn, PRACTICE.length - 1)];
  const radar = analyze(stageSignals(finished ? 6 : current.stage));

  const radarKey = radar.stage;
  useEffect(() => {
    onUpdate?.(analyze(stageSignals(finished ? 6 : current.stage)), lines);
  }, [radarKey, finished, lines, onUpdate]);

  useEffect(() => {
    if (picked) feedbackRef.current?.focus();
  }, [picked]);

  const choose = (r: PracticeReply) => {
    if (picked) return;
    setPicked(r);
    setLines((l) => [...l, { who: 'you', text: r.text }]);
    if (r.safe) {
      setScore((s) => s + 1);
      sounds.success();
      confetti(50);
    } else {
      sounds.wrong();
    }
  };

  const next = () => {
    setPicked(null);
    const n = turn + 1;
    if (n >= PRACTICE.length && score >= PRACTICE.length - 2) {
      confetti(220);
      sounds.success();
    }
    if (n < PRACTICE.length) setLines((l) => [...l, { who: 'caller', text: PRACTICE[n].scammer }]);
    setTurn(n);
    window.scrollTo(0, 0);
  };

  if (finished) {
    const perfect = score === PRACTICE.length;
    return (
      <div className="space-y-5">
        <section className="bubble-in rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-center shadow-lg" aria-live="polite">
          <p className="text-6xl" aria-hidden="true">
            {perfect ? '🏆' : score >= 4 ? '💪' : '📚'}
          </p>
          <h1 className="mt-2 text-3xl font-black text-white">
            You chose the safe answer {score} of {PRACTICE.length} times
          </h1>
          <p className="mt-2 text-xl text-blue-50">
            {perfect
              ? 'You would have stopped this scam. Share this practice with your parents and grandparents.'
              : 'Every safe answer has one thing in common: hang up, and check for yourself on an official number.'}
          </p>
        </section>
        <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-xl font-bold text-slate-900">Remember these 3 rules</h2>
          <ul className="mt-3 space-y-2 text-lg text-slate-700">
            <li>🚫 There is no “digital arrest”. Police never arrest over video.</li>
            <li>💸 No officer ever asks you to transfer money or share an OTP.</li>
            <li>👨‍👩‍👧 Anyone who says “don’t tell your family” is a scammer.</li>
          </ul>
        </section>
        <div className="grid gap-2 sm:grid-cols-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              'I practised spotting the "digital arrest" scam. Remember: police never arrest over video calls, and no officer asks you to transfer money. If someone calls like this, hang up and call 1930.',
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-16 items-center justify-center rounded-2xl bg-emerald-600 px-5 text-xl font-bold text-white hover:bg-emerald-500 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            Share the rules on WhatsApp
          </a>
          <button
            type="button"
            onClick={onDone}
            className="min-h-16 rounded-2xl border-2 border-slate-300 bg-white px-5 text-lg font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            Back to home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="sticky top-[4.2rem] z-10 rounded-3xl bg-slate-900 px-4 py-3 shadow-lg">
        <LiveRadar result={radar} compact />
      </div>

      <p className="text-sm font-bold uppercase tracking-wider text-amber-700">
        Practice call · Round {turn + 1} of {PRACTICE.length} · Score {score}
      </p>

      <section key={turn} className="bubble-in flex gap-3" aria-labelledby="scammer-line">
        <div aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-900 text-2xl ring-2 ring-rose-500">
          🎭
        </div>
        <div className="rounded-2xl rounded-tl-sm bg-white px-4 py-3 shadow-sm ring-1 ring-rose-200">
          <p className="text-sm font-bold uppercase tracking-wider text-rose-700">The “caller” says (practice, not real)</p>
          <p id="scammer-line" className="mt-1 text-xl font-semibold text-slate-900">
            “{current.scammer}”
          </p>
          <div className="mt-2">
            <ReadAloud text={`The caller says: ${current.scammer}. What do you say? ${current.replies.map((r, i) => `Option ${i + 1}: ${r.text}`).join('. ')}`} label="Hear the call" />
          </div>
        </div>
      </section>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-lg font-bold text-slate-900">What do you say?</legend>
        {current.replies.map((r) => {
          const state = !picked ? 'idle' : r === picked ? (r.safe ? 'right' : 'wrong') : r.safe ? 'answer' : 'dim';
          return (
            <button
              key={r.text}
              type="button"
              onClick={() => choose(r)}
              aria-disabled={picked !== null}
              className={`min-h-14 w-full rounded-2xl px-4 py-3 text-left text-lg font-semibold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                state === 'idle'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 hover:bg-blue-50'
                  : state === 'right' || state === 'answer'
                    ? 'bg-emerald-600 text-white ring-4 ring-emerald-300'
                    : state === 'wrong'
                      ? 'bg-rose-700 text-white ring-4 ring-rose-300'
                      : 'bg-slate-100 text-slate-400'
              }`}
            >
              {state === 'right' || state === 'answer' ? '✅ ' : state === 'wrong' ? '❌ ' : ''}
              {r.text}
            </button>
          );
        })}
      </fieldset>

      {picked && (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          role="status"
          className={`bubble-in rounded-2xl p-4 text-lg outline-none ${picked.safe ? 'bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400' : 'bg-rose-50 text-rose-950 ring-2 ring-rose-400'}`}
        >
          <p className="font-black">{picked.safe ? '✅ Safe answer!' : '❌ Risky. Here is why:'}</p>
          <p className="mt-1">{picked.feedback}</p>
          <div className="mt-2">
            <ReadAloud tone="light" text={`${picked.safe ? 'Safe answer.' : 'Risky answer.'} ${picked.feedback}`} label="Read aloud" />
          </div>
          {!picked.safe && (
            <p className="mt-2 text-base opacity-90">
              Safe answer: “{current.replies.find((r) => r.safe)?.text}”
            </p>
          )}
          <button
            type="button"
            onClick={next}
            className="mt-3 min-h-14 w-full rounded-2xl bg-blue-600 px-5 text-xl font-bold text-white hover:bg-blue-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
          >
            {turn + 1 < PRACTICE.length ? `Next: stage ${(current.stage + 1) as StageNumber} →` : 'See my score →'}
          </button>
        </div>
      )}
    </div>
  );
}

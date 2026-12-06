import { useEffect, useRef, useState } from 'react';
import type { RadarResult } from '../engine/types';


export interface CallLine {
  who: 'caller' | 'you';
  text: string;
}

const STRIP: Record<RadarResult['verdict'], { text: string; className: string }> = {
  STOP: { text: '✋ SCAM SCRIPT DETECTED · HANG UP', className: 'bg-rose-600 text-white' },
  CAUTION: { text: '⚠️ Scam pattern starting · be careful', className: 'bg-amber-400 text-slate-950' },
  LOW_RISK: { text: 'ℹ️ No scam signs so far', className: 'bg-sky-500 text-white' },
  NEED_INFO: { text: '📡 Radar listening…', className: 'bg-slate-700 text-slate-100' },
};

interface Props {
  lines: CallLine[];
  result: RadarResult;
  callerName?: string;
  number?: string;
}

/**
 * A simulated phone screen showing the call as the radar reads it. The number
 * is shown on purpose with a warning: caller ID can be spoofed, so the app
 * never trusts or judges the number, only the words.
 */
export function PhoneMock({ lines, result, callerName = 'Unknown caller', number = '+91 98•• ••4821' }: Props) {
  const [seconds, setSeconds] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);
  const strip = STRIP[result.verdict];

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [lines]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <section aria-label="Simulated phone call" className="mx-auto w-full max-w-[320px]">
      <div className="relative rounded-[2.6rem] bg-slate-800 p-2.5 shadow-2xl shadow-emerald-950/60 ring-1 ring-slate-600">
        <div className="relative flex h-[600px] flex-col overflow-hidden rounded-[2.1rem] bg-gradient-to-b from-slate-900 via-slate-950 to-black">
          <div aria-hidden="true" className="absolute left-1/2 top-2 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
          <div aria-hidden="true" className="flex justify-between px-6 pt-3 text-xs font-semibold text-slate-300">
            <span>9:41</span>
            <span>📶 🔋</span>
          </div>

          <div className="px-5 pt-6 text-center">
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl ${result.verdict === 'STOP' ? 'radar-pulse bg-rose-700' : 'bg-slate-700'}`} aria-hidden="true">
              👤
            </div>
            <p className="mt-2 text-xl font-bold text-white">{callerName}</p>
            <p className="text-base text-slate-300">{number}</p>
            <p className="text-sm text-emerald-300">
              <span className="sr-only">Call time </span>
              {mm}:{ss}
            </p>
            <p className="mt-1 rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">
              Caller ID can be faked. Radar judges the words, not the number.
            </p>
          </div>

          <ol ref={listRef} className="mt-3 flex-1 space-y-2 overflow-y-auto px-3 pb-2" aria-label="What was said on the call">
            {lines.length === 0 && <li className="pt-6 text-center text-sm text-slate-500">The call transcript will appear here.</li>}
            {lines.map((l, i) => (
              <li key={`${i}-${l.text}`} className={`bubble-in flex ${l.who === 'you' ? 'justify-end' : 'justify-start'}`}>
                <p
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-snug ${
                    l.who === 'you' ? 'rounded-br-sm bg-emerald-600 text-white' : 'rounded-bl-sm bg-slate-700 text-slate-50'
                  }`}
                >
                  <span className="sr-only">{l.who === 'you' ? 'You: ' : 'Caller: '}</span>
                  {l.text}
                </p>
              </li>
            ))}
          </ol>

          <p role="status" className={`mx-3 rounded-xl px-3 py-2 text-center text-sm font-black transition-colors duration-500 ${strip.className}`}>
            {strip.text}
            {result.stage ? ` · stage ${result.stage}/6` : ''}
          </p>

          <div aria-hidden="true" className="flex items-center justify-around px-8 py-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-700 text-xl">🔇</span>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-2xl shadow-lg shadow-rose-900">📞</span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-700 text-xl">🔊</span>
          </div>
        </div>
      </div>
    </section>
  );
}

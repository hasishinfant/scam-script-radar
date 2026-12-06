import type { RadarResult } from '../engine/types';
import { LiveRadar } from './LiveRadar';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

interface Props {
  /** The example call's live result, shown on the home radar. */
  demoResult: RadarResult;
  /** Start the coach, for the user's own call or (helper) for someone else's. */
  onCheck: (helper: boolean) => void;
  onOpen: (screen: 'game' | 'practice' | 'check') => void;
}

/** Home screen: the big check button, the other modes, the example radar and one-tap help. */
export function Home({ demoResult, onCheck, onOpen }: Props) {
  return (
    <div className="space-y-6 pb-24 lg:pb-6">
      <div>
        <p className="text-base text-slate-500">{greeting()} 👋</p>
        <h1 className="text-3xl font-black leading-tight text-slate-900 sm:text-4xl">Is this call real, or a scam?</h1>
        <p className="mt-1 text-lg text-slate-600">
          Status: <span className="font-bold text-emerald-600">Protected</span> · Don’t judge the voice. Read the script.
        </p>
      </div>

      <section className="flex flex-col items-center rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <button
          type="button"
          onClick={() => onCheck(false)}
          className="radar-ring flex h-44 w-44 flex-col items-center justify-center rounded-full bg-rose-500 text-white shadow-xl shadow-rose-300 ring-8 ring-rose-100 hover:bg-rose-600 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-rose-700"
        >
          <span className="text-4xl" aria-hidden="true">📞</span>
          <span className="mt-1 text-2xl font-black leading-tight">On a call?</span>
          <span className="text-base font-semibold">Check now</span>
        </button>
        <p className="mt-4 text-lg text-slate-600">Tap if someone says they are police, CBI, customs or a courier.</p>
      </section>

      <section aria-labelledby="tools-heading">
        <h2 id="tools-heading" className="mb-3 text-lg font-bold text-slate-900">What would you like to do?</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: '🎮', title: 'Play', sub: 'Red Flag Catcher', on: () => onOpen('game') },
            { icon: '👵', title: 'Check for family', sub: 'Someone else’s call', on: () => onCheck(true) },
            {
              icon: '🎭',
              title: 'Practice',
              sub: '6-round quiz',
              on: () => onOpen('practice'),
            },
            { icon: '📋', title: 'Checklist', sub: 'Tap what’s true', on: () => onOpen('check') },
          ].map((c) => (
            <button
              key={c.title}
              type="button"
              onClick={c.on}
              className="flex min-h-32 flex-col items-center justify-center rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-slate-200 hover:ring-blue-400 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              <span className="text-3xl" aria-hidden="true">{c.icon}</span>
              <span className="mt-1 text-base font-bold text-slate-900">{c.title}</span>
              <span className="text-sm text-slate-500">{c.sub}</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="radar-heading" className="rounded-3xl bg-slate-900 p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="radar-heading" className="text-lg font-bold text-white">Live scam radar</h2>
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-sm font-semibold text-emerald-300">Example call</span>
        </div>
        <LiveRadar result={demoResult} compact />
      </section>

      <section aria-labelledby="family-heading" className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <h2 id="family-heading" className="text-lg font-bold text-slate-900">Help is one tap away</h2>
          <span className="text-sm font-semibold text-blue-600">Free · 24×7</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { icon: '💬', label: 'Message family', href: `https://wa.me/?text=${encodeURIComponent('I got a suspicious call from someone claiming to be police/CBI. Please call me now.')}` },
            { icon: '🚓', label: 'Police 112', href: 'tel:112' },
            { icon: '🛡️', label: 'Cyber 1930', href: 'tel:1930' },
          ].map((a) => (
            <a
              key={a.label}
              href={a.href}
              target={a.href.startsWith('http') ? '_blank' : undefined}
              rel="noopener noreferrer"
              className="flex min-h-20 flex-col items-center justify-center rounded-2xl bg-blue-50 p-2 text-center text-sm font-bold text-blue-700 ring-1 ring-blue-100 hover:bg-blue-100 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              <span className="text-2xl" aria-hidden="true">{a.icon}</span>
              {a.label}
            </a>
          ))}
        </div>
      </section>

      <ul className="space-y-2 rounded-3xl bg-white p-5 text-lg text-slate-700 shadow-sm ring-1 ring-slate-200">
        <li>✅ You can put the caller on hold. Real officers can wait.</li>
        <li>✅ This app never asks for your OTP, PIN or bank details.</li>
        <li>✅ Nothing you type is saved.</li>
      </ul>
    </div>
  );
}

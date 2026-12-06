import { useCallback, useEffect, useState } from 'react';
import { checkCall, type CheckOutcome } from './api';
import { Coach } from './components/Coach';
import { LiveRadar } from './components/LiveRadar';
import { Practice } from './components/Practice';
import { RedFlagGame } from './components/RedFlagGame';
import { CALLER_LINES, PhoneMock, type CallLine } from './components/PhoneMock';
import { RadarResult } from './components/RadarResult';
import { SimpleAnalysis } from './components/SimpleAnalysis';
import { SignalPicker } from './components/SignalPicker';
import { analyze } from './engine/radar';
import { MAX_TEXT_LENGTH } from './engine/text';

type Screen = 'home' | 'coach' | 'check' | 'result' | 'practice' | 'game';

const primaryButton =
  'min-h-16 w-full rounded-2xl px-5 py-4 text-xl font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:opacity-60';

const IDLE = analyze([]);

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
const DEMO = ['parcel_illegal', 'transfer_to_officer', 'video_call', 'accuses_crime', 'digital_arrest', 'transfer_money'];

/** Home-screen demo: plays a typical digital-arrest call on the phone, one line every few seconds. */
function useDemoCall(active: boolean) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setStep((n) => (n + 1) % (DEMO.length + 2)), 2600);
    return () => clearInterval(t);
  }, [active]);
  const shown = DEMO.slice(0, Math.min(step, DEMO.length));
  return {
    result: analyze(shown),
    lines: shown.map((id): CallLine => ({ who: 'caller', text: CALLER_LINES[id] })),
  };
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [helperMode, setHelperMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [coachKey, setCoachKey] = useState(0);
  const [phone, setPhone] = useState<{ result: typeof IDLE; lines: CallLine[] }>({ result: IDLE, lines: [] });
  const onUpdate = useCallback((result: typeof IDLE, lines: CallLine[]) => setPhone({ result, lines }), []);
  const demo = useDemoCall(screen === 'home');
  const showPhone = screen === 'home' || screen === 'coach' || screen === 'practice';
  const phoneView = screen === 'home' ? demo : phone;

  const go = (s: Screen) => {
    setScreen(s);
    window.scrollTo(0, 0);
  };

  const start = (helper: boolean) => {
    setHelperMode(helper);
    setCoachKey((k) => k + 1);
    setPhone({ result: IDLE, lines: [] });
    go('coach');
  };

  const showReport = (o: CheckOutcome) => {
    setOutcome(o);
    go('result');
  };

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runCheck = async () => {
    setBusy(true);
    try {
      showReport(await checkCall([...selected], text));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#eef1f6] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <button
            type="button"
            onClick={() => go('home')}
            className="flex items-center gap-2 rounded-lg focus-visible:outline-4 focus-visible:outline-blue-500"
          >
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span className="whitespace-nowrap text-lg font-black text-slate-900">Scam Script Radar</span>
          </button>
          <a
            href="tel:1930"
            aria-label="Lost money? Call the cyber crime helpline 1930"
            className="ml-auto whitespace-nowrap rounded-full bg-rose-600 px-3 py-1 text-sm font-bold text-white"
          >
            <span className="hidden sm:inline">Lost money? </span>📞 1930
          </a>
        </div>
      </header>

      <div className={`mx-auto px-4 py-6 ${showPhone ? 'max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10' : 'max-w-2xl'}`}>
      <main className="min-w-0 pb-24 lg:pb-0">
        {screen === 'home' && (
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
                onClick={() => start(false)}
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
                  { icon: '🎮', title: 'Play', sub: 'Red Flag Catcher', on: () => go('game') },
                  { icon: '👵', title: 'Check for family', sub: 'Someone else’s call', on: () => start(true) },
                  {
                    icon: '🎭',
                    title: 'Practice',
                    sub: '6-round quiz',
                    on: () => {
                      setPhone({ result: IDLE, lines: [] });
                      go('practice');
                    },
                  },
                  { icon: '📋', title: 'Checklist', sub: 'Tap what’s true', on: () => go('check') },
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
              <LiveRadar result={demo.result} compact />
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
        )}

        {screen === 'coach' && (
          <Coach key={coachKey} helperMode={helperMode} onReport={showReport} onChecklist={() => go('check')} onUpdate={onUpdate} />
        )}

        {screen === 'game' && <RedFlagGame onExit={() => go('home')} />}

        {screen === 'practice' && <Practice onDone={() => go('home')} onUpdate={onUpdate} />}

        {screen === 'check' && (
          <form
            className="space-y-6 rounded-3xl bg-white p-4 text-slate-900 shadow-sm ring-1 ring-slate-200"
            onSubmit={(e) => {
              e.preventDefault();
              void runCheck();
            }}
          >
            <div>
              <h1 className="text-3xl font-extrabold">
                {helperMode ? 'What is the caller saying to them?' : 'What is the caller saying?'}
              </h1>
              <p className="mt-2 text-lg text-slate-700">Tap everything that is true. You do not need to tap all of them.</p>
            </div>

            <SignalPicker selected={selected} onToggle={toggle} />

            <div>
              <label htmlFor="what-they-said" className="block text-lg font-bold">
                Or write what they said (optional)
              </label>
              <p id="what-they-said-hint" className="text-base text-slate-700">
                Do not write your OTP, PIN or account number.
              </p>
              <textarea
                id="what-they-said"
                aria-describedby="what-they-said-hint"
                value={text}
                maxLength={MAX_TEXT_LENGTH}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                placeholder='Example: "Your FedEx parcel has drugs. I am connecting you to Mumbai police. Stay on video."'
                className="mt-2 w-full rounded-xl border-2 border-slate-400 bg-white p-3 text-lg focus:border-sky-700 focus-visible:outline-4 focus-visible:outline-sky-600"
              />
            </div>

            <div className="sticky bottom-20 -mx-4 bg-white/95 px-4 py-3 lg:bottom-0">
              <button type="submit" disabled={busy} className={`${primaryButton} bg-slate-900 text-white hover:bg-slate-800`}>
                {busy ? 'Checking…' : 'Check now'}
              </button>
            </div>
          </form>
        )}

        {screen === 'result' && outcome && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-slate-900 p-4 shadow-lg">
              <LiveRadar result={outcome.result} compact />
            </div>
            <div className="rounded-3xl bg-white p-4 text-slate-900 shadow-sm ring-1 ring-slate-200">
              <RadarResult outcome={outcome} helperMode={helperMode} onBack={() => start(helperMode)} />
            </div>
          </div>
        )}
      </main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {(
            [
              ['home', '🏠', 'Home', () => go('home')],
              ['coach', '📡', 'Check', () => start(false)],
              ['practice', '🎭', 'Practice', () => { setPhone({ result: IDLE, lines: [] }); go('practice'); }],
              ['game', '🎮', 'Play', () => go('game')],
            ] as const
          ).map(([id, icon, label, on]) => (
            <li key={id}>
              <button
                type="button"
                onClick={on}
                aria-current={screen === id ? 'page' : undefined}
                className={`flex min-h-16 w-full flex-col items-center justify-center rounded-2xl text-sm font-semibold focus-visible:outline-4 focus-visible:outline-blue-500 ${
                  screen === id ? 'bg-blue-50 text-blue-700' : 'text-slate-500'
                }`}
              >
                <span className="text-xl" aria-hidden="true">{icon}</span>
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {showPhone && (
        <aside className="hidden lg:block" aria-label={screen === 'home' ? 'Example scam call' : 'Your call, as the radar reads it'}>
          <div className="sticky top-20">
            <p className="mb-3 text-center text-sm font-bold uppercase tracking-widest text-blue-600">
              {screen === 'home' ? 'Example: how a scam call unfolds' : screen === 'practice' ? 'Practice call' : 'Your call, as the radar reads it'}
            </p>
            <PhoneMock
              lines={phoneView.lines}
              result={phoneView.result}
              callerName={screen === 'practice' || screen === 'home' ? '"Mumbai Cyber Cell"' : 'Unknown caller'}
            />
            <SimpleAnalysis result={phoneView.result} />
          </div>
        </aside>
      )}
      </div>
    </div>
  );
}

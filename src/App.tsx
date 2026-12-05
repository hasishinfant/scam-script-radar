import { useCallback, useEffect, useState } from 'react';
import { checkCall, type CheckOutcome } from './api';
import { Coach } from './components/Coach';
import { LiveRadar } from './components/LiveRadar';
import { Practice } from './components/Practice';
import { CALLER_LINES, PhoneMock, type CallLine } from './components/PhoneMock';
import { RadarResult } from './components/RadarResult';
import { SignalPicker } from './components/SignalPicker';
import { analyze } from './engine/radar';
import { MAX_TEXT_LENGTH } from './engine/text';

type Screen = 'home' | 'coach' | 'check' | 'result' | 'practice';

const primaryButton =
  'min-h-16 w-full rounded-2xl px-5 py-4 text-xl font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-60';

const IDLE = analyze([]);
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
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950 px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <button
            type="button"
            onClick={() => go('home')}
            className="flex items-center gap-2 rounded-lg focus-visible:outline-4 focus-visible:outline-emerald-400"
          >
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span className="text-lg font-bold text-white">Scam Script Radar</span>
          </button>
          <a href="tel:1930" className="ml-auto rounded-full bg-rose-600 px-3 py-1 text-sm font-bold text-white">
            Lost money? 1930
          </a>
        </div>
      </header>

      <div className={`mx-auto px-4 py-6 ${showPhone ? 'max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10' : 'max-w-2xl'}`}>
      <main className="min-w-0">
        {screen === 'home' && (
          <div className="space-y-7">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-6 ring-1 ring-slate-800">
              <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Don’t judge the voice. Read the script.</p>
              <h1 className="mt-2 text-3xl font-black leading-tight text-white sm:text-4xl">
                Someone says they are police, CBI or customs?
              </h1>
              <p className="mt-3 text-xl text-slate-300">
                AI can fake any face or voice. It can’t fake what a real officer would never ask. I’ll find which step of the
                <strong className="text-white"> “digital arrest” scam</strong> you are in, and warn you what they will do next.
              </p>
              <div className="mt-6">
                <LiveRadar result={demo.result} />
              </div>
            </div>

            <div className="space-y-3">
              <button type="button" onClick={() => start(false)} className={`${primaryButton} bg-rose-600 text-white shadow-lg shadow-rose-900/50 hover:bg-rose-500`}>
                📞 I am on a call right now
              </button>
              <button
                type="button"
                onClick={() => start(true)}
                className={`${primaryButton} border-2 border-slate-600 bg-slate-900 text-white hover:bg-slate-800`}
              >
                👵 I am checking for someone else
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhone({ result: IDLE, lines: [] });
                  go('practice');
                }}
                className={`${primaryButton} border-2 border-amber-400 bg-amber-950/40 text-amber-100 hover:bg-amber-950`}
              >
                🎭 Practice a scam call (2 minutes)
              </button>
            </div>

            <ol className="grid gap-3 sm:grid-cols-3" aria-label="How it works">
              {[
                ['1', 'Answer 3–6 quick taps', 'Each question is the scammer’s predicted next move.'],
                ['2', 'Watch the radar', 'See the scam stage light up live, from bait to money.'],
                ['3', 'Get your exit line', 'The fact that breaks their story, what to say, and alert family.'],
              ].map(([n, t, d]) => (
                <li key={n} className="rounded-2xl bg-slate-900 p-4 ring-1 ring-slate-800">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 font-black text-slate-950">{n}</span>
                  <p className="mt-2 font-bold text-white">{t}</p>
                  <p className="text-base text-slate-400">{d}</p>
                </li>
              ))}
            </ol>

            <ul className="space-y-2 rounded-2xl bg-slate-900 p-5 text-lg text-slate-200 ring-1 ring-slate-800">
              <li>✔ You can put the caller on hold. Real officers can wait.</li>
              <li>✔ This app never asks for your OTP, PIN or bank details.</li>
              <li>✔ Nothing you type is saved.</li>
            </ul>
          </div>
        )}

        {screen === 'coach' && (
          <Coach key={coachKey} helperMode={helperMode} onReport={showReport} onChecklist={() => go('check')} onUpdate={onUpdate} />
        )}

        {screen === 'practice' && <Practice onDone={() => go('home')} onUpdate={onUpdate} />}

        {screen === 'check' && (
          <form
            className="space-y-6 rounded-3xl bg-slate-100 p-4 text-slate-900"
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

            <div className="sticky bottom-0 -mx-4 bg-slate-100/95 px-4 py-3">
              <button type="submit" disabled={busy} className={`${primaryButton} bg-slate-900 text-white hover:bg-slate-800`}>
                {busy ? 'Checking…' : 'Check now'}
              </button>
            </div>
          </form>
        )}

        {screen === 'result' && outcome && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-slate-900 p-4 ring-1 ring-slate-800">
              <LiveRadar result={outcome.result} compact />
            </div>
            <div className="rounded-3xl bg-slate-100 p-4 text-slate-900">
              <RadarResult outcome={outcome} helperMode={helperMode} onBack={() => start(helperMode)} />
            </div>
          </div>
        )}
      </main>
      {showPhone && (
        <aside className="hidden lg:block" aria-label={screen === 'home' ? 'Example scam call' : 'Your call, as the radar reads it'}>
          <div className="sticky top-6">
            <p className="mb-3 text-center text-sm font-bold uppercase tracking-widest text-emerald-300">
              {screen === 'home' ? 'Example: how a scam call unfolds' : screen === 'practice' ? 'Practice call' : 'Your call, as the radar reads it'}
            </p>
            <PhoneMock
              lines={phoneView.lines}
              result={phoneView.result}
              callerName={screen === 'practice' || screen === 'home' ? '"Mumbai Cyber Cell"' : 'Unknown caller'}
            />
          </div>
        </aside>
      )}
      </div>
    </div>
  );
}

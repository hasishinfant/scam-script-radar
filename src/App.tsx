import { useState } from 'react';
import { checkCall, type CheckOutcome } from './api';
import { RadarResult } from './components/RadarResult';
import { SignalPicker } from './components/SignalPicker';
import { MAX_TEXT_LENGTH } from './engine/text';

type Screen = 'home' | 'check' | 'result';

const primaryButton =
  'min-h-16 w-full rounded-2xl px-5 py-4 text-xl font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-60';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [helperMode, setHelperMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);

  const start = (helper: boolean) => {
    setHelperMode(helper);
    setScreen('check');
    window.scrollTo(0, 0);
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
      setOutcome(await checkCall([...selected], text));
      setScreen('result');
      window.scrollTo(0, 0);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-slate-900 px-4 py-3 text-white">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <img src="/favicon.svg" alt="" width={28} height={28} />
          <span className="text-lg font-bold">Scam Script Radar</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">
        {screen === 'home' && (
          <div className="space-y-6">
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
              Is someone saying they are police, CBI or customs?
            </h1>
            <p className="text-xl text-slate-800">
              Check in 30 seconds if it is the <strong>“digital arrest”</strong> scam, and see what the scammer will ask
              for next.
            </p>
            <div className="space-y-3">
              <button type="button" onClick={() => start(false)} className={`${primaryButton} bg-rose-700 text-white hover:bg-rose-800`}>
                I am on a call right now
              </button>
              <button
                type="button"
                onClick={() => start(true)}
                className={`${primaryButton} border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-50`}
              >
                I am checking for someone else
              </button>
            </div>
            <ul className="space-y-2 rounded-2xl bg-white p-5 text-lg shadow-sm ring-1 ring-slate-200">
              <li>✔ You can put the caller on hold. Real officers can wait.</li>
              <li>✔ This app never asks for your OTP, PIN or bank details.</li>
              <li>✔ Nothing you type is saved.</li>
            </ul>
          </div>
        )}

        {screen === 'check' && (
          <form
            className="space-y-6"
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
          <RadarResult outcome={outcome} helperMode={helperMode} onBack={() => setScreen('check')} />
        )}
      </main>
    </div>
  );
}

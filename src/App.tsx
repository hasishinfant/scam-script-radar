import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { CheckOutcome } from './api';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Home } from './components/Home';
import { LiveRadar } from './components/LiveRadar';
import { PhoneMock, type CallLine } from './components/PhoneMock';
import { SimpleAnalysis } from './components/SimpleAnalysis';
import { analyze } from './engine/radar';
import { useDemoCall } from './useDemoCall';

/*
 * Screens other than Home are split into their own files and downloaded only
 * when opened, so the first page load stays small. The coach and the report are
 * the urgent path for someone on a scam call, so they are fetched in the
 * background right after the home screen appears.
 */
const loadCoach = () => import('./components/Coach');
const loadReport = () => import('./components/RadarResult');
const Coach = lazy(() => loadCoach().then((m) => ({ default: m.Coach })));
const RadarResult = lazy(() => loadReport().then((m) => ({ default: m.RadarResult })));
const Checklist = lazy(() => import('./components/Checklist').then((m) => ({ default: m.Checklist })));
const Practice = lazy(() => import('./components/Practice').then((m) => ({ default: m.Practice })));
const RedFlagGame = lazy(() => import('./components/RedFlagGame').then((m) => ({ default: m.RedFlagGame })));

type Screen = 'home' | 'coach' | 'check' | 'result' | 'practice' | 'game';

const IDLE = analyze([]);

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [helperMode, setHelperMode] = useState(false);
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [coachKey, setCoachKey] = useState(0);
  const [phone, setPhone] = useState<{ result: typeof IDLE; lines: CallLine[] }>({ result: IDLE, lines: [] });
  const onUpdate = useCallback((result: typeof IDLE, lines: CallLine[]) => setPhone({ result, lines }), []);
  const demo = useDemoCall(screen === 'home');
  const showPhone = screen === 'home' || screen === 'coach' || screen === 'practice';
  const phoneView = screen === 'home' ? demo : phone;

  useEffect(() => {
    const t = setTimeout(() => {
      // Warm-up only: if it fails, the screen tries again (and the error boundary helps) when opened.
      loadCoach().catch(() => {});
      loadReport().catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, []);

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

  const startPractice = () => {
    setPhone({ result: IDLE, lines: [] });
    go('practice');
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
        {/* A fresh check (new coachKey) also clears a crash, even when the screen name stays "coach". */}
        <ErrorBoundary key={`${screen}-${coachKey}`} onHome={() => go('home')}>
        <Suspense
          fallback={
            <p role="status" className="rounded-3xl bg-white p-6 text-center text-lg text-slate-600 shadow-sm ring-1 ring-slate-200">
              Loading…
            </p>
          }
        >
        {screen === 'home' && (
          <Home demoResult={demo.result} onCheck={start} onOpen={(s) => (s === 'practice' ? startPractice() : go(s))} />
        )}

        {screen === 'coach' && (
          <Coach key={coachKey} helperMode={helperMode} onReport={showReport} onChecklist={() => go('check')} onUpdate={onUpdate} />
        )}

        {screen === 'game' && <RedFlagGame onExit={() => go('home')} />}

        {screen === 'practice' && <Practice onDone={() => go('home')} onUpdate={onUpdate} />}

        {screen === 'check' && (
          <Checklist helperMode={helperMode} onReport={showReport} />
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
        </Suspense>
        </ErrorBoundary>
      </main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {(
            [
              ['home', '🏠', 'Home', () => go('home')],
              ['coach', '📡', 'Check', () => start(false)],
              ['practice', '🎭', 'Practice', startPractice],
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

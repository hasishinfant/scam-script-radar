import { useEffect, useRef, useState } from 'react';
import { confetti, sounds } from '../celebrate';
import {
  LEVEL_SIZE,
  LEVELS,
  levelName,
  newGame,
  nextLevel,
  resume,
  START_LIVES,
  step,
  tap,
  type Drop,
  type GameState,
} from '../engine/game';
import { STAGES } from '../engine/script';
import type { StageNumber } from '../engine/types';
import { ReadAloud } from './ReadAloud';

interface Props {
  onExit: () => void;
}

const BEST_KEY = 'ssr-red-flag-best';
const SKY: Record<number, string> = {
  1: 'from-sky-100 via-sky-50 to-blue-200',
  2: 'from-indigo-100 via-sky-50 to-sky-200',
  3: 'from-violet-100 via-indigo-50 to-indigo-200',
  4: 'from-amber-100 via-orange-50 to-orange-200',
  5: 'from-orange-100 via-rose-50 to-rose-200',
  6: 'from-rose-100 via-rose-50 to-rose-300',
};

const button =
  'min-h-14 rounded-2xl px-5 text-lg font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500';

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

interface Pop {
  id: number;
  lane: 0 | 1;
  y: number;
}

/** Red Flag Catcher: tap the scam lines before they reach your savings. */
export function RedFlagGame({ onExit }: Props) {
  const [game, setGame] = useState<GameState | null>(null);
  const [relaxed, setRelaxed] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const [pops, setPops] = useState<Pop[]>([]);
  const [best, setBest] = useState(readBest);
  const [announce, setAnnounce] = useState('');
  const popId = useRef(0);

  const status = game?.status;

  // Game loop: advance the pure engine on every animation frame while playing.
  useEffect(() => {
    if (status !== 'playing' || userPaused) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      setGame((g) => (g ? step(g, dt, relaxed) : g));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [status, userPaused, relaxed]);

  // Pause automatically when the tab is hidden.
  useEffect(() => {
    const onHide = () => document.hidden && setUserPaused(true);
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // Sounds, celebrations and screen-reader announcements on each status change.
  useEffect(() => {
    if (!game) return;
    if (status === 'paused') {
      sounds.wrong();
      setAnnounce(game.event?.type === 'missed' ? 'A scam got through. You lost a life.' : 'That one was normal. You lost a life.');
    } else if (status === 'level_clear') {
      sounds.success();
      confetti(60);
      setAnnounce(`Level ${game.level} cleared.`);
    } else if (status === 'won' || status === 'over') {
      if (status === 'won') {
        sounds.success();
        confetti(220);
      }
      if (game.score > best) {
        setBest(game.score);
        try {
          localStorage.setItem(BEST_KEY, String(game.score));
        } catch {
          /* storage unavailable */
        }
      }
      setAnnounce(status === 'won' ? `You won with ${game.score} points.` : `Game over. ${game.score} points.`);
    } else if (status === 'playing') {
      setAnnounce(`Level ${game.level} of ${LEVELS}: ${levelName(game.level)}.`);
    }
  }, [status, game?.level]);

  const start = () => {
    window.scrollTo(0, 0);
    setUserPaused(false);
    setPops([]);
    setGame(newGame());
  };

  const onTap = (d: Drop) => {
    if (d.line.scam) {
      sounds.pop();
      const id = ++popId.current;
      setPops((p) => [...p, { id, lane: d.lane, y: d.y }]);
      setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 800);
    }
    setGame((g) => (g ? tap(g, d.key) : g));
  };

  if (!game) {
    return (
      <div className="space-y-5">
        <section className="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-lg">
          <p className="text-sm font-bold uppercase tracking-widest text-blue-100">Game · 3 minutes</p>
          <h1 className="mt-1 text-4xl font-black">🚩 Red Flag Catcher</h1>
          <p className="mt-2 text-xl text-blue-50">
            Caller lines fall from the sky. Tap the scam red flags before they reach your savings. Let the normal ones fall.
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-2" aria-label="How to play">
          <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="font-bold text-rose-700">👆 Tap it: a red flag</p>
            <p className="mt-2 rounded-2xl bg-slate-50 p-3 text-lg ring-1 ring-slate-200">📞 “You are under digital arrest. Do not disconnect.”</p>
          </div>
          <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="font-bold text-emerald-700">👋 Let it fall: normal</p>
            <p className="mt-2 rounded-2xl bg-slate-50 p-3 text-lg ring-1 ring-slate-200">📞 “Hi Ma, I’ll reach home by 7. Keep dinner ready!”</p>
          </div>
        </section>

        <ul className="space-y-1 rounded-3xl bg-white p-5 text-lg text-slate-700 shadow-sm ring-1 ring-slate-200">
          <li>❤️ You have {START_LIVES} lives. A missed scam or a wrong tap costs one.</li>
          <li>📈 {LEVELS} levels, one for each step of the “digital arrest” scam. It gets faster.</li>
          <li>💡 Every mistake shows you the real fact, so you learn as you play.</li>
        </ul>

        <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-3xl bg-white px-5 py-3 shadow-sm ring-1 ring-slate-200">
          <span>
            <span className="block text-lg font-bold text-slate-900">🐢 Relaxed speed</span>
            <span className="text-base text-slate-500">Slower lines, more time to read. Good for a first game.</span>
          </span>
          <input type="checkbox" checked={relaxed} onChange={(e) => setRelaxed(e.target.checked)} className="h-7 w-7 accent-blue-600" />
        </label>

        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={start} className={`${button} bg-blue-600 text-xl text-white hover:bg-blue-700`}>
            ▶ Start game
          </button>
          <button type="button" onClick={onExit} className={`${button} border-2 border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}>
            Back home
          </button>
        </div>
        {best > 0 && <p className="text-center text-lg text-slate-600">🏆 Your best score: <strong>{best}</strong></p>}
      </div>
    );
  }

  if (status === 'won' || status === 'over') {
    const won = status === 'won';
    const share = `I scored ${game.score} in Red Flag Catcher, a game about spotting "digital arrest" scams. Remember: police never arrest anyone over a video call, and no officer asks you to transfer money. Hang up and call 1930.`;
    return (
      <div className="space-y-5" aria-live="polite">
        <section className={`bubble-in rounded-3xl p-6 text-center text-white shadow-lg ${won ? 'bg-gradient-to-br from-emerald-500 to-teal-700' : 'bg-gradient-to-br from-slate-700 to-slate-900'}`}>
          <p className="text-7xl" aria-hidden="true">{won ? '🏆' : '💪'}</p>
          <h1 className="mt-2 text-3xl font-black">{won ? 'You protected your savings!' : 'Good try! Play again?'}</h1>
          <p className="mt-1 text-xl">
            Score <strong>{game.score}</strong>
            {game.score >= best && game.score > 0 ? ' · New best! 🎉' : ` · Best ${best}`}
          </p>
        </section>
        <dl className="grid grid-cols-3 gap-3 text-center">
          {[
            ['🚩', 'Red flags caught', game.caught],
            ['💸', 'Scams missed', game.missed],
            ['⚠️', 'Wrong taps', game.falseAlarms],
          ].map(([icon, label, value]) => (
            <div key={label as string} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <dt className="text-sm font-semibold text-slate-500">
                <span aria-hidden="true">{icon} </span>
                {label}
              </dt>
              <dd className="text-3xl font-black text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-xl font-bold text-slate-900">Remember on a real call</h2>
          <ul className="mt-2 space-y-1 text-lg text-slate-700">
            <li>🚫 There is no “digital arrest”. Police never arrest over video.</li>
            <li>💸 No officer asks you to transfer money or share an OTP.</li>
            <li>👨‍👩‍👧 “Don’t tell your family” means it is a scam. Tell them.</li>
          </ul>
        </section>
        <div className="grid gap-2 sm:grid-cols-3">
          <button type="button" onClick={start} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
            ↻ Play again
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(share)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${button} flex items-center justify-center bg-emerald-600 text-white hover:bg-emerald-700`}
          >
            Share on WhatsApp
          </a>
          <button type="button" onClick={onExit} className={`${button} border-2 border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}>
            Back home
          </button>
        </div>
      </div>
    );
  }

  const event = game.event;
  const nextStage = Math.min(game.level + 1, 6) as StageNumber;

  return (
    <div className="space-y-3">
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* Heads-up display */}
      <div className="flex items-center gap-3 rounded-3xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
        <span className="text-2xl tracking-tight" aria-label={`${game.lives} of ${START_LIVES} lives left`}>
          {Array.from({ length: START_LIVES }, (_, i) => (i < game.lives ? '❤️' : '🤍')).join('')}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-slate-900">
            Level {game.level}/{LEVELS} · {levelName(game.level)}
          </p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
            <div className="h-full rounded-full bg-blue-500 transition-all duration-300" style={{ width: `${(game.resolved / LEVEL_SIZE) * 100}%` }} />
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-slate-900" aria-label={`Score ${game.score}`}>{game.score}</p>
          {game.streak >= 2 && <p className="text-sm font-bold text-orange-600">🔥 x{game.streak}</p>}
        </div>
        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          disabled={status !== 'playing'}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl hover:bg-slate-200 disabled:opacity-40 focus-visible:outline-4 focus-visible:outline-blue-500"
          aria-label={userPaused ? 'Resume game' : 'Pause game'}
        >
          {userPaused ? '▶' : '⏸'}
        </button>
      </div>

      {/* Playfield */}
      <div className={`relative h-[62vh] min-h-[440px] max-h-[640px] overflow-hidden rounded-3xl bg-gradient-to-b ${SKY[game.level]} shadow-inner ring-1 ring-slate-200`}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="cloud absolute left-[8%] top-[12%] text-5xl opacity-70">☁️</span>
          <span className="cloud cloud-slow absolute right-[10%] top-[32%] text-6xl opacity-60">☁️</span>
          <span className="cloud absolute left-[40%] top-[58%] text-4xl opacity-50">☁️</span>
        </div>

        <div className="absolute inset-x-2 top-2 bottom-16">
          {game.drops.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => onTap(d)}
              aria-label={`Caller says: ${d.line.text}. Tap if this is a scam.`}
              className="absolute w-[48%] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              style={{ left: d.lane === 0 ? '0%' : '52%', top: `${d.y * 100}%`, transform: `translateY(-${d.y * 100}%)` }}
            >
              <span className="sway flex items-start gap-2 rounded-2xl bg-white px-3 py-2.5 text-left text-[15px] font-semibold leading-snug text-slate-900 shadow-lg ring-1 ring-slate-200 hover:ring-4 hover:ring-blue-300 sm:text-lg">
                <span aria-hidden="true">📞</span>
                <span>{d.line.text}</span>
              </span>
            </button>
          ))}
          {pops.map((p) => (
            <span
              key={p.id}
              aria-hidden="true"
              className="pop-up pointer-events-none absolute w-[48%] text-center text-2xl font-black text-rose-600"
              style={{ left: p.lane === 0 ? '0%' : '52%', top: `${p.y * 100}%` }}
            >
              🚩 +10
            </span>
          ))}
        </div>

        <div
          aria-hidden="true"
          className={`absolute inset-x-0 bottom-0 flex h-14 items-center justify-center gap-2 bg-gradient-to-t from-emerald-700 to-emerald-500 text-lg font-black text-white ${event?.type === 'missed' ? 'shake' : ''}`}
        >
          🏦 Your savings 💰💰💰
        </div>

        {(userPaused || status === 'paused' || status === 'level_clear') && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
            {status === 'paused' && event && (
              <div role="alertdialog" aria-labelledby="ev-title" className="bubble-in w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
                <p id="ev-title" className={`text-2xl font-black ${event.type === 'missed' ? 'text-rose-700' : 'text-amber-700'}`}>
                  {event.type === 'missed' ? '💸 A scam got through!' : '⚠️ That one was normal'}
                </p>
                <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-lg text-slate-900 ring-1 ring-slate-200">📞 “{event.line.text}”</p>
                <p className="mt-3 text-lg text-slate-800">
                  <strong>{event.type === 'missed' ? 'Why it’s a scam: ' : 'Why it’s OK: '}</strong>
                  {event.line.why}
                </p>
                <div className="mt-3">
                  <ReadAloud text={`${event.line.text}. ${event.line.why}`} label="Read aloud" />
                </div>
                <button type="button" autoFocus onClick={() => setGame((g) => (g ? resume(g) : g))} className={`${button} mt-4 w-full bg-blue-600 text-white hover:bg-blue-700`}>
                  {game.lives > 0 ? `Continue (${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left)` : 'See my score'}
                </button>
              </div>
            )}
            {status === 'level_clear' && (
              <div className="bubble-in w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
                <p className="text-5xl" aria-hidden="true">✅</p>
                <p className="mt-2 text-2xl font-black text-slate-900">Level {game.level} cleared!</p>
                <p className="mt-3 text-lg text-slate-700">
                  <strong>Next: {STAGES[nextStage].name}.</strong> {STAGES[nextStage].meaning}
                </p>
                <button type="button" autoFocus onClick={() => {
                    window.scrollTo(0, 0);
                    setGame((g) => (g ? nextLevel(g) : g));
                  }} className={`${button} mt-4 w-full bg-blue-600 text-white hover:bg-blue-700`}>
                  Start level {game.level + 1} →
                </button>
              </div>
            )}
            {userPaused && status === 'playing' && (
              <div className="bubble-in w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
                <p className="text-2xl font-black text-slate-900">⏸ Paused</p>
                <div className="mt-4 grid gap-2">
                  <button type="button" autoFocus onClick={() => setUserPaused(false)} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
                    ▶ Resume
                  </button>
                  <button type="button" onClick={() => setGame(null)} className={`${button} border-2 border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}>
                    Quit game
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="text-center text-base text-slate-500">Tap the red flags before they reach your savings. Let normal lines pass.</p>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { checkCall, type CheckOutcome } from '../api';
import { mergeSignals, nextQuestion, type CoachOption, type CoachQuestion, type SignalMerge } from '../engine/coach';
import { analyze } from '../engine/radar';
import { getSignal, STAGES } from '../engine/script';
import { MAX_TEXT_LENGTH } from '../engine/text';
import type { RadarResult } from '../engine/types';
import { LiveRadar } from './LiveRadar';
import { ReadAloud } from './ReadAloud';
import { sounds } from '../celebrate';
import type { CallLine } from './PhoneMock';
import { CALLER_LINES } from '../engine/callerLines';

interface Message {
  id: number;
  from: 'coach' | 'user';
  tone?: 'warn' | 'fact' | 'stage';
  text: string;
  note?: string;
}

interface Props {
  helperMode: boolean;
  onReport: (outcome: CheckOutcome) => void;
  onChecklist: () => void;
  /** Reports the live result and simulated call transcript (for the phone view). */
  onUpdate?: (result: RadarResult, lines: CallLine[]) => void;
}

const pill =
  'min-h-14 w-full rounded-2xl px-4 py-3 text-left text-lg font-semibold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500';

let nextId = 1;
const msg = (m: Omit<Message, 'id'>): Message => ({ ...m, id: nextId++ });

/** What changed between two radar results, said in the coach's voice. */
function reactions(prev: RadarResult, next: RadarResult): Message[] {
  const out: Message[] = [];
  if (next.stage && next.stage !== prev.stage) {
    out.push(
      msg({
        from: 'coach',
        tone: 'stage',
        text: `This is stage ${next.stage} of 6 of the scam: "${STAGES[next.stage].name}". ${STAGES[next.stage].meaning}`,
      }),
    );
  }
  const known = new Set(prev.facts.map((f) => f.id));
  for (const f of next.facts) {
    if (!known.has(f.id)) out.push(msg({ from: 'coach', tone: 'fact', text: f.text, note: `Source: ${f.source}` }));
  }
  return out;
}

export function Coach({ helperMode, onReport, onChecklist, onUpdate }: Props) {
  const [lines, setLines] = useState<CallLine[]>([]);
  const [signals, setSignals] = useState<string[]>([]);
  const [asked, setAsked] = useState<string[]>([]);
  const [quotes, setQuotes] = useState<string[]>([]);
  const [mode, setMode] = useState<CheckOutcome['mode']>('taps');
  const [stopOpen, setStopOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => [
    msg({
      from: 'coach',
      text: helperMode
        ? 'Hi, I am your Scam Radar. Tell me what the caller is saying to them. Tap the answers; it takes about 30 seconds.'
        : 'Hi, I am your Scam Radar. You can put the caller on hold; real officers can wait. Tap the answers; it takes about 30 seconds.',
    }),
  ]);

  const result = useMemo(() => analyze(signals), [signals]);
  /**
   * The latest signals, updated at once. Gemini can take seconds to answer, and the
   * user may tap answers meanwhile; merging from this ref (not from the render that
   * started the request) makes sure no tapped answer is lost.
   */
  const signalsRef = useRef<string[]>([]);
  const question = useMemo(() => nextQuestion(signals, asked), [signals, asked]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stopHeadingRef = useRef<HTMLHeadingElement>(null);
  const stopDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, question]);

  useEffect(() => {
    onUpdate?.(result, lines);
  }, [result, lines, onUpdate]);

  // Native modal dialog: keeps keyboard focus inside and closes on Escape.
  useEffect(() => {
    const dialog = stopDialogRef.current;
    if (!dialog) return;
    if (stopOpen && !dialog.open) {
      dialog.showModal();
      stopHeadingRef.current?.focus();
    } else if (!stopOpen && dialog.open) {
      dialog.close();
    }
  }, [stopOpen]);

  /** Save a merge, add the coach's reactions and open the STOP card when it first turns red. */
  const commit = (m: SignalMerge, userMessages: Message[], extra: Message[] = []) => {
    signalsRef.current = m.merged;
    setMessages((list) => [...list, ...userMessages, ...extra, ...reactions(m.prev, m.next)]);
    setSignals(m.merged);
    if (m.turnedStop) {
      setStopOpen(true);
      sounds.alarm();
    }
  };

  const answer = (q: CoachQuestion, o: CoachOption) => {
    setAsked((a) => [...a, q.id]);
    const heard = o.signals.filter((id) => CALLER_LINES[id] && !signalsRef.current.includes(id)).map((id) => ({ who: 'caller' as const, text: CALLER_LINES[id] }));
    if (heard.length) setLines((l) => [...l, ...heard.slice(0, 1)]);
    const said = [msg({ from: 'coach', text: q.ask }), msg({ from: 'user', text: o.label })];
    commit(mergeSignals(signalsRef.current, o.signals), said, o.signals.length === 0 ? [msg({ from: 'coach', tone: 'warn', text: q.warnAhead })] : []);
  };

  const sendText = async (e: FormEvent) => {
    e.preventDefault();
    const said = text.trim();
    if (!said || busy) return;
    setBusy(true);
    try {
      const outcome = await checkCall([], said);
      setMode(outcome.mode);
      setQuotes((q) => [...new Set([...q, ...outcome.quotes])]);
      // Merge onto the latest list (read after the await), so taps made meanwhile are kept.
      const merge = mergeSignals(signalsRef.current, outcome.result.signalIds);
      const labels = merge.added.map((id) => getSignal(id)?.label).filter(Boolean);
      const how = outcome.mode === 'ai' ? 'Read with Google Gemini + rules.' : 'Read with built-in rules.';
      const reply =
        labels.length > 0
          ? msg({
              from: 'coach',
              text: `I noticed: ${labels.join('; ')}.`,
              note: [outcome.quotes.length ? `Their words: "${outcome.quotes.join('", "')}".` : '', how].filter(Boolean).join(' '),
            })
          : msg({ from: 'coach', text: 'I could not match that to the scam script. Try answering the questions below.', note: how });
      commit(merge, [msg({ from: 'user', text: said })], [reply]);
      setLines((l) => [...l, { who: 'caller', text: said }]);
      setText('');
    } finally {
      setBusy(false);
    }
  };

  const report = () => onReport({ result, quotes, mode });
  const isWarning = result.verdict === 'STOP' || result.verdict === 'CAUTION';

  return (
    <div className="space-y-4">
      <div className="sticky top-[4.2rem] z-10 rounded-3xl bg-slate-900 px-4 py-3 shadow-lg">
        <LiveRadar result={result} compact />
      </div>

      <ol className="space-y-3" aria-label="Conversation with Scam Radar">
        {messages.map((m) => (
          <li key={m.id} className={`bubble-in flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-lg leading-snug ${
                m.from === 'user'
                  ? 'rounded-br-sm bg-blue-600 text-white'
                  : m.tone === 'fact'
                    ? 'rounded-bl-sm border-2 border-rose-300 bg-rose-50 text-rose-950'
                    : m.tone === 'warn'
                      ? 'rounded-bl-sm border-2 border-amber-300 bg-amber-50 text-amber-950'
                      : m.tone === 'stage'
                        ? 'rounded-bl-sm bg-indigo-50 text-indigo-950 ring-1 ring-indigo-200'
                        : 'rounded-bl-sm bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
              }`}
            >
              {m.tone === 'fact' && <p className="text-sm font-bold uppercase tracking-wider text-rose-700">🚨 The truth</p>}
              {m.tone === 'warn' && <p className="text-sm font-bold uppercase tracking-wider text-amber-700">👀 Watch for this next</p>}
              {m.tone === 'stage' && <p className="text-sm font-bold uppercase tracking-wider text-indigo-700">📡 Radar update</p>}
              <p>{m.text}</p>
              {m.note && <p className="mt-1 text-sm opacity-80">{m.note}</p>}
            </div>
          </li>
        ))}
      </ol>

      {question ? (
        <section aria-labelledby="coach-q" className="bubble-in rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200" key={question.id}>
          <p className="text-sm font-bold uppercase tracking-wider text-blue-600">Question · checking stage {question.stage} of 6</p>
          <h2 id="coach-q" className="mt-1 text-xl font-bold text-slate-900">
            {question.ask}
          </h2>
          <div className="mt-2">
            <ReadAloud
              text={`${question.ask} Your choices: ${question.options.map((o) => o.label).join('. ')}.`}
              label="Read question aloud"
            />
          </div>
          <div className="mt-3 grid gap-2">
            {question.options.map((o) => (
              <button
                key={o.label}
                type="button"
                onClick={() => answer(question, o)}
                className={`${pill} ${
                  o.signals.length === 0 || o.signals.includes('asked_nothing')
                    ? 'border-2 border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    : 'bg-blue-50 text-slate-900 ring-1 ring-blue-100 hover:bg-blue-100'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="bubble-in rounded-3xl bg-white p-4 text-lg text-slate-900 shadow-sm ring-1 ring-slate-200">
          {isWarning ? 'I have seen enough. Here is what to do now.' : 'That is everything I need to ask.'}
        </section>
      )}

      <form onSubmit={sendText} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <label htmlFor="said" className="block text-lg font-bold text-slate-900">
          Or type what the caller said
        </label>
        <p id="said-hint" className="text-base text-slate-500">
          Do not type your OTP, PIN or account number.
        </p>
        <div className="mt-2 flex gap-2">
          <input
            id="said"
            aria-describedby="said-hint"
            value={text}
            maxLength={MAX_TEXT_LENGTH}
            onChange={(e) => setText(e.target.value)}
            placeholder='e.g. "You are under digital arrest, do not tell anyone"'
            className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-slate-300 bg-slate-50 px-4 text-lg text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="min-h-14 rounded-2xl bg-blue-600 px-5 text-lg font-bold text-white hover:bg-blue-700 disabled:opacity-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
          >
            {busy ? 'Reading…' : 'Send'}
          </button>
        </div>
      </form>

      <div className="grid gap-2 pb-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={report}
          disabled={result.verdict === 'NEED_INFO'}
          className="min-h-16 rounded-2xl bg-rose-600 px-5 text-xl font-bold text-white hover:bg-rose-500 disabled:bg-slate-300 disabled:text-slate-600 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
        >
          What do I do now? →
        </button>
        <button
          type="button"
          onClick={onChecklist}
          className="min-h-16 rounded-2xl border-2 border-slate-300 bg-white px-5 text-lg font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          Prefer a checklist?
        </button>
      </div>
      <div ref={bottomRef} />

      <dialog
        ref={stopDialogRef}
        role="alertdialog"
        aria-labelledby="stop-title"
        onClose={() => setStopOpen(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl bg-transparent p-0 backdrop:bg-black/70"
      >
          <div className="bubble-in w-full rounded-3xl bg-rose-700 p-6 text-white shadow-2xl ring-4 ring-rose-300">
            <h2 id="stop-title" ref={stopHeadingRef} tabIndex={-1} className="text-3xl font-black leading-tight outline-none">
              ✋ STOP. This is the "digital arrest" scam.
            </h2>
            <p className="mt-2 text-xl font-semibold">Hang up now. You are not in trouble.</p>
            <div className="mt-3">
              <ReadAloud
                tone="light"
                text={`Stop. This is the digital arrest scam. Hang up now. You are not in trouble. ${result.facts[0]?.text ?? ''} Say this: ${result.sayThis}`}
              />
            </div>
            {result.facts[0] && (
              <p className="mt-4 rounded-2xl bg-rose-900/60 p-4 text-lg">
                <strong>The truth: </strong>
                {result.facts[0].text}
              </p>
            )}
            <p className="mt-4 text-lg">
              <strong>Say this: </strong>“{result.sayThis}”
            </p>
            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={report}
                className="min-h-14 rounded-2xl bg-white px-5 text-xl font-bold text-rose-800 hover:bg-rose-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Show me what to do + tell family
              </button>
              <button
                type="button"
                onClick={() => setStopOpen(false)}
                className="min-h-14 rounded-2xl border-2 border-white px-5 text-lg font-semibold hover:bg-rose-800 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Keep answering
              </button>
            </div>
          </div>
      </dialog>
    </div>
  );
}

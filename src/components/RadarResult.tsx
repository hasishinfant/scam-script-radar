import { useEffect, useRef } from 'react';
import type { CheckOutcome } from '../api';
import { buildFamilyMessage } from '../engine/radar';
import { CALLER_CHALLENGES, VERIFY_STEPS } from '../engine/script';
import type { Verdict } from '../engine/types';
import { ReadAloud } from './ReadAloud';
import { StageTrack } from './StageTrack';

const BANNERS: Record<Verdict, { icon: string; title: string; body: string; className: string }> = {
  STOP: {
    icon: '✋',
    title: 'STOP. This is the "digital arrest" scam.',
    body: 'Hang up now. You are not in trouble. Do not send money or share anything.',
    className: 'bg-rose-700 text-white',
  },
  CAUTION: {
    icon: '⚠️',
    title: 'Be careful. This looks like the start of a scam.',
    body: 'Do not pay or share anything. Check for yourself before you do anything.',
    className: 'bg-amber-300 text-slate-950',
  },
  LOW_RISK: {
    icon: 'ℹ️',
    title: 'No scam signs found so far.',
    body: 'This is not a guarantee. If anything feels wrong, hang up and call back on the official number.',
    className: 'bg-sky-100 text-slate-950 ring-1 ring-sky-300',
  },
  NEED_INFO: {
    icon: '❓',
    title: 'We need a little more information.',
    body: 'Go back and tap what the caller is saying, or type what they said.',
    className: 'bg-slate-200 text-slate-950',
  },
};

interface Props {
  outcome: CheckOutcome;
  helperMode: boolean;
  onBack: () => void;
}

export function RadarResult({ outcome, helperMode, onBack }: Props) {
  const { result, quotes, mode } = outcome;
  const banner = BANNERS[result.verdict];
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isWarning = result.verdict === 'STOP' || result.verdict === 'CAUTION';
  const familyLink = `https://wa.me/?text=${encodeURIComponent(buildFamilyMessage(result, helperMode))}`;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="space-y-5">
      <section role="alert" className={`rounded-2xl p-5 ${banner.className}`}>
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-extrabold leading-tight outline-none sm:text-3xl">
          <span aria-hidden="true">{banner.icon} </span>
          {banner.title}
        </h1>
        <p className="mt-2 text-lg font-medium">{banner.body}</p>
        <div className="mt-3">
          <ReadAloud
            tone="light"
            label="Read my advice aloud"
            text={`${banner.title} ${banner.body} ${result.nextPrediction && isWarning ? `What they will try next: ${result.nextPrediction}` : ''} ${result.facts.map((f) => f.text).join(' ')} Say this, then hang up: ${result.sayThis}`}
          />
        </div>
      </section>

      {isWarning && result.nextPrediction && (
        <section aria-labelledby="next-heading" className="rounded-2xl border-4 border-dashed border-rose-700 bg-rose-50 p-5">
          <h2 id="next-heading" className="text-lg font-bold uppercase tracking-wide text-rose-900">
            What they will try next
          </h2>
          <p className="mt-2 text-xl font-semibold text-slate-950">{result.nextPrediction}</p>
          <p className="mt-2 text-base text-slate-700">If this happens, you will know for sure it is a scam.</p>
        </section>
      )}

      {result.facts.length > 0 && (
        <section aria-labelledby="truth-heading" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 id="truth-heading" className="text-xl font-bold text-slate-900">The truth</h2>
          <ul className="mt-3 space-y-3">
            {result.facts.map((f) => (
              <li key={f.id} className="text-lg text-slate-900">
                <strong>{f.text}</strong>
                <span className="block text-sm text-slate-600">Source: {f.source}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="say-heading" className="rounded-2xl bg-slate-900 p-5 text-white">
        <h2 id="say-heading" className="text-lg font-bold uppercase tracking-wide text-sky-300">
          {result.verdict === 'NEED_INFO' ? 'Next step' : 'Say this, then hang up'}
        </h2>
        <p className="mt-2 text-2xl font-semibold leading-snug">“{result.sayThis}”</p>
      </section>

      {isWarning && (
        <div className="grid gap-3 sm:grid-cols-2">
          <a
            href={familyLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-16 items-center justify-center rounded-2xl bg-emerald-700 px-5 py-4 text-center text-xl font-bold text-white hover:bg-emerald-800 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
          >
            {helperMode ? 'Alert their family on WhatsApp' : 'Tell my family on WhatsApp'}
          </a>
          <a
            href="tel:112"
            className="flex min-h-16 items-center justify-center rounded-2xl border-2 border-slate-900 bg-white px-5 py-4 text-center text-xl font-bold text-slate-900 hover:bg-slate-100 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Call real police: 112
          </a>
        </div>
      )}

      {result.stage && <StageTrack current={result.stage} seen={result.stagesSeen} />}

      {result.reasons.length > 0 && (
        <section aria-labelledby="why-heading" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 id="why-heading" className="text-xl font-bold text-slate-900">Why we think this</h2>
          <ul className="mt-3 list-disc space-y-1 pl-6 text-lg text-slate-800">
            {result.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {quotes.length > 0 && (
            <>
              <h3 className="mt-4 text-lg font-bold text-slate-900">Words from your description</h3>
              <ul className="mt-2 space-y-1 text-lg text-slate-800">
                {quotes.map((q) => (
                  <li key={q}>“{q}”</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {isWarning && (
        <details className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <summary className="cursor-pointer text-xl font-bold text-slate-900">Want to test the caller? Ask these</summary>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-lg text-slate-800">
            {CALLER_CHALLENGES.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </details>
      )}

      <details className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200" open={!isWarning}>
        <summary className="cursor-pointer text-xl font-bold text-slate-900">How to check officially</summary>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-lg text-slate-800">
          {VERIFY_STEPS.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      </details>

      <button
        type="button"
        onClick={onBack}
        className="min-h-14 w-full rounded-2xl border-2 border-slate-400 bg-white px-5 py-3 text-lg font-bold text-slate-900 hover:bg-slate-100 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
      >
        Something new happened? Check again
      </button>

      <p className="text-base text-slate-700">
        Already sent money? Call the cyber crime helpline <a className="font-bold underline" href="tel:1930">1930</a> right away
        and report at <a className="font-bold underline" href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer">cybercrime.gov.in</a>.
      </p>
      <p className="text-sm text-slate-600">
        {mode === 'ai' && 'Checked with rules and Google Gemini. '}
        {mode === 'offline' && 'Checked with built-in rules (AI was not reachable). '}
        {mode === 'taps' && 'Checked with built-in rules. '}
        This is advice, not proof. It cannot tell if a voice or face is real. It judges what the caller is asking for.
      </p>
    </div>
  );
}

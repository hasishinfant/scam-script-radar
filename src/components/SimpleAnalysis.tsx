import { STAGES } from '../engine/script';
import type { RadarResult } from '../engine/types';

const ANSWER: Record<RadarResult['verdict'], { emoji: string; text: string; className: string }> = {
  STOP: { emoji: '🔴', text: 'Yes. This is a scam.', className: 'text-rose-700' },
  CAUTION: { emoji: '🟠', text: 'Probably. It looks like a scam starting.', className: 'text-amber-700' },
  LOW_RISK: { emoji: '🔵', text: 'No scam signs yet. Still be careful.', className: 'text-sky-700' },
  NEED_INFO: { emoji: '⚪', text: 'Not sure yet. Answer a few questions.', className: 'text-slate-600' },
};

/** The whole analysis in five short, plain lines, shown next to the phone. */
export function SimpleAnalysis({ result }: { result: RadarResult }) {
  const a = ANSWER[result.verdict];
  const rows: [string, string][] = [];
  if (result.stage) rows.push(['What is happening?', STAGES[result.stage].meaning]);
  if (result.facts[0]) rows.push(['Why is it fake?', result.facts[0].text]);
  else if (result.reasons[0]) rows.push(['What we noticed', result.reasons.slice(0, 2).join('. ') + '.']);
  if (result.nextPrediction) rows.push(['What will they do next?', result.nextPrediction]);
  if (result.verdict !== 'NEED_INFO') rows.push(['What should I say?', `“${result.sayThis}” Then hang up.`]);

  return (
    <section aria-labelledby="simple-heading" className="mt-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200" aria-live="polite">
      <h2 id="simple-heading" className="text-sm font-bold uppercase tracking-widest text-blue-600">
        Simple analysis
      </h2>
      <p className={`mt-2 text-xl font-black ${a.className}`}>
        <span aria-hidden="true">{a.emoji} </span>Is it a scam? {a.text}
      </p>
      <dl className="mt-3 space-y-3">
        {rows.map(([q, ans]) => (
          <div key={q}>
            <dt className="text-sm font-bold text-slate-500">{q}</dt>
            <dd className="text-base leading-snug text-slate-900">{ans}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

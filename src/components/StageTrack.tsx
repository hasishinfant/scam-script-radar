import { STAGES } from '../engine/script';
import type { StageNumber } from '../engine/types';

interface Props {
  current: StageNumber;
  seen: StageNumber[];
}

const ORDER: StageNumber[] = [1, 2, 3, 4, 5, 6];

export function StageTrack({ current, seen }: Props) {
  return (
    <section aria-labelledby="stage-heading" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h2 id="stage-heading" className="text-xl font-bold text-slate-900">
        You are at stage {current} of 6 of the scam
      </h2>
      <p className="mt-1 text-lg text-slate-700">{STAGES[current].meaning}</p>
      <ol className="mt-4 space-y-2">
        {ORDER.map((n) => {
          const isCurrent = n === current;
          const isSeen = seen.includes(n);
          const isPast = n < current;
          return (
            <li
              key={n}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-base ${
                isCurrent ? 'bg-rose-100 font-bold text-rose-900 ring-2 ring-rose-700' : isPast || isSeen ? 'text-slate-900' : 'text-slate-500'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  isCurrent ? 'bg-rose-700 text-white' : isPast || isSeen ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {n}
              </span>
              <span>
                {STAGES[n].name}
                {isCurrent ? ' (you are here)' : ''}
                {n === 6 && !isCurrent ? ' (they take your money)' : ''}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

import { SIGNALS } from '../engine/script';
import type { Signal } from '../engine/types';

const GROUPS: { title: string; stages: Signal['stage'][] }[] = [
  { title: 'What problem did they say you have?', stages: [1] },
  { title: 'Who do they say they are?', stages: [2] },
  { title: 'What did they show you?', stages: [3] },
  { title: 'How are they scaring you?', stages: [4] },
  { title: 'How are they keeping you on the call?', stages: [5] },
  { title: 'What are they asking for?', stages: [6] },
  { title: 'Signs of a normal call', stages: [0] },
];

interface Props {
  selected: Set<string>;
  onToggle: (id: string) => void;
}

export function SignalPicker({ selected, onToggle }: Props) {
  return (
    <div className="space-y-6">
      {GROUPS.map((group) => (
        <fieldset key={group.title}>
          <legend className="mb-2 text-lg font-bold text-slate-900">{group.title}</legend>
          <div className="flex flex-col gap-2">
            {SIGNALS.filter((s) => group.stages.includes(s.stage)).map((signal) => {
              const on = selected.has(signal.id);
              return (
                <button
                  key={signal.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(signal.id)}
                  className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-lg leading-snug transition-colors focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                    on
                      ? 'border-sky-700 bg-sky-50 font-semibold text-slate-900'
                      : 'border-slate-300 bg-white text-slate-800 hover:border-slate-500'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 text-base font-bold ${
                      on ? 'border-sky-700 bg-sky-700 text-white' : 'border-slate-400 bg-white'
                    }`}
                  >
                    {on ? '✓' : ''}
                  </span>
                  {signal.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

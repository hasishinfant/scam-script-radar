import { useState } from 'react';
import { checkCall, type CheckOutcome } from '../api';
import { MAX_TEXT_LENGTH } from '../engine/text';
import { SignalPicker } from './SignalPicker';

const primaryButton =
  'min-h-16 w-full rounded-2xl px-5 py-4 text-xl font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:opacity-60';

interface Props {
  helperMode: boolean;
  onReport: (outcome: CheckOutcome) => void;
}

/** The plain checklist: tap every sign that is true, optionally type what was said. */
export function Checklist({ helperMode, onReport }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const run = async () => {
    setBusy(true);
    try {
      onReport(await checkCall([...selected], text));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="space-y-6 rounded-3xl bg-white p-4 text-slate-900 shadow-sm ring-1 ring-slate-200"
      onSubmit={(e) => {
        e.preventDefault();
        void run();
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
  );
}

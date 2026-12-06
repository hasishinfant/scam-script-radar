import { useEffect, useMemo, useState } from 'react';
import { CALLER_LINES } from './engine/callerLines';
import { analyze } from './engine/radar';
import type { CallLine } from './components/PhoneMock';

const DEMO = ['parcel_illegal', 'transfer_to_officer', 'video_call', 'accuses_crime', 'digital_arrest', 'transfer_money'];

/** Home-screen demo: plays a typical digital-arrest call, one line every few seconds. */
export function useDemoCall(active: boolean) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setStep((n) => (n + 1) % (DEMO.length + 2)), 2600);
    return () => clearInterval(t);
  }, [active]);
  return useMemo(() => {
    const shown = DEMO.slice(0, Math.min(step, DEMO.length));
    return {
      result: analyze(shown),
      lines: shown.map((id): CallLine => ({ who: 'caller', text: CALLER_LINES[id] })),
    };
  }, [step]);
}

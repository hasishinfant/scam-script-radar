import { STAGES } from '../engine/script';
import type { RadarResult, StageNumber } from '../engine/types';

const ORDER: StageNumber[] = [1, 2, 3, 4, 5, 6];
const CX = 100;
const CY = 100;
const R_OUT = 92;
const R_IN = 38;

function polar(r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}

/** Ring segment for one stage (60 degrees each, small gap between). */
function segmentPath(i: number): string {
  const a0 = i * 60 + 2;
  const a1 = (i + 1) * 60 - 2;
  const [x0, y0] = polar(R_OUT, a0);
  const [x1, y1] = polar(R_OUT, a1);
  const [x2, y2] = polar(R_IN, a1);
  const [x3, y3] = polar(R_IN, a0);
  return `M${x0},${y0} A${R_OUT},${R_OUT} 0 0 1 ${x1},${y1} L${x2},${y2} A${R_IN},${R_IN} 0 0 0 ${x3},${y3} Z`;
}

/** Ring geometry never changes, so it is computed once when the file loads. */
const SEGMENTS = ORDER.map((n, i) => ({ n, d: segmentPath(i), label: polar((R_OUT + R_IN) / 2, i * 60 + 30) }));
const SWEEP = `M${CX},${CY} L${CX},${CY - 96} A96,96 0 0 1 ${polar(96, 50).join(',')} Z`;

const CENTRE: Record<RadarResult['verdict'], { word: string; fill: string; text: string }> = {
  STOP: { word: 'STOP', fill: '#be123c', text: '#fff' },
  CAUTION: { word: 'CAREFUL', fill: '#fbbf24', text: '#0f172a' },
  LOW_RISK: { word: 'NO SIGNS', fill: '#0ea5e9', text: '#fff' },
  NEED_INFO: { word: 'LISTENING', fill: '#1e293b', text: '#e2e8f0' },
};

interface Props {
  result: RadarResult;
  compact?: boolean;
}

/** Live picture of how far the call has gone through the 6-stage scam script. */
export function LiveRadar({ result, compact = false }: Props) {
  const centre = CENTRE[result.verdict];
  const size = compact ? 120 : 220;
  const danger = result.stage ? Math.round((result.stage / 6) * 100) : 0;

  return (
    <div className={`flex items-center gap-4 ${compact ? '' : 'flex-col'}`}>
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        role="img"
        aria-label={
          result.stage
            ? `Scam radar: stage ${result.stage} of 6 reached, ${STAGES[result.stage].name}. Verdict ${centre.word}.`
            : `Scam radar: no scam stage detected yet. ${centre.word}.`
        }
        className="shrink-0 drop-shadow-xl"
      >
        <defs>
          <radialGradient id="radar-bg">
            <stop offset="0%" stopColor="#0f2a2e" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <circle cx={CX} cy={CY} r={98} fill="url(#radar-bg)" stroke="#334155" strokeWidth={2} />
        {SEGMENTS.map(({ n, d, label: [lx, ly] }) => {
          const seen = result.stagesSeen.includes(n);
          const current = result.stage === n;
          const fill = seen ? (n >= 4 ? '#e11d48' : '#f59e0b') : '#1e293b';
          return (
            <g key={n} className={current ? 'radar-pulse' : undefined}>
              <path d={d} fill={fill} stroke={current ? '#fff' : '#0f172a'} strokeWidth={current ? 3 : 1} />
              <text x={lx} y={ly + 6} textAnchor="middle" fontSize={18} fontWeight={800} fill={seen ? '#fff' : '#64748b'}>
                {n}
              </text>
            </g>
          );
        })}
        <g className="radar-sweep" style={{ transformOrigin: '100px 100px' }}>
          <path d={SWEEP} fill="url(#sweep)" />
        </g>
        <circle cx={CX} cy={CY} r={R_IN - 4} fill={centre.fill} />
        <text x={CX} y={CY + 5} textAnchor="middle" fontSize={centre.word.length > 6 ? 11 : 16} fontWeight={900} fill={centre.text}>
          {centre.word}
        </text>
      </svg>

      <div className={compact ? 'min-w-0 flex-1' : 'w-full text-center'} aria-live="polite">
        <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">
          {result.stage ? `Stage ${result.stage} of 6 · ${STAGES[result.stage].name}` : 'Radar is listening'}
        </p>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-700" aria-hidden="true">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600 transition-all duration-700"
            style={{ width: `${danger}%` }}
          />
        </div>
        {result.nextPrediction ? (
          <p className={`mt-2 text-white ${compact ? 'text-base leading-snug' : 'text-lg'}`}>
            <span className="font-bold text-rose-300">Next they will try: </span>
            {result.nextPrediction}
          </p>
        ) : (
          <p className={`mt-2 text-slate-300 ${compact ? 'text-base' : 'text-lg'}`}>
            Answer a few questions. I will show which step of the scam you are at and what they will do next.
          </p>
        )}
      </div>
    </div>
  );
}

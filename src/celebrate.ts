/** Small, dependency-free feedback effects. Both respect reduced-motion and fail silently. */

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

let audio: AudioContext | null = null;

function tone(freq: number, start: number, duration: number, type: OscillatorType = 'sine', volume = 0.12) {
  try {
    audio ??= new AudioContext();
    const t = audio.currentTime + start;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration);
  } catch {
    /* audio not available */
  }
}

export const sounds = {
  /** Two-tone alarm for the STOP alert. */
  alarm: () => [0, 0.25, 0.5].forEach((s, i) => tone(i % 2 ? 660 : 880, s, 0.22, 'square', 0.08)),
  /** Rising chime for a safe answer or a finished practice. */
  success: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.25)),
  /** Quick bright pop for catching a red flag in the game. */
  pop: () => {
    tone(880, 0, 0.1, 'triangle', 0.1);
    tone(1320, 0.05, 0.12, 'triangle', 0.08);
  },
  /** Low buzz for a risky answer. */
  wrong: () => tone(180, 0, 0.3, 'sawtooth', 0.07),
};

const COLORS = ['#3b82f6', '#f43f5e', '#f59e0b', '#10b981', '#8b5cf6', '#fde047'];

/** Burst of confetti from the top of the screen, drawn on a temporary canvas. */
export function confetti(pieces = 140) {
  if (typeof document === 'undefined' || reducedMotion()) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:100';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();

  const parts = Array.from({ length: pieces }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * canvas.width * 0.6,
    y: -20 - Math.random() * canvas.height * 0.3,
    vx: (Math.random() - 0.5) * 6,
    vy: 2 + Math.random() * 4,
    size: 6 + Math.random() * 8,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));

  const startTime = performance.now();
  const frame = (now: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of parts) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (now - startTime < 3500) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

// 효과음 — Web Audio 로 합성(소리 파일 0개). 끌 수 있다.
let on = true;
let ctx: AudioContext | null = null;

export function setSoundOn(v: boolean) { on = v; }

function ac(): AudioContext | null {
  if (!on) return null;
  try {
    if (!ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, slideTo?: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  correct() { tone(660, 0, 0.12, 'triangle'); tone(990, 0.09, 0.18, 'triangle'); },
  wrong() { tone(220, 0, 0.22, 'sawtooth', 0.08, 160); },
  pop() { tone(900, 0, 0.08, 'square', 0.08, 300); },
  tap() { tone(520, 0, 0.05, 'triangle', 0.08); },
  coin() { tone(988, 0, 0.08, 'square', 0.08); tone(1319, 0.08, 0.25, 'square', 0.08); },
  combo(n: number) { [0, 4, 7, 12].slice(0, Math.min(4, 1 + Math.floor(n / 2))).forEach((s, i) => tone(523 * 2 ** (s / 12), i * 0.07, 0.15, 'triangle')); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.15)); },
  hit() { tone(180, 0, 0.12, 'square', 0.12, 90); },
  levelUp() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, 'sine', 0.15)); }
};

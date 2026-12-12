// MD24 측정 공구와 표면 거칠기 — 버니어·마이크로미터 읽기, 아베·온도 오차, 선삭 이론 거칠기 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD24');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const vern = (main: number, k: number, lc: number) => main + k * lc;
const rmax = (f: number, r: number) => (f * f) / (8 * r); // mm
// 포물선 자국의 Ra/R_max = ∫₀¹|u² − 1/3| du (수치 적분)
const raRatio = (() => { let s = 0; const N = 200000; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N; s += Math.abs(u * u - 1 / 3); } return s / N; })();

describe('MD24 숫자 검산', () => {
  it('버니어 원리: 0.9 → 0.1 · 39/20 = 1.95 → 0.05 · 49/50 = 0.98 → 0.02', () => {
    expect(text(card(L, '쪼개 읽는'))).toContain('한 칸은 0.9 mm 라서');
    expect(n(9 / 10, 1)).toBe('0.9');
    const t = text(card(L, '바깥·안·깊이'));
    expect(t).toContain(`한 칸 ${n(39 / 20, 2)} mm, 어미자 2 mm 와의 차이 **${n(2 - 39 / 20, 2)} mm**`);
    expect(t).toContain(`한 칸 ${n(49 / 50, 2)} mm, 1 mm 와의 차이 **${n(1 - 49 / 50, 2)} mm**`);
    expect(card(L, '바깥·안·깊이').whys![0].a).toContain(`19 mm ÷ 20 = ${n(19 / 20, 2)} mm`);
  });

  it('버니어 읽기 23.35 · 41.36 · 마이크로미터 12.78', () => {
    const t = text(card(L, '버니어 읽기'));
    expect(t).toContain(`23 + 7 × 0.05 = **${n(vern(23, 7, 0.05), 2)} mm**`);
    expect(t).toContain(`41 + 18 × 0.02 = **${n(vern(41, 18, 0.02), 2)} mm**`);
    expect(t).toContain(`«${n(18 * 0.02, 2)}» 자리`);
    const m = text(card(L, '나사 한 바퀴'));
    expect(m).toContain(`0.5 ÷ 50 = **${n(0.5 / 50, 2)} mm**`);
    expect(m).toContain(`12.5 + 0.28 = **${n(12.5 + 0.28, 2)} mm**`);
  });

  it('슬리브: φ45 h6 = 44.984 ~ 45.000, 44.930 → 0.054 작다', () => {
    const t = text(card(L, '펌프 슬리브'));
    expect(t).toContain(`${n(45 - 0.016, 3)} ~ 45.000 mm`);
    expect(t).toContain(`44.984 − 44.930 = **${n(44.984 - 44.93, 3)} mm**`);
  });

  it('오차: 아베 0.03 · 온도 0.011 · 10분의 1 0.0025', () => {
    const t = text(card(L, '아베 원리·온도'));
    expect(t).toContain(`30 mm × 0.001 rad = **${n(30 * 0.001, 2)} mm**`);
    expect(t).toContain(`(23 − 12) × 10⁻⁶ × 100 × 10 = **${n((23 - 12) * 1e-6 * 100 * 10, 3)} mm**`);
    expect(t).toContain(`0.025 mm → ${n(0.025 / 10, 4)} mm 이하`);
  });

  it('풀이 ①: 39.98 두 번 · 0.0016 · 경계까지 0.005', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`39 + 49 × 0.02 = 39 + 0.98 = ${n(vern(39, 49, 0.02), 2)} mm`);
    expect(t).toContain(`39.5 + 48 × 0.01 = 39.5 + 0.48 = ${n(vern(39.5, 48, 0.01), 2)} mm`);
    expect(t).toContain(`0.016 ÷ 10 = ${n(0.016 / 10, 4)} mm`);
    expect(t).toContain(`한계에서 ${n(Math.min(39.98 - 39.975, 39.991 - 39.98), 3)} mm 떨어져`);
  });

  it('풀이 ②: R_max 6.25 µm · Ra 1.60 · 이송 반 → 1.56 · 0.40', () => {
    expect(n(raRatio, 4)).toBe('0.2566');
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`0.04 ÷ 6.4 = ${n(rmax(0.2, 0.8), 5)} mm = ${n(rmax(0.2, 0.8) * 1000, 2)} µm`);
    expect(t).toContain(`0.2566 × 6.25 = ${n(0.2566 * 6.25, 2)} µm`);
    expect(n(raRatio * 6.25, 2)).toBe('1.60');
    expect(t).toContain(`0.1² ÷ 6.4 = ${n(rmax(0.1, 0.8), 7)} mm = ${n(rmax(0.1, 0.8) * 1000, 2)} µm, Ra ≈ 0.2566 × 1.5625 = ${n(0.2566 * 1.5625, 2)} µm`);
    // 왜? 답: 포물선 0.2566 · 삼각 1/4 · 사인 1/π ≈ 0.318
    const w = card(L, '풀이 ②').whys![0].a;
    expect(w).toContain(`약 ${n(raRatio, 4)} 배`);
    expect(w).toContain(`1/π ≈ ${n(1 / Math.PI, 3)}`);
    // 더 묻기: Rz ÷ Ra = 1 ÷ (Ra/Rz) — 사인파 π ≈ 3.1, 톱날 4, 포물선 ≈ 3.9 → «약 3.1 에서 4»
    const w2 = card(L, '풀이 ②').whys![0].more![0].a;
    expect(n(Math.PI, 1)).toBe('3.1'); expect(1 / 0.25).toBe(4); expect(1 / raRatio).toBeGreaterThan(3.1); expect(1 / raRatio).toBeLessThan(4);
    expect(w2).toContain(`약 ${n(Math.PI, 1)}(사인파)에서 ${1 / 0.25}(톱날)까지`);
  });

  it('문항 계산', () => {
    const q1 = quiz(L, 'MD24-q1');
    expect(correct(q1)).toBe(`${n(vern(17, 9, 0.05), 2)} mm`);
    expect(q1.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n(vern(17, 9, 0.01), 2)} mm`, `${n(vern(17, 9, 0.1), 2)} mm`, `${n(vern(17, 9, 0.02), 2)} mm`]));
    const q2 = quiz(L, 'MD24-q2');
    expect(correct(q2)).toBe(`${n(8.5 + 0.23, 2)} mm`);
    expect(q2.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${n(8 + 0.23, 2)} mm`, `${n(8.5 + 0.023, 3)} mm`, `${n(8.5 + 23, 1)} mm`]));
    const q5 = quiz(L, 'MD24-q5');
    expect(correct(q5)).toBe(`${n(25 * 0.002, 2)} mm`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${n((25 * 0.002) / 2, 3)} mm`, `${n(25 * 0.002 * 10, 1)} mm`]));
    const q6 = quiz(L, 'MD24-q6');
    expect(correct(q6)).toBe(`${n((23 - 12) * 1e-6 * 200 * 8, 4)} mm`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n(23e-6 * 200 * 8, 4)} mm`, `${n(12e-6 * 200 * 8, 4)} mm`, `${n((23 + 12) * 1e-6 * 200 * 8, 4)} mm`]));
    const q7 = quiz(L, 'MD24-q7');
    expect(correct(q7)).toBe(`약 ${n(rmax(0.15, 0.4) * 1000, 2)} µm`);
    expect(q7.options[q7.answer].why).toContain(`0.0225 ÷ 3.2 = ${n(rmax(0.15, 0.4), 5)} mm`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${Math.round((0.15 ** 2 / 0.4) * 1000)} µm`, `약 ${n((0.15 / 3.2) * 1000, 1)} µm`, `약 ${n(0.2566 * rmax(0.15, 0.4) * 1000, 2)} µm`]));
  });
});

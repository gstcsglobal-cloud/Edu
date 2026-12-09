import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN10');
const all = allText(l);
// 최소 수리 주기 교체: 1,000 h 당 비용 (만 원)
const rate = (Cp: number, Cf: number, T: number, eta: number, b: number) => (Cp + Cf * (T / eta) ** b) / T * 1000;
const Tstar = (Cp: number, Cf: number, eta: number, b: number) => eta * (Cp / ((b - 1) * Cf)) ** (1 / b);
// 연령 교체의 한 주기 평균 길이 ∫0^T R(t) dt — 심프슨 수치 적분
const integR = (T: number, eta: number, b: number) => {
  const n = 2000, h = T / n; let s = 0;
  for (let i = 0; i <= n; i++) { const t = i * h; const w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; s += w * Math.exp(-((t / eta) ** b)); }
  return s * h / 3;
};

describe('MN10 PM 주기 최적화 — 숫자 검산', () => {
  it('기초 식: 2,000 h → 35만 원, 10,000 h → 55만 원 (50만/500만)', () => {
    expect(rate(50, 500, 2000, 10000, 2)).toBeCloseTo(35, 10);
    expect(rate(50, 500, 10000, 10000, 2)).toBeCloseTo(55, 10);
    const f = text(card(l, '주기 비교 식'));
    has(f, '(50 + 500 × 0.04) ÷ 2,000 × 1,000 = 70 ÷ 2 = **35만 원**');
    has(f, '(50 + 500 × 1) ÷ 10,000 × 1,000 = **55만 원**');
  });

  it('풀이 ①: T⋆ = 3,162 h · 31.6 / 35.0 / 35.0 / 55.0 만 원 · 10.8 % · 74 %', () => {
    const T = Tstar(50, 500, 10000, 2);
    expect(Math.round(T)).toBe(3162);
    expect(fmt(Math.sqrt(0.1), 4)).toBe('0.3162');
    expect(fmt(rate(50, 500, T, 10000, 2), 1)).toBe('31.6');
    expect(fmt(100 / 3.162, 1)).toBe('31.6');
    expect(fmt(rate(50, 500, 5000, 10000, 2), 1)).toBe('35.0');
    // 최적점 비용 = Cp·β/((β−1)T⋆)
    expect(2 * 50 / T * 1000).toBeCloseTo(rate(50, 500, T, 10000, 2), 10);
    // 최적이 실제로 최저인가(음성 대조: 주변 값이 더 비싸다)
    for (const t of [2000, 3000, 3300, 5000]) expect(rate(50, 500, t, 10000, 2)).toBeGreaterThan(rate(50, 500, T, 10000, 2));
    expect(fmt((35.0 - 31.6) / 31.6 * 100, 1)).toBe('10.8');
    expect(Math.round((55.0 - 31.6) / 31.6 * 100)).toBe(74);
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['10,000 × 0.1^0.5 = 10,000 × 0.3162 = **3,162 h**', '(50 + 500 × 0.04) ÷ 2,000 × 1,000 = **35.0만 원**', '100 ÷ 3.162 = **31.6만 원**', '(50 + 500 × 0.25) ÷ 5,000 × 1,000 = **35.0만 원**', '(50 + 500 × 1) ÷ 10,000 × 1,000 = **55.0만 원**']) has(ex, s);
    has(all, '(35.0 − 31.6) ÷ 31.6 × 100 ≈ 10.8 %');
  });

  it('β 효과: Cp/Cf = 0.1 → β 2 는 0.32η, β 4 는 0.43η', () => {
    expect(fmt(Tstar(1, 10, 1, 2), 2)).toBe('0.32');
    expect(fmt(Tstar(1, 10, 1, 4), 2)).toBe('0.43');
    has(all, 'β = 4 → T⋆ = η × (0.1 ÷ 3)^(1/4) ≈ 0.43η');
  });

  it('연령 교체(수치): 최적 약 3,360 h · 30.3만 원 · 고장 때만 500 ÷ 8,862 h = 56.4만 원', () => {
    const eta = 10000;
    const cost = (T: number) => (50 * Math.exp(-((T / eta) ** 2)) + 500 * (1 - Math.exp(-((T / eta) ** 2)))) / integR(T, eta, 2) * 1000;
    let best = 0, bc = Infinity;
    for (let T = 2000; T <= 6000; T += 1) { const c = cost(T); if (c < bc) { bc = c; best = T; } }
    expect(best).toBeGreaterThanOrEqual(3360); expect(best).toBeLessThan(3370); // 정확값 약 3,364 h
    expect(fmt(bc, 1)).toBe('30.3');
    const mttf = eta * Math.sqrt(Math.PI) / 2; // Γ(1.5) = √π/2
    expect(Math.round(mttf)).toBe(8862);
    expect(fmt(Math.sqrt(Math.PI) / 2, 4)).toBe('0.8862');
    expect(fmt(500 / mttf * 1000, 1)).toBe('56.4');
    for (const s of ['약 **3,360 h**', '약 **30.3만 원/1,000 h**', '≈ 8,862 h) ≈ **56.4만 원/1,000 h**']) has(all, s);
  });

  it('풀이 ②: 평균 56일 · 1,303.6 / 173.8 / 130.4 만 원 · 여유 3일·17일', () => {
    const d = [45, 52, 58, 60, 65];
    expect(d.reduce((a, b) => a + b)).toBe(280); expect(280 / 5).toBe(56);
    expect(fmt(365 / 56, 3)).toBe('6.518'); expect(fmt(365 / 56 * 200, 1)).toBe('1303.6');
    expect(fmt(365 / 42, 2)).toBe('8.69'); expect(fmt(365 / 42 * 20, 1)).toBe('173.8');
    expect(fmt(365 / 28, 2)).toBe('13.04'); expect(fmt(365 / 28 * 10, 1)).toBe('130.4');
    expect(45 - 42).toBe(3); expect(45 - 28).toBe(17);
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['280 ÷ 5 = **56일**', '365 ÷ 56 = 6.518회 × 200만 ≈ **1,303.6만 원/년**', '365 ÷ 42 = 8.69회 × 20만 = **173.8만 원/년**', '365 ÷ 28 = 13.04회 × 10만 = **130.4만 원/년**', '45 − 28 = 17일']) has(ex, s);
  });

  it('q4: 8,000 × √(40 ÷ 640) = 2,000 h · 오답 500 / 1,414', () => {
    expect(Tstar(40, 640, 8000, 2)).toBeCloseTo(2000, 9);
    expect(8000 * 40 / 640).toBe(500);
    expect(Math.round(8000 * Math.sqrt(40 / 1280))).toBe(1414);
    expect(correct(quiz(l, 'MN10-q4'))).toBe('2,000 h');
  });

  it('q5: 42 / 39 / 46 / 66 만 원 → 2,000 h (T⋆ ≈ 1,581 h)', () => {
    const r = [1000, 2000, 3000, 5000].map((T) => rate(30, 300, T, 5000, 2));
    expect(r.map((v) => Math.round(v))).toEqual([42, 39, 46, 66]);
    expect(Math.round(Tstar(30, 300, 5000, 2))).toBe(1581);
    expect(correct(quiz(l, 'MN10-q5'))).toBe('2,000 h');
  });
});

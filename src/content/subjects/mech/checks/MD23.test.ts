// MD23 공차와 끼워맞춤 — ISO 286 식(공차 단위·기초 편차)으로 표 값을 대조하고, 틈새·죔새·누적·열박음을 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD23');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const geo = (a: number, b: number) => Math.sqrt(a * b);
const iUnit = (D: number) => 0.45 * Math.cbrt(D) + 0.001 * D; // µm
const IT = (k: number, D: number) => k * iUnit(D);           // IT6 = 10, IT7 = 16, IT8 = 25
const gEs = (D: number) => -2.5 * D ** 0.34;
const kEi = (D: number) => 0.6 * Math.cbrt(D);

// ISO 286-2 표 값(µm) — 식으로 다시 만들어 반올림이 같은지 본다
const T = {
  r18_30: { D: geo(18, 30), IT6: 13, IT7: 21, IT8: 33 },
  r30_50: { D: geo(30, 50), IT6: 16, IT7: 25, g: -9, k: 2, p: 26 },
  r80_120: { D: geo(80, 120), IT7: 35 },
};

describe('MD23 ISO 286 표 값 = 식의 반올림', () => {
  it('IT 등급', () => {
    expect(Math.round(IT(10, T.r18_30.D))).toBe(T.r18_30.IT6);
    expect(Math.round(IT(16, T.r18_30.D))).toBe(T.r18_30.IT7);
    expect(Math.round(IT(25, T.r18_30.D))).toBe(T.r18_30.IT8);
    expect(Math.round(IT(10, T.r30_50.D))).toBe(T.r30_50.IT6);
    expect(Math.round(IT(16, T.r30_50.D))).toBe(T.r30_50.IT7);
    expect(Math.round(IT(16, T.r80_120.D))).toBe(T.r80_120.IT7);
  });
  it('기초 편차 g · k · p(IT7 + 0~5)', () => {
    expect(Math.round(gEs(T.r30_50.D))).toBe(T.r30_50.g);
    expect(Math.round(kEi(T.r30_50.D))).toBe(T.r30_50.k);
    expect(T.r30_50.p).toBeGreaterThanOrEqual(T.r30_50.IT7);
    expect(T.r30_50.p).toBeLessThanOrEqual(T.r30_50.IT7 + 5);
  });
});

describe('MD23 숫자 검산', () => {
  const H7 = [0, 25], k6 = [2, 18], g6 = [-9, -25], p6 = [26, 42]; // µm (위, 아래 순서 아님 — [작은, 큰] 아니면 주의)
  it('와셔 세 장: 15 mm · ± 0.3', () => {
    const t = text(card(L, '와셔 세 장'));
    expect(t).toContain(`5 + 5 + 5 = **${5 * 3} mm**`);
    expect(t).toContain(`± (0.1 + 0.1 + 0.1) = **± ${n(0.1 * 3, 1)} mm** → ${n(15 - 0.3, 1)} ~ ${n(15 + 0.3, 1)} mm`);
  });

  it('핵심 식: φ40 H7/k6 → 0.023 · 0.018', () => {
    const t = text(card(L, '핵심 식'));
    expect(t).toContain(`40.025 − 40.002 = **${n((H7[1] - k6[0]) / 1000, 3)} mm**`);
    expect(t).toContain(`40.018 − 40.000 = **${n((k6[1] - H7[0]) / 1000, 3)} mm**`);
  });

  it('ISO 286 카드: D 38.73 · ∛ 3.383 · i 1.561 · IT7 24.98 · IT6 15.61 · g −8.67 · k 2.03', () => {
    const t = text(card(L, '공차 단위와 기초 편차'));
    const D = T.r30_50.D;
    expect(t).toContain(`D = √(30 × 50) = ${n(D, 2)} → ∛38.73 = ${n(Math.cbrt(D), 3)} → i = 0.45 × 3.383 + 0.039 = **${n(iUnit(D), 3)} µm**`);
    expect(t).toContain(`16 × 1.561 = ${n(16 * iUnit(D), 2)} → 표 **25 µm**, IT6 = ${n(10 * iUnit(D), 2)} → 표 **16 µm**`);
    expect(t).toContain(`−2.5 × ${n(D ** 0.34, 3)} = ${n(gEs(D), 2).replace('-', '−')} → 표 **−9 µm**`);
    expect(t).toContain(`+0.6 × ∛D = +${n(kEi(D), 2)} → 표 **+2 µm**`);
    expect(t).toContain(`−9 − 16 = ${-9 - 16}`.replace('-25', '−25'));
    // 기하 평균의 비: 38.73 ÷ 30 = 50 ÷ 38.73
    expect(card(L, '공차 단위와 기초 편차').whys![0].more![0].a).toContain(`= ${n(D / 30, 2)})`);
    expect(n(50 / D, 2)).toBe(n(D / 30, 2));
    // 등급마다 약 1.6배: 10 → 16 → 25 → 40 → 64 → 100
    expect(16 / 10).toBeCloseTo(1.6, 6);
    expect(100 / 64).toBeCloseTo(1.5625, 6);
  });

  it('풀이 ①: H7/g6 0.050 · 0.009 / H7/p6 0.042 · 0.001', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`40.025 − 39.975 = ${n((H7[1] - g6[1]) / 1000, 3)} mm`);
    expect(t).toContain(`40.000 − 39.991 = ${n((H7[0] - g6[0]) / 1000, 3)} mm`);
    expect(t).toContain(`+26 + 16 = +${26 + 16} µm`);
    expect(t).toContain(`40.042 − 40.000 = ${n((p6[1] - H7[0]) / 1000, 3)} mm`);
    expect(t).toContain(`40.026 − 40.025 = ${n((p6[0] - H7[1]) / 1000, 3)} mm`);
  });

  it('풀이 ②: 6308 축 0.030 · 0.002 / 하우징 0.050 · 0', () => {
    const t = text(card(L, '풀이 ②'));
    const bore = [-12, 0], od = [-15, 0], H7_90 = [0, 35];
    expect(t).toContain(`40.018 − 39.988 = ${n((k6[1] - bore[0]) / 1000, 3)} mm`);
    expect(t).toContain(`40.002 − 40.000 = ${n((k6[0] - bore[1]) / 1000, 3)} mm`);
    expect(t).toContain(`90.035 − 89.985 = ${n((H7_90[1] - od[0]) / 1000, 3)} mm`);
  });

  it('공차 누적: 4 × ±0.05 → ±0.20 · RSS ±0.10', () => {
    const t = text(card(L, '최악의 합과 통계적 합'));
    expect(t).toContain(`± (0.05 × 4) = **± ${n(0.05 * 4, 2)} mm**`);
    expect(t).toContain(`± √(0.05² × 4) = ± √${n(0.05 ** 2 * 4, 2)} = **± ${n(Math.sqrt(0.05 ** 2 * 4), 2)} mm**`);
    // 정규 분포 ±3σ 안 99.73 %
    const erf = (x: number) => { // Abramowitz–Stegun 7.1.26
      const t1 = 1 / (1 + 0.3275911 * x);
      return 1 - (((((1.061405429 * t1 - 1.453152027) * t1) + 1.421413741) * t1 - 0.284496736) * t1 + 0.254829592) * t1 * Math.exp(-x * x);
    };
    expect(n(erf(3 / Math.SQRT2) * 100, 2)).toBe('99.73');
    expect(t).toContain('약 99.73 %');
    expect(t).toContain(`약 ${n(100 - 99.73, 2)} %`);
  });

  it('온도: 49.5 µm · 열박음 87.5 K · 129.2 K', () => {
    const t = text(card(L, '온도가 끼워맞춤을 바꾼다'));
    expect(t).toContain(`(23 − 12) × 10⁻⁶ × 90 × 50 = **${n((23 - 12) * 1e-6 * 90 * 50, 4)} mm ≈ ${n((23 - 12) * 1e-6 * 90 * 50 * 1000, 1)} µm**`);
    expect(t).toContain(`0.042 ÷ (12 × 10⁻⁶ × 40) = **${n(0.042 / (12e-6 * 40), 1)} K**`);
    // 비교 대상: 풀이 ② 외륜–하우징 최대 틈새 90.035 − 89.985 = 0.050 mm
    expect(t).toContain(`외륜–하우징 최대 틈새(${Math.round((90.035 - 89.985) * 1000)} µm)`);
    expect(t).toContain(`(0.042 + 0.02) ÷ (12 × 10⁻⁶ × 40) = **${n(0.062 / (12e-6 * 40), 1)} K**`);
  });

  it('문항 계산', () => {
    expect(correct(quiz(L, 'MD23-q2'))).toBe(`${n((H7[1] - g6[1]) / 1000, 3)} mm`);
    expect(quiz(L, 'MD23-q2').options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n((H7[1] - g6[0]) / 1000, 3)} mm`, `${n((H7[0] - g6[0]) / 1000, 3)} mm`, `${n(16 / 1000, 3)} mm`]));
    expect(correct(quiz(L, 'MD23-q4'))).toBe(`± ${n(0.02 * 5, 2)} mm`);
    const q5 = quiz(L, 'MD23-q5');
    expect(correct(q5)).toBe(`약 ± ${n(Math.sqrt(5 * 0.02 ** 2), 3)} mm`);
    expect(q5.options[q5.answer].why).toContain(`√(5 × 0.02²) = √${n(5 * 0.02 ** 2, 3)} = ${n(Math.sqrt(5 * 0.02 ** 2), 4)} mm`);
    expect(q5.options[0].text).toBe(`약 ± ${n(0.02 / Math.sqrt(5), 3)} mm`);
    const q6 = quiz(L, 'MD23-q6');
    expect(correct(q6)).toBe(`${n((18 + 12) / 1000, 3)} mm`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${n(18 / 1000, 3)} mm`, `${n(16 / 1000, 3)} mm`, `${n(2 / 1000, 3)} mm`]));
    const q7 = quiz(L, 'MD23-q7');
    const D = T.r18_30.D;
    expect(correct(q7)).toBe(`약 ${Math.round(IT(16, D))} µm`);
    expect(q7.options[q7.answer].text).toBe('약 21 µm');
    expect(q7.options[q7.answer].why).toContain(`D = √(18 × 30) = ${n(D, 2)}, i = ${n(iUnit(D), 3)} µm, 16 × 1.307 = ${n(16 * iUnit(D), 1)}`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${Math.round(IT(10, D))} µm`, `약 ${n(iUnit(D), 1)} µm`, `약 ${Math.round(IT(25, D))} µm`]));
  });
});

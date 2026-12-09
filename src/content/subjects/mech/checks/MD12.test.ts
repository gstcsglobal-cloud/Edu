// MD12 조합 응력·모어 원·파손 이론 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Card, Why } from '../../../schema';

const whyText = (ws: Why[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyText(w.more)]);
const full = (c: Card) => [text(c), ...whyText(c.whys)].join('\n');

const L = load('MD12');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const um = (v: number) => String(v).replace('-', '−'); // 본문은 유니코드 빼기 기호
const mohr = (sx: number, sy: number, t: number) => {
  const C = (sx + sy) / 2, R = Math.hypot((sx - sy) / 2, t);
  return { C, R, s1: C + R, s2: C - R };
};
// 응력 변환을 직접 돌려 본다 — 주응력 방향에서 전단 0, 주응력 값 일치(공식 자체의 검산)
const rot = (sx: number, sy: number, t: number, th: number) => ({
  s: (sx + sy) / 2 + ((sx - sy) / 2) * Math.cos(2 * th) + t * Math.sin(2 * th),
  tau: -((sx - sy) / 2) * Math.sin(2 * th) + t * Math.cos(2 * th),
});
const vm = (s: number, t: number) => Math.sqrt(s ** 2 + 3 * t ** 2);
const tr = (s: number, t: number) => Math.sqrt(s ** 2 + 4 * t ** 2);

describe('MD12 숫자 검산', () => {
  it('굽힘 60 + 비틀림 40: σ1 80 · σ2 −20 · τmax 50', () => {
    const t = text(card(L, '주응력과 최대 전단 응력 공식'));
    const m = mohr(60, 0, 40);
    expect(t).toContain(`σ₁ = 60 ÷ 2 + √(30² + 40²) = 30 + 50 = **${m.s1} MPa**`);
    expect(t).toContain(`σ₂ = 30 − 50 = **${um(m.s2)} MPa**`);
    expect(t).toContain(`τ_max = √(30² + 40²) = **${m.R} MPa**`);
  });

  it('순수 비틀림: 45° 면의 수직 응력 = τ, 전단 0', () => {
    const r = rot(0, 0, 40, Math.PI / 4);
    expect(r.s).toBeCloseTo(40, 9);
    expect(r.tau).toBeCloseTo(0, 9);
  });

  it('풀이 ① 50·−30·30: C 10 · R 50 · 60 / −40 · 2θ 36.87° · θ 18.43°', () => {
    const t = text(card(L, '풀이 ①'));
    const m = mohr(50, -30, 30);
    expect(t).toContain(`C = (50 + (−30)) ÷ 2 = ${m.C} MPa`);
    expect(t).toContain(`R = √(((50 − (−30)) ÷ 2)² + 30²) = √(40² + 30²) = ${m.R} MPa`);
    expect(t).toContain(`σ₁ = 10 + 50 = ${m.s1} MPa, σ₂ = 10 − 50 = ${um(m.s2)} MPa`);
    const tw = Math.atan2(2 * 30, 50 - -30);
    expect(t).toContain(`tan 2θ_p = 2 × 30 ÷ (50 − (−30)) = ${(60 / 80).toFixed(2)} → 2θ_p = ${n((tw * 180) / Math.PI, 2)}°, θ_p = ${n((tw * 90) / Math.PI, 2)}°`);
    const r = rot(50, -30, 30, tw / 2);
    expect(r.s).toBeCloseTo(m.s1, 9);
    expect(r.tau).toBeCloseTo(0, 9);
  });

  it('풀이 ② Ø30·M 150·T 100: Z 2,650.7 · Zp 5,301.4 · 56.59 · 18.86 · 65.3 · 68.0 · n 4.2 · Te 180.28 · 34.0 · Me 165.14 · 62.3', () => {
    const t = text(card(L, '풀이 ②'));
    const Z = (Math.PI * 30 ** 3) / 32, Zp = (Math.PI * 30 ** 3) / 16;
    expect(t).toContain(`Z = π × 30³ ÷ 32 = ${n(Z, 1)} mm³, 극단면 계수 Z_p = π × 30³ ÷ 16 = ${n(Zp, 1)} mm³`);
    const s = 150_000 / Z, tau = 100_000 / Zp;
    expect(t).toContain(`σ = 150,000 ÷ 2,650.7 = ${n(s, 2)} MPa · 비틀림: τ = 100,000 ÷ 5,301.4 = ${n(tau, 2)} MPa`);
    // 반올림한 값으로 계산해도, 정밀 값으로 계산해도 같은 소수 1자리
    expect(n(vm(56.59, 18.86), 1)).toBe(n(vm(s, tau), 1));
    expect(n(tr(56.59, 18.86), 1)).toBe(n(tr(s, tau), 1));
    expect(t).toContain(`σ_vM = √(56.59² + 3 × 18.86²) = ${n(vm(s, tau), 1)} MPa`);
    expect(t).toContain(`σ_T = √(56.59² + 4 × 18.86²) = ${n(tr(s, tau), 1)} MPa`);
    expect(t).toContain(`n = 275 ÷ 65.3 = ${n(275 / 65.3, 1)}`);
    const Te = Math.hypot(150, 100);
    expect(t).toContain(`T_e = √(150² + 100²) = ${n(Te, 2)} N·m → τ_max = 180,280 ÷ 5,301.4 = ${n((Te * 1000) / Zp, 1)} MPa (= 68.0 ÷ 2`);
    expect((Te * 1000) / Zp).toBeCloseTo(tr(s, tau) / 2, 9); // 상당 비틀림 = 트레스카
    const Me = (150 + Te) / 2;
    expect(t).toContain(`M_e = (150 + 180.28) ÷ 2 = ${n(Me, 2)} N·m → σ₁ = 165,140 ÷ 2,650.7 = ${n((Me * 1000) / Z, 1)} MPa`);
    expect((Me * 1000) / Z).toBeCloseTo(mohr(s, 0, tau).s1, 9); // 상당 굽힘 = 최대 주응력
    // 폰 미제스 상당 모멘트 √(M² + 0.75T²) 도 같은 σvM
    expect((Math.sqrt(150 ** 2 + 0.75 * 100 ** 2) * 1000) / Z).toBeCloseTo(vm(s, tau), 9);
  });

  it('압력 용기 40·20: 면 안 10 · 진짜 20 · 트레스카 40 · 폰 미제스 34.6', () => {
    const t = text(card(L, '세 번째 주응력의 함정'));
    expect(t).toContain(`(40 − 20) ÷ 2 = ${(40 - 20) / 2} MPa`);
    expect(t).toContain(`(40 − 0) ÷ 2 = **${40 / 2} MPa**`);
    const v = Math.sqrt(40 ** 2 - 40 * 20 + 20 ** 2);
    expect(t).toContain(`√(40² − 40 × 20 + 20²) = ${n(v, 1)} MPa`);
  });

  it('순수 비틀림 항복: 137.5 · 158.8 MPa, 차이 약 15 %, √3', () => {
    const t = text(card(L, '파손 이론 고르기'));
    expect(t).toContain(`τ_y = σ_y ÷ 2 = **${275 / 2} MPa**`);
    expect(t).toContain(`τ_y = σ_y ÷ √3 = **${n(275 / Math.sqrt(3), 1)} MPa** (${n(1 / Math.sqrt(3), 3)} σ_y)`);
    expect(Math.round(100 * (2 / Math.sqrt(3) - 1))).toBe(15);
    expect(vm(0, 1)).toBeCloseTo(Math.sqrt(3), 12);
    // 평면 주응력식 폰 미제스와 축 식이 같다
    const m = mohr(80, 0, 30);
    expect(Math.sqrt(m.s1 ** 2 - m.s1 * m.s2 + m.s2 ** 2)).toBeCloseTo(vm(80, 30), 9);
  });

  it('문항 계산', () => {
    const q2 = quiz(L, 'MD12-q2');
    const m2 = mohr(80, 0, 30);
    expect(correct(q2)).toBe(`${m2.s1} MPa`);
    expect(q2.options[q2.answer].why).toContain(`80/2 + √(40² + 30²) = 40 + 50 = ${m2.s1} MPa`);
    expect(q2.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${80 + 30} MPa`, `${n(Math.hypot(80, 30), 1)} MPa`, `${m2.R} MPa`]));
    const q5 = quiz(L, 'MD12-q5');
    expect(correct(q5)).toBe(`${n(vm(80, 30), 1)} MPa`);
    expect(q5.options[q5.answer].why).toContain(`√(80² + 3 × 30²) = √(6,400 + 2,700) = √9,100 = ${n(vm(80, 30), 1)} MPa`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${tr(80, 30)} MPa`, `${n(Math.hypot(80, 30), 1)} MPa`, '110 MPa']));
    const q6 = quiz(L, 'MD12-q6');
    const m6 = mohr(100, 20, 30);
    expect(correct(q6)).toBe(`${m6.s1} MPa`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${m6.C} MPa`, '100 MPa', `${m6.C + 40 + 30} MPa`]));
    const q7 = quiz(L, 'MD12-q7');
    const Te = Math.hypot(400, 300);
    expect(correct(q7)).toBe(`${Te} N·m`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${400 + 300} N·m`, `${(400 + Te) / 2} N·m`, `${(400 + 300) / 2} N·m`]));
    const q8 = quiz(L, 'MD12-q8');
    expect(correct(q8)).toContain(`(40 − 0)/2 = ${40 / 2} MPa`);
    expect(correct(q8)).toContain(`≈ ${n(Math.sqrt(1200), 1)} MPa`);
  });
});

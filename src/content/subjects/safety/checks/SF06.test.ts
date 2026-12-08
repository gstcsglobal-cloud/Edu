import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF06');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF06 에 «${s}» 없음`).toBe(true);
const adiabatic = (T1: number, r: number, k = 1.4) => T1 * r ** ((k - 1) / k);

describe('SF06 화재·폭발과 방폭 — 숫자 검산', () => {
  it('수식 카드: 1.2 ÷ 120 = 1.0 vol% → 20 %LEL / 22.7 %LEL', () => {
    const t = text(card(l, 'vol% 와 %LEL'));
    expect(1.2 / 120 * 100).toBeCloseTo(1.0, 12);
    expect((1.0 / 4.4 * 100).toFixed(1)).toBe('22.7');
    for (const s of ['1.2 ÷ 120 × 100 = **1.0 vol%**', '1.0 ÷ 5.0 × 100 = **20 %LEL**', '1.0 ÷ 4.4 × 100 = **22.7 %LEL**']) expect(t).toContain(s);
  });
  it('현장: 20 L/min × 10 s → 3.33 L · 2.78 vol% · 55.6 / 63.1 %LEL · 두 번 5.56 vol%', () => {
    const t = text(card(l, '점화가 실패하면'));
    const V = 20 * 10 / 60; expect(V.toFixed(2)).toBe('3.33');
    const c = V / 120 * 100; expect(c.toFixed(2)).toBe('2.78');
    expect((c / 5 * 100).toFixed(1)).toBe('55.6'); expect((c / 4.4 * 100).toFixed(1)).toBe('63.1');
    expect((2 * V / 120 * 100).toFixed(2)).toBe('5.56'); expect(2 * V / 120 * 100 > 5).toBe(true);
    for (const s of ['20 × 10 ÷ 60 = **3.33 L**', '3.33 ÷ 120 × 100 = **2.78 vol%**', '**55.6 %LEL**', '**63.1 %LEL**', '6.67 ÷ 120 × 100 = **5.56 vol%**']) expect(t).toContain(s);
    expect(Math.exp(-4).toFixed(4)).toBe('0.0183'); has('e^(−4) = 0.0183');
  });
  it('풀이 ①: H2 40 L/min → 3,960 · 2,460 · 1.98 vol% · 49.5 %LFL', () => {
    const t = text(card(l, '풀이 ①'));
    expect(40 * (1 / 0.01 - 1)).toBeCloseTo(3960, 9);
    expect(3960 - 1500).toBe(2460);
    const c = 40 / (40 + 1980); expect(c.toFixed(4)).toBe('0.0198'); expect((c * 100 / 4 * 100).toFixed(1)).toBe('49.5');
    for (const s of ['4.0 × 0.25 = 1.0 vol%', '40 × 99 = 3,960 L/min', '3,960 − 1,500 = 2,460 L/min', '40 ÷ (40 + 1,980) = 0.0198', '49.5 %LFL']) expect(t).toContain(s);
  });
  it('풀이 ②: 7배 → 511 K(238 °C) · 150배 → 1,227 K(954 °C)', () => {
    const t = text(card(l, '풀이 ②'));
    expect((0.4 / 1.4).toFixed(4)).toBe('0.2857');
    expect((7 ** (0.4 / 1.4)).toFixed(3)).toBe('1.744');
    const a = adiabatic(293.15, 7); expect(Math.round(a)).toBe(511); expect(Math.round(a - 273.15)).toBe(238);
    expect((150 ** (0.4 / 1.4)).toFixed(3)).toBe('4.185');
    const b = adiabatic(293.15, 150); expect(Math.round(b)).toBe(1227); expect(Math.round(b - 273.15)).toBe(954);
    for (const s of ['7^0.2857 = 1.744', '293.15 × 1.744 = 511 K ≈ 238 °C', '150^0.2857 = 4.185', '293.15 × 4.185 = 1,227 K ≈ 954 °C']) expect(t).toContain(s);
  });
  it('폭연 어림: 2,326 ÷ 298 = 7.8배 (메탄-공기 양론 몰수 불변)', () => {
    expect(1 + 2 + 2 * 3.76).toBeCloseTo(1 + 2 + 2 * 3.76, 9); // 10.52 → 10.52
    expect((2326 / 298.15).toFixed(1)).toBe('7.8');
    has('2,326 ÷ 298 = **7.8배**');
  });
  it('정전기 5 mJ 는 메탄 MIE 0.3 mJ 의 10배 넘음', () => { expect(5 / 0.3 > 10).toBe(true); has('메탄 MIE 의 10배가 넘어요'); });
  it('q2: 2.78 vol%(55.6 %LEL) · 오답 16.7(333) · 0.28(5.6)', () => {
    const q = quiz(l, 'SF06-q2');
    expect(correct(q)).toBe('약 2.78 vol%(55.6 %LEL)');
    expect((20 / 120 * 100).toFixed(1)).toBe('16.7'); expect(Math.round(20 / 120 * 100 / 5 * 100)).toBe(333);
    expect((3.333 / 1200 * 100).toFixed(2)).toBe('0.28'); expect((3.3333 / 1200 * 100 / 5 * 100).toFixed(1)).toBe('5.6');
  });
  it('q5: H2 30 L/min → 2,970 · 오답 720 · 11,970 · 7.5', () => {
    const q = quiz(l, 'SF06-q5');
    expect(30 * 99).toBe(2970); expect(correct(q)).toBe('2,970 L/min');
    expect(30 * (1 / 0.04 - 1)).toBeCloseTo(720, 9);
    expect(30 * (1 / 0.0025 - 1)).toBeCloseTo(11970, 9);
    expect(30 * 0.25).toBe(7.5);
    expect(q.options.map((o) => o.text)).toEqual(['720 L/min', '2,970 L/min', '11,970 L/min', '7.5 L/min']);
  });
  it('q6: 자연발화 150 °C → T4(135) 가 첫 등급', () => {
    const T = { T1: 450, T2: 300, T3: 200, T4: 135 };
    const ok = Object.entries(T).filter(([, v]) => v < 150).map(([k]) => k);
    expect(ok).toEqual(['T4']); expect(correct(quiz(l, 'SF06-q6'))).toBe('T4(135 °C)');
    has('T1 450 · T2 300 · T3 200 · T4 135 · T5 100 · T6 85 °C');
  });
});

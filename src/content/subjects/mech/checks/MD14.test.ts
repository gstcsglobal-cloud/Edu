// MD14 파괴 역학과 크리프 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD14');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const K = (Y: number, s: number, a: number) => Y * s * Math.sqrt(Math.PI * a);
const ac = (Kic: number, Y: number, s: number) => (Kic / (Y * s)) ** 2 / Math.PI;
const lmp = (T: number, t: number, C = 20) => T * (C + Math.log10(t));
const lifeAt = (P: number, T: number, C = 20) => 10 ** (P / T - C);
const kel = (c: number) => c + 273.15;

describe('MD14 숫자 검산', () => {
  it('잉글리스: a 1 mm · ρ 0.01 mm → 21배', () => {
    const t = text(card(L, '응력 집중의 끝판왕'));
    expect(t).toContain(`σ × (1 + 2√(1 ÷ 0.01)) = σ × (1 + 2 × ${Math.sqrt(1 / 0.01)}) = **${1 + 2 * Math.sqrt(1 / 0.01)}σ**`);
  });

  it('K: 100 MPa · a 4 mm → 11.21 MPa√m', () => {
    const t = text(card(L, '응력 확대 계수 K와 파괴 인성'));
    expect(t).toContain(`K = 1 × 100 × √(π × 0.004) = **${n(K(1, 100, 0.004), 2)} MPa√m**`);
    const w = card(L, '응력 확대 계수 K와 파괴 인성').whys!.map((x) => x.a).join('\n');
    expect(w).toContain(`√1,000 ≈ ${n(Math.sqrt(1000), 1)}배`);
  });

  it('상동 온도: 철 270·451 °C, 알루미늄 373 K ≈ 100 °C, 납 0.49', () => {
    const t = text(card(L, '뜨거우면 천천히 늘어난다'));
    const Fe = kel(1538), Al = kel(660.32), Pb = kel(327.46);
    expect(t).toContain(`1,538 °C = ${n(Fe, 0)} K → 0.3배 ${n(0.3 * Fe - 273.15, 0)} °C, 0.4배 ${n(0.4 * Fe - 273.15, 0)} °C`);
    expect(t).toContain(`660 °C = ${n(Al, 0)} K → 0.4배 ${n(0.4 * Al, 0)} K ≈ **${n(0.4 * Al - 273.15, 0)} °C**`);
    expect(t).toContain(`327 °C = ${n(Pb, 0)} K → 상온(293 K)이 이미 **${n(293.15 / Pb, 2)}배**`);
    const w = card(L, '뜨거우면 천천히 늘어난다').whys![0].a;
    expect(w).toContain(`0.4 × 660 = ${n(0.4 * 660, 0)} °C`);
  });

  it('풀이 ①: 강 19.9 mm(2a 39.8) · 세라믹 0.127 mm', () => {
    const t = text(card(L, '풀이 ①'));
    const a1 = ac(50, 1, 200), a2 = ac(4, 1, 200);
    expect(t).toContain(`(50 ÷ 200)² = ${(50 / 200) ** 2} ÷ π = ${n(a1, 4)} m = ${n(a1 * 1000, 1)} mm (금 전체 길이 2a = ${n(2 * a1 * 1000, 1)} mm)`);
    expect(t).toContain(`(4 ÷ 200)² = ${n((4 / 200) ** 2, 4)} ÷ π = ${n(a2, 6)} m = ${n(a2 * 1000, 3)} mm`);
    expect(ac(50, 1, 100) / a1).toBeCloseTo(4, 12); // 응력 절반 → 4배
  });

  it('풀이 ②: 700 °C·1,000 h → 600 °C 4.3 × 10⁵ h(약 49년, 약 430배)', () => {
    const t = text(card(L, '풀이 ②'));
    const T1 = kel(700), T2 = kel(600);
    const P = lmp(T1, 1000);
    expect(t).toContain(`T₁ = 700 + 273.15 = ${n(T1, 2)} K`);
    expect(t).toContain(`973.15 × (20 + log 1,000) = 973.15 × 23 = ${n(P, 0)}`);
    expect(t).toContain(`T₂ = 600 + 273.15 = ${n(T2, 2)} K`);
    expect(t).toContain(`log t_r = 22,382 ÷ 873.15 − 20 = ${n(22382 / T2, 2)} − 20 = ${n(22382 / T2 - 20, 2)}`);
    const life = lifeAt(P, T2);
    expect(n(life / 1e5, 1)).toBe('4.3');
    expect(n(10 ** 5.63 / 1e5, 1)).toBe('4.3'); // 반올림한 지수로 해도 같다
    expect(t).toContain(`≈ ${n(life / 1e5, 1)} × 10⁵ h (약 ${Math.round(life / 8760)}년)`);
    expect(Math.round(life / 1000 / 10) * 10).toBe(430);
  });

  it('문항 계산', () => {
    const q2 = quiz(L, 'MD14-q2');
    expect(correct(q2)).toBe(`약 ${n(0.4 * kel(660) - 273.15, 0)} °C`);
    expect(q2.options.map((o) => o.text)).toEqual(expect.arrayContaining([`약 ${n(0.4 * 660, 0)} °C`, `약 ${n(0.4 * kel(660), 0)} °C`]));
    const q5 = quiz(L, 'MD14-q5');
    expect(correct(q5)).toBe(`약 ${n(K(1.12, 100, 0.002), 2)} MPa√m`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(1.12 * 100 * Math.sqrt(0.002), 2)} MPa√m`, `약 ${n(K(1.12, 100, 2), 1)} MPa√m`, `약 ${n(K(1, 100, 0.002), 2)} MPa√m`]));
    expect(q5.options[q5.answer].why).toContain(`112 × ${n(Math.sqrt(Math.PI * 0.002), 4)}`);
    const q6 = quiz(L, 'MD14-q6');
    expect(correct(q6)).toBe(`약 ${n(ac(60, 1, 300) * 1000, 1)} mm`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n((60 / 300) ** 2 * 1000, 1)} mm`, `약 ${n((60 / 300 / Math.PI) * 1000, 1)} mm`, `약 ${n(2 * ac(60, 1, 300) * 1000, 1)} mm`]));
    const q7 = quiz(L, 'MD14-q7');
    const P7 = lmp(kel(650), 1000);
    expect(correct(q7)).toBe(`약 ${n(lifeAt(P7, kel(550)) / 1e5, 1)} × 10⁵ h`);
    expect(q7.options[q7.answer].why).toContain(`P = 923.15 × 23 = ${n(P7, 0)} → log t = 21,232 ÷ 823.15 − 20 = ${n(21232 / kel(550) - 20, 2)}`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n((1000 * kel(650)) / kel(550), 0)} h`, `약 ${n(10 ** ((650 * 23) / 550 - 20) / 1e7, 1)} × 10⁷ h`]));
  });
});

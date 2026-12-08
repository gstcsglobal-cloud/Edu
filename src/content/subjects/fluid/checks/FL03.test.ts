// FL03 부력·표면장력·모세관: 본문·풀이·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL03');
const g = 9.80665, sigma = 0.073;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const cap = (d: number, s = sigma) => (4 * s) / (1000 * g * d);

describe('FL03 숫자 검산', () => {
  it('1 L 잠김 → 9.8 N · 얼음 917/1000 → 약 92 %', () => {
    expect((1000 * g * 0.001).toFixed(1)).toBe('9.8');
    expect(Math.round(917 / 1000 * 100)).toBe(92);
    expect(all).toContain('**9.8 N**');
    expect(all).toContain('약 **92 %**');
  });

  it('풀이 ①·q2: 부력 20 N, V 2.04 L, m 5.099 kg, ρ 2,500 · 오답 1,667 / 600 / 400', () => {
    const V = 20 / (1000 * g);
    expect((V * 1000).toFixed(2)).toBe('2.04');
    expect(V.toFixed(6)).toBe('0.002039');
    expect((50 / g).toFixed(3)).toBe('5.099');
    expect(Math.round((50 / g) / V)).toBe(2500);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['0.002039 m³', '2.04 L', '5.099 kg', '2,500 kg/m³']) expect(c).toContain(s);
    expect(correct(quiz(L, 'FL03-q2'))).toBe('2,500 kg/m³');
    expect(shows(opt('FL03-q2', 0), 50 / 30 * 1000, 0)).toBe(true);
    expect(shows(opt('FL03-q2', 2), 30 / 50 * 1000, 0)).toBe(true);
    expect(shows(opt('FL03-q2', 3), 20 / 50 * 1000, 0)).toBe(true);
  });

  it('풀이 ②·q7 플로트: V 5.236e-4, 부력 5.13 N, 무게 1.96 N, 38.2 % / 30.6 % · 오답 48 % · 완전 잠김 6.4 N', () => {
    const V = Math.PI * 0.1 ** 3 / 6;
    expect((V * 1e4).toFixed(3)).toBe('5.236');
    expect((1000 * g * V).toFixed(2)).toBe('5.13');
    expect((0.2 * g).toFixed(2)).toBe('1.96');
    expect((0.2 / 1000 / V * 100).toFixed(1)).toBe('38.2');
    expect((0.2 / 1250 / V * 100).toFixed(1)).toBe('30.6');
    expect(Math.round(0.2 / 1000 / V * 1.25 * 100)).toBe(48);
    expect((1250 * g * V).toFixed(1)).toBe('6.4');
    const c = text(card(L, '풀이 ②'));
    for (const s of ['5.236×10⁻⁴ m³', '523.6 cm³', '5.13 N', '1.96 N', '38.2 %', '30.6 %']) expect(c).toContain(s);
    expect(correct(quiz(L, 'FL03-q7'))).toBe('약 31 %');
    expect(opt('FL03-q7', 1)).toBe('약 38 %');
    expect(opt('FL03-q7', 2)).toBe('약 48 %');
    expect(quiz(L, 'FL03-q7').options[3].why).toContain('6.4 N');
  });

  it('모세관 h = 4σ/(ρgd): 1 mm 29.8 mm, 0.5 mm 59.6 mm, 10 mm 약 3 mm · q5 오답 14.9 / 0.03', () => {
    expect((cap(0.001) * 1000).toFixed(1)).toBe('29.8');
    expect((cap(0.0005) * 1000).toFixed(1)).toBe('59.6');
    expect(Math.round(cap(0.01) * 1000)).toBe(3);
    expect(correct(quiz(L, 'FL03-q5'))).toBe('약 29.8 mm');
    expect(shows(opt('FL03-q5', 0), cap(0.001) / 2 * 1000, 1)).toBe(true);
    expect(shows(opt('FL03-q5', 2), cap(0.0005) * 1000, 1)).toBe(true);
    expect(shows(opt('FL03-q5', 3), cap(0.001), 2)).toBe(true);
    expect(all).toContain('1 mm 관에서 약 30 mm, 0.5 mm면 약 60 mm');
  });

  it('물방울 ΔP = 2σ/r: 0.1 mm 2,920 Pa(2.9 kPa), 10 μm 29 kPa · q6 오답 1.46 / 5.84 / 2.92 Pa', () => {
    const dp = (r: number) => 2 * sigma / r;
    expect(Math.round(dp(5e-5))).toBe(2920);
    expect(Math.round(dp(5e-6) / 1000)).toBe(29);
    expect(all).toContain('약 2.9 kPa');
    expect(all).toContain('약 29 kPa');
    expect(correct(quiz(L, 'FL03-q6'))).toBe('약 2.92 kPa');
    expect(shows(opt('FL03-q6', 0), dp(1e-4) / 1000, 2)).toBe(true);
    expect(shows(opt('FL03-q6', 2), 2 * dp(5e-5) / 1000, 2)).toBe(true);
    expect(shows(opt('FL03-q6', 3), dp(0.05), 2)).toBe(true);
  });

  it('모세관 길이 √(σ/ρg) ≈ 2.7 mm (σ 0.0728, ρ 998.2)', () => {
    expect((Math.sqrt(0.0728 / (998.2 * g)) * 1000).toFixed(1)).toBe('2.7');
    expect(all).toContain('약 2.7 mm');
  });

  it('분무 표면 에너지: 1 L → 100 μm, 60 m², 4.4 J, 2 bar 200 J의 약 2 %', () => {
    const A = 6 * 0.001 / 1e-4;
    expect(A).toBeCloseTo(60, 9);
    expect((sigma * A).toFixed(1)).toBe('4.4');
    expect(200e3 * 0.001).toBeCloseTo(200, 9);
    expect(Math.round(sigma * A / 200 * 100)).toBe(2);
    const c = text(card(L, '물방울을 만드는 에너지'));
    for (const s of ['**60 m²**', '**4.4 J**', '200 J', '약 **2 %**']) expect(c).toContain(s);
  });
});

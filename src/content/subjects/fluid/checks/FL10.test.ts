// FL10 차원해석과 상사: 상사 속도·π 지수·오일러 환산·상관식 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL10');
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i];
const f = (v: number, d: number) => v.toFixed(d);
const nuAir = 1.5e-5, nuW = 1.0e-6;

describe('FL10 숫자 검산', () => {
  it('Re 상사 예: 같은 공기 1/10 → 50 m/s, 물 → 3.33 m/s(× 0.0667), ν 15배', () => {
    expect(5 * 10).toBe(50);
    expect(f(nuW / nuAir, 4)).toBe('0.0667');
    expect(f(5 * 10 * nuW / nuAir, 2)).toBe('3.33');
    expect(Math.round(nuAir / nuW)).toBe(15);
    const c = text(card(L, '레이놀즈 상사'));
    for (const s of ['v_m = 5 × 10 = **50 m/s**', 'v_m = 5 × 10 × (1.0×10⁻⁶ ÷ 1.5×10⁻⁵) = 50 × 0.0667 = **약 3.33 m/s**', 'ν가 15배 작아서']) expect(c).toContain(s);
  });

  it('펌프 상사: 0.8² = 64 %, 0.8³ ≈ 51 %', () => {
    expect(Math.round(0.8 ** 2 * 100)).toBe(64);
    expect(Math.round(0.8 ** 3 * 100)).toBe(51);
    expect(all).toContain('80 % → 0.8³ ≈ 51 %');
  });

  it('풀이 ①: π 4개, 지수 a = b = c = −1', () => {
    expect(7 - 3).toBe(4);
    const a = -1, b = -1;
    expect(1 + a).toBe(0);
    expect(-1 - b).toBe(0);
    const c = -(-1 - 3 * a + b);
    expect(c).toBe(-1);
    expect(-1 + 3 - 1 + c).toBe(0);
    const t = text(card(L, '풀이 ①'));
    for (const s of ['n = 7', 'π는 7 − 3 = 4개', 'M: 1 + a = 0 → a = −1', 'T: −1 − b = 0 → b = −1', 'L: −1 − 3a + b + c = −1 + 3 − 1 + c = 0 → c = −1']) expect(t).toContain(s);
  });

  it('풀이 ②: Re 200,000, 모형 2.0 m/s, 실물 21.6 Pa, K 1.0 둘 다, 830배·93배', () => {
    const Re = 6 * 0.5 / nuAir;
    expect(Math.round(Re)).toBe(200000);
    expect(f(Re * nuW / 0.1, 1)).toBe('2.0');
    expect(f(1.2 * 36, 1)).toBe('43.2');
    expect(f(2000 * 43.2 / 4000, 1)).toBe('21.6');
    expect(f(2000 / (0.5 * 1000 * 4), 1)).toBe('1.0');
    expect(f(21.6 / (0.5 * 1.2 * 36), 1)).toBe('1.0');
    expect(Math.round(1000 / 1.2 / 10) * 10).toBe(830);
    expect(Math.round(1000 * 4 / 43.2)).toBe(93);
    const t = text(card(L, '풀이 ②'));
    for (const s of ['Re = 6 × 0.5 ÷ (1.5×10⁻⁵) = 200,000', 'v = Re × ν ÷ D = 200,000 × 1.0×10⁻⁶ ÷ 0.1 = 2.0 m/s', 'ΔP_p = 2,000 × (1.20 × 6²) ÷ (1,000 × 2.0²) = 2,000 × 43.2 ÷ 4,000 = 21.6 Pa', '모형 K = 2,000 ÷ (½ × 1,000 × 4) = 1.0, 실물 K = 21.6 ÷ (½ × 1.20 × 36) = 1.0 ✔']) expect(t).toContain(s);
    expect(all).toContain('약 830배 무겁고(1,000 ÷ 1.20)');
    expect(all).toContain('약 93배');
  });

  it('프루드 1/16: 속도 1/4, 유량 1/1,024', () => {
    expect(Math.sqrt(1 / 16)).toBe(0.25);
    expect(16 ** 2.5).toBe(1024);
    const t = text(card(L, '프루드 상사'));
    for (const s of ['√(1/16) = **1/4배**', '(1/16)^2.5 = **1/1,024배**']) expect(t).toContain(s);
    expect(all).toContain('16^2.5 = 1,024');
  });

  it('부분 상사: 10^1.5 ≈ 31.6', () => {
    expect(f(10 ** 1.5, 1)).toBe('31.6');
    expect(text(card(L, '부분 상사'))).toContain('10^1.5 ≈ **31.6**');
  });

  it('디터스–뵐터: Pr 7.0, Nu ≈ 501', () => {
    const Pr = 1.002e-3 * 4180 / 0.598;
    expect(f(Pr, 1)).toBe('7.0');
    expect(Math.round(0.023 * 1e5 ** 0.8 * 7.0 ** 0.4)).toBe(501);
    const t = text(card(L, '상관식의 뜻'));
    for (const s of ['Pr = 1.002×10⁻³ × 4,180 ÷ 0.598 = **약 7.0**', 'Nu = 0.023 × 100,000^0.8 × 7.0^0.4 = **약 501**']) expect(t).toContain(s);
  });

  it('q4: 5 − 3 = 2 · 오답 8 / 15 / 3', () => {
    expect(correct(quiz(L, 'FL10-q4'))).toBe(`${5 - 3}개`);
    expect(opt('FL10-q4', 0).text).toBe(`${5 + 3}개`);
    expect(opt('FL10-q4', 1).text).toBe(`${5 * 3}개`);
  });

  it('q5: 2.67 · 오답 40 / 0.4 / 600', () => {
    expect(correct(quiz(L, 'FL10-q5'))).toBe(`약 ${f(4 * 10 * nuW / nuAir, 2)} m/s`);
    expect(opt('FL10-q5', 0).text).toBe(`${4 * 10} m/s`);
    expect(opt('FL10-q5', 2).text).toBe(`${4 / 10} m/s`);
    expect(opt('FL10-q5', 3).text).toBe(`${Math.round(4 * 10 * nuAir / nuW)} m/s`);
    expect(opt('FL10-q5', 1).why).toContain('40 ÷ 15 ≈ 2.67 m/s');
  });

  it('q6: 1 · 오답 0.2 / 5 / 0.008', () => {
    expect(correct(quiz(L, 'FL10-q6'))).toBe(`${5 * Math.sqrt(1 / 25)} m/s`);
    expect(opt('FL10-q6', 0).text).toBe(`${5 / 25} m/s`);
    expect(opt('FL10-q6', 3).text).toBe(`${5 / 625} m/s`);
    expect(Math.sqrt(25)).toBe(5);
  });

  it('q7: 1/32 (10^1.5)', () => {
    expect(Math.round(10 ** 1.5)).toBe(32);
    expect(correct(quiz(L, 'FL10-q7'))).toContain('약 1/32(10^1.5분의 1)');
  });
});

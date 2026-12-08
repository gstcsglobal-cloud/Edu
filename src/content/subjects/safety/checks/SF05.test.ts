import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF05');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF05 에 «${s}» 없음`).toBe(true);
const dalziel = (T: number) => 165 / Math.sqrt(T); // mA — 시험 관례 식

describe('SF05 전기 안전 — 숫자 검산', () => {
  it('수식 카드: 220 ÷ 2,000 = 110 mA · 220 ÷ 500 = 440 mA', () => {
    const t = text(card(l, 'I = V ÷ R'));
    expect(220 / 2000).toBeCloseTo(0.11, 12); expect(220 / 500).toBeCloseTo(0.44, 12);
    expect(t).toContain('220 ÷ 2,000 = 0.11 A = **110 mA**'); expect(t).toContain('220 ÷ 500 = 0.44 A = **440 mA**');
  });
  it('정전기: ½ × 100 pF × (10 kV)² = 5 mJ', () => {
    expect(0.5 * 100e-12 * 10000 ** 2).toBeCloseTo(0.005, 12);
    has('½ × 100×10⁻¹² F × (10,000 V)² = **0.005 J = 5 mJ**');
  });
  it('풀이 ①: 165 mA · 13.6 J · 952.6 mA · 3 %', () => {
    const t = text(card(l, '풀이 ①'));
    expect(dalziel(1)).toBe(165);
    expect((0.165 ** 2 * 500 * 1).toFixed(1)).toBe('13.6');
    expect(Math.sqrt(0.03).toFixed(4)).toBe('0.1732');
    expect(dalziel(0.03).toFixed(1)).toBe('952.6');
    expect((30 / dalziel(0.03)).toFixed(3)).toBe('0.031');
    for (const s of ['I = 165 ÷ √1 = 165 mA = 0.165 A', '0.165² × 500 × 1 = 13.6 J', '165 ÷ √0.03 = 165 ÷ 0.1732 = 952.6 mA', '30 mA ÷ 952.6 mA = 0.031']) expect(t).toContain(s);
  });
  it('풀이 ②: 218 mA · 176 V · 176 mA(정밀 175) · 62.9 V · 4.4 A', () => {
    const t = text(card(l, '풀이 ②'));
    expect(Math.round(220 / 1010 * 1000)).toBe(218);
    expect(220 * 40 / 50).toBe(176);
    const par = 40 * 1000 / 1040; const Vt = 220 * par / (10 + par);
    expect(Math.round(Vt / 1000 * 1000)).toBe(175);
    expect((220 * 4 / 14).toFixed(1)).toBe('62.9'); expect(Math.round(220 * 4 / 14)).toBe(63);
    expect(220 / 50).toBeCloseTo(4.4, 12);
    for (const s of ['220 ÷ (10 + 1,000) = 0.218 A = 218 mA', '220 × 40 ÷ 50 = 176 V', '176 ÷ 1,000 = 0.176 A = 176 mA', '약 175 mA', '220 × 4 ÷ (10 + 4) = 62.9 V', '220 ÷ (10 + 40) = 4.4 A']) expect(t).toContain(s);
  });
  it('아크 플래시 1.2 cal/cm² ≈ 5.0 J/cm²', () => {
    expect((1.2 * 4.184).toFixed(1)).toBe('5.0');
    has('1.2 × 4.184 = 약 5.0 J/cm²');
  });
  it('q3: 440 mA · 오답 0.44 mA · 2.27 A · 44 mA', () => {
    const q = quiz(l, 'SF05-q3');
    expect(correct(q)).toBe('440 mA');
    expect((500 / 220).toFixed(2)).toBe('2.27'); expect(q.options[1].text).toBe('2.27 A');
    expect(220 / 5000).toBeCloseTo(0.044, 12); expect(q.options[3].text).toBe('44 mA');
  });
  it('q5: 13.6 J · 오답 82.5 · 13,612,500 · 6.8', () => {
    const q = quiz(l, 'SF05-q5');
    expect(correct(q)).toBe('13.6 J');
    expect(0.165 * 500).toBeCloseTo(82.5, 9);
    expect(165 ** 2 * 500).toBe(13612500);
    expect((0.5 * 0.165 ** 2 * 500).toFixed(1)).toBe('6.8');
    expect(q.options.map((o) => o.text)).toEqual(['13.6 J', '82.5 J', '13,612,500 J', '6.8 J']);
  });
  it('q6: 220 × 10 ÷ 20 = 110 V · 오답 22 V', () => {
    const q = quiz(l, 'SF05-q6');
    expect(220 * 10 / 20).toBe(110); expect(correct(q)).toBe('110 V');
    expect(220 / 10).toBe(22);
    expect(q.options[1].why).toContain('220 × R₃ ÷ (R₂ + R₃) = 220 × 10 ÷ 20 = 110 V');
  });
  it('누전차단기 30 mA · 0.03초', () => { has('**30 mA 이하**'); has('**0.03초 이내**'); });
});

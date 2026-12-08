import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF07');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF07 에 «${s}» 없음`).toBe(true);
const AIR = 28.96;

describe('SF07 가스 누출 — 숫자 검산', () => {
  it('상대밀도 = M ÷ 28.96 (IUPAC 2021 원자량)', () => {
    const t = text(card(l, '상대밀도'));
    const M = { H2: 2 * 1.008, CH4: 12.011 + 4 * 1.008, NH3: 14.007 + 3 * 1.008, HF: 1.008 + 18.998, C3H8: 3 * 12.011 + 8 * 1.008, Cl2: 2 * 35.45 };
    expect(M.CH4.toFixed(3)).toBe('16.043'); expect(M.NH3.toFixed(3)).toBe('17.031'); expect(M.HF.toFixed(3)).toBe('20.006'); expect(M.C3H8.toFixed(3)).toBe('44.097');
    expect((M.H2 / AIR).toFixed(3)).toBe('0.070'); expect((M.CH4 / AIR).toFixed(3)).toBe('0.554');
    expect((M.NH3 / AIR).toFixed(3)).toBe('0.588'); expect((M.HF / AIR).toFixed(3)).toBe('0.691');
    expect((M.C3H8 / AIR).toFixed(2)).toBe('1.52'); expect((M.Cl2 / AIR).toFixed(2)).toBe('2.45');
    for (const s of ['2.016 ÷ 28.96 = **0.070**', '16.043 ÷ 28.96 = **0.554**', '17.031 ÷ 28.96 = **0.588**', '20.006 ÷ 28.96 = **0.691**', '44.097 ÷ 28.96 = **1.52**', '70.90 ÷ 28.96 = **2.45**']) expect(t).toContain(s);
  });
  it('TWA 예: (40 × 2 + 10 × 6) ÷ 8 = 17.5 ppm · q4 오답 25 / 140 / 23.3', () => {
    expect((40 * 2 + 10 * 6) / 8).toBe(17.5);
    has('(40 × 2 + 10 × 6) ÷ 8 = (80 + 60) ÷ 8 = **17.5 ppm**');
    const q = quiz(l, 'SF07-q4');
    expect(correct(q)).toBe('17.5 ppm');
    expect((40 + 10) / 2).toBe(25); expect(80 + 60).toBe(140); expect((140 / 6).toFixed(1)).toBe('23.3');
    expect(q.options.map((o) => o.text)).toEqual(['25 ppm', '140 ppm', '23.3 ppm', '17.5 ppm']);
  });
  it('경보 1/4 LFL: 5.0 × 0.25 = 1.25 vol% (4.4 → 1.1)', () => {
    expect(5.0 * 0.25).toBe(1.25); expect((4.4 * 0.25).toFixed(1)).toBe('1.1');
    has('5.0 × 0.25 = **1.25 vol%**'); has('4.4 기준이면 1.1 vol%');
  });
  it('풀이 ①: TWA 1.25 · 혼합 0.625 + 0.4 = 1.025', () => {
    const t = text(card(l, '풀이 ①'));
    const twa = (3.0 * 2 + 1.0 * 4 + 0 * 2) / 8; expect(twa).toBe(1.25);
    expect(twa / 2 + 12 / 30).toBeCloseTo(1.025, 12);
    for (const s of ['(3.0 × 2 + 1.0 × 4 + 0 × 2) ÷ 8 = (6.0 + 4.0 + 0) ÷ 8 = 1.25 ppm', '1.25 ÷ 2 + 12 ÷ 30 = 0.625 + 0.4 = 1.025 > 1']) expect(t).toContain(s);
  });
  it('q6: 1.0 ÷ 2 + 12 ÷ 30 = 0.9 · 오답 13 · 0.45', () => {
    const q = quiz(l, 'SF07-q6');
    expect(1.0 / 2 + 12 / 30).toBeCloseTo(0.9, 12); expect(correct(q)).toContain('0.9');
    expect(q.options[0].why).toContain('1.0 ÷ 2 + 12 ÷ 30 = 0.5 + 0.4 = 0.9');
    expect(1 + 12).toBe(13); expect(0.9 / 2).toBeCloseTo(0.45, 12);
  });
  it('풀이 ②: 12 mL/min ÷ 6 m³/min = 2 ppm · k 0.25 → 8 ppm · e^(−3) = 0.050 → 30 min', () => {
    const t = text(card(l, '풀이 ②'));
    expect(12e-6 / 6 * 1e6).toBeCloseTo(2, 12);
    expect(2 / 0.25).toBe(8);
    expect(Math.exp(-3).toFixed(3)).toBe('0.050');
    expect(3 * 60 / 6).toBe(30);
    for (const s of ['12 × 10⁻⁶ m³/min ÷ 6 m³/min = 2 × 10⁻⁶ = 2 ppm', '2 ppm ÷ 0.25 = 8 ppm', 'e^(−3) = 0.050', 't = 3 × 60 ÷ 6 = 30 min']) expect(t).toContain(s);
  });
  it('노출 기준 값은 L24·SE02 와 같은 글자', () => { has('TWA **30 ppm**'); has('STEL **200 ppm**'); has('IDLH **1,200 ppm**'); has('IDLH **30 ppm**'); });
});

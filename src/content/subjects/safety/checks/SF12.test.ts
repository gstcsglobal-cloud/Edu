import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF12');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF12 에 «${s}» 없음`).toBe(true);
const O2 = 20.9; // 건조 공기 산소 vol% (SF03·L34 와 같은 값)
const AIR = 28.96; // g/mol (이 앱 상수)
const N2M = 2 * 14.007; // IUPAC 2021

describe('SF12 밀폐 공간과 질식 — 숫자 검산', () => {
  it('수식 카드: 18 % → x 0.139 · 10 % → 0.522 · x 0.9 → 2.09 %', () => {
    const t = text(card(l, 'N2가 얼마나 섞이면'));
    expect((1 - 18 / O2).toFixed(3)).toBe('0.139');
    expect((1 - 10 / O2).toFixed(3)).toBe('0.522');
    expect((O2 * 0.1).toFixed(2)).toBe('2.09');
    for (const s of ['x = 1 − 18 ÷ 20.9 = **0.139**(13.9 %)', 'x = 1 − 10 ÷ 20.9 = **0.522**', '20.9 × 0.1 = **2.09 %**']) expect(t).toContain(s);
    expect(card(l, 'N2가 얼마나 섞이면').formula).toContain('O2(%) = 20.9 × (1 − x)');
  });

  it('N2 상대밀도: 28.014 ÷ 28.96 = 0.967', () => {
    expect(N2M.toFixed(2)).toBe('28.01');
    expect((N2M / AIR).toFixed(3)).toBe('0.967');
    has('28.01 g/mol로 공기(28.96 g/mol)'); has('상대밀도 약 0.967');
  });

  it('환기 카드: e⁻³ = 5.0 % · e⁻⁵ = 0.7 %', () => {
    const t = text(card(l, '환기 — 공기를'));
    expect((Math.exp(-3) * 100).toFixed(1)).toBe('5.0');
    expect((Math.exp(-5) * 100).toFixed(1)).toBe('0.7');
    expect(t).toContain('e⁻³ = 5.0 %'); expect(t).toContain('e⁻⁵ = 0.7 %');
  });

  it('풀이 ①: 2 m³·0.5 m³/min·k 0.5 → 0.125 /min · 18 % 15.0분 · 19.5 % 20.8분 · 5.2번', () => {
    const t = text(card(l, '풀이 ①'));
    const r = (0.5 * 0.5) / 2;
    expect(r).toBeCloseTo(0.125, 12);
    const d0 = O2 - 2.0;
    expect(d0).toBeCloseTo(18.9, 9);
    expect((O2 - 18)).toBeCloseTo(2.9, 9); expect(O2 - 19.5).toBeCloseTo(1.4, 9);
    expect((d0 / 2.9).toFixed(3)).toBe('6.517');
    expect(Math.log(d0 / 2.9).toFixed(3)).toBe('1.874');
    const ta = Math.log(d0 / 2.9) / r;
    expect(ta.toFixed(1)).toBe('15.0');
    expect(d0 / 1.4).toBeCloseTo(13.5, 9);
    expect(Math.log(13.5).toFixed(3)).toBe('2.603');
    const tb = Math.log(13.5) / r;
    expect(tb.toFixed(1)).toBe('20.8');
    expect(((20.8 * 0.5) / 2).toFixed(1)).toBe('5.2');
    for (const s of ['0.5 × 0.5 = 0.25 m³/min → 감쇠 속도 0.25 ÷ 2 = 0.125 /min', '20.9 − 2.0 = 18.9 %p', 'ln(18.9 ÷ 2.9) ÷ 0.125 = ln(6.517) ÷ 0.125 = 1.874 ÷ 0.125 = 15.0분', 'ln(13.5) ÷ 0.125 = 2.603 ÷ 0.125 = 20.8분', '20.8분 × 0.5 m³/min ÷ 2 m³ = 5.2번']) expect(t).toContain(s);
  });

  it('풀이 ②: 30 m³·N2 50 L/min → 600분 · ln(20.9 ÷ 18) = 0.1494 → 89.6분 · 어림 83.3분', () => {
    const t = text(card(l, '풀이 ②'));
    expect((18 / O2).toFixed(4)).toBe('0.8612');
    expect((1 - 18 / O2).toFixed(4)).toBe('0.1388');
    expect(30 / 0.05).toBeCloseTo(600, 9);
    expect((O2 / 18).toFixed(4)).toBe('1.1611');
    expect(Math.log(O2 / 18).toFixed(4)).toBe('0.1494');
    expect((600 * Math.log(O2 / 18)).toFixed(1)).toBe('89.6');
    expect((0.1388 * 600).toFixed(1)).toBe('83.3');
    for (const s of ['1 − x = 18 ÷ 20.9 = 0.8612 → x = 0.1388', '600 × ln(20.9 ÷ 18) = 600 × ln(1.1611) = 600 × 0.1494 = 89.6분', '0.1388 × 600 = 83.3분']) expect(t).toContain(s);
  });

  it('q4: x = 1 − 15.0 ÷ 20.9 = 0.282 · 오답 5.9 · 71.8 · 13.9', () => {
    const q = quiz(l, 'SF12-q4');
    expect((15 / O2).toFixed(3)).toBe('0.718');
    expect(((1 - 15 / O2) * 100).toFixed(1)).toBe('28.2');
    expect(correct(q)).toBe('28.2 %');
    expect((O2 - 15).toFixed(1)).toBe('5.9'); expect(q.options[0].text).toBe('5.9 %');
    expect(((15 / O2) * 100).toFixed(1)).toBe('71.8'); expect(q.options[2].text).toBe('71.8 %');
    expect(((1 - 18 / O2) * 100).toFixed(1)).toBe('13.9'); expect(q.options[3].text).toBe('13.9 %');
  });

  it('q5: 4 m³·1 m³/min·k 0.5, 5.9 → 18 % = 13.1분 · 오답 6.6(k 없음) · 41.4(ln 없음) · 4.0', () => {
    const q = quiz(l, 'SF12-q5');
    const d0 = O2 - 5.9, d1 = O2 - 18;
    expect(d0).toBeCloseTo(15.0, 9);
    expect((d0 / d1).toFixed(3)).toBe('5.172');
    expect(Math.log(d0 / d1).toFixed(3)).toBe('1.643');
    const r = (0.5 * 1) / 4;
    expect((Math.log(d0 / d1) / r).toFixed(1)).toBe('13.1');
    expect(correct(q)).toBe('약 13.1분');
    expect((Math.log(d0 / d1) / (1 / 4)).toFixed(1)).toBe('6.6'); expect(q.options[1].text).toBe('약 6.6분');
    expect((5.172 / r).toFixed(1)).toBe('41.4'); expect(q.options[2].text).toBe('약 41.4분');
    expect(4 / 1).toBe(4); expect(q.options[3].text).toBe('4.0분');
  });

  it('기준 숫자: 적정 공기(18 · 23.5 · CO2 1.5 % · CO 30 ppm · 황화수소 10 ppm) · OSHA 19.5 % · 10 %LFL · NIOSH 약 60 %', () => {
    for (const s of ['산소 **18 % 이상 23.5 % 미만**', 'CO2 **1.5 % 미만**', 'CO **30 ppm 미만**', '황화수소 **10 ppm 미만**', '산소 19.5 % 미만 또는 23.5 % 초과, 가연성 10 %LFL 초과', '**약 60 %가 구조하려던 사람**']) has(s);
  });
});

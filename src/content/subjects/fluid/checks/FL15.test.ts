// FL15 상사 법칙과 속도 제어 절감: 본문·풀이·문항·«왜?» 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL15');
const g = 9.81, rho = 1000;
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const pw = (qM3h: number, h: number) => rho * g * (qM3h / 3600) * h;

describe('FL15 숫자 검산', () => {
  it('80 %·90 %·절반: 0.64·0.512 / 0.81·0.729 / 1/8, 10 % 올리면 1.331', () => {
    expect(f(0.8 ** 2, 2)).toBe('0.64');
    expect(f(0.8 ** 3, 3)).toBe('0.512');
    expect(f(0.9 ** 2, 2)).toBe('0.81');
    expect(f(0.9 ** 3, 3)).toBe('0.729');
    expect(0.5 ** 3).toBe(1 / 8);
    expect(f(1.1 ** 3, 3)).toBe('1.331');
    const c = text(card(L, '80 % 속도의 숫자'));
    for (const s of ['양정: 0.8² = 0.64 → **64 %**', '동력: 0.8³ = 0.512 → **약 51 %**', '유량 90 %, 양정 0.81 → 81 %, 동력 0.729 → **72.9 %**', '동력 **1/8**']) expect(c).toContain(s);
    expect(all).toContain('1.1³ = 1.331이라 **약 33 %**');
  });

  it('블로워: 15 × 0.512 = 7.68 kW, 7.32 kW, × 8,000 h ≈ 58,600 kWh, 48 Hz = 80 %', () => {
    expect(f(15 * 0.8 ** 3, 2)).toBe('7.68');
    expect(f(15 - 7.68, 2)).toBe('7.32');
    expect(Math.round(7.32 * 8000 / 100) * 100).toBe(58600);
    expect(48 / 60).toBe(0.8);
    const c = text(card(L, '배기 블로워를 80 %로'));
    for (const s of ['15 × 0.8³ = 15 × 0.512 = **7.68 kW**', '15 − 7.68 = **7.32 kW**', '7.32 × 8,000 = **약 58,600 kWh**']) expect(c).toContain(s);
  });

  it('트리밍 200 → 180 mm: 90 · 81 · 72.9 %', () => {
    const r = 180 / 200;
    expect(r).toBe(0.9);
    expect(text(card(L, '지름이 바뀔 때'))).toContain('200 mm → 180 mm(0.9배) → 유량 90 %, 양정 81 %, 동력 72.9 %');
  });

  it('풀이 ①: 1,800 → 1,500 rpm → 25.0 m³/h, 13.89 m, 1.447 kW', () => {
    const r = 1500 / 1800;
    expect(f(r, 4)).toBe('0.8333');
    expect(f(30 * r, 1)).toBe('25.0');
    expect(f(r ** 2, 4)).toBe('0.6944');
    expect(f(20 * r ** 2, 2)).toBe('13.89');
    expect(f(r ** 3, 4)).toBe('0.5787');
    expect(f(2.5 * r ** 3, 3)).toBe('1.447');
    const c = text(card(L, '풀이 ① — 회전수를 바꿀 때'));
    for (const s of ['1,500 ÷ 1,800 = 5/6 = 0.8333', '30 × 0.8333 = 25.0 m³/h', '20 × (5/6)² = 20 × 0.6944 = 13.89 m', '2.5 × (5/6)³ = 2.5 × 0.5787 = 1.447 kW ≈ 1.45 kW']) expect(c).toContain(s);
  });

  it('풀이 ②: 밸브 27.5 m·1,124 W vs 회전수 18.75 m·766 W, r = 0.852, 약 32 %', () => {
    expect(32 - 0.02 * 225).toBe(27.5);
    expect(12 + 0.03 * 225).toBe(18.75);
    expect(27.5 - 18.75).toBe(8.75);
    expect(Math.round(pw(15, 27.5))).toBe(1124);
    expect(Math.round(pw(15, 18.75))).toBe(766);
    const r2 = (18.75 + 4.5) / 32;
    expect(f(r2, 4)).toBe('0.7266');
    expect(f(Math.sqrt(r2), 3)).toBe('0.852');
    expect(f(Math.sqrt(r2) * 100, 1)).toBe('85.2');
    expect(Math.round(pw(15, 27.5)) - Math.round(pw(15, 18.75))).toBe(358);
    expect(Math.round((1 - 18.75 / 27.5) * 100)).toBe(32);
    const c = text(card(L, '풀이 ② — 같은 15 m³/h'));
    for (const s of ['H = 32 − 0.02 × 225 = 27.5 m', '12 + 0.03 × 225 = 18.75 m → 밸브가 27.5 − 18.75 = 8.75 m를 버린다', '1,000 × 9.81 × (15 ÷ 3,600) × 27.5 = 1,124 W', '32r² − 4.5 = 18.75 → r² = 0.7266 → r = 0.852 → 약 85.2 % 속도', '1,000 × 9.81 × (15 ÷ 3,600) × 18.75 = 766 W', '1,124 − 766 = 358 W → 밸브 방식의 약 32 %']) expect(c).toContain(s);
  });

  it('최저 속도: 32r² = 12 → r = 0.612 (약 61 %)', () => {
    expect(f(Math.sqrt(12 / 32), 3)).toBe('0.612');
    expect(all).toContain('32r² = 12 → r = 0.612, **약 61 % 속도**');
  });

  it('전문: 1,308 W × 0.75³ = 552 W(절감 756) vs 실제 766 W(절감 542), 약 40 % 부풀림', () => {
    const base = pw(20, 24);
    expect(Math.round(base)).toBe(1308);
    expect(f(0.75 ** 3, 4)).toBe('0.4219');
    expect(Math.round(1308 * 0.75 ** 3)).toBe(552);
    expect(1308 - 552).toBe(756);
    expect(1308 - 766).toBe(542);
    expect(Math.round((756 / 542 - 1) * 100)).toBe(39);
    const c = text(card(L, '절감 추정의 함정'));
    for (const s of ['1,000 × 9.81 × (20 ÷ 3,600) × 24 = 1,308 W', '1,308 × 0.75³ = 1,308 × 0.4219 = **약 552 W** → 절감 약 756 W', '**약 766 W** → 절감 약 542 W', '**약 40 %** 부풀렸어요']) expect(c).toContain(s);
  });

  it('q2·q4·q5·q6 보기 산술', () => {
    expect(correct(quiz(L, 'FL15-q2'))).toBe(`${f(0.9 ** 3 * 100, 1)} %`);
    expect(opt('FL15-q2', 2).text).toBe(`약 ${f(0.9 ** 4 * 100, 1)} %`);
    expect(correct(quiz(L, 'FL15-q4'))).toBe(`${45 / 60 * 100} %`);
    expect(opt('FL15-q4', 1).text).toBe(`약 ${Math.round(0.75 ** 2 * 100)} %`);
    expect(opt('FL15-q4', 2).text).toBe(`약 ${Math.round(0.75 ** 3 * 100)} %`);
    expect(correct(quiz(L, 'FL15-q5'))).toBe(`${f(20 * 0.81, 1)} m`);
    expect(opt('FL15-q5', 0).text).toBe(`${f(20 * 0.9, 1)} m`);
    expect(opt('FL15-q5', 2).text).toBe(`약 ${f(20 * 0.729, 1)} m`);
    expect(opt('FL15-q5', 3).text).toBe(`약 ${f(20 * 0.9 ** 4, 1)} m`);
    const r = 1500 / 1800;
    expect(correct(quiz(L, 'FL15-q6'))).toBe(`약 ${f(2.5 * r ** 3, 2)} kW`);
    expect(opt('FL15-q6', 0).text).toBe(`약 ${f(2.5 * r, 2)} kW`);
    expect(opt('FL15-q6', 1).text).toBe(`약 ${f(2.5 * r ** 2, 2)} kW`);
    expect(opt('FL15-q6', 2).text).toBe(`약 ${f(2.5 * r ** 4, 2)} kW`);
    expect(Math.round(0.7 ** 3 * 100)).toBe(34);
    expect(quiz(L, 'FL15-q8').question).toContain('0.7³ = 34 %');
  });
});

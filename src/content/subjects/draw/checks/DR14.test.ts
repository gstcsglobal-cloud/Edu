// DR14 도면에서 현장으로 — psi·inch·°F 환산과 표본 불일치율을 다시 계산해 JSON 의 계산 줄·정답과 대조
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR14');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR14 에 «${s}» 없음`).toBe(true);

const PSI = 6.895; // 본문 반올림값(NIST 6.894 757)
const INCH = 25.4; // 정의값
const ATM = 101.325;
const f2c = (f: number) => (f - 32) / 1.8;
const df2dc = (df: number) => df / 1.8;

describe('DR14 압력 psi → kPa', () => {
  it('6.895 는 NIST 6.894 757 의 반올림', () => {
    expect(6.894757.toFixed(3)).toBe('6.895');
  });
  it('풀이 ①: 15 psig 103.4 · 12 psig 82.7 kPa(g), 절대압 약 205 kPa(a)', () => {
    expect((15 * PSI).toFixed(1)).toBe('103.4');
    expect((12 * PSI).toFixed(1)).toBe('82.7');
    expect((103.4 + 101.3).toFixed(1)).toBe('204.7');
    expect(Math.round(15 * PSI + ATM)).toBe(205);
    expect(Math.round((15 + 14.695949) * 6.894757)).toBe(205); // psia 로 계산해도 같다
    const c = text(card(L, '풀이 ①'));
    for (const s of ['15 × 6.895 = 103.4 kPa(g)', '12 × 6.895 = 82.7 kPa(g)', '103.4 kPa + 101.3 kPa ≈ 204.7 kPa(a) — 약 205 kPa(a)']) expect(c).toContain(s);
    has('15 psig = 15 × 6.895 = 103.4 kPa(g)');
  });
  it('psig 를 psia 로 읽으면 절반쯤: 15 psig ≈ 29.7 psia', () => {
    expect((15 + 14.695949).toFixed(1)).toBe('29.7');
    has('15 psig 는 절대압으로 약 29.7 psia');
  });
  it('이중 표기 반올림: 103 ÷ 6.895 = 14.94 psi', () => {
    expect((103 / PSI).toFixed(2)).toBe('14.94');
    has('103 ÷ 6.895 = 14.94 psi');
  });
  it('q5: 80 psig = 551.6 kPa(g) (오답 11.6 · 652.9 · 5.5)', () => {
    expect(`${(80 * PSI).toFixed(1)} kPa(g)`).toBe(correct(quiz(L, 'DR14-q5')));
    expect([(80 / PSI).toFixed(1), (80 * PSI + ATM).toFixed(1), ((80 * PSI) / 100).toFixed(1)]).toEqual(['11.6', '652.9', '5.5']);
    has('80 × 6.895 = 551.6 kPa(g)');
    has('551.6 + 101.3 은 절대압');
  });
});

describe('DR14 온도 °F → °C', () => {
  it('풀이 ①: 140 °F = 60.0 °C', () => {
    expect(f2c(140).toFixed(1)).toBe('60.0');
    has('(140 − 32) ÷ 1.8 = 108 ÷ 1.8 = 60.0 °C');
  });
  it('풀이 ②: 120 °F 48.9, 140 °F 60.0, 차이 11.1 (함정 −6.7)', () => {
    expect([f2c(120).toFixed(1), f2c(140).toFixed(1), df2dc(20).toFixed(1), (60.0 - 48.9).toFixed(1), f2c(20).toFixed(1)]).toEqual(['48.9', '60.0', '11.1', '11.1', '-6.7']);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['(120 − 32) ÷ 1.8 = 88 ÷ 1.8 = 48.9 °C', '60.0 − 48.9 = 11.1 °C, 검산 20 ÷ 1.8 = 11.1 °C', '(20 − 32) ÷ 1.8 = −6.7 °C']) expect(c).toContain(s);
  });
  it('q6: 30 °F 차이 = 16.7 °C (오답 −1.1 · 54 · 30)', () => {
    expect(`${df2dc(30).toFixed(1)} °C`).toBe(correct(quiz(L, 'DR14-q6')));
    expect([f2c(30).toFixed(1), (30 * 1.8).toFixed(0)]).toEqual(['-1.1', '54']);
    has('30 ÷ 1.8 = 16.7 °C');
  });
  it('눈금 간격 180 ÷ 100 = 1.8', () => {
    expect(180 / 100).toBe(1.8);
    has('180 ÷ 100 = 1.8');
  });
});

describe('DR14 길이 inch → mm', () => {
  it('1/4" = 6.35 mm (6 mm 와 0.35, 약 5.5 %) · 3/8" = 9.525 mm (10 mm 와 0.475)', () => {
    expect((INCH / 4).toFixed(2)).toBe('6.35');
    expect((INCH / 4 - 6).toFixed(2)).toBe('0.35');
    expect(((0.35 / 6.35) * 100).toFixed(1)).toBe('5.5');
    expect(((INCH * 3) / 8).toFixed(3)).toBe('9.525');
    expect((10 - (INCH * 3) / 8).toFixed(3)).toBe('0.475');
    has('1/4" 튜브 = 6.35 mm 로 6 mm 튜브와 0.35 mm 차이');
    has('3/8" = 9.525 mm 로 10 mm 와 0.475 mm 차이');
    has('1/4" 튜브 지름의 약 5.5 %');
  });
  it('q4: 0.25 × 25.4 = 6.35 mm', () => {
    expect((0.25 * INCH).toFixed(2)).toBe('6.35');
    expect(correct(quiz(L, 'DR14-q4'))).toContain('6.35 mm');
    has('0.25 × 25.4 = 6.35 mm');
    has('25.4 ÷ 4 = 6.35 mm');
  });
});

describe('DR14 as-built 표본 불일치율', () => {
  it('6 ÷ 40 = 15 %', () => {
    expect((6 / 40) * 100).toBe(15);
    has('40곳을 확인해 6곳이 다르면 불일치율 6 ÷ 40 = 15 %');
  });
});

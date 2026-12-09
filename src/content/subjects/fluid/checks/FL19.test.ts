// FL19 배기 덕트와 부압 관리: 압력 사다리·단위 바꿈·덕트 손실·풍속·봉수 높이를 다시 계산해 본문·풀이·문항·«왜?»와 대조.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL19');
const mmAq = 9.80665, rhoAir = 1.2;
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const area = (d: number) => Math.PI * d * d / 4;

describe('FL19 숫자 검산', () => {
  it('압력 사다리: −800 + 150 = −650, −650 + 400 = −250', () => {
    expect(-800 + 150).toBe(-650);
    expect(-650 + 400).toBe(-250);
    const c = text(card(L, '압력 사다리 — 메인'));
    for (const s of ['−800 + 150 = **−650 Pa**', '−650 + 400 = **−250 Pa**']) expect(c).toContain(s);
  });

  it('단위: −25 mmH2O = −245.2 Pa, −250 Pa = −25.5 mmH2O, 1 inH2O ≈ 249.1 Pa', () => {
    expect(f(-25 * mmAq, 1)).toBe('-245.2');
    expect(f(-250 / mmAq, 1)).toBe('-25.5');
    expect(f(25.4 * mmAq, 1)).toBe('249.1');
    expect(-120 - (-250)).toBe(130);
    const c = text(card(L, '부압의 단위'));
    for (const s of ['−25 × 9.80665 = **−245.2 Pa**', '−250 Pa ÷ 9.80665 = **−25.5 mmH2O**', '1 inH2O ≈ **249.1 Pa**', '0 쪽으로 130 Pa 상승']) expect(c).toContain(s);
  });

  it('풀이 ①: 100 mm·6 m³/min → 12.732 m/s, 97.26 Pa, 194.5 + 87.5 = 282.1 Pa = 28.8 mmH2O', () => {
    const A = area(0.1);
    expect(f(A, 7)).toBe('0.0078540');
    const v = 0.1 / A;
    expect(f(v, 3)).toBe('12.732');
    expect(f(12.732 ** 2, 2)).toBe('162.10');
    const pd = 0.5 * rhoAir * 12.732 ** 2;
    expect(f(pd, 2)).toBe('97.26');
    expect(f(0.02 * 10 / 0.1, 1)).toBe('2.0');
    expect(f(2.0 * 97.26, 1)).toBe('194.5');
    expect(f(0.9 * 97.26, 1)).toBe('87.5');
    expect(f(2.9 * 97.26, 1)).toBe('282.1');
    expect(f(282.1 / mmAq, 1)).toBe('28.8');
    const c = text(card(L, '풀이 ① — 분기 덕트'));
    for (const s of ['A = π × 0.1² ÷ 4 = 0.0078540 m²', 'v = 0.1 ÷ 0.0078540 = 12.732 m/s', '½ × 1.20 × 12.732² = 0.6 × 162.10 = 97.26 Pa', '2.0 × 97.26 = 194.5 Pa', '0.9 × 97.26 = 87.5 Pa', '2.9 × 97.26 = 282.1 Pa → 282.1 ÷ 9.80665 = 28.8 mmH2O']) expect(c).toContain(s);
  });

  it('125 mm 로 키우면: 0.64 · 0.41 · 약 0.33배, 8.15 m/s', () => {
    expect((100 / 125) ** 2).toBeCloseTo(0.64, 10);
    expect(f(0.64 ** 2, 2)).toBe('0.41');
    expect(f(0.8 * 0.64 ** 2, 2)).toBe('0.33');
    expect(f(12.732 * 0.64, 2)).toBe('8.15');
    expect(all).toContain('(100 ÷ 125)² = 0.64배, 동압은 0.64² = 0.41배');
    expect(all).toContain('12.73 → 8.15 m/s');
  });

  it('풀이 ②: (가) −650 · +50, (나) −300 · +100', () => {
    expect(-800 + 150 + 400 + 300).toBe(50);
    expect(-450 + 150).toBe(-300);
    expect(-300 + 400).toBe(100);
    expect(-300 - (-650)).toBe(350);
    const c = text(card(L, '풀이 ② — 압력 사다리'));
    for (const s of ['인렛 = −650 + 700 = +50 Pa', '출구 = −450 + 150 = −300 Pa(0 쪽으로 350 Pa)', '인렛 = −300 + 400 = +100 Pa']) expect(c).toContain(s);
  });

  it('물기둥 10 mm ≈ 98 Pa, 봉수 −500 Pa → 51 mm', () => {
    expect(Math.round(10 * mmAq)).toBe(98);
    expect(Math.round(500 / mmAq)).toBe(51);
    expect(all).toContain('물기둥 51 mm 이상(500 ÷ 9.80665)');
    expect(all).toContain('약 98 Pa(10 × 9.80665)');
  });

  it('문항 보기 산술(q2·q3·q5·q6)', () => {
    expect(correct(quiz(L, 'FL19-q2'))).toBe(`약 −${Math.round(30 * mmAq)} Pa`);
    expect(opt('FL19-q2', 0).text).toBe(`약 −${f(30 / mmAq, 2)} Pa`);
    expect(opt('FL19-q2', 2).text).toBe(`약 −${Math.round(300 * mmAq).toLocaleString('en-US')} Pa`);
    expect(-700 + 100 + 350).toBe(-250);
    expect(correct(quiz(L, 'FL19-q3'))).toBe('−250 Pa');
    expect(-700 - 100 - 350).toBe(-1150);
    expect(-700 + 350).toBe(-350);
    const q = 12 / 60;
    expect(correct(quiz(L, 'FL19-q5'))).toBe(`약 ${f(q / area(0.15), 1)} m/s`);
    expect(opt('FL19-q5', 0).text).toBe(`약 ${f(q / (Math.PI * 0.15 ** 2), 2)} m/s`);
    expect(opt('FL19-q5', 1).text).toBe(`약 ${Math.round(12 / area(0.15))} m/s`);
    expect(opt('FL19-q5', 3).text).toBe(`약 ${f(q / 0.15 ** 2, 2)} m/s`);
    expect(f(area(0.15), 5)).toBe('0.01767');
    expect(correct(quiz(L, 'FL19-q6'))).toBe(`${200 * 1.5 ** 2} Pa`);
    expect(opt('FL19-q6', 0).text).toBe(`${200 * 1.5} Pa`);
    expect(opt('FL19-q6', 2).text).toBe(`${200 * 1.5 ** 3} Pa`);
  });
});

// FL04 연속 방정식: 본문·풀이·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL04');
const area = (d: number) => Math.PI * d * d / 4;
const T0 = 273.15;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i].text;

describe('FL04 숫자 검산', () => {
  it('q2·본문: 40 → 20 mm, 2 m/s → 8 m/s · 오답 4 / 1 / 0.5', () => {
    expect(2 * (40 / 20) ** 2).toBe(8);
    expect(all).toContain('2 × (40/20)² = **8 m/s**');
    expect(correct(quiz(L, 'FL04-q2'))).toBe('8 m/s');
    expect(opt('FL04-q2', 0)).toBe(`${2 * 2} m/s`);
    expect(opt('FL04-q2', 1)).toBe(`${2 * 20 / 40} m/s`);
    expect(opt('FL04-q2', 3)).toBe(`${2 * (20 / 40) ** 2} m/s`);
  });

  it('q3: 50 mm, 200 L/min → 1.70 m/s · 오답 0.42 / 102 / 1,698', () => {
    const Q = 200 / 60000;
    expect((Q / area(0.05)).toFixed(2)).toBe('1.70');
    expect(area(0.05).toFixed(6)).toBe('0.001963');
    expect(correct(quiz(L, 'FL04-q3'))).toBe('약 1.70 m/s');
    expect(shows(opt('FL04-q3', 1), Q / (Math.PI * 0.05 ** 2), 2)).toBe(true);
    expect(shows(opt('FL04-q3', 2), (200 / 1000) / area(0.05), 0)).toBe(true);
    expect(shows(opt('FL04-q3', 3), (200 / 60) / area(0.05), 0)).toBe(true);
  });

  it('q4·현장: 넓이 0.5 m², 10 L/min → 2 cm/분 · 2 m² → 0.5 cm/분 · 오답 20 cm', () => {
    expect(0.01 / 0.5).toBeCloseTo(0.02, 12);
    expect(0.01 / 2 * 100).toBeCloseTo(0.5, 12);
    expect(0.1 / 0.5 * 100).toBeCloseTo(20, 9);
    expect(all).toContain('**0.02 m(2 cm)/분**');
    expect(all).toContain('0.5 cm/분');
    expect(correct(quiz(L, 'FL04-q4'))).toBe('1분에 약 2 cm씩 오른다');
    expect(opt('FL04-q4', 2)).toContain('20 cm');
  });

  it('온도비: 800 °C 3.93배(392.9 m³/h), 1,000 °C 4.66배 · q5 오답 293 / 25', () => {
    const r800 = (800 + T0) / T0, r1000 = (1000 + T0) / T0;
    expect((100 * r800).toFixed(1)).toBe('392.9');
    expect(r800.toFixed(2)).toBe('3.93');
    expect(r1000.toFixed(2)).toBe('4.66');
    expect(all).toContain('약 393 m³/h');
    expect(all).toContain('약 4.66배');
    expect(correct(quiz(L, 'FL04-q5'))).toBe('약 393 m³/h');
    expect(Math.round(100 * 800 / 273)).toBe(293);
    expect(opt('FL04-q5', 1)).toBe('약 293 m³/h');
    expect(Math.round(100 / r800)).toBe(25);
    expect(opt('FL04-q5', 3)).toBe('약 25 m³/h');
    expect(((800 / 273)).toFixed(2)).toBe('2.93');
    expect(all).toContain('2.93배로 **틀려요**');
  });

  it('풀이 ①: 150 mm 덕트, 6.18 m/s vs 1.57 m/s, 질량 129.2 kg/h 양쪽 일치', () => {
    const A = area(0.15);
    expect(A.toFixed(5)).toBe('0.01767');
    const Q = 100 * (800 + T0) / T0 / 3600;
    expect(Q.toFixed(4)).toBe('0.1091');
    expect((Q / A).toFixed(2)).toBe('6.18');
    expect((100 / 3600 / A).toFixed(2)).toBe('1.57');
    const rhoN = 28.96 / 22.414;
    expect(rhoN.toFixed(3)).toBe('1.292');
    expect((100 * rhoN).toFixed(1)).toBe('129.2');
    const rhoHot = rhoN * T0 / (800 + T0);
    expect(rhoHot.toFixed(4)).toBe('0.3289');
    expect((rhoHot * 100 * (800 + T0) / T0).toFixed(1)).toBe('129.2');
    const c = text(card(L, '풀이 ①'));
    for (const s of ['392.9 m³/h', '0.01767 m²', '0.1091 m³/s', '6.18 m/s', '1.57 m/s', '1.292 kg/Nm³', '0.3289 kg/m³', '129.2 kg/h']) expect(c).toContain(s);
  });

  it('부압 −1 kPa → 부피 약 1 % 증가', () => {
    expect((101.325 / 100.325).toFixed(2)).toBe('1.01');
    expect(all).toContain('101.325 ÷ 100.325 ≈ 1.01');
  });

  it('물 20 → 60 °C 약 1.5 % 팽창', () => {
    expect(((998.2 / 983.2 - 1) * 100).toFixed(1)).toBe('1.5');
    expect(all).toContain('약 1.5 % 부풀어요');
  });

  it('풀이 ②·q7: 4.5 m³/min, 10 m/s → 97.7 mm, 100 mm에서 9.55 m/s · 오답 49 / 757 / 7.5 mm', () => {
    const Q = 4.5 / 60;
    expect(Q).toBeCloseTo(0.075, 12);
    const d = Math.sqrt(4 * (Q / 10) / Math.PI);
    expect(d.toFixed(4)).toBe('0.0977');
    expect((4 * 0.0075 / Math.PI).toFixed(6)).toBe('0.009549');
    expect(area(0.1).toFixed(6)).toBe('0.007854');
    expect((Q / area(0.1)).toFixed(2)).toBe('9.55');
    const c = text(card(L, '풀이 ②'));
    for (const s of ['0.075 m³/s', '0.0075 m²', '0.0977 m', '98 mm', '9.55 m/s']) expect(c).toContain(s);
    expect(correct(quiz(L, 'FL04-q7'))).toBe('약 98 mm');
    expect(Math.round(Math.sqrt(0.0075 / Math.PI) * 1000)).toBe(49);
    expect(Math.round(Math.sqrt(4 * (4.5 / 10) / Math.PI) * 1000)).toBe(757);
    expect(opt('FL04-q7', 0)).toBe('약 49 mm');
    expect(opt('FL04-q7', 1)).toBe('약 757 mm');
  });

  it('q8: 온도비 3.9² ≈ 15배(십수 배)', () => {
    const r = (800 + T0) / T0;
    expect(Math.round(r * r)).toBe(15);
    expect(quiz(L, 'FL04-q8').options[0].why).toContain('3.9² ≈ 15배');
    expect(correct(quiz(L, 'FL04-q8'))).toContain('약 3.9배');
  });

  it('합류: 25 °C 100 Nm³/h → 109.2, 200 °C 50 Nm³/h → 86.6 실제 m³/h, 표준은 150 Nm³/h · 물 1 mol 증기 22.4 L', () => {
    expect((100 * (25 + T0) / T0).toFixed(1)).toBe('109.2');
    expect((50 * (200 + T0) / T0).toFixed(1)).toBe('86.6');
    expect(100 + 50).toBe(150);
    const c = text(card(L, '질량 보존의 일반형'));
    for (const s of ['**150 Nm³/h**', '약 109.2 + 86.6 m³/h']) expect(c).toContain(s);
    expect(all).toContain('약 22.4 L');
  });
});

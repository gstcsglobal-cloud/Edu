// FL06 운동량 방정식: 본문·풀이·문항·«왜?» 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL06');
const g = 9.81;
const area = (d: number) => Math.PI * d * d / 4;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i];
const f = (v: number, d: number) => v.toFixed(d);

describe('FL06 숫자 검산', () => {
  it('분류 → 평판: 20 mm·10 m/s → 31.4 N(약 3.2 kg) · q2 오답 3.14 / 126 / 15.7', () => {
    const A = area(0.02);
    expect(f(A, 7)).toBe('0.0003142');
    expect(f(A * 10, 6)).toBe('0.003142');
    const F = 1000 * A * 10 * 10;
    expect(f(F, 1)).toBe('31.4');
    expect(f(F / g, 1)).toBe('3.2');
    const c = text(card(L, '물줄기가 벽을 미는 힘'));
    for (const s of ['A = π × 0.02² ÷ 4 = 0.0003142 m²', 'Q = A × v = 0.003142 m³/s(약 3.1 L/s)', 'F = 1,000 × 0.003142 × 10 = **31.4 N** (약 3.2 kg을 드는 무게)']) expect(c).toContain(s);
    expect(correct(quiz(L, 'FL06-q2'))).toBe('약 31.4 N');
    expect(f(1000 * A * 10, 2)).toBe('3.14');
    expect(Math.round(1000 * Math.PI * 0.02 ** 2 * 100)).toBe(126);
    expect(f(0.5 * F, 1)).toBe('15.7');
    expect(opt('FL06-q2', 2).why).toContain('F = ρAv² = 1,000 × 0.0003142 × 100 = 31.4 N');
  });

  it('노즐 반동: 15 L/min·120 m/s → 0.25 kg/s → 30 N · 7.2 MPa → 120 m/s · q3 오답 1,800 / 0.25 / 15', () => {
    expect(15 / 60).toBe(0.25);
    expect(0.25 * 120).toBe(30);
    expect(all).toContain('반동 F = ṁv = 0.25 × 120 = **30 N**(약 3 kg 무게)');
    expect(Math.round(30 / g)).toBe(3);
    expect(Math.sqrt(2 * 7.2e6 / 1000)).toBeCloseTo(120, 9);
    expect(all).toContain('√(2 × 7,200,000 ÷ 1,000) = 120 m/s');
    expect(correct(quiz(L, 'FL06-q3'))).toBe('약 30 N');
    expect(opt('FL06-q3', 1).text).toBe(`약 ${(15 * 120).toLocaleString('en-US')} N`);
    expect(opt('FL06-q3', 3).text).toBe(`약 ${0.5 * 30} N`);
  });

  it('풀이 ① 엘보: A 0.007854, v 2.546, PA 1,570.8, ṁv 50.9, 성분 1,621.7, 합력 2,293, 압력 몫 97 %', () => {
    const A = area(0.1);
    expect(f(A, 6)).toBe('0.007854');
    const v = 0.02 / A;
    expect(f(v, 3)).toBe('2.546');
    const PA = 200000 * A, mv = 1000 * 0.02 * v;
    expect(f(PA, 1)).toBe('1570.8');
    expect(f(mv, 1)).toBe('50.9');
    expect(f(PA + mv, 1)).toBe('1621.7');
    expect(Math.round((PA + mv) * Math.SQRT2)).toBe(2293);
    expect(Math.round(PA / (PA + mv) * 100)).toBe(97);
    const c = text(card(L, '풀이 ①'));
    for (const s of [
      'v = 0.02 ÷ 0.007854 = 2.546 m/s',
      'PA = 200,000 × 0.007854 = 1,570.8 N',
      'ṁv = ρQv = 1,000 × 0.02 × 2.546 = 50.9 N',
      'Rx = −(1,570.8 + 50.9) = −1,621.7 N',
      'Ry = 1,570.8 + 50.9 = 1,621.7 N',
      '1,621.7 × √2 = 2,293 N',
      '1,570.8 ÷ 1,621.7 ≈ 97 %',
    ]) expect(c).toContain(s);
    expect(all).toContain('성분당 약 1,571 N');
  });

  it('풀이 ②·q5 움직이는 평판: 282.7 N · 고정 785.4 N · 오답 660 / 471', () => {
    const A = area(0.05);
    expect(f(A, 6)).toBe('0.001963');
    expect(f(A * 12, 5)).toBe('0.02356');
    expect(f(1000 * A * 144, 1)).toBe('282.7');
    expect(f(1000 * A * 400, 1)).toBe('785.4');
    const c = text(card(L, '풀이 ②'));
    for (const s of ['Q상대 = A(v − u) = 0.001963 × 12 = 0.02356 m³/s', 'F = ρA(v − u)² = 1,000 × 0.001963 × 12² = 282.7 N', 'F = ρAv² = 1,000 × 0.001963 × 20² = 785.4 N']) expect(c).toContain(s);
    expect(correct(quiz(L, 'FL06-q5'))).toBe('약 283 N');
    expect(opt('FL06-q5', 0).text).toBe(`약 ${Math.round(1000 * A * (400 - 64))} N`);
    expect(opt('FL06-q5', 1).text).toBe(`약 ${Math.round(1000 * A * 20 * 12)} N`);
    expect(opt('FL06-q5', 2).text).toBe(`약 ${Math.round(1000 * A * 400)} N`);
  });

  it('q6: PA 1,000 + ρQv 90 = 1,090 N · 오답 90 / 1,000 / 910', () => {
    const v = 0.03 / 0.01;
    expect(v).toBeCloseTo(3, 12);
    expect(Math.round(1000 * 0.03 * v)).toBe(90);
    expect(Math.round(100000 * 0.01)).toBe(1000);
    expect(correct(quiz(L, 'FL06-q6'))).toBe('약 1,090 N');
    expect(opt('FL06-q6', 2).why).toContain('PA + ρQv = 1,000 + 90 = 1,090 N');
    expect(opt('FL06-q6', 3).text).toBe(`약 ${1000 - 90} N`);
  });
});

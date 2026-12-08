// FL02 정수압과 압력계: 본문·풀이·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL02');
const g = 9.80665, P0 = 101325, R = 8.314462618, M_AIR = 0.02896;
const rhoAir = (T: number) => (P0 * M_AIR) / (R * T);
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i].text;

describe('FL02 숫자 검산', () => {
  it('단위: 1 mmH₂O = 9.80665 Pa, −150 Pa = −15.3 mmH₂O, 1 atm = 10.33 mH₂O = 760 mmHg', () => {
    expect(1000 * g * 0.001).toBeCloseTo(9.80665, 9);
    expect((150 / g).toFixed(1)).toBe('15.3');
    expect((P0 / (1000 * g)).toFixed(2)).toBe('10.33');
    expect(Math.round(P0 / (13595.1 * g) * 1000)).toBe(760);
    for (const s of ['**9.80665 Pa**', '**−15.3 mmH₂O**', '**10.33 m**', '**760 mm**']) expect(all).toContain(s);
  });

  it('물 1 m ≈ 9.81 kPa, 10 m ≈ 98 kPa, 20 °C 물기둥 0.2 % 차이', () => {
    expect((1000 * g / 1000).toFixed(2)).toBe('9.81');
    expect(Math.round(1000 * g * 10 / 1000)).toBe(98);
    expect(((1000 - 998.2) / 1000 * 100).toFixed(1)).toBe('0.2');
    expect(all).toContain('**물 1 m 깊이 ≈ 9.81 kPa**');
    expect(all).toContain('물 10 m ≈ 98 kPa');
  });

  it('손바닥 0.01 m² 대기 ≈ 1,013 N(약 103 kg) · 표준 중력 0.07 %', () => {
    expect(Math.round(P0 * 0.01)).toBe(1013);
    expect(Math.round(P0 * 0.01 / g)).toBe(103);
    expect(((g / 9.8 - 1) * 100).toFixed(2)).toBe('0.07');
    expect(all).toContain('약 1,000 N');
  });

  it('q1 탱크 19.6 kPa → 2.0 m · 오답 0.2 / 20', () => {
    const h = 19600 / (1000 * g);
    expect(h.toFixed(1)).toBe('2.0');
    expect(correct(quiz(L, 'FL02-q1'))).toBe('약 2.0 m');
    expect((19.6 / 98).toFixed(1)).toBe('0.2');
    expect(text(card(L, '현장 — 배기 덕트'))).toContain('수위 약 **2.0 m**');
  });

  it('q3 유압 잭 넓이비 100 → 10,000 N(≈1,020 kgf) · 오답 1,000 / 1', () => {
    const ratio = (200 / 20) ** 2;
    expect(ratio).toBe(100);
    expect(100 * ratio).toBe(10000);
    expect(Math.round(10000 / g / 10) * 10).toBe(1020);
    expect(correct(quiz(L, 'FL02-q3'))).toBe('10,000 N');
    expect(opt('FL02-q3', 0)).toBe('1,000 N');
    expect(quiz(L, 'FL02-q3').options[2].why).toContain('1,020 kgf');
  });

  it('풀이 ①(가)·q5 수은 시차 12,356 Pa(12.4 kPa) · 물기둥 안 뺀 13,337 Pa(약 8 % 과대) · 오답 0.98 / 124 kPa', () => {
    const dp = (13600 - 1000) * g * 0.1;
    expect(Math.round(dp)).toBe(12356);
    expect(Math.round(13600 * g * 0.1)).toBe(13337);
    expect(Math.round((13600 / 12600 - 1) * 100)).toBe(8);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['12,356 Pa', '13,337 Pa', '약 8 % 과대', '약 12.4 kPa']) expect(c).toContain(s);
    expect(correct(quiz(L, 'FL02-q5'))).toBe('약 12.4 kPa');
    expect(shows(opt('FL02-q5', 0), 13600 * g * 0.1 / 1000, 1)).toBe(true);
    expect(shows(opt('FL02-q5', 2), 1000 * g * 0.1 / 1000, 2)).toBe(true);
    expect(shows(opt('FL02-q5', 3), (13600 - 1000) * g * 1 / 1000, 0)).toBe(true);
  });

  it('풀이 ①(나)·q6 경사 30°, 40 mm → 20 mm → 196 Pa · 오답 392 / 340 / 20', () => {
    const h = 0.040 * Math.sin(Math.PI / 6);
    expect(h).toBeCloseTo(0.020, 12);
    expect((1000 * g * h).toFixed(1)).toBe('196.1');
    expect(text(card(L, '풀이 ①'))).toContain('196.1 Pa');
    expect(correct(quiz(L, 'FL02-q6'))).toBe('약 196 Pa');
    expect(shows(opt('FL02-q6', 0), 1000 * g * 0.04, 0)).toBe(true);
    expect(shows(opt('FL02-q6', 1), 1000 * g * 0.04 * Math.cos(Math.PI / 6), 0)).toBe(true);
    expect(text(card(L, '경사 마노미터')) + all).toContain('30°면 눈금이 2배');
  });

  it('풀이 ②·q7 점검구 1,323.9 N, 압력 중심 1.505 m · 오답 1.19 / 14.7 / 0.13', () => {
    const A = 0.09, hc = 1.5;
    const F = 1000 * g * hc * A;
    expect(F.toFixed(1)).toBe('1323.9');
    const I = 0.3 * 0.3 ** 3 / 12;
    expect(I).toBeCloseTo(0.000675, 12);
    expect((hc + I / (hc * A)).toFixed(3)).toBe('1.505');
    const c = text(card(L, '풀이 ②'));
    for (const s of ['1,323.9 N', '0.000675 m⁴', '1.505 m']) expect(c).toContain(s);
    expect(correct(quiz(L, 'FL02-q7'))).toBe('약 1.32 kN');
    expect(shows(opt('FL02-q7', 1), 1000 * g * 1.35 * A / 1000, 2)).toBe(true);
    expect(shows(opt('FL02-q7', 2), 1000 * g * hc * 1 / 1000, 1)).toBe(true);
    expect(Math.round(1000 * hc * A)).toBe(135);
  });

  it('밀도 보정: SG 1.25 실제 2.0 m → 2.5 m로, 19.6 kPa → 1.60 m · 60 °C 1.97 m(1.7 %)', () => {
    expect(2.0 * 1.25).toBe(2.5);
    expect((19600 / (1250 * g)).toFixed(2)).toBe('1.60');
    expect((2.0 * 983.2 / 1000).toFixed(2)).toBe('1.97');
    expect(((1000 - 983.2) / 1000 * 100).toFixed(1)).toBe('1.7');
    const c = text(card(L, '밀도 보정'));
    for (const s of ['**2.5 m**', '**1.60 m**', '**1.97 m**', '약 1.7 %']) expect(c).toContain(s);
  });

  it('공기 기둥: 10 m 118 Pa, 100 m 약 1.2 kPa · 굴뚝 효과 20/60 °C 10 m ≈ 14 Pa(−150의 약 10 %)', () => {
    const ra = rhoAir(293.15), rg = rhoAir(333.15);
    expect(Math.round(ra * g * 10)).toBe(118);
    expect((ra * g * 100 / 1000).toFixed(1)).toBe('1.2');
    const dz = (ra - rg) * g * 10;
    expect(Math.round(dz)).toBe(14);
    expect(Math.round(dz / 150 * 100)).toBe(9); // «약 10 %»
    const c = text(card(L, '밀도 보정'));
    expect(c).toContain('약 **118 Pa**');
    expect(c).toContain('약 **14 Pa**');
  });

  it('요약: 수은 760 mm × 13.6 ≈ 10.3 m', () => {
    expect((0.760 * 13.6).toFixed(1)).toBe('10.3');
    expect(all).toContain('760 × 13.6 mm ≈ 10.3 m');
  });
});

// FL18 송풍기와 팬: 동압·팬 정압·팬 동력(SI·시험식 6,120)·밀도 보정·상사 법칙 숫자를 다시 계산해 본문·풀이·문항·«왜?»와 대조.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL18');
const mmAq = 9.80665; // Pa
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const fanKW = (qM3min: number, mm: number, eta: number) => qM3min * mm / (6120 * eta);

describe('FL18 숫자 검산', () => {
  it('출구 동압 12 m/s → 86.4 Pa, 팬 정압 913.6 Pa, 팬 전압 부호 200 − (−800)', () => {
    expect(f(0.5 * 1.2 * 12 ** 2, 1)).toBe('86.4');
    expect(f(1000 - 86.4, 1)).toBe('913.6');
    expect(200 - (-800)).toBe(1000);
    const c = text(card(L, '정압·동압·전압'));
    for (const s of ['0.5 × 1.20 × 12² = **86.4 Pa**', '1,000 − 86.4 = **913.6 Pa**']) expect(c).toContain(s);
    expect(all).toContain('팬 전압 = 200 − (−800) = 1,000 Pa');
  });

  it('공기 기둥 10 m ≈ 118 Pa, 100 Nm³/h at 60 °C ≈ 122 m³/h', () => {
    expect(Math.round(1.2 * 9.81 * 10)).toBe(118);
    expect(Math.round(100 * 333.15 / 273.15)).toBe(122);
    expect(all).toContain('ρgh = 1.20 × 9.81 × 10 ≈ 118 Pa');
    expect(all).toContain('100 × 333.15 ÷ 273.15 ≈ 122 m³/h');
  });

  it('팬 동력: 1.0 × 2.0 ÷ 0.6 = 3.33 kW, 6,120 ≈ 60 × 1,000 ÷ 9.80665, 30·150·0.65 → 1.13 kW', () => {
    expect(f(1.0 * 2.0 / 0.6, 2)).toBe('3.33');
    expect(Math.round(60 * 1000 / mmAq)).toBe(6118);
    expect(Math.round(1000 / mmAq)).toBe(102);
    expect(f(fanKW(30, 150, 0.65), 2)).toBe('1.13');
    // SI 로 다시: 같은 값
    expect(f((30 / 60) * (150 * mmAq / 1000) / 0.65, 2)).toBe('1.13');
    const c = text(card(L, '팬 동력'));
    for (const s of ['P = 1.0 × 2.0 ÷ 0.6 = **3.33 kW**', '60 × 1,000 ÷ 9.80665 ≈ 6,118 → 시험 관례 6,120', '30 × 150 ÷ (6,120 × 0.65) = **1.13 kW**']) expect(c).toContain(s);
  });

  it('풀이 ①: 40 m³/min · 200 mmH2O · 0.7 → 1.868 / 1.867 kW', () => {
    const q = 40 / 60;
    const dp = 200 * mmAq;
    expect(f(q, 4)).toBe('0.6667');
    expect(f(dp, 1)).toBe('1961.3');
    expect(f(q * dp / 1000 / 0.7, 3)).toBe('1.868');
    expect(6120 * 0.7).toBe(4284);
    expect(f(fanKW(40, 200, 0.7), 3)).toBe('1.867');
    const c = text(card(L, '풀이 ①'));
    for (const s of ['Q = 40 ÷ 60 = 0.6667 m³/s', 'ΔP = 200 × 9.80665 = 1,961.3 Pa = 1.9613 kPa', 'P = 0.6667 × 1.9613 ÷ 0.7 = 1.868 kW', '40 × 200 ÷ (6,120 × 0.7) = 8,000 ÷ 4,284 = 1.867 kW']) expect(c).toContain(s);
  });

  it('밀도 보정: 60 °C 1.0559(약 1.06, 0.88배), 차가운 기동 1.1365 → 5.68 kW·1,705 Pa', () => {
    const r60 = 1.2 * 293.15 / 333.15;
    expect(f(r60, 4)).toBe('1.0559');
    expect(f(r60, 2)).toBe('1.06');
    expect(f(r60 / 1.2, 2)).toBe('0.88');
    expect(f(1.2 / r60, 4)).toBe('1.1364'); // 반올림 전 값
    const k = 1.2 / 1.0559; // 본문은 반올림한 1.0559 로 나눈다
    expect(f(k, 4)).toBe('1.1365');
    expect(f(5.0 * k, 2)).toBe('5.68');
    expect(Math.round(1500 * k)).toBe(1705);
    expect(f(k, 2)).toBe('1.14');
    expect(text(card(L, '공기 밀도 보정'))).toContain('1.20 × 293.15 ÷ 333.15 = **약 1.06 kg/m³**(0.88배)');
    const c = text(card(L, '풀이 ②'));
    for (const s of ['1.20 × 293.15 ÷ 333.15 = 1.0559 kg/m³', '1.20 ÷ 1.0559 = 1.1365', '5.0 × 1.1365 = 5.68 kW', '1,500 × 1.1365 = 1,705 Pa']) expect(c).toContain(s);
  });

  it('상사 법칙 90 %: 81 % · 72.9 %', () => {
    expect(f(0.9 ** 2 * 100, 0)).toBe('81');
    expect(f(0.9 ** 3 * 100, 1)).toBe('72.9');
    expect(text(card(L, '진단 — 풍량이 줄었다'))).toContain('풍량 90 %, 압력 81 %, 동력 72.9 %');
    expect(all).toContain('90 % 회전이면 0.9² = 0.81배');
  });

  it('문항 보기 산술(q1·q2·q5·q6)', () => {
    expect(correct(quiz(L, 'FL18-q1'))).toBe(`${400 + 100} Pa`);
    expect(opt('FL18-q1', 0).text).toBe(`${400 - 100} Pa`);
    expect(opt('FL18-q1', 2).text).toBe(`${400 / 100} Pa`);
    expect(correct(quiz(L, 'FL18-q2'))).toBe(`${f(2.0 * 1.5 / 0.75, 1)} kW`);
    expect(opt('FL18-q2', 0).text).toBe(`${2.0 * 1.5 * 0.75} kW`);
    expect(opt('FL18-q2', 1).text).toBe(`${f(2.0 * 1.5, 1)} kW`);
    expect(f(293.15 / 333.15, 2)).toBe('0.88');
    expect(f(333.15 / 293.15, 2)).toBe('1.14');
    expect(f(20 / 60, 2)).toBe('0.33');
    expect(correct(quiz(L, 'FL18-q5'))).toBe('약 0.88배');
    expect(6120 * 0.6).toBe(3672);
    expect(correct(quiz(L, 'FL18-q6'))).toBe(`약 ${f(fanKW(120, 100, 0.6), 2)} kW`);
    expect(opt('FL18-q6', 0).text).toBe(`약 ${f(120 * 100 / 6120, 2)} kW`);
    expect(opt('FL18-q6', 2).text).toBe(`약 ${f(120 * 100 * 0.6 / 6120, 2)} kW`);
    expect(opt('FL18-q6', 3).text).toBe(`약 ${Math.round(120 * 100 / (102 * 0.6))} kW`);
  });
});

// TH22 보온·히팅·결로 — 원통 보온 열저항(맨 관·30·50 mm)·겉면 온도·8 m 히터 출력·이슬점(IF97)·차가운 배관 보온 겉면·NH4Cl 생성량·퀴즈 보기 산술 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { psatIF97, solve, K } from './_th';

const L = load('TH22');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const k = 0.04, h = 10;
const Rins = (r1: number, r2: number) => Math.log(r2 / r1) / (2 * Math.PI * k); // K·m/W
const Rsurf = (r: number) => 1 / (h * 2 * Math.PI * r);

describe('TH22 숫자 검산', () => {
  it('풀이 ①: 맨 관 0.7958 → 157.1 W/m · 30 mm 3.646 + 0.3183 = 3.964 → 31.5 W/m, 겉 35.0 °C · 50 mm 5.212 → 24.0 W/m, 겉 30.5 °C · 8 m 252 W', () => {
    const bare = Rsurf(0.020);
    expect(bare.toFixed(4)).toBe('0.7958');
    expect((125 / bare).toFixed(1)).toBe('157.1');
    expect((2 * Math.PI * 0.04).toFixed(4)).toBe('0.2513');
    expect(Math.log(0.050 / 0.020).toFixed(4)).toBe('0.9163');
    const r30 = Rins(0.020, 0.050), s30 = Rsurf(0.050);
    expect(r30.toFixed(3)).toBe('3.646');
    expect(s30.toFixed(4)).toBe('0.3183');
    expect((r30 + s30).toFixed(3)).toBe('3.964');
    const q30 = 125 / (r30 + s30);
    expect(q30.toFixed(1)).toBe('31.5');
    expect((25 + q30 * s30).toFixed(1)).toBe('35.0');
    const r50 = Rins(0.020, 0.070), s50 = Rsurf(0.070);
    expect(r50.toFixed(3)).toBe('4.985');
    expect(s50.toFixed(4)).toBe('0.2274');
    expect((r50 + s50).toFixed(3)).toBe('5.212');
    const q50 = 125 / (r50 + s50);
    expect(q50.toFixed(1)).toBe('24.0');
    expect((25 + q50 * s50).toFixed(1)).toBe('30.5');
    expect((31.5 - 24.0).toFixed(1)).toBe('7.5');
    expect(Math.round(157.1 - 31.5)).toBe(126);
    expect(Math.round((125 / bare) / q30)).toBe(5);
    expect(31.5 * 8).toBe(252);
    const t = text(card(L, '풀이 ① — 히트 트레이스'));
    for (const s of ['1 ÷ (10 × 2π × 0.020) ≈ 0.7958 K·m/W → q′ = 125 ÷ 0.7958 ≈ 157.1 W/m',
      'ln(0.050/0.020) ÷ (2π × 0.04) = 0.9163 ÷ 0.2513 ≈ 3.646 K·m/W', '1 ÷ (10 × 2π × 0.050) ≈ 0.3183 → 합 ≈ 3.964 → q′ = 125 ÷ 3.964 ≈ 31.5 W/m',
      '25 + 31.5 × 0.3183 ≈ 35.0 °C', 'ln 3.5 ÷ 0.2513 ≈ 4.985, R′_겉 ≈ 0.2274 → 합 ≈ 5.212 → q′ ≈ 24.0 W/m, 겉면 ≈ 30.5 °C',
      '31.5 × 8 = 252 W']) expect(t).toContain(s);
    const f = text(card(L, '히터가 채울 몫'));
    expect(f).toContain('R′ ≈ 3.646 + 0.318 = 3.964 → q′ ≈ **31.5 W/m**');
    expect(f).toContain('q′ ≈ **157.1 W/m**');
    expect(all).toContain('31.5 W/m × 8 m = 252 W');
    expect(all).toContain('0 → 30 mm는 약 126 W/m, 30 → 50 mm는 7.5 W/m');
  });

  it('임계 단열 반경 0.04 ÷ 10 = 4 mm (TH15 와 같은 값)', () => {
    expect((k / h) * 1000).toBeCloseTo(4, 9);
    expect(all).toContain('r_cr = k/h = 0.04 ÷ 10 = 4 mm');
  });

  it('풀이 ②: p_v 1.902 kPa · 이슬점 16.7 °C · 보온 10 mm 1.613 + 0.5305 = 2.144 · 겉면 22.5 °C · 4.66 W/m', () => {
    expect(psatIF97(K(25)).toFixed(3)).toBe('3.170');
    expect((0.60 * 3.170).toFixed(3)).toBe('1.902');
    const Td = solve((T) => psatIF97(T) - 1.902, 280, 300) - 273.15;
    expect(Td.toFixed(1)).toBe('16.7');
    expect(15).toBeLessThan(Td);
    expect(Math.log(1.5).toFixed(4)).toBe('0.4055');
    const ri = Rins(0.020, 0.030), rs = Rsurf(0.030);
    expect(ri.toFixed(3)).toBe('1.613');
    expect(rs.toFixed(4)).toBe('0.5305');
    expect((ri + rs).toFixed(3)).toBe('2.144');
    const Ts = 25 - 10 * rs / (ri + rs);
    expect(Ts.toFixed(1)).toBe('22.5');
    expect(Ts).toBeGreaterThan(Td);
    expect((10 / (ri + rs)).toFixed(2)).toBe('4.66');
    const t = text(card(L, '풀이 ② — 차가운 냉각수'));
    for (const s of ['0.60 × 3.170 = 1.902 kPa', '1.902 kPa ↔ 약 16.7 °C', '15 °C < 16.7 °C',
      'ln(0.030/0.020) ÷ (2π × 0.04) = 0.4055 ÷ 0.2513 ≈ 1.613', '1 ÷ (10 × 2π × 0.030) ≈ 0.5305 → 합 ≈ 2.144',
      '25 − (25 − 15) × 0.5305 ÷ 2.144 ≈ 22.5 °C > 16.7 °C', '10 ÷ 2.144 ≈ 4.66 W/m']) expect(t).toContain(s);
    // 25 °C·50 % 이슬점 13.9 °C (TH10 과 같은 값)
    expect((solve((T) => psatIF97(T) - 0.5 * psatIF97(K(25)), 280, 300) - 273.15).toFixed(1)).toBe('13.9');
    expect(all).toContain('약 13.9 °C');
    // 물 k 0.613 ÷ 공기 0.0263 ≈ 23배 (TH15)
    expect(Math.round(0.613 / 0.0263)).toBe(23);
  });

  it('NH4Cl: 53.489 g/mol · HCl 0.5 SLM → 1.19 g/min · 1.72 kg/일 · 10 % 172 g/일', () => {
    const M = 14.007 + 4 * 1.008 + 35.45;
    expect(M.toFixed(3)).toBe('53.489');
    const gpm = 0.5 / 22.414 * M;
    expect(gpm.toFixed(2)).toBe('1.19');
    expect((gpm * 1440 / 1000).toFixed(2)).toBe('1.72');
    expect(Math.round(gpm * 1440 * 0.1)).toBe(172);
    const t = text(card(L, 'NH4Cl은 왜'));
    expect(t).toContain('0.5 ÷ 22.414 × 53.489 ≈ **1.19 g/min** ≈ **1.72 kg/일**');
    expect(t).toContain('하루 약 **172 g**');
    expect(all).toContain('약 338 °C');
  });

  it('ON/OFF 예(IN14 와 같은 값): SV 60·간격 4 → 58 켬·62 끔', () => {
    expect(60 - 4 / 2).toBe(58);
    expect(60 + 4 / 2).toBe(62);
    expect(all).toContain('SV 60 °C·간격 4 °C면 58 °C 켬·62 °C 끔');
  });

  it('퀴즈 산술: q3 252·3.9·1,257 W / q4 36.3·42.5·580 W/m', () => {
    expect(correct(quiz(L, 'TH22-q3'))).toBe('약 252 W');
    expect((31.5 / 8).toFixed(1)).toBe('3.9');
    expect(Math.round(157.1 * 8)).toBe(1257);
    expect(correct(quiz(L, 'TH22-q4'))).toBe('약 36.3 W/m');
    expect(((170 - 25) / 4.0).toFixed(2)).toBe('36.25');
    expect(why('TH22-q4', 2)).toContain('(170 − 25) ÷ 4.0 = 36.25 ≈ 36.3 W/m');
    expect((170 / 4.0).toFixed(1)).toBe('42.5');
    expect((170 - 25) * 4.0).toBe(580);
  });
});

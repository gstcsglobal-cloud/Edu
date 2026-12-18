// 증기·습공기 — TH09·TH10 레슨 숫자와 IF97 식 대조
import { describe, it, expect } from 'vitest';
import { psat, tsat, satFromP, satFromT, interp, psatLinTrap, wetSteam, flash, LESSON_ROWS, FULL_ROWS, moistTPhi, moistTX, xFromPv, coolReheat, psubIce } from './steam';
import { K } from './fmt';

const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => { if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' ')); return r as T; };
const row = (T: number) => LESSON_ROWS.find((r) => r.T === T)!;

describe('IF97 포화선 (TH09 표)', () => {
  it('12.35 · 47.4 · 101.42 · 198.7 · 476.1 · 1,002.6 · 19.95 · 3.170 · 2.339 kPa', () => {
    expect(psat(K(50)).toFixed(2)).toBe('12.35');
    expect(psat(K(80)).toFixed(1)).toBe('47.4');
    expect(psat(K(100)).toFixed(2)).toBe('101.42');
    expect(psat(K(120)).toFixed(1)).toBe('198.7');
    expect(psat(K(150)).toFixed(1)).toBe('476.1');
    expect(psat(K(180)).toFixed(1)).toBe('1002.6');
    expect(psat(K(60)).toFixed(2)).toBe('19.95');
    expect(psat(K(25)).toFixed(3)).toBe('3.170');
    expect(psat(K(20)).toFixed(3)).toBe('2.339');
  });
  it('역식 (31): 101.325 kPa → 99.97 °C · IF97 검증값 T(0.1 MPa) = 372.755919 K · 왕복 오차 작다', () => {
    expect(ok(satFromP(101.325)).T.toFixed(2)).toBe('99.97');
    expect(tsat(100).toFixed(6)).toBe('372.755919'); // IAPWS-IF97 표 35
    expect(psat(300).toFixed(6)).toBe('3.536589'); // 표 35: 300 K → 0.353658941×10⁻² MPa
    for (const t of [5, 40, 100, 200, 300]) expect(tsat(psat(K(t))) - K(t)).toBeLessThan(1e-4);
    expect(satFromT(400).ok).toBe(false);
    expect(satFromP(0.1).ok).toBe(false);
  });
});

describe('레슨 증기표 보간 (TH09)', () => {
  it('45 °C h_fg 2,394.0 · 55 °C h_f 230.2 · 표 밖은 거절', () => {
    expect(ok(interp('hfg', 45)).y.toFixed(1)).toBe('2394.0');
    expect(ok(interp('hf', 55)).y.toFixed(1)).toBe('230.2');
    expect(ok(interp('hf', 100)).exact).toBe(true);
    expect(interp('hf', 30).ok).toBe(false);
    expect(interp('vg', 200).ok).toBe(false);
  });
  it('포화 압력 직선 보간 함정: 9.87 vs 9.594 kPa (약 3 % 높음)', () => {
    const t = psatLinTrap(40, 50, 45);
    expect(t.lin.toFixed(2)).toBe('9.87');
    expect(t.exact.toFixed(3)).toBe('9.594');
    expect(Math.round(t.err * 100)).toBe(3);
  });
  it('습증기: 100 °C x 0.9 → 2,450.0 · x 0.8 → 2,224.3 · 120 °C v 0.25 → x 0.280, h 1,119.6', () => {
    expect(FULL_ROWS.map((r) => r.T)).toEqual([100, 120]);
    expect(ok(wetSteam(row(100), 'x', 0.9)).h.toFixed(1)).toBe('2450.0');
    expect(ok(wetSteam(row(100), 'x', 0.8)).h.toFixed(1)).toBe('2224.3');
    const r = ok(wetSteam(row(120), 'v', 0.25));
    expect(r.x.toFixed(3)).toBe('0.280');
    expect(r.h.toFixed(1)).toBe('1119.6');
    expect(wetSteam(row(120), 'v', 2).ok).toBe(false);
  });
  it('플래시 150 °C → 9.4 % · 120 °C → 3.8 %', () => {
    expect((ok(flash(632.3, row(100))).x * 100).toFixed(1)).toBe('9.4');
    expect((ok(flash(503.8, row(100))).x * 100).toFixed(1)).toBe('3.8');
    expect(flash(400, row(100)).ok).toBe(false);
  });
});

describe('습공기 (TH10)', () => {
  it('25 °C 50 %: p_v 1.585 · x 9.88 g · 이슬점 13.9 · 습구 17.9 · h 50.3', () => {
    const m = moistTPhi(25, 0.5);
    expect(m.pv.toFixed(3)).toBe('1.585');
    expect((m.x * 1000).toFixed(2)).toBe('9.88');
    expect(m.td.toFixed(1)).toBe('13.9');
    expect(m.tw.toFixed(1)).toBe('17.9');
    expect(m.h.toFixed(1)).toBe('50.3');
    expect((moistTX(40, m.x).phi * 100).toFixed(1)).toBe('21.5');
  });
  it('포화 40 °C 48.9 · 25 °C 20.1 g/kg′ · q4 30 °C 60 % 16.0 g', () => {
    expect((xFromPv(psat(K(40))) * 1000).toFixed(1)).toBe('48.9');
    expect((xFromPv(psat(K(25))) * 1000).toFixed(1)).toBe('20.1');
    expect((moistTPhi(30, 0.6).x * 1000).toFixed(1)).toBe('16.0');
  });
  it('풀이 ①·② 냉각 감습 2.25 g · 20.9 kJ/kg′ · 재열 38.7 % · 15.3 kJ/kg′', () => {
    const r = ok(coolReheat(25, 0.5, 10));
    expect((r.condensed * 1000).toFixed(2)).toBe('2.25');
    expect(r.b.h.toFixed(1)).toBe('29.3');
    expect(r.Qcool.toFixed(1)).toBe('20.9');
    expect((r.c.phi * 100).toFixed(1)).toBe('38.7');
    expect(r.Qreheat.toFixed(1)).toBe('15.3');
  });
  it('압력을 바꾸면: 801.325 kPa 에서 같은 x 의 p_v 가 7.9배 · 얼음 위 −40 °C 12.84 Pa', () => {
    expect((psubIce(K(-40)) * 1000).toFixed(2)).toBe('12.84');
    const x = xFromPv(0.5);
    const a = moistTX(25, x, 101.325), b = moistTX(25, x, 801.325);
    expect((b.pv / a.pv).toFixed(1)).toBe('7.9');
    // 0 °C 아래 이슬점은 서리점(얼음 위)
    expect(moistTPhi(5, 0.3).frost).toBe(true);
  });
});

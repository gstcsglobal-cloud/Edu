// 에너지 수지·카르노·냉동·열 부하 — TH04·TH07·TH12·TH13 레슨 숫자와 대조
import { describe, it, expect } from 'vitest';
import { energyBalance, massFlow, carnot, refrig, heatLoad, chiller, returnTemp, RT_KW, USRT_KW, type Stream } from './cycle';

const st = (o: Partial<Stream>): Stream => ({ name: '', flow: 1, unit: 'kg/s', M: 28.96, cp: 1.005, T: 25, v: 0, ...o });
const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => { if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' ')); return r as T; };

describe('TH04 정상유동 에너지 수지', () => {
  it('N2 1,000 SLM → 20.83 g/s · 3 kW 로 ΔT 138 K → 163 °C', () => {
    const s = st({ flow: 1000, unit: 'SLM', M: 28.014, cp: 1.04, T: 25 });
    expect((massFlow(s) * 1000).toFixed(2)).toBe('20.83');
    const r = ok(energyBalance([s], 'T', 3, NaN, 0));
    expect(Math.round(r.Tout - 25)).toBe(138);
    expect(Math.round(r.Tout)).toBe(163);
  });
  it('풀이 ① 혼합 0.2 kg/s 400 °C + 0.8 kg/s 25 °C → 100 °C', () => {
    const r = ok(energyBalance([st({ flow: 0.2, T: 400 }), st({ flow: 0.8, T: 25 })], 'T', 0, NaN, 0));
    expect(r.Tout).toBeCloseTo(100, 9);
  });
  it('풀이 ② 노즐 300 m/s → 입구보다 44.8 K 낮다', () => {
    const r = ok(energyBalance([st({ T: 100, v: 0 })], 'T', 0, NaN, 300));
    expect((100 - r.Tout).toFixed(1)).toBe('44.8');
  });
  it('q3 공기 0.5 kg/s 60 K → 30.15 kW · q7 N2 500 SLM 25→125 °C → 1.08 kW', () => {
    expect(ok(energyBalance([st({ flow: 0.5, T: 20 })], 'Q', NaN, 80, 0)).Q.toFixed(2)).toBe('30.15');
    expect(ok(energyBalance([st({ flow: 500, unit: 'SLM', M: 28.014, cp: 1.04, T: 25 })], 'Q', NaN, 125, 0)).Q.toFixed(2)).toBe('1.08');
  });
  it('빈 입력은 거절', () => {
    expect(energyBalance([], 'T', 0, NaN, 0).ok).toBe(false);
    expect(energyBalance([st({ flow: 0 })], 'T', 0, NaN, 0).ok).toBe(false);
  });
});

describe('TH07 카르노', () => {
  it('1,000/25 °C 76.6 % · °C 오답 97.5 % · 5/35 °C COP 9.27 · 실제 4 는 43 %', () => {
    const r = ok(carnot(1000, 25));
    expect((r.eta * 100).toFixed(1)).toBe('76.6');
    expect((r.etaWrongC * 100).toFixed(1)).toBe('97.5');
    const c = ok(carnot(35, 5, undefined, { kind: 'copR', v: 4 }));
    expect(c.copR.toFixed(2)).toBe('9.27');
    expect(Math.round((c.ratio as number) * 100)).toBe(43);
  });
  it('풀이 ① 450/20 °C 59.5 % · 100 kW 에 일 59.5 · 버림 40.5 · 풀이 ② −20/30 °C 5.06·6.06', () => {
    const r = ok(carnot(450, 20, 100));
    expect((r.eta * 100).toFixed(1)).toBe('59.5');
    expect((r.work as number).toFixed(1)).toBe('59.5');
    expect((r.reject as number).toFixed(1)).toBe('40.5');
    const h = ok(carnot(30, -20));
    expect(h.copR.toFixed(2)).toBe('5.06');
    expect(h.copHP.toFixed(2)).toBe('6.06');
  });
  it('찬 쪽이 더 뜨거우면 거절', () => expect(carnot(20, 30).ok).toBe(false));
});

describe('TH12 냉동 사이클', () => {
  it('냉동톤 3.86 · 3.517 kW', () => {
    expect(RT_KW.toFixed(2)).toBe('3.86');
    expect(USRT_KW.toFixed(3)).toBe('3.517');
  });
  it('풀이 ① R-134a 5/40 °C: 145.1 · 22.2 · COP 6.54 · 0.0689 kg/s · 1.53 · 11.53 kW · 카르노 7.95 · 82 %', () => {
    const r = ok(refrig({ h1: 401.5, h2: 423.7, h3: 256.4, QL: 10, Te: 5, Tc: 40 }));
    expect(r.qL.toFixed(1)).toBe('145.1');
    expect(r.w.toFixed(1)).toBe('22.2');
    expect(r.cop.toFixed(2)).toBe('6.54');
    expect(r.m.toFixed(4)).toBe('0.0689');
    expect(r.W.toFixed(2)).toBe('1.53');
    expect(r.QH.toFixed(2)).toBe('11.53');
    expect(r.qH.toFixed(1)).toBe('167.3');
    expect((r.carnot as number).toFixed(2)).toBe('7.95');
    expect(Math.round((r.ofCarnot as number) * 100)).toBe(82);
  });
  it('응축 50 °C → 4.72 · 과냉 5 K → 6.87 · η 0.7 → 31.7·433.2·4.58 · q4 4.14', () => {
    expect(ok(refrig({ h1: 401.5, h2: 429.0, h3: 271.6, QL: 10 })).cop.toFixed(2)).toBe('4.72');
    expect(ok(refrig({ h1: 401.5, h2: 423.7, h3: 249.0, QL: 10 })).cop.toFixed(2)).toBe('6.87');
    const e = ok(refrig({ h1: 401.5, h2: 423.7, h3: 256.4, QL: 10, etaS: 0.7 }));
    expect(e.w.toFixed(1)).toBe('31.7');
    expect(e.h2a.toFixed(1)).toBe('433.2');
    expect(e.cop.toFixed(2)).toBe('4.58');
    expect(ok(refrig({ h1: 395, h2: 430, h3: 250, QL: 7 })).cop.toFixed(2)).toBe('4.14');
    expect(ok(refrig({ h1: 395, h2: 430, h3: 250, QL: 7 })).m.toFixed(4)).toBe('0.0483');
  });
  it('h 순서가 틀리면 거절', () => {
    expect(refrig({ h1: 400, h2: 390, h3: 250, QL: 10 }).ok).toBe(false);
    expect(refrig({ h1: 250, h2: 430, h3: 400, QL: 10 }).ok).toBe(false);
  });
});

describe('TH13 열 부하', () => {
  it('1 m³/h × 5 K ≈ 5.8 kW · 20 L/min × 5 K ≈ 6.97 kW · 풀이 ① 16.72 kW · 4.33 RT', () => {
    expect(ok(heatLoad(1, 'm3/h', 5)).Q.toFixed(1)).toBe('5.8');
    expect(ok(heatLoad(20, 'L/min', 5)).Q.toFixed(2)).toBe('6.97');
    const r = ok(heatLoad(40, 'L/min', 6));
    expect(r.Q.toFixed(2)).toBe('16.72');
    expect(r.RT.toFixed(2)).toBe('4.33');
  });
  it('칠러 COP 4: 4.18 · 20.90 kW · 1.000 kg/s ≈ 60 L/min · q5 20 kW → 25 kW', () => {
    const c = ok(chiller(16.72, 4, 5));
    expect(c.W.toFixed(2)).toBe('4.18');
    expect(c.QH.toFixed(2)).toBe('20.90');
    expect(c.mCond.toFixed(3)).toBe('1.000');
    expect(Math.round(c.lpm)).toBe(60);
    expect(ok(chiller(20, 4, 5)).QH).toBe(25);
  });
  it('풀이 ② 10 kW, 0.5 kg/s → 4.78 K·22.8 °C, 0.25 kg/s → 9.57 K·27.6 °C', () => {
    const a = ok(returnTemp(10, 0.5, 'kg/s', 18)), b = ok(returnTemp(10, 0.25, 'kg/s', 18));
    expect(a.dT.toFixed(2)).toBe('4.78');
    expect(a.Tret.toFixed(1)).toBe('22.8');
    expect(b.dT.toFixed(2)).toBe('9.57');
    expect(b.Tret.toFixed(1)).toBe('27.6');
  });
});

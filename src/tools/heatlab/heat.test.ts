// 열전달 — TH15·TH16·TH17·TH18·TH19·TH22 레슨 숫자와 대조
import { describe, it, expect } from 'vitest';
import { resist, newton, dittusBoelter, inRanges, radiate, tcError, plates, lmtdCalc, ntu, lmtdOf, Cw, lumped, biot, hxProfile, type ResistIn } from './heat';

const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => { if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' ')); return r as T; };
const base: ResistIn = { geom: 'plane', A: 1, L: 1, r0: 0.02, layers: [], hIn: 0, hOut: 0, Tin: 300, Tout: 25 };

describe('TH15·TH22 열저항 회로', () => {
  it('풀이 ①: SUS 3 mm + 보온 50 mm + 공기 h 10 → 1.3502 K/W · 203.7 W · 겉 45.4 °C · 맨 벽 2,744 W·299.4 °C', () => {
    const r = ok(resist({ ...base, layers: [{ name: '철판', k: 14.9, t: 0.003 }, { name: '보온', k: 0.04, t: 0.05 }], hOut: 10 }));
    expect(r.R.toFixed(4)).toBe('1.3502');
    expect(r.q.toFixed(1)).toBe('203.7');
    expect(r.surf[r.surf.length - 1].T.toFixed(1)).toBe('45.4');
    expect(r.surf[0].T).toBe(300);
    const b = ok(resist({ ...base, layers: [{ name: '철판', k: 14.9, t: 0.003 }], hOut: 10 }));
    expect(Math.round(b.q)).toBe(2744);
    expect(b.surf[1].T.toFixed(1)).toBe('299.4');
  });
  it('풀이 ②: 원통 r 30→60 mm, k 0.04 → 2.758 K/W · 39.9 W', () => {
    const r = ok(resist({ ...base, geom: 'cyl', r0: 0.03, layers: [{ name: '보온', k: 0.04, t: 0.03 }], Tin: 150, Tout: 40 }));
    expect(r.R.toFixed(3)).toBe('2.758');
    expect(r.q.toFixed(1)).toBe('39.9');
  });
  it('TH22 풀이 ①: 맨 관 157.1 W/m · 30 mm 3.964 → 31.5 W/m·35.0 °C · 50 mm 5.212 → 24.0·30.5 °C', () => {
    const p = { ...base, geom: 'cyl' as const, r0: 0.02, hOut: 10, Tin: 150, Tout: 25 };
    expect(ok(resist({ ...p, layers: [] })).q.toFixed(1)).toBe('157.1');
    const a = ok(resist({ ...p, layers: [{ name: '보온', k: 0.04, t: 0.03 }] }));
    expect(a.R.toFixed(3)).toBe('3.964');
    expect(a.q.toFixed(1)).toBe('31.5');
    expect(a.surf[1].T.toFixed(1)).toBe('35.0');
    const b = ok(resist({ ...p, layers: [{ name: '보온', k: 0.04, t: 0.05 }] }));
    expect(b.R.toFixed(3)).toBe('5.212');
    expect(b.q.toFixed(1)).toBe('24.0');
    expect(b.surf[1].T.toFixed(1)).toBe('30.5');
  });
  it('임계 단열 반경 4 mm: 7.96 → 6.74 → 9.96 K/W', () => {
    const p = { ...base, geom: 'cyl' as const, r0: 0.002, hOut: 10 };
    expect(ok(resist({ ...p })).R.toFixed(2)).toBe('7.96');
    const r4 = ok(resist({ ...p, layers: [{ name: '보온', k: 0.04, t: 0.002 }] }));
    expect(r4.R.toFixed(2)).toBe('6.74');
    expect(r4.rcr).toBeCloseTo(0.004, 12);
    expect(ok(resist({ ...p, layers: [{ name: '보온', k: 0.04, t: 0.018 }] })).R.toFixed(2)).toBe('9.96');
  });
  it('스케일 0.5 mm(k 1.0)은 SUS 0.5 mm 의 약 15배 저항', () => {
    const s = ok(resist({ ...base, layers: [{ name: '스케일', k: 1.0, t: 0.0005 }] })).R;
    const m = ok(resist({ ...base, layers: [{ name: 'SUS', k: 14.9, t: 0.0005 }] })).R;
    expect(Math.round(s / m)).toBe(15);
  });
  it('층도 h 도 없으면 거절', () => expect(resist(base).ok).toBe(false));
});

describe('TH16 대류', () => {
  it('뉴턴 200 W · 필요 넓이 0.5 m²·0.001 m² · 방열판 100 K·500 K', () => {
    expect(ok(newton(10, 'q', NaN, 0.5, 40)).q).toBe(200);
    expect(ok(newton(10, 'A', 100, NaN, 20)).A).toBeCloseTo(0.5, 12);
    expect(ok(newton(5000, 'A', 100, NaN, 20)).A).toBeCloseTo(0.001, 12);
    expect(ok(newton(50, 'dT', 100, 0.02, NaN)).dT).toBeCloseTo(100, 9);
    expect(ok(newton(10, 'dT', 100, 0.02, NaN)).dT).toBeCloseTo(500, 9);
  });
  it('디투스–뵐터 물 267.4 → 6,557 · 공기 57.2 → 15.0 · 범위 판정', () => {
    const w = ok(dittusBoelter(50000, 5.83, 0.4, 0.613, 0.025));
    expect(w.Nu.toFixed(1)).toBe('267.4');
    expect(Math.round(w.h)).toBe(6557);
    const a = ok(dittusBoelter(20000, 0.707, 0.3, 0.0263, 0.1));
    expect(a.Nu.toFixed(1)).toBe('57.2');
    expect(a.h.toFixed(1)).toBe('15.0');
    expect(inRanges(6557)).toEqual(['강제 대류 · 액체', '끓음·응축']);
    expect(inRanges(15)).toEqual(['자연 대류 · 기체']);
  });
});

describe('TH17 복사', () => {
  it('외벽 60/25 °C: 흑체 250.4 W · ε 0.9 225 W · h_r 6.44 · 800 °C h_r 86.8', () => {
    const r = ok(radiate(0.9, 1, 60, 25));
    expect(r.bb.toFixed(1)).toBe('250.4');
    expect(Math.round(r.q)).toBe(225);
    expect(r.hr.toFixed(2)).toBe('6.44');
    expect(ok(radiate(0.9, 1, 800, 25)).hr.toFixed(1)).toBe('86.8');
    expect(ok(radiate(1, 1, 1000 - 273.15, -273.15 + 1e-9)).q).toBeCloseTo(56700, 0);
  });
  it('q4: ε 0.8, 0.5 m², 800 K·300 K 를 °C 로 527/27 → 9.11 kW', () => {
    expect((ok(radiate(0.8, 0.5, 800 - 273.15, 300 - 273.15)).q / 1000).toFixed(2)).toBe('9.11');
  });
  it('열전대 800/700 °C, ε 0.8, h 100 → 오차 194.8 K · 가스 약 995 °C', () => {
    const r = ok(tcError(800, 700, 0.8, 100));
    expect(r.err.toFixed(1)).toBe('194.8');
    expect(Math.round(r.Tg)).toBe(995);
  });
  it('평행판 1000/300 K: 37,494 · 차폐 ε 0.1 → 2,743 W/m² · 13.7분의 1', () => {
    const r = ok(plates(1000 - 273.15, 300 - 273.15, 0.8, 0.8, 0.1));
    expect(Math.round(r.bb)).toBe(56241);
    expect(Math.round(r.q0)).toBe(37494);
    expect(Math.round(r.qs)).toBe(2743);
    expect((r.ds / r.d0).toFixed(1)).toBe('13.7');
  });
});

describe('TH18 열교환기', () => {
  it('LMTD 16·12 → 13.90 · 22·6 → 12.31', () => {
    expect(lmtdOf(16, 12).toFixed(2)).toBe('13.90');
    expect(lmtdOf(22, 6).toFixed(2)).toBe('12.31');
  });
  it('풀이 ①: 16.72 kW · 냉수 24 °C · LMTD 11.493 · A 0.727 · UA 1,455 · 병류 10.56', () => {
    const p = { arr: 'counter' as const, Ch: Cw(48), Cc: Cw(40), Thi: 35, Tho: 30, Tci: 18, U: 2000 };
    const r = ok(lmtdCalc(p));
    expect(r.Q.toFixed(2)).toBe('16.72');
    expect(r.Tco.toFixed(1)).toBe('24.0');
    expect(r.lmtd.toFixed(3)).toBe('11.493');
    expect((r.Aneed as number).toFixed(3)).toBe('0.727');
    expect(Math.round(r.UA)).toBe(1455);
    expect(ok(lmtdCalc({ ...p, arr: 'parallel' })).lmtd.toFixed(2)).toBe('10.56');
  });
  it('풀이 ②: 35→31 → 13.376 kW · 22.8 °C · 12.60 K · UA 1,062 · U 1,461 · R_f 1.8×10⁻⁴', () => {
    const r = ok(lmtdCalc({ arr: 'counter', Ch: Cw(48), Cc: Cw(40), Thi: 35, Tho: 31, Tci: 18, U: NaN, A: 0.727, Uclean: 2000 }));
    expect(r.Q.toFixed(3)).toBe('13.376');
    expect(r.Tco.toFixed(1)).toBe('22.8');
    expect(r.lmtd.toFixed(2)).toBe('12.60');
    expect(Math.round(r.UA)).toBe(1062);
    expect(Math.round(r.Ueff as number)).toBe(1461);
    expect(((r.Rf as number) * 1e4).toFixed(1)).toBe('1.8');
  });
  it('ε–NTU: C_r 0.833 · NTU 0.522 · ε 0.353 · PCW 22 °C → 12.79 kW', () => {
    const UA = 16720 / lmtdOf(12, 11);
    const r = ok(ntu('counter', Cw(48), Cw(40), 35, 22, UA));
    expect(r.Cr.toFixed(3)).toBe('0.833');
    expect(r.NTU.toFixed(3)).toBe('0.522');
    expect(r.eps.toFixed(3)).toBe('0.353');
    expect(r.Q.toFixed(2)).toBe('12.79');
    // 같은 조건이면 LMTD 장부와 같은 답(입구 18 °C → 16.72 kW)
    expect(ok(ntu('counter', Cw(48), Cw(40), 35, 18, UA)).Q.toFixed(2)).toBe('16.72');
  });
  it('온도가 교차하면 거절', () => {
    expect(lmtdCalc({ arr: 'counter', Ch: Cw(10), Cc: Cw(10), Thi: 35, Tho: 20, Tci: 25, U: NaN }).ok).toBe(false);
  });
});

describe('TH19 승온 곡선', () => {
  it('풀이 ①: mc 9,540 · 끝 775 °C · τ 2,385 s · 650 °C 까지 71.2분 · 손실 없으면 33.1분 · 18.9 K/분', () => {
    const r = ok(lumped({ m: 20, c: 477, hA: 4, P: 3000, T0: 25, Ta: 25, Tt: 650 }));
    expect(r.mc).toBe(9540);
    expect(r.Tf).toBe(775);
    expect(r.tau).toBe(2385);
    expect(((r.tReach as number) / 60).toFixed(1)).toBe('71.2');
    expect(((r.tNoLoss as number) / 60).toFixed(1)).toBe('33.1');
    expect((r.rate0 * 60).toFixed(1)).toBe('18.9');
    expect(r.T(3 * r.tau) - 25).toBeCloseTo(750 * (1 - Math.exp(-3)), 9);
  });
  it('냉각 대기: τ 40분, 400 → 50 °C 108분 · 풀이 ② 763.2 s · 300 → 50 °C 30.5분', () => {
    const a = ok(lumped({ m: 1, c: 2400, hA: 1, P: 0, T0: 400, Ta: 25, Tt: 50 }));
    expect(Math.round((a.tReach as number) / 60)).toBe(108);
    const b = ok(lumped({ m: 8, c: 477, hA: 5, P: 0, T0: 300, Ta: 25, Tt: 50 }));
    expect(b.tau).toBeCloseTo(763.2, 9);
    expect(((b.tReach as number) / 60).toFixed(1)).toBe('30.5');
  });
  it('닿지 않는 목표는 시간 없음 · 비오 수 0.0028·0.28', () => {
    expect(ok(lumped({ m: 20, c: 477, hA: 4, P: 3000, T0: 25, Ta: 25, Tt: 800 })).tReach).toBeUndefined();
    expect(biot(10, 0.1 / 6, 60.5).toFixed(4)).toBe('0.0028');
    expect(biot(1000, 0.1 / 6, 60.5).toFixed(2)).toBe('0.28');
  });
});

describe('열교환기 그림 곡선', () => {
  it('끝 온도가 장부와 맞는다(대향류·병류)', () => {
    const r = lmtdCalc({ arr: 'counter', Ch: Cw(48), Cc: Cw(40), Thi: 35, Tho: 30, Tci: 18, U: NaN });
    if (!r.ok) throw new Error();
    const p = hxProfile('counter', Cw(48), Cw(40), 35, 18, r.Tco, r.UA);
    expect(p.Th[p.Th.length - 1]).toBeCloseTo(30, 6);
    expect(p.Tc[p.Tc.length - 1]).toBeCloseTo(18, 6);
    const q = lmtdCalc({ arr: 'parallel', Ch: Cw(48), Cc: Cw(40), Thi: 35, Tho: 30, Tci: 18, U: NaN });
    if (!q.ok) throw new Error();
    const pp = hxProfile('parallel', Cw(48), Cw(40), 35, 18, q.Tco, q.UA);
    expect(pp.Th[40]).toBeCloseTo(30, 6);
    expect(pp.Tc[40]).toBeCloseTo(q.Tco, 6);
  });
});

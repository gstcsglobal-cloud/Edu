// 레슨이 이미 쓴 숫자를 그대로 다시 낸다 — 도구와 레슨이 같은 답을 말해야 한다.
import { describe, it, expect } from 'vitest';
import {
  autoWidth, bins, CURVES, decadeError, dpFor, energyHyd, energyShaft, horizFrac, horizTank, integrate, interp, leakRate,
  leastSquares, LINE_SETS, logGrade, logPos, logValueAt, parseValues, pipe, powerChange, purge, purgeFrac, reachX,
  resultant, secant, SERIES, sling, sqrtFlow, sseOf, stats, tauFromHalf, vertTank,
} from './calc';
import { makeQuestion, makeRound, rng, TEMPLATE_IDS, TEMPLATES } from './quiz';
import { check, PUZZLES, UNITS, dimLabel } from './dims';

const okv = <T extends { ok: boolean }>(r: T) => { expect(r.ok).toBe(true); return r as Extract<T, { ok: true }>; };

describe('MA01 어림 퀴즈', () => {
  const fixed = (vals: Record<string, unknown>) => <T,>(xs: readonly T[]): T => {
    const hit = xs.find((x) => JSON.stringify(x) === JSON.stringify(vals.v));
    return hit ?? xs[0];
  };
  it('100 LPM 한 시간 → 6 m³ (MA01 «어림» 예 2)', () => {
    const q = TEMPLATES.flowHours(fixed({ v: 100 }));
    expect(q.exact).toBeCloseTo(6, 9);
  });
  it('49.8 LPM 하루 → 71.712 m³ (MA01 풀이 ①)', () => {
    expect(TEMPLATES.flowDay(fixed({ v: 49.8 })).exact).toBeCloseTo(71.712, 6);
  });
  it('49.8 × 61 = 3,037.8, 어림 3,000 (MA01 예 1)', () => {
    const q = TEMPLATES.multiply(fixed({ v: [49.8, 61] }));
    expect(q.exact).toBeCloseTo(3037.8, 6);
    expect(q.rough.join(' ')).toContain('3,000');
  });
  it('2.2 kW 1년 → 19,272 kWh (MA18)', () => {
    expect(TEMPLATES.energyYear(fixed({ v: 2.2 })).exact).toBeCloseTo(19272, 6);
  });
  it('200 × 300 mm 덕트 → 0.06 m² (MA04)', () => {
    expect(TEMPLATES.duct(fixed({ v: [200, 300] })).exact).toBeCloseTo(0.06, 12);
  });
  it('50 L ÷ 100 LPM → τ 30 s (MA11)', () => {
    expect(TEMPLATES.tau(fixed({ v: [50, 100] })).exact).toBeCloseTo(30, 9);
  });
  it('100 L/min 이 40 mm 관 → 1.33 m/s (MA12)', () => {
    expect(TEMPLATES.pipeV(fixed({ v: [100, 40] })).exact).toBeCloseTo(1.326, 3);
  });
  it('보기 넷은 참값 × 10ᵏ, 정답은 하나 — 씨앗이 같으면 같은 판', () => {
    for (let s = 1; s < 60; s++) {
      const q = makeQuestion(rng(s));
      expect(q.options).toHaveLength(4);
      expect(q.options[q.correct]).toBe(q.exact);
      const logs = q.options.map((o) => Math.round(Math.log10(o / q.exact)));
      expect(new Set(logs).size).toBe(4);
      logs.forEach((k, i) => expect(q.options[i]).toBeCloseTo(q.exact * 10 ** k, 9));
    }
    expect(makeRound(7).map((q) => q.id)).toEqual(makeRound(7).map((q) => q.id));
    const r = makeRound(3, 20);
    for (let i = 1; i < r.length; i++) expect(r[i].id.split('-')[0]).not.toBe(r[i - 1].id.split('-')[0]);
    expect(TEMPLATE_IDS.length).toBeGreaterThanOrEqual(6);
  });
});

describe('MA04 거듭제곱', () => {
  it('회전수 −10 %, n = 3 → 0.729 (약 27 % 절감)', () => {
    const r = okv(powerChange(-10, 3));
    expect(r.ratio).toBeCloseTo(0.729, 9);
    expect(r.changePct).toBeCloseTo(-27.1, 9);
  });
  it('절대온도 2배, n = 4 → 16배 · 1 % 오차 → 약 4 %', () => {
    expect(okv(powerChange(100, 4)).ratio).toBeCloseTo(16, 9);
    expect(okv(powerChange(1, 4)).changePct).toBeCloseTo(4.06, 2);
  });
  it('베어링 하중 2배, 수명 ∝ (C/P)³ → n = −3 → 1/8', () => {
    expect(okv(powerChange(100, -3)).ratio).toBeCloseTo(0.125, 12);
  });
  it('−100 % 이하는 거절', () => { expect(powerChange(-100, 2).ok).toBe(false); });
});

describe('MA05 로그 눈금', () => {
  it('한 칸 안에서 2 는 30.1 %, 5 는 69.9 % 자리', () => {
    expect(logPos(2, 1, 10)).toBeCloseTo(0.30103, 5);
    expect(logPos(5, 1, 10)).toBeCloseTo(0.69897, 5);
    expect(logValueAt(0.5, 1e-9, 1e-3)).toBeCloseTo(1e-6, 15);
  });
  it('어긋남은 자릿수로 — 2배 어긋나면 log 2 = 0.301', () => {
    expect(decadeError(2e-6, 1e-6)).toBeCloseTo(0.30103, 5);
    expect(logGrade(0.01).pts).toBe(3);
    expect(logGrade(0.301).pts).toBe(1);
    expect(logGrade(1).pts).toBe(0);
  });
});

describe('MA06 단위 퍼즐', () => {
  const p = (id: string) => PUZZLES.find((x) => x.id === id)!;
  it('Pa = kg·m⁻¹·s⁻²', () => { expect(dimLabel(UNITS.Pa.dim)).toBe('kg·m⁻¹·s⁻²'); });
  it('정답 카드는 모두 «맞음»', () => { for (const z of PUZZLES) expect(check(z, z.answer).verdict).toBe('ok'); });
  it('ρ 를 g/L 로 → 숫자가 우연히 같다 (MA06 현장 ①)', () => { expect(check(p('dyn'), ['g/L', 'm/s']).verdict).toBe('ok'); });
  it('ρ 를 g/cm³ 로 → 1,000배 작게 (현장 ②)', () => {
    const c = check(p('dyn'), ['g/cm3', 'm/s']);
    expect(c.verdict).toBe('scale');
    expect(c.factor).toBeCloseTo(1e-3, 12);
  });
  it('v 를 m/min 으로 → 3,600배 크게 (현장 ③)', () => { expect(check(p('dyn'), ['kg/m3', 'm/min']).factor).toBeCloseTo(3600, 6); });
  it('Q 를 L/min 그대로 → 6만 배 (MA06 풀이 ①)', () => { expect(check(p('pump'), ['kg/m3', 'm/s2', 'L/min', 'm']).factor).toBeCloseTo(60000, 4); });
  it('ρ 칸에 kPa → 차원이 다름', () => { expect(check(p('dyn'), ['kPa', 'm/s']).verdict).toBe('dim'); });
  it('kW × h = kWh, W × h 는 1/1,000', () => {
    expect(check(p('kwh'), ['kW', 'h']).verdict).toBe('ok');
    expect(check(p('kwh'), ['W', 'h']).factor).toBeCloseTo(1000, 6);
  });
  it('빈 칸이 있으면 판정 없음', () => { expect(check(p('leak'), ['m3', null, 's']).verdict).toBe('empty'); });
});

describe('MA08·MA10 직선 맞추기', () => {
  it('인렛 압력: 최소제곱 = 1.6 + 0.2t, 4.0 kPa 는 12일째 (MA08 풀이 ①)', () => {
    const s = LINE_SETS.find((x) => x.id === 'inlet')!;
    const r = leastSquares(s.xs, s.ys)!;
    expect(r.a).toBeCloseTo(0.2, 9);
    expect(r.b).toBeCloseTo(1.6, 9);
    expect(s.ys[0]).toBe(1.6);
    expect(s.ys[10]).toBe(3.6);
    expect(reachX(r.a, r.b, 4.0)).toBeCloseTo(12, 9);
    expect(sseOf(s.xs, s.ys, 0.25, 1.4)).toBeGreaterThan(r.sse);
  });
  it('세 점 교정 → a 1.01, b 0.5, 잔차 +0.5·−1.0·+0.5 (MA10 전문)', () => {
    const r = leastSquares([0, 50, 100], [1, 50, 102])!;
    expect(r.a).toBeCloseTo(1.01, 12);
    expect(r.b).toBeCloseTo(0.5, 12);
    expect(r.sxy).toBeCloseTo(5050, 9);
    expect(r.sxx).toBeCloseTo(5000, 9);
    r.residuals.forEach((e, i) => expect(e).toBeCloseTo([0.5, -1, 0.5][i], 9));
  });
  it('팬: 양로그 기울기 = 3.00 (MA08 풀이 ②)', () => {
    const s = LINE_SETS.find((x) => x.id === 'fan')!;
    expect(s.ys[s.xs.indexOf(1200)]).toBe(0.8);
    expect(s.ys[s.xs.indexOf(1800)]).toBe(2.7);
    const r = leastSquares(s.xs.map(Math.log10), s.ys.map(Math.log10))!;
    expect(r.a).toBeCloseTo(3, 9);
  });
});

describe('MA09 √ 차압–유량', () => {
  it('100 kPa·20 L/min → 400 kPa 에서 40 L/min (4배 아님)', () => {
    const r = okv(sqrtFlow(20, 100, 400));
    expect(r.Q2).toBeCloseTo(40, 9);
    expect(r.linQ).toBeCloseTo(80, 9);
  });
  it('2 bar·10 L/min → 3 bar 12.2 L/min, 15 L/min 엔 4.5 bar (풀이 ②)', () => {
    expect(okv(sqrtFlow(10, 2, 3)).Q2).toBeCloseTo(12.247, 3);
    expect(okv(dpFor(10, 2, 15)).dP2).toBeCloseTo(4.5, 9);
  });
  it('유량 10:1 → 차압 100:1 (turndown)', () => { expect(okv(dpFor(100, 100, 10)).dP2).toBeCloseTo(1, 9); });
});

describe('MA10 보간', () => {
  it('펌프 표 100→30 m, 150→24 m 에서 120 L/min → 27.6 m', () => { expect(okv(interp(100, 30, 150, 24, 120)).y).toBeCloseTo(27.6, 9); });
  it('물 밀도 30 °C 995.65, 40 °C 992.22 → 37 °C 993.249', () => { expect(okv(interp(30, 995.65, 40, 992.22, 37)).y).toBeCloseTo(993.249, 3); });
  it('두 점 교정 2→0, 96→100 에서 표시 50 → 51.06 ppm', () => { expect(okv(interp(2, 0, 96, 100, 50)).y).toBeCloseTo(51.06, 2); });
  it('증기압 4.247·7.385 kPa → 35 °C 선형 5.816, 로그 5.600', () => {
    expect(okv(interp(30, 4.247, 40, 7.385, 35)).y).toBeCloseTo(5.816, 3);
    expect(okv(interp(30, 4.247, 40, 7.385, 35, 'log')).y).toBeCloseTo(5.600, 3);
  });
  it('표 바깥은 외삽 표시', () => { expect(okv(interp(30, 995.65, 40, 992.22, 50)).extrap).toBe(true); });
});

describe('MA11 퍼지', () => {
  it('50 L·100 LPM: τ 0.5 min, 1/100 → 2.30 min, n 4.6', () => {
    const r = okv(purge(50, 100, 10, 0.1));
    expect(r.tau).toBeCloseTo(0.5, 12);
    expect(r.t).toBeCloseTo(2.3026, 4);
    expect(r.n).toBeCloseTo(4.605, 3);
  });
  it('유량 50 LPM → 4.61 min, 100 LPM 에서 1/1,000 → 3.45 min', () => {
    expect(okv(purge(50, 50, 10, 0.1)).t).toBeCloseTo(4.605, 3);
    expect(okv(purge(50, 100, 10, 0.01)).t).toBeCloseTo(3.454, 3);
  });
  it('부피 4배 → 1.8 % 남음 (chem L34 와 같은 값), 같은 타이머에 τ 가 2배면 약 1/10', () => {
    expect(purgeFrac(2, 0.5)).toBeCloseTo(0.0183, 4);
    expect(purgeFrac(2.3026, 1)).toBeCloseTo(0.1, 3);
  });
  it('반감기 30 s → τ 43.3 s, 1/100 까지 199 s', () => {
    const tau = tauFromHalf(30);
    expect(tau).toBeCloseTo(43.28, 2);
    expect(tau * Math.log(100)).toBeCloseTo(199.3, 1);
  });
  it('LEL 선: 10 vol% 메탄이 5.0 vol% 아래로 = τ ln 2', () => {
    expect(okv(purge(50, 100, 10, 0.1, 5)).tLel).toBeCloseTo(0.5 * Math.log(2), 9);
  });
});

describe('MA12 관·탱크', () => {
  it('100 L/min, 40 mm → 1.33 m/s, 20 mm → 5.31 m/s', () => {
    expect(okv(pipe(100, 40)).v).toBeCloseTo(1.326, 3);
    expect(okv(pipe(100, 40)).A).toBeCloseTo(0.001257, 6);
    expect(okv(pipe(100, 20)).v).toBeCloseTo(5.305, 3);
  });
  it('세운 원통 0.8 m, 수위 10 cm → 약 50 L, 1 cm = 약 5 L', () => {
    const r = okv(vertTank(0.8, 1.5, 0.1));
    expect(r.A).toBeCloseTo(0.503, 3);
    expect(r.V).toBeCloseTo(50.27, 2);
    expect(r.perCm).toBeCloseTo(5.03, 2);
  });
  it('1.2 m × 1.5 m → 1,696 L, 80 % → 1,357 L', () => {
    const r = okv(vertTank(1.2, 1.5, 1.2));
    expect(r.Vfull).toBeCloseTo(1696.5, 1);
    expect(r.V).toBeCloseTo(1357.2, 1);
  });
  it('누운 원통 수위 10·25·50·75 % → 부피 5.2·19.6·50·80.4 %', () => {
    expect(horizFrac(0.1) * 100).toBeCloseTo(5.2, 1);
    expect(horizFrac(0.25) * 100).toBeCloseTo(19.55, 1);
    expect(horizFrac(0.5)).toBeCloseTo(0.5, 12);
    expect(horizFrac(0.75) * 100).toBeCloseTo(80.45, 1);
    expect(okv(horizTank(1, 2, 0.5)).V).toBeCloseTo((Math.PI / 8) * 2 * 1000, 6);
  });
});

describe('MA14 벡터', () => {
  it('500 N @0° + 300 N @60° → 700 N, 21.8°', () => {
    const r = resultant([{ F: 500, deg: 0 }, { F: 300, deg: 60 }]);
    expect(r.R).toBeCloseTo(700, 9);
    expect(r.deg).toBeCloseTo(21.79, 2);
  });
  it('슬링 1,000 N: 0° 500, 30° 577, 45° 707, 60° 1,000 N', () => {
    expect(sling(1000, 0).T).toBeCloseTo(500, 9);
    expect(sling(1000, 30).T).toBeCloseTo(577.35, 2);
    expect(sling(1000, 45).T).toBeCloseTo(707.11, 2);
    expect(sling(1000, 60).T).toBeCloseTo(1000, 9);
  });
});

describe('MA15 접선', () => {
  it('센서: τ 12 s 에서 62.9 °C, 60 s 에서 84.6 °C (MA11 심화)', () => {
    const c = CURVES.find((x) => x.id === 'sensor')!;
    expect(c.fn(12)).toBeCloseTo(62.9, 1);
    expect(c.fn(60)).toBeCloseTo(84.6, 1);
    expect(secant(c.fn, 12, 1e-5)).toBeCloseTo(c.d(12), 4);
  });
  it('효율 η = 0.016Q − 0.0001Q² → 80 L/min 에서 기울기 0, 64 %', () => {
    const c = CURVES.find((x) => x.id === 'eff')!;
    expect(c.d(80)).toBeCloseTo(0, 12);
    expect(c.fn(80)).toBeCloseTo(64, 9);
  });
  it('리크: 50 L·60 Pa/300 s → 0.010 Pa·m³/s = 0.10 mbar·L/s; 10 L·2 kPa/10분 → 0.0333', () => {
    const a = okv(leakRate(50, 60, 300));
    expect(a.paM3s).toBeCloseTo(0.01, 12);
    expect(a.mbarLs).toBeCloseTo(0.1, 12);
    expect(okv(leakRate(10, 2000, 600)).paM3s).toBeCloseTo(0.0333, 4);
    const c = CURVES.find((x) => x.id === 'rise')!;
    expect(c.fn(300)).toBeCloseTo(70, 9);
  });
});

describe('MA16 넓이 적산', () => {
  it('LNG 하루 → 57,600 L, 평균 40 L/min', () => {
    const s = SERIES.find((x) => x.id === 'lng')!;
    const r = integrate(s, 0, 24);
    expect(r.total).toBeCloseTo(57600, 6);
    expect(r.avg).toBeCloseTo(40, 9);
    expect(integrate(s, 8, 20).total).toBeCloseTo(36000, 6);
  });
  it('10분 간격 40·46·52·44 → 사다리꼴 1,400 L·46.7 L/min, 앞 값만 1,380 L', () => {
    const s = SERIES.find((x) => x.id === 'water')!;
    const r = integrate(s, 0, 30);
    expect(r.total).toBeCloseTo(1400, 9);
    expect(r.avg).toBeCloseTo(46.67, 2);
    expect(integrate(s, 0, 30, 'left').total).toBeCloseTo(1380, 9);
    expect(integrate(s, 5, 10).total).toBeCloseTo(((43 + 46) / 2) * 5, 9);
  });
});

describe('MA18 에너지 흐름', () => {
  it('200 L/min·25 m·0.6·0.88 → 817 W · 1,362 W · 1,548 W · 52.8 % · 약 13,560 kWh', () => {
    const r = energyHyd(200, 25, 0.6, 0.88, 8760, 0);
    if (!r.ok) throw new Error();
    expect(r.Pw!).toBeCloseTo(817.2, 1);
    expect(r.Pshaft).toBeCloseTo(1362, 0);
    expect(r.Pin).toBeCloseTo(1548, 0);
    expect(r.overall).toBeCloseTo(0.528, 9);
    expect(Math.abs(r.kWh - 13560)).toBeLessThan(5);
    expect(r.lossPump + r.lossMotor + r.Pw!).toBeCloseTo(r.Pin, 9);
  });
  it('명판 2.2 kW: 효율 1 → 19,272 kWh·2,890,800 원, 효율 0.85 → 약 22,670 kWh', () => {
    const a = energyShaft(2.2, 1, 8760, 150);
    const b = energyShaft(2.2, 0.85, 8760, 150);
    if (!a.ok || !b.ok) throw new Error();
    expect(a.kWh).toBeCloseTo(19272, 6);
    expect(a.cost).toBeCloseTo(2890800, 3);
    expect(b.Pin / 1000).toBeCloseTo(2.588, 3);
    expect(Math.abs(b.kWh - 22670)).toBeLessThan(5);
  });
});

describe('MA22 통계', () => {
  const co = parseValues('48, 52, 50, 47, 53, 49, 51, 50, 46, 54');
  it('CO 10개 → 평균 50.0 · 중앙값 50 · s 2.58 · 44.8 ~ 55.2 · SE 0.816', () => {
    expect(co.bad).toEqual([]);
    const s = stats(co.xs)!;
    expect(s.mean).toBe(50);
    expect(s.median).toBe(50);
    expect(s.ss).toBeCloseTo(60, 9);
    expect(s.s).toBeCloseTo(2.582, 3);
    expect(s.lo2).toBeCloseTo(44.84, 2);
    expect(s.hi2).toBeCloseTo(55.16, 2);
    expect(s.se).toBeCloseTo(0.816, 3);
    expect(s.range).toBe(8);
  });
  it('칸: 모든 값이 한 칸씩, 합 = n', () => {
    const w = autoWidth(co.xs);
    expect(w).toBe(2);
    const b = bins(co.xs, w);
    expect(b.reduce((a, x) => a + x.count, 0)).toBe(10);
    expect(b[0].lo).toBe(46);
  });
  it('숫자가 아닌 조각은 따로', () => {
    const r = parseValues('1;2\n3 abc −4');
    expect(r.xs).toEqual([1, 2, 3, -4]);
    expect(r.bad).toEqual(['abc']);
  });
});

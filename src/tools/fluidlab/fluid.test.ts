// 레슨(FL01·02·04·05·07·08·09·12·17·19·20·22)의 풀이 숫자를 도구가 그대로 다시 내는지 대조한다.
// 숫자는 레슨 본문·풀이 카드의 글자(src/content/subjects/fluid/checks 의 검산과 같은 값).
import { describe, expect, it } from 'vitest';
import {
  airMu, airRho, bernoulli, chokeFactor, chokeOrifice, chokeScale, colebrook, critRatio, ductLadder, ductLoss,
  fluidProps, GASES, leakRate, level, manometer, nozzleDiag, nozzleFlow, nozzleScale, operatingPoint, PAM3S_TO_SCCM,
  pipeLoss, pipeVelocity, pitot, reynolds, swameeJain, systemCurve, venturi, waterHammer, waterMu, waterRho, waveSpeed,
  FITTINGS,
} from './fluid';

const must = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => {
  if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' '));
  return r as Extract<T, { ok: true }>;
};
const N2 = GASES.find((x) => x.id === 'n2')!;
const K = (id: string) => FITTINGS.find((x) => x.id === id)!.K;

describe('물성 — FL01', () => {
  it('물 밀도(Kell 식)가 표와 맞는다: 0 °C 999.84 · 4 °C 999.97 · 20 °C 998.2 · 60 °C 983.2 · 100 °C 958.4', () => {
    expect(waterRho(0).toFixed(2)).toBe('999.84');
    expect(waterRho(4).toFixed(2)).toBe('999.97');
    expect(waterRho(20).toFixed(1)).toBe('998.2');
    expect(waterRho(60).toFixed(1)).toBe('983.2');
    expect(waterRho(100).toFixed(1)).toBe('958.4');
    // FL01 «0 → 100 °C 약 4 %»
    expect(Math.round(((waterRho(0) - waterRho(100)) / waterRho(0)) * 100)).toBe(4);
  });
  it('물 점성: 0 °C 1.79 · 20 °C 1.00 · 60 °C 0.47 mPa·s, 0 → 20 °C 약 1.8배', () => {
    expect((waterMu(0) * 1000).toFixed(2)).toBe('1.79');
    expect((waterMu(20) * 1000).toFixed(2)).toBe('1.00');
    expect((waterMu(60) * 1000).toFixed(2)).toBe('0.47');
    expect((waterMu(0) / waterMu(20)).toFixed(1)).toBe('1.8');
    // 보간 값은 이웃 표값 사이에 있다
    expect(waterMu(35)).toBeLessThan(waterMu(30));
    expect(waterMu(35)).toBeGreaterThan(waterMu(40));
  });
  it('공기: 20 °C 1.204 kg/m³ · 0 °C 1.29 · μ 1.81×10⁻⁵ → 100 °C 2.17×10⁻⁵(약 20 % ↑)', () => {
    expect(airRho(20).toFixed(3)).toBe('1.204');
    expect(airRho(0).toFixed(2)).toBe('1.29');
    expect(airMu(20).toFixed(7)).toBe('0.0000181');
    expect(airMu(100).toFixed(7)).toBe('0.0000217');
  });
  it('20 °C: 물 ν 1.00×10⁻⁶, 공기 ν 1.50×10⁻⁵ → 약 15배 · 밀도비 약 830', () => {
    const r = must(fluidProps(20));
    expect((r.water.nu * 1e6).toFixed(2)).toBe('1.00');
    // 레슨은 반올림한 1.81×10⁻⁵ ÷ 1.204 = 1.50 · 도구는 반올림 전 값(1.506)
    expect(Math.abs(r.air.nu * 1e5 - 1.50)).toBeLessThan(0.01);
    expect(Math.round(r.ratioNu)).toBe(15);
    expect(Math.round(r.ratioRho / 10) * 10).toBe(830);
    expect(Math.round(r.ratioMu)).toBe(55);
  });
  it('범위 밖 온도는 거절', () => {
    expect(fluidProps(120).ok).toBe(false);
  });
});

describe('마노미터·정수압 — FL02', () => {
  it('풀이 ①(가): 수은–물 시차 0.1 m → 12,356 Pa(12.4 kPa)', () => {
    expect(Math.round(must(manometer(13600, 1000, 0.1)).dP)).toBe(12356);
  });
  it('물기둥을 안 빼면 13,337 Pa', () => {
    expect(Math.round(must(manometer(13600, 0, 0.1)).dP)).toBe(13337);
  });
  it('풀이 ①(나): 경사 30°, 40 mm → 세로 20 mm → 196 Pa', () => {
    const r = must(manometer(1000, 0, 0.04, 30));
    expect(r.h).toBeCloseTo(0.02, 12);
    expect(r.dP.toFixed(1)).toBe('196.1');
  });
  it('−150 Pa = 15.3 mmH2O · 1 mmH2O = 9.80665 Pa', () => {
    expect(must(manometer(1000, 0, 0.001)).dP).toBeCloseTo(9.80665, 9);
    expect((150 / 9.80665).toFixed(1)).toBe('15.3');
  });
  it('q1: 19.6 kPa → 2.0 m · 밀도 보정 비중 1.25 → 1.60 m', () => {
    expect(must(level('p2h', 19.6, 1)).h.toFixed(1)).toBe('2.0');
    expect(must(level('p2h', 19.6, 1.25)).h.toFixed(2)).toBe('1.60');
    expect(Math.round(must(level('h2p', 10, 1)).P)).toBe(98);
  });
  it('계기 액이 더 가벼우면 거절', () => {
    expect(manometer(800, 1000, 0.1).ok).toBe(false);
  });
});

describe('관 지름–유속 — FL04 (+FL07 풀이 ②)', () => {
  const base = { gas: false, tC: 20, pG: 0, mode: 'v' as const, dMm: 50, vTarget: 10 };
  it('q3: 50 mm, 200 L/min → 1.70 m/s', () => {
    expect(must(pipeVelocity({ ...base, q: 200, unit: 'Lmin' })).v.toFixed(2)).toBe('1.70');
  });
  it('q2: 40 → 20 mm 에서 2 → 8 m/s', () => {
    const q = 2 * Math.PI * 0.04 ** 2 / 4;
    expect(must(pipeVelocity({ ...base, q, unit: 'm3s', dMm: 20 })).v).toBeCloseTo(8, 9);
  });
  it('풀이 ①: 100 Nm³/h, 800 °C → 392.9 m³/h · 150 mm 에서 6.18 m/s (찬 상태 1.57)', () => {
    const r = must(pipeVelocity({ ...base, gas: true, tC: 800, pG: 0, q: 100, unit: 'Nm3h', dMm: 150 }));
    expect((r.qAct * 3600).toFixed(1)).toBe('392.9');
    expect(r.ratio!.toFixed(2)).toBe('3.93');
    expect(r.v.toFixed(2)).toBe('6.18');
    const cold = must(pipeVelocity({ ...base, gas: true, tC: 0, pG: 0, q: 100, unit: 'Nm3h', dMm: 150 }));
    expect(cold.v.toFixed(2)).toBe('1.57');
  });
  it('1,000 °C 약 4.66배 · 25 °C 100 Nm³/h → 109.2 실제 m³/h', () => {
    expect(must(pipeVelocity({ ...base, gas: true, tC: 1000, q: 1, unit: 'Nm3h' })).ratio!.toFixed(2)).toBe('4.66');
    expect((must(pipeVelocity({ ...base, gas: true, tC: 25, q: 100, unit: 'Nm3h' })).qAct * 3600).toFixed(1)).toBe('109.2');
  });
  it('풀이 ②: 4.5 m³/min, 10 m/s → 97.7 mm · 100 mm 에서 9.55 m/s', () => {
    const d = must(pipeVelocity({ ...base, q: 4.5, unit: 'm3min', mode: 'd', vTarget: 10 }));
    expect((d.d * 1000).toFixed(1)).toBe('97.7');
    expect(must(pipeVelocity({ ...base, q: 4.5, unit: 'm3min', dMm: 100 })).v.toFixed(2)).toBe('9.55');
  });
  it('FL07 풀이 ②: N2 100 SLM, 1/4" 튜브(ID 4.572 mm), 0.5 MPa(g)·20 °C → 약 18 m/s', () => {
    const r = must(pipeVelocity({ ...base, gas: true, tC: 20, pG: 500, q: 100, unit: 'SLM', dMm: 4.572 }));
    expect(Math.round(r.v)).toBe(18);
  });
  it('표준 단위인데 기체 보정이 꺼져 있으면 거절', () => {
    expect(pipeVelocity({ ...base, q: 100, unit: 'Nm3h' }).ok).toBe(false);
  });
});

describe('베르누이 — FL05', () => {
  it('수평관 2 → 8 m/s (지름 절반), 물 998.2 → 압력 차 29,946 Pa', () => {
    const q = 2 * Math.PI * 0.05 ** 2 / 4;
    const r = must(bernoulli([50, 25, 50], q, 998.2, 200000));
    expect(r.sections[1].v).toBeCloseTo(8, 9);
    expect(r.sections[0].ps - r.sections[1].ps).toBeCloseTo(29946, 6);
    // 다시 넓어지면 압력이 돌아온다(손실 없음)
    expect(r.sections[2].ps).toBeCloseTo(200000, 6);
    // 전압은 어디서나 같다
    for (const s of r.sections) expect(s.ps + s.pd).toBeCloseTo(r.pt, 6);
  });
  it('q5: 200 kPa, 2 → 6 m/s, ρ 1,000 → 184 kPa', () => {
    const d1 = 60, d2 = d1 / Math.sqrt(3);
    const q = 2 * Math.PI * (d1 / 1000) ** 2 / 4;
    const r = must(bernoulli([d1, d2], q, 1000, 200000));
    expect(r.sections[1].v).toBeCloseTo(6, 9);
    expect(r.sections[1].ps).toBeCloseTo(184000, 6);
  });
  it('동압: 공기 10 m/s → 60.2 Pa · 물 1 m/s → 499 Pa', () => {
    const qa = 10 * Math.PI * 0.1 ** 2 / 4;
    expect(must(bernoulli([100, 100], qa, 1.204, 0)).sections[0].pd.toFixed(1)).toBe('60.2');
    const qw = 1 * Math.PI * 0.1 ** 2 / 4;
    expect(Math.round(must(bernoulli([100, 100], qw, 998.2, 0)).sections[0].pd)).toBe(499);
  });
  it('풀이 ① 벤추리: ΔP 14,832.7 Pa, 100 → 50 mm → v₂ 5.63 m/s, Q 11.05 L/s(663 L/min), v₁ 1.41', () => {
    const r = must(venturi(14832.7, 100, 50, 1000));
    expect(r.v2.toFixed(2)).toBe('5.63');
    expect((r.q * 1000).toFixed(2)).toBe('11.05');
    expect(Math.round(r.q * 60000)).toBe(663);
    expect(r.v1.toFixed(2)).toBe('1.41');
  });
  it('피토관: 24 Pa, 20 °C 공기 1.204 → 6.31 m/s · 200 °C 0.7459 → 8.02 m/s', () => {
    expect(must(pitot(24, 1.204)).v.toFixed(2)).toBe('6.31');
    expect(must(pitot(24, 0.7459)).v.toFixed(2)).toBe('8.02');
  });
});

describe('레이놀즈 수 — FL07', () => {
  const b = { shape: 'round' as const, dMm: 50, aMm: 0, bMm: 0, by: 'v' as const, v: 1.7, qM3s: 0, nu: 1e-6 };
  it('물 50 mm·1.70 m/s → 85,000 난류 · 공기 150 mm·10 m/s → 100,000', () => {
    const r = must(reynolds(b));
    expect(Math.round(r.Re)).toBe(85000);
    expect(r.regime).toBe('turbulent');
    expect(Math.round(must(reynolds({ ...b, dMm: 150, v: 10, nu: 1.5e-5 })).Re)).toBe(100000);
  });
  it('q2: 25 mm·2 m/s → 50,000', () => {
    expect(Math.round(must(reynolds({ ...b, dMm: 25, v: 2 })).Re)).toBe(50000);
  });
  it('수력 직경 300 × 200 → 0.24 m', () => {
    expect(must(reynolds({ ...b, shape: 'rect', aMm: 300, bMm: 200 })).Dh.toFixed(2)).toBe('0.24');
  });
  it('풀이 ①: ν 1×10⁻⁴, D 0.1 m, Q 0.01806 m³/s → Re 2,300(층류 끝)', () => {
    const r = must(reynolds({ ...b, dMm: 100, by: 'q', qM3s: 0.018064, nu: 1e-4 }));
    expect(r.v.toFixed(1)).toBe('2.3');
    expect(Math.round(r.Re / 10) * 10).toBe(2300);
  });
  it('경계: 2,000 층류 · 3,000 천이 · 5,000 난류', () => {
    expect(must(reynolds({ ...b, dMm: 100, v: 0.02 })).regime).toBe('laminar');
    expect(must(reynolds({ ...b, dMm: 100, v: 0.03 })).regime).toBe('transition');
    expect(must(reynolds({ ...b, dMm: 100, v: 0.05 })).regime).toBe('turbulent');
  });
});

describe('관 마찰 손실 — FL08', () => {
  it('기초 예: 50 mm·1.70 m/s·20 m·f 0.02 → 1.18 m, 약 11,560 Pa', () => {
    const q = 1.7 * Math.PI * 0.05 ** 2 / 4;
    const r = must(pipeLoss({ qM3s: q, dMm: 50, L: 20, epsMm: 0, rho: 1000, nu: 1e-6, fGiven: 0.02 }));
    expect(r.hf.toFixed(2)).toBe('1.18');
    expect(Math.round(r.dP)).toBe(11560);
  });
  it('풀이 ①: 100 mm·200 m·0.02 m³/s·f 0.02 → v 2.546, h_f 13.22 m, ΔP 약 129,690 Pa', () => {
    const r = must(pipeLoss({ qM3s: 0.02, dMm: 100, L: 200, epsMm: 0.045, rho: 1000, nu: 1e-6, fGiven: 0.02 }));
    expect(r.v.toFixed(3)).toBe('2.546');
    expect(r.hf.toFixed(2)).toBe('13.22');
    expect(Math.abs(r.dP - 129688) / 129688).toBeLessThan(1e-4);
  });
  it('콜브룩: 강관 0.045 mm → Re 2.5×10⁵, f 0.0182, h_f 12.0 m · 스와미–제인 1 % 안', () => {
    const r = must(pipeLoss({ qM3s: 0.02, dMm: 100, L: 200, epsMm: 0.045, rho: 1000, nu: 1e-6 }));
    expect((r.Re / 1e5).toFixed(1)).toBe('2.5');
    expect(r.how).toBe('colebrook');
    expect(r.f.toFixed(4)).toBe('0.0182');
    expect(r.hf.toFixed(1)).toBe('12.0');
    expect(Math.abs(r.fSJ! / r.f - 1)).toBeLessThan(0.01);
    expect(colebrook(0.00045, 2.5465e5).toFixed(4)).toBe('0.0182');
  });
  it('풀이 ②: 기름 ν 1×10⁻⁴, ρ 900, 50 mm, 1 m/s, 10 m → Re 500, f 0.128, h_f 1.305 m, ΔP 11,520 Pa', () => {
    const q = 1 * Math.PI * 0.05 ** 2 / 4;
    const r = must(pipeLoss({ qM3s: q, dMm: 50, L: 10, epsMm: 0.045, rho: 900, nu: 1e-4 }));
    expect(Math.round(r.Re)).toBe(500);
    expect(r.how).toBe('laminar');
    expect(r.f).toBeCloseTo(0.128, 9);
    expect(r.hf.toFixed(3)).toBe('1.305');
    expect(Math.round(r.dP)).toBe(11520);
  });
  it('q6: 3 L/s·50 mm·30 m·f 0.025 → 1.78 m', () => {
    // 레슨은 g = 9.81(2g = 19.62) → 1.785 의 아래쪽 1.78 · 도구는 표준 중력 9.80665
    expect(Math.abs(must(pipeLoss({ qM3s: 0.003, dMm: 50, L: 30, epsMm: 0, rho: 1000, nu: 1e-6, fGiven: 0.025 })).hf - 1.78)).toBeLessThan(0.01);
  });
  it('같은 유량에서 지름 절반 → 완전 난류 근사 2⁵ = 32배', () => {
    const a = must(pipeLoss({ qM3s: 0.02, dMm: 100, L: 100, epsMm: 0, rho: 1000, nu: 1e-6, fGiven: 0.02 }));
    const b = must(pipeLoss({ qM3s: 0.02, dMm: 50, L: 100, epsMm: 0, rho: 1000, nu: 1e-6, fGiven: 0.02 }));
    expect(b.dP / a.dP).toBeCloseTo(32, 9);
  });
  it('스와미–제인 식 단독', () => {
    expect(swameeJain(0.00045, 2.5465e5).toFixed(3)).toBe('0.018');
  });
});

describe('부차 손실·시스템 곡선 — FL09', () => {
  it('부품 표의 K 가 레슨 대표값과 같다', () => {
    expect([K('entry'), K('exit'), K('elbow'), K('gate'), K('check'), K('globe'), K('ball')]).toEqual([0.5, 1, 0.3, 0.2, 2, 10, 0.05]);
  });
  it('풀이 ①: 50 mm·30 m·f 0.02·ΣK 4.9·3 L/s → v 1.5279, v²/2g 0.1190, 손실 2.01, H 10.01, k ≈ 0.2235, 부품 몫 29 %', () => {
    const r = must(systemCurve({
      hs: 8, dMm: 50, L: 30, f: 0.02, qLs: 3,
      parts: [{ label: '입구', K: 0.5, n: 1 }, { label: '엘보', K: 0.3, n: 4 }, { label: '게이트', K: 0.2, n: 1 }, { label: '체크', K: 2, n: 1 }, { label: '출구', K: 1, n: 1 }],
    }));
    expect(r.v.toFixed(4)).toBe('1.5279');
    expect(r.vh.toFixed(4)).toBe('0.1190');
    expect(r.fLD).toBeCloseTo(12, 9);
    expect(r.sumK).toBeCloseTo(4.9, 9);
    expect(r.loss.toFixed(2)).toBe('2.01');
    expect(r.H.toFixed(2)).toBe('10.01');
    // 레슨은 반올림한 2.01 ÷ 9 = 0.2233 · 도구는 반올림 전 값 0.2235 → 4 L/s 에서 11.57 vs 11.58
    expect(Math.abs(r.k - 0.2233)).toBeLessThan(0.0005);
    expect(Math.abs(8 + r.k * 16 - 11.57)).toBeLessThan(0.01);
    expect(Math.round(r.partShare * 100)).toBe(29);
  });
  it('글로브 K 10·2 m/s → 2.04 m (20 kPa)', () => {
    const q = 2 * Math.PI * 0.05 ** 2 / 4 * 1000;
    const r = must(systemCurve({ hs: 0, dMm: 50, L: 0, f: 0, qLs: q, parts: [{ label: '글로브', K: 10, n: 1 }] }));
    expect(r.loss.toFixed(2)).toBe('2.04');
    expect(Math.round(r.loss * 1000 * 9.80665)).toBe(20000);
  });
  it('풀이 ②: 20 − 0.5Q² 와 8 + 0.25Q² → 4 L/s·12 m, k 2배 → 3.46 L/s·14 m(약 13 % 감소)', () => {
    const a = must(operatingPoint(8, 0.25, 20, 0.5));
    expect(a.q).toBeCloseTo(4, 12);
    expect(a.h).toBeCloseTo(12, 12);
    const b = must(operatingPoint(8, 0.5, 20, 0.5));
    expect(b.q.toFixed(2)).toBe('3.46');
    expect(b.h).toBeCloseTo(14, 9);
    expect(Math.round((1 - b.q / a.q) * 100)).toBe(13);
  });
  it('펌프가 정적 높이를 못 넘으면 거절', () => {
    expect(operatingPoint(25, 0.25, 20, 0.5).ok).toBe(false);
  });
});

describe('초크 오리피스 — FL12', () => {
  it('공기 k 1.4 임계비 0.5283, 계수 0.6847', () => {
    expect(critRatio(1.4).toFixed(4)).toBe('0.5283');
    expect(chokeFactor(1.4).toFixed(4)).toBe('0.6847');
  });
  it('풀이 ①: N2 0.5 MPa(g), 1 mm, C_d 0.6, 20 °C → 초크, 6.58×10⁻⁴ kg/s, 31.6 SLM, 2,369 g/h', () => {
    const r = must(chokeOrifice({ k: N2.k, M: N2.M, p0G: 500, pbG: 0, tC: 20, dMm: 1, cd: 0.6 }));
    expect(r.p0.toFixed(3)).toBe('601.325');
    expect(r.ratio.toFixed(3)).toBe('0.169');
    expect(r.choked).toBe(true);
    expect((r.mdot * 1e4).toFixed(2)).toBe('6.58');
    expect(r.slm.toFixed(1)).toBe('31.6');
    // 레슨은 0.658 g/s 로 반올림한 뒤 × 3,600 = 2,369
    expect(Math.abs(r.gph - 2369)).toBeLessThan(1);
  });
  it('음속: N2 20 °C 349 m/s · 목 온도 −28.9 °C(공기)', () => {
    const r = must(chokeOrifice({ k: N2.k, M: N2.M, p0G: 500, pbG: 0, tC: 20, dMm: 1, cd: 0.6 }));
    expect(Math.round(r.c)).toBe(349);
    expect(r.tThroat.toFixed(1)).toBe('-28.9');
  });
  it('현장: 0.5 → 0.25 MPa(g) 로 감압하면 누설 58 %', () => {
    const a = must(chokeOrifice({ k: N2.k, M: N2.M, p0G: 500, pbG: 0, tC: 20, dMm: 1, cd: 0.6 }));
    const b = must(chokeOrifice({ k: N2.k, M: N2.M, p0G: 250, pbG: 0, tC: 20, dMm: 1, cd: 0.6 }));
    expect(Math.round((b.mdot / a.mdot) * 100)).toBe(58);
  });
  it('아음속은 임계비 위에서 초크 유량보다 작고, 임계비에서 이어진다', () => {
    const base = { k: 1.4, M: 0.02896, p0G: 100, tC: 20, dMm: 1, cd: 0.6 };
    const ch = must(chokeOrifice({ ...base, pbG: 0 }));
    const pbCrit = (100 + 101.325) * critRatio(1.4) - 101.325;
    const at = must(chokeOrifice({ ...base, pbG: pbCrit + 1e-9 }));
    expect(at.choked).toBe(false);
    expect(at.mdot / ch.mdot).toBeCloseTo(1, 6);
    const sub = must(chokeOrifice({ ...base, pbG: 80 }));
    expect(sub.mdot).toBeLessThan(ch.mdot);
  });
  it('풀이 ②: 0.20 → 0.25 MPa(g) 20 SLM → 23.32 · 40 °C 까지 → 22.56 SLM', () => {
    expect(must(chokeScale(20, 200, 20, 250, 20)).q2.toFixed(2)).toBe('23.32');
    expect(must(chokeScale(20, 200, 20, 250, 40)).q2.toFixed(1)).toBe('22.6');
  });
});

describe('수격 압력 — FL17', () => {
  const b = { rho: 1000, a: 1200, dv: 1, L: 150, tc: 0, p0MPa: 0.3 };
  it('주코프스키: 1,200 × 1 m/s → 1.2 MPa, 수두 약 122 m, 평소 0.3 MPa 의 4배', () => {
    const r = must(waterHammer(b));
    expect(r.dP).toBe(1_200_000);
    expect(Math.round(r.dH)).toBe(122);
    expect(r.dP / 1e6 / 0.3).toBeCloseTo(4, 9);
  });
  it('임계 닫힘 시간 150 m → 0.25 s · PVC 375 m/s → 0.8 s', () => {
    expect(must(waterHammer(b)).tcrit).toBe(0.25);
    expect(must(waterHammer({ ...b, a: 375 })).tcrit).toBe(0.8);
  });
  it('압력파 속도: 단단한 관 1,483 · 강관(D/e 20) 1,343 · PVC 375 m/s', () => {
    expect(Math.round(Math.sqrt(2.2e9 / 1000))).toBe(1483);
    expect(Math.round(waveSpeed(2.2, 1000, 200, 20))).toBe(1343);
    expect(Math.round(waveSpeed(2.2, 1000, 3, 20))).toBe(375);
  });
  it('풀이 ①: 2 m/s 급폐쇄 2.4 MPa vs 5 s 완폐쇄 0.12 MPa → 20배', () => {
    const fast = must(waterHammer({ ...b, dv: 2 }));
    const slow = must(waterHammer({ ...b, dv: 2, tc: 5 }));
    expect(fast.dP).toBe(2_400_000);
    expect(slow.fast).toBe(false);
    expect(slow.dP).toBe(120_000);
  });
  it('풀이 ②: PVC 375 × 1.5 → 0.56 MPa, 0.3 MPa 위 0.86 · 아래 −0.26 → 절대압 음수', () => {
    const r = must(waterHammer({ ...b, a: 375, dv: 1.5 }));
    expect(r.dP).toBe(562_500);
    expect(r.pMax.toFixed(2)).toBe('0.86');
    expect(r.pMin.toFixed(2)).toBe('-0.26');
    expect(r.vacuum).toBe(true);
  });
  it('체크 밸브 슬램 역류 0.5 m/s → 0.6 MPa · q6 200 m·10 s → 60 kPa', () => {
    expect(must(waterHammer({ ...b, dv: 0.5 })).dP).toBe(600_000);
    expect(must(waterHammer({ ...b, a: 1000, L: 200, dv: 1.5, tc: 10 })).dP).toBe(60_000);
  });
});

describe('덕트 압력 사다리 — FL19', () => {
  const segs = (inner: number, out: number) => [{ name: '스크러버 내부', loss: inner }, { name: '출구 덕트', loss: out }];
  it('평소: −800 + 150 = −650 · −650 + 400 = −250', () => {
    const r = must(ductLadder(-800, segs(400, 150)));
    expect(r.points.map((p) => p.p)).toEqual([-250, -650, -800]);
    expect(r.positive).toBe(false);
  });
  it('풀이 ②(가) 데미스터 막힘 +300 → 인렛 +50 (양압) · (나) 메인 −450 → −300, +100', () => {
    const a = must(ductLadder(-800, segs(700, 150)));
    expect(a.inlet).toBe(50);
    expect(a.points[1].p).toBe(-650);
    expect(a.positive).toBe(true);
    const n = must(ductLadder(-450, segs(400, 150)));
    expect(n.points[1].p).toBe(-300);
    expect(n.inlet).toBe(100);
  });
  it('풀이 ①: 100 mm·10 m·6 m³/min·f 0.02·엘보 3개 → 12.732 m/s, 97.26 Pa, 282.1 Pa = 28.8 mmH2O', () => {
    const r = must(ductLoss(6, 100, 10, 0.02, 0.9, 1.2));
    expect(r.v.toFixed(3)).toBe('12.732');
    // 레슨은 v 를 12.732 로 반올림한 뒤 제곱 → 97.26 · 도구 97.27
    expect(Math.abs(r.pd - 97.26)).toBeLessThan(0.01);
    expect(r.loss.toFixed(1)).toBe('282.1');
    expect(r.mmAq.toFixed(1)).toBe('28.8');
  });
  it('125 mm 로 키우면 8.15 m/s', () => {
    expect(must(ductLoss(6, 125, 10, 0.02, 0.9, 1.2)).v.toFixed(2)).toBe('8.15');
  });
});

describe('노즐 차압–유량 — FL20', () => {
  it('0.2 MPa 10 L/min 을 0.3 MPa 로 → 12.2 L/min', () => {
    expect(must(nozzleScale(10, 0.2, 'dp', 0.3)).q2.toFixed(1)).toBe('12.2');
  });
  it('풀이 ①: 12.5 L/min 에 필요한 차압 0.3125 MPa, 수동력 1.953배', () => {
    const r = must(nozzleScale(10, 0.2, 'q', 12.5));
    expect(r.dp2).toBeCloseTo(0.3125, 12);
    expect(((r.dp2 / 0.2) * 1.25).toFixed(3)).toBe('1.953');
  });
  it('현장: K 10/√2 = 7.07 → 8/√2 = 5.66, 0.8배', () => {
    const r = must(nozzleDiag(10, 2, 8, 2));
    expect(r.kRef.toFixed(2)).toBe('7.07');
    expect(r.kNow.toFixed(2)).toBe('5.66');
    expect(r.ratio).toBeCloseTo(0.8, 12);
  });
  it('노즐 유량 식: 3 mm·C_d 0.7·0.2 MPa → 20 m/s, 5.94 L/min · 비중 1.2 → 0.913배', () => {
    const r = must(nozzleFlow(3, 0.7, 0.2, 1));
    expect(r.vj).toBeCloseTo(20, 12);
    expect((r.q * 60000).toFixed(2)).toBe('5.94');
    expect((must(nozzleFlow(3, 0.7, 0.2, 1.2)).q / r.q).toFixed(3)).toBe('0.913');
  });
});

describe('리크 레이트 — FL22', () => {
  it('단위 다리: 1 Pa·m³/s ≈ 592 sccm', () => {
    expect(PAM3S_TO_SCCM.toFixed(0)).toBe('592');
  });
  it('기초 예: 20 L·0.5 kPa·10분 → 0.0167 Pa·m³/s = 0.167 mbar·L/s ≈ 9.9 sccm', () => {
    const r = must(leakRate({ volL: 20, p1: 300, t1: 20, p2: 299.5, t2: 20, basis: 'abs', minutes: 10 }));
    expect(r.q.toFixed(4)).toBe('0.0167');
    expect((r.q * 10).toFixed(3)).toBe('0.167');
    expect((r.q * PAM3S_TO_SCCM).toFixed(1)).toBe('9.9');
  });
  it('풀이 ①: 400.0 → 398.8 kPa(abs), 20.0 → 19.4 °C → 온도 몫 0.82, 399.62, 382 Pa, 0.0127 ≈ 7.5 sccm · 보정 없으면 0.040·23.7', () => {
    const r = must(leakRate({ volL: 20, p1: 400, t1: 20, p2: 398.8, t2: 19.4, basis: 'abs', minutes: 10, res: 0.1 }));
    expect(r.dpRaw.toFixed(1)).toBe('1.2');
    expect(r.dpTemp.toFixed(2)).toBe('0.82');
    expect(r.p2c.toFixed(2)).toBe('399.62');
    expect((r.dpCorr * 1000).toFixed(0)).toBe('382');
    expect(r.q.toFixed(4)).toBe('0.0127');
    expect((r.q * PAM3S_TO_SCCM).toFixed(1)).toBe('7.5');
    expect(r.qRaw.toFixed(3)).toBe('0.040');
    expect((r.qRaw * PAM3S_TO_SCCM).toFixed(1)).toBe('23.7');
    // 판정 기준 카드: 분해능 0.1 kPa → 0.0033 Pa·m³/s ≈ 2.0 sccm · 0.1 K → 0.14 kPa
    expect(r.qMin!.toFixed(4)).toBe('0.0033');
    expect((r.qMin! * PAM3S_TO_SCCM).toFixed(1)).toBe('2.0');
    expect(r.noise01.toFixed(2)).toBe('0.14');
  });
  it('게이지로 넣어도 같은 답(대기압을 더해 절대로)', () => {
    const a = must(leakRate({ volL: 20, p1: 400, t1: 20, p2: 398.8, t2: 19.4, basis: 'abs', minutes: 10 }));
    const gg = must(leakRate({ volL: 20, p1: 400 - 101.325, t1: 20, p2: 398.8 - 101.325, t2: 19.4, basis: 'gauge', minutes: 10 }));
    expect(gg.q).toBeCloseTo(a.q, 12);
  });
  it('0.3 % 강하 ≈ 0.88 K', () => {
    expect((0.003 * 293.15).toFixed(2)).toBe('0.88');
    const r = must(leakRate({ volL: 20, p1: 400, t1: 20, p2: 400 * (1 - 0.003), t2: 20 - 0.003 * 293.15, basis: 'abs', minutes: 10 }));
    expect(Math.abs(r.dpCorr)).toBeLessThan(1e-9);
  });
});

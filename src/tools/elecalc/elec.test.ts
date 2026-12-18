// 레슨의 풀이 숫자를 도구가 그대로 다시 내는지 대조한다(숫자는 레슨 본문·정리 카드의 글자).
import { describe, expect, it } from 'vitest';
import {
  energy, network, ohm, pfCorrection, polesFromRpm, powerTri, protection, shortCircuit, starting,
  tempFromR, vdLimit, vdrop, vfd, voltageScale, wire, motor, MATERIALS, type PqInput, type VdInput,
} from './elec';

const must = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => {
  if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' '));
  return r as Extract<T, { ok: true }>;
};

describe('옴의 법칙·전력 — EL02·EL04', () => {
  it('EL02: 24 V 코일 48 Ω → 0.5 A (EL04: 12 W)', () => {
    const r = must(ohm('VR', 24, 48));
    expect(r.I).toBeCloseTo(0.5, 12);
    expect(r.P).toBeCloseTo(12, 12);
  });
  it('EL02 현장: 220 V·13.6 A 히터 → 약 16 Ω, EL04: ≈ 3 kW', () => {
    const r = must(ohm('VI', 220, 13.6));
    expect(r.R).toBeCloseTo(16.18, 2);
    expect(r.P).toBeCloseTo(2992, 6);
  });
  it('EL04: 16 Ω 히터를 220 V 에 → ≈ 3,025 W', () => {
    expect(must(ohm('VR', 220, 16)).P).toBeCloseTo(3025, 9);
  });
  it('여섯 짝 모두 서로 맞는다', () => {
    const base = { V: 220, I: 13.6, R: 220 / 13.6, P: 220 * 13.6 };
    for (const pair of ['VI', 'VR', 'VP', 'IR', 'IP', 'RP'] as const) {
      const [a, b] = pair.split('') as (keyof typeof base)[];
      const r = must(ohm(pair, base[a], base[b]));
      for (const k of ['V', 'I', 'R', 'P'] as const) expect(r[k]).toBeCloseTo(base[k], 6);
    }
  });
  it('0·음수는 오류', () => { expect(ohm('VR', 0, 5).ok).toBe(false); expect(ohm('IP', 1, -2).ok).toBe(false); });
  it('EL04 풀이 ①: 3 kW·220 V 히터에 198 V → 2.43 kW (0.81배)', () => {
    const r = must(voltageScale(3000, 220, 198));
    expect(r.ratio).toBeCloseTo(0.81, 12);
    expect(r.P2).toBeCloseTo(2430, 9);
  });
  it('EL04 현장: 220 V 히터를 380 V 에 → (380/220)² ≈ 3배, 약 9 kW', () => {
    const r = must(voltageScale(3000, 220, 380));
    expect(r.ratio).toBeCloseTo(2.983, 3);
    expect(r.P2 / 1000).toBeCloseTo(8.95, 2);
  });
  it('EL04: 3 kW × 8 h = 24 kWh = 86.4 MJ', () => {
    const e = energy(3000, 8);
    expect(e.kWh).toBeCloseTo(24, 12);
    expect(e.MJ).toBeCloseTo(86.4, 12);
  });
});

describe('전선 저항 — EL02 풀이 ①·②, EL04 풀이 ③', () => {
  const cu = MATERIALS.find((m) => m.id === 'cu')!;
  const base = { rho20: cu.rho20, alpha: cu.alpha, lengthM: 50, roundTrip: true, areaMm2: 2.5, tempC: 20, I: 13.6, V: 220, hours: 8 };
  it('구리 저항률은 레슨 값 1.7241×10⁻⁸ Ω·m, α 0.00393', () => {
    expect(cu.rho20).toBe(1.7241e-8);
    expect(cu.alpha).toBe(0.00393);
  });
  it('50 m 왕복 2.5 mm² → 0.690 Ω, 9.4 V, 4.3 %', () => {
    const r = must(wire(base));
    expect(r.L).toBe(100);
    expect(r.R).toBeCloseTo(0.690, 3);
    expect(r.drop!).toBeCloseTo(9.4, 1);
    expect(r.dropPct!).toBeCloseTo(4.3, 1);
  });
  it('EL04 풀이 ③: 전선 손실 ≈ 128 W, 하루 8 h ≈ 1.02 kWh', () => {
    const r = must(wire(base));
    expect(Math.round(r.loss!)).toBe(128);
    expect(r.kWh!).toBeCloseTo(1.02, 2);
  });
  it('온도가 오르면 R = R₂₀(1 + αΔT): 70 °C 에서 1.1965배', () => {
    const r20 = must(wire(base)).R;
    const r70 = must(wire({ ...base, tempC: 70 })).R;
    expect(r70 / r20).toBeCloseTo(1 + 0.00393 * 50, 12);
  });
  it('EL02 풀이 ②: 2.00 Ω → 2.40 Ω 이면 약 71 °C (ΔT ≈ 50.9 K)', () => {
    const r = must(tempFromR(2, 20, 2.4, 0.00393));
    expect(r.dT).toBeCloseTo(50.9, 1);
    expect(Math.round(r.T)).toBe(71);
  });
});

describe('직렬·병렬·분압·분류 — EL03', () => {
  it('24 V 에 10·20·30 Ω 직렬 → 60 Ω, 0.4 A, 4·8·12 V', () => {
    const r = must(network('series', [10, 20, 30], 'V', 24));
    expect(r.Rt).toBe(60);
    expect(r.I!).toBeCloseTo(0.4, 12);
    expect(r.parts.map((p) => p.V!)).toEqual([4, 8, 12].map((v) => expect.closeTo(v, 12)));
  });
  it('32 Ω ∥ 32 Ω = 16 Ω (곱 ÷ 합), 32 + 32 = 64 Ω', () => {
    expect(must(network('parallel', [32, 32], 'none', NaN)).Rt).toBeCloseTo(16, 12);
    expect(must(network('series', [32, 32], 'none', NaN)).Rt).toBe(64);
  });
  it('풀이 ①: 24 V, 4.7 kΩ + 1 kΩ → 출력 4.21 V, 4.21 mA, 위 19.79 V', () => {
    const r = must(network('series', [4700, 1000], 'V', 24));
    expect(r.I! * 1000).toBeCloseTo(4.21, 2);
    expect(r.parts[1].V!).toBeCloseTo(4.21, 2);
    expect(r.parts[0].V!).toBeCloseTo(19.79, 2);
  });
  it('풀이 ②: 10 A 가 6 Ω ∥ 3 Ω → 2 Ω, 20 V, 3.33 A · 6.67 A', () => {
    const r = must(network('parallel', [6, 3], 'I', 10));
    expect(r.Rt).toBeCloseTo(2, 12);
    expect(r.V!).toBeCloseTo(20, 12);
    expect(r.parts[0].I!).toBeCloseTo(3.33, 2);
    expect(r.parts[1].I!).toBeCloseTo(6.67, 2);
  });
  it('현장: 3 kW 히터 소자 둘(32 Ω) 중 하나가 끊기면 전류 절반 6.8 A', () => {
    const two = must(network('parallel', [32, 32], 'V', 220));
    const one = must(network('parallel', [32], 'V', 220));
    expect(two.I!).toBeCloseTo(13.75, 2);
    expect(one.I! / two.I!).toBeCloseTo(0.5, 12);
    expect(one.I!).toBeCloseTo(6.875, 3);
  });
  it('병렬 결과는 가장 작은 저항보다 작다', () => {
    const r = must(network('parallel', [10, 20, 30], 'none', NaN));
    expect(r.Rt).toBeLessThan(10);
    expect(r.Rt).toBeCloseTo(60 / 11, 12);
  });
});

describe('전력 삼각형·역률 개선 — EL11·EL12', () => {
  const pq = (o: Partial<PqInput>): PqInput => ({ phase: 1, V: 220, mode: 'Ppf', P: 10, pf: 0.8, I: NaN, S: NaN, Q: NaN, ...o });
  it('EL11: 10 kW·역률 0.8 → 12.5 kVA, 7.5 kvar', () => {
    const r = must(powerTri(pq({})));
    expect(r.S).toBeCloseTo(12.5, 12);
    expect(r.Q).toBeCloseTo(7.5, 9);
  });
  it('EL11 현장: 2.2 kW·220 V — 역률 1 → 10 A, 0.8 → 12.5 A', () => {
    expect(must(powerTri(pq({ P: 2.2, pf: 1 }))).I).toBeCloseTo(10, 9);
    expect(must(powerTri(pq({ P: 2.2, pf: 0.8 }))).I).toBeCloseTo(12.5, 9);
  });
  it('EL11 풀이 ②: 220 V·12.5 A·2.2 kW → 2,750 VA, 0.8, 1,650 var', () => {
    const r = must(powerTri(pq({ mode: 'VIP', I: 12.5, P: 2.2 })));
    expect(r.S * 1000).toBeCloseTo(2750, 9);
    expect(r.pf).toBeCloseTo(0.8, 12);
    expect(r.Q * 1000).toBeCloseTo(1650, 6);
  });
  it('EL12: 12.5 kVA 를 3상 380 V → 19.0 A, 단상 220 V → 56.8 A', () => {
    expect(must(powerTri(pq({ phase: 3, V: 380 }))).I).toBeCloseTo(19.0, 1);
    expect(must(powerTri(pq({}))).I).toBeCloseTo(56.8, 1);
  });
  it('EL12 풀이 ②: 3상 380 V, 15 kW, 0.85 → 17.65 kVA, 26.8 A, 9.30 kvar', () => {
    const r = must(powerTri(pq({ phase: 3, V: 380, P: 15, pf: 0.85 })));
    expect(r.S).toBeCloseTo(17.65, 2);
    expect(r.I).toBeCloseTo(26.8, 1);
    expect(r.Q).toBeCloseTo(9.30, 2);
  });
  it('P > S 는 오류', () => { expect(powerTri(pq({ mode: 'PS', P: 10, S: 8 })).ok).toBe(false); });
  it('EL11 풀이 ①: 10 kW 0.8 → 0.95: 4.21 kvar, 12.5 → 10.53 kVA, 15.8 %, 0.709배, 231 µF, 1.0 까지 7.5 kvar', () => {
    const r = must(pfCorrection(1, 220, 60, 10, 0.8, 0.95));
    expect(r.tan1).toBeCloseTo(0.75, 12);
    expect(r.tan2).toBeCloseTo(0.3287, 4);
    expect(r.Qc).toBeCloseTo(4.21, 2);
    expect(r.S2).toBeCloseTo(10.53, 2);
    expect(r.cut * 100).toBeCloseTo(15.8, 1);
    expect(r.lossRatio).toBeCloseTo(0.709, 3);
    expect(Math.round(r.C1! * 1e6)).toBe(231);
    expect(r.Qto1).toBeCloseTo(7.5, 12);
  });
  it('3상 콘덴서: Y 한 상 = Δ 한 상의 3배', () => {
    const r = must(pfCorrection(3, 380, 60, 10, 0.8, 0.95));
    expect(r.CY! / r.CD!).toBeCloseTo(3, 12);
    expect(r.Qc).toBeCloseTo(4.213, 3);
  });
  it('목표 역률이 지금보다 낮으면 오류', () => { expect(pfCorrection(1, 220, 60, 10, 0.9, 0.8).ok).toBe(false); });
});

describe('전압 강하·보호 — EL28', () => {
  const v = (o: Partial<VdInput>): VdInput => ({ sys: '3p3w', method: 'exam', V: 380, L: 50, I: 30, A: 6, R: 3.08, X: 0.1, pf: 0.85, ...o });
  it('간이식 계수의 뿌리: 1,000 ÷ (58 × 0.97) ≈ 17.8, ×2 = 35.6, ×√3 ≈ 30.8', () => {
    const k = 1000 / (58 * 0.97);
    expect(k).toBeCloseTo(17.8, 1);
    expect(2 * 17.8).toBeCloseTo(35.6, 12);
    expect(Math.sqrt(3) * 17.8).toBeCloseTo(30.8, 1);
  });
  it('풀이 ① (가): 50 m·30 A·6 mm² → 7.7 V, 2.03 %', () => {
    const r = must(vdrop(v({})));
    expect(r.e).toBeCloseTo(7.7, 9);
    expect(r.pct).toBeCloseTo(2.03, 2);
  });
  it('풀이 ① (나): 2.5 mm² → 18.48 V, 4.86 %', () => {
    const r = must(vdrop(v({ A: 2.5 })));
    expect(r.e).toBeCloseTo(18.48, 9);
    expect(r.pct).toBeCloseTo(4.86, 2);
  });
  it('풀이 ① (다): 정밀식 R 3.08·X 0.1 Ω/km → 6.94 V, 1.83 %', () => {
    const r = must(vdrop(v({ method: 'exact' })));
    expect(r.e).toBeCloseTo(6.94, 2);
    expect(r.pct).toBeCloseTo(1.83, 2);
  });
  it('기초 카드: 단상 0.0074 Ω/m, 편도 20 m, 10 A → 2.96 V, 1.35 %', () => {
    const r = must(vdrop(v({ sys: '1p2w', method: 'exact', V: 220, L: 20, I: 10, R: 7.4, X: 0, pf: 1 })));
    expect(r.e).toBeCloseTo(2.96, 9);
    expect(r.pct).toBeCloseTo(1.35, 2);
  });
  it('KEC 232.3.9 한도: 저압 3·5 %, 고압 6·8 %, 100 m 넘는 1 m 당 0.005 % (최대 0.5 %)', () => {
    expect(vdLimit('lv', 'light', 50).limit).toBe(3);
    expect(vdLimit('lv', 'other', 50).limit).toBe(5);
    expect(vdLimit('hv', 'light', 50).limit).toBe(6);
    expect(vdLimit('hv', 'other', 50).limit).toBe(8);
    expect(vdLimit('lv', 'other', 160).extra).toBeCloseTo(0.3, 12);
    expect(vdLimit('lv', 'other', 1000).extra).toBe(0.5);
  });
  it('EL02 히터 4.3 % 는 «기타 5 %» 안, «조명 3 %» 는 넘는다', () => {
    expect(4.3 <= vdLimit('lv', 'other', 50).limit).toBe(true);
    expect(4.3 <= vdLimit('lv', 'light', 50).limit).toBe(false);
  });
  it('풀이 ② (가): Ib 22·Iz 27 — 산업용 25 A 만 적합(I₂ 32.5 ≤ 39.15)', () => {
    const b25 = must(protection('ind', 22, 25, 27));
    expect(b25.lim).toBeCloseTo(39.15, 12);
    expect(b25.I2).toBeCloseTo(32.5, 12);
    expect(b25.pass).toBe(true);
    expect(must(protection('ind', 22, 20, 27)).c1).toBe(false);
    expect(must(protection('ind', 22, 32, 27)).c2).toBe(false);
  });
  it('풀이 ② (가): gG 퓨즈 25 A → I₂ 40 A > 39.15 ✗, 퓨즈는 In ≤ 0.906 × 27 ≈ 24.5 A', () => {
    const r = must(protection('gG', 22, 25, 27));
    expect(r.I2).toBeCloseTo(40, 12);
    expect(r.c3).toBe(false);
    expect(r.pass).toBe(false);
    expect(r.maxIn).toBeCloseTo(24.47, 2);
  });
  it('풀이 ② (나): 500 kVA·380 V·%Z 5 % → 759.7 A, 약 15.2 kA', () => {
    const r = shortCircuit(500, 380, 5);
    if (!r.ok) throw new Error();
    expect(r.In).toBeCloseTo(759.7, 1);
    expect(r.Isc / 1000).toBeCloseTo(15.2, 1);
  });
});

describe('전동기 — EL15·EL16·EL17', () => {
  it('EL15: Nₛ = 120f/P — 2극 3,600 · 4극 1,800 (50 Hz 1,500) · 6극 1,200', () => {
    const base = { freq: 60, autoPoles: false, N: NaN, PkW: NaN, eff: NaN, pf: NaN, VL: NaN };
    expect(must(motor({ ...base, poles: 2 })).Ns).toBe(3600);
    expect(must(motor({ ...base, poles: 4 })).Ns).toBe(1800);
    expect(must(motor({ ...base, poles: 4, freq: 50 })).Ns).toBe(1500);
    expect(must(motor({ ...base, poles: 6 })).Ns).toBe(1200);
  });
  it('EL15 풀이 ①: 7.5 kW·1,740 rpm·90 %·0.85·380 V → 4극, 3.33 %, 2.0 Hz, 41.2 N·m, 14.9 A', () => {
    expect(polesFromRpm(60, 1740)).toBe(4);
    const r = must(motor({ freq: 60, poles: 0, autoPoles: true, N: 1740, PkW: 7.5, eff: 90, pf: 0.85, VL: 380 }));
    expect(r.poles).toBe(4);
    expect(r.Ns).toBe(1800);
    expect(r.s! * 100).toBeCloseTo(3.33, 2);
    expect(r.f2!).toBeCloseTo(2.0, 2);
    expect(r.T!).toBeCloseTo(41.2, 1);
    expect(r.Pin!).toBeCloseTo(8.333, 3);
    expect(r.I!).toBeCloseTo(14.9, 1);
  });
  it('EL17 풀이 ①: 380 V·60 Hz·4극, 45 Hz → 285 V, 1,350 rpm, 6.33 kW, 약 69,400 kWh/년', () => {
    const r = must(vfd(60, 380, 4, 45, 15, 8000));
    expect(r.Vout).toBeCloseTo(285, 12);
    expect(r.Ns).toBe(1350);
    expect(r.P!).toBeCloseTo(6.33, 2);
    expect(Math.round(r.kWh! / 100) * 100).toBe(69400);
  });
  it('EL17: 30 Hz → 190 V, 기준 위 주파수에선 전압이 정격에 머문다', () => {
    expect(must(vfd(60, 380, 4, 30, NaN, NaN)).Vout).toBeCloseTo(190, 12);
    const hi = must(vfd(60, 380, 4, 70, NaN, NaN));
    expect(hi.capped).toBe(true);
    expect(hi.Vout).toBe(380);
  });
  it('EL16 풀이 ①: 28 A·6배·200 % — 직입 168 A/200 %, Y–Δ 56 A/66.7 %, 소프트 60 % 100.8 A/72 %', () => {
    const r = must(starting(28, 6, 200, 0.6));
    const [d, y, s] = r.rows;
    expect(d.I).toBe(168); expect(d.T).toBe(200);
    expect(y.I).toBeCloseTo(56, 12); expect(y.T).toBeCloseTo(66.7, 1);
    expect(s.I).toBeCloseTo(100.8, 9); expect(s.T).toBeCloseTo(72, 9);
  });
});

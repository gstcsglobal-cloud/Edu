// 기계 계산기 묶음 — 레슨(MD01–MD25) 풀이·문항 숫자를 도구가 그대로 다시 내는지. 숫자 모양은 레슨 검사와 같은 n().
import { describe, it, expect } from 'vitest';
import { n, g, sci } from './fmt';
import { beam, samples, type BeamIn } from './beam';
import { seesaw, twoSupports, section, tension, thermal, shaft, buckling, vessel, wallThickness, pipePN, mohr, rotate, shaftCombined, mat } from './statics';
import { fatigue, snLife, snStress, kfOf, stressArea, boltTorque, jointLoad, bearingLife, decodeBearing, gear, oring } from './elements';
import { vib, magnif, transm, fnFromDelta, isolatorPick } from './vib';

const ok = <T extends { ok: boolean }>(r: T) => { if (!r.ok) throw new Error(JSON.stringify(r)); return r as Extract<T, { ok: true }>; };
const st = (r: { steps: string[] }) => r.steps.join('\n');

describe('fmt', () => {
  it('레슨과 같은 글자', () => {
    expect(n(3922.66, 2)).toBe('3,922.66');
    expect(n(-20, 0)).toBe('−20');
    expect(n(-0.0001, 2)).toBe('0.00');
    expect(sci(3.183e-4, 3)).toBe('3.183 × 10⁻⁴');
    expect(sci(1e9, 1)).toBe('1.0 × 10⁹');
    expect(g(12.0738, 4)).toBe('12.07');
  });
});

describe('MD01 시소·두 받침', () => {
  it('30 kg @ 2 m ↔ 40 kg → 1.5 m 에서 균형', () => {
    const s = seesaw([{ m: 30, x: -2 }, { m: 40, x: 1 }]);
    expect(s.balanceAt(1)).toBeCloseTo(1.5, 12);
    const b = seesaw([{ m: 30, x: -2 }, { m: 40, x: 1.5 }]);
    expect(Math.abs(b.net)).toBeLessThan(1e-9);
    expect(st(b)).toContain('균형');
  });
  it('풀이 ① 400 kg 모듈 · 1.2 m · 0.4 m → F_A 2,615.11 / F_B 1,307.55 N · 266.7 / 133.3 kgf', () => {
    const r = ok(twoSupports(400 * 9.80665, 1.2, 0.4));
    expect(n(r.FA, 2)).toBe('2,615.11');
    expect(n(r.FB, 2)).toBe('1,307.55');
    expect(st(r)).toContain('F_B = 3,922.66 × 0.40 ÷ 1.20 = 1,307.55 N');
    expect(st(r)).toContain('F_A ≈ 266.7 kgf, F_B ≈ 133.3 kgf');
    expect(r.FA / r.FB).toBeCloseTo(2, 9);
    // q6: 6 kN, 1.5 m, 0.5 m → F_A 4 kN
    expect(ok(twoSupports(6, 1.5, 0.5)).FA).toBeCloseTo(4, 12);
  });
  it('받침 밖 위치는 막는다', () => {
    expect(twoSupports(100, 1, 1.5).ok).toBe(false);
  });
});

describe('MD03 단면', () => {
  it('평강 50×10 · 10×50: I 4,166.7 / 104,166.7 · Z 833.3 / 4,166.7', () => {
    const a = ok(section({ kind: 'rect', b: 50, h: 10 }));
    expect(n(a.Ix, 1)).toBe('4,166.7'); expect(n(a.Ztop, 1)).toBe('833.3'); expect(n(a.Iy, 1)).toBe('104,166.7');
    const b = ok(section({ kind: 'rect', b: 10, h: 50 }));
    expect(n(b.Ix, 1)).toBe('104,166.7'); expect(n(b.Zbot, 1)).toBe('4,166.7');
    expect(b.Ix / a.Ix).toBeCloseTo(25, 9);
    expect(n(ok(section({ kind: 'rect', b: 30, h: 60 })).Ztop, 0)).toBe('18,000'); // q4
  });
  it('각관 100×50×3.2: 세움 118.7 cm⁴ · 눕힘 39.5 cm⁴ · Z 23,740 / 15,800 어림', () => {
    const r = ok(section({ kind: 'tube', B: 50, H: 100, t: 3.2 }));
    expect(n(r.Ix / 1e4, 1)).toBe('118.7');
    expect(n(r.Iy / 1e4, 1)).toBe('39.5');
    expect(Math.round(r.Ix / 50 / 10) * 10).toBe(23740);
    expect(Math.round(r.Iy / 25 / 100) * 100).toBe(15800);
  });
  it('풀이 ① T형: ȳ 67.78 · I 3,142,222 · Z 46,361 / 97,517', () => {
    const r = ok(section({ kind: 'tee', bf: 100, tf: 20, tw: 20, hw: 80 }));
    expect(n(r.yb, 2)).toBe('67.78');
    expect(n(r.Ix, 0)).toBe('3,142,222');
    expect(n(r.Zbot, 0)).toBe('46,361');
    expect(n(r.Ztop, 0)).toBe('97,517');
    expect(st(r)).toContain('244,000 ÷ 3,600 = 67.78 mm (바닥에서)');
    expect(st(r)).toContain('A·d² = 2,000 × (90 − 67.78)² = 987,654 → 1,054,321 mm⁴');
    expect(st(r)).toContain('A·d² = 1,600 × (67.78 − 40)² = 1,234,568 → 2,087,901 mm⁴');
    expect(st(r)).toContain('I = 1,054,321 + 2,087,901 = **3,142,222 mm⁴**');
    expect(st(r)).toContain('Z_아래 = 3,142,222 ÷ 67.78 = 46,361 mm³, 위 끝까지 32.22 mm → Z_위 = 97,517 mm³');
  });
  it('원형 d 20 → 40: I 7,854 → 125,664 · Z 785.4 → 6,283.2 · J 15,708 · 중공 k 0.5 → 75 % / 93.75 %', () => {
    const a = ok(section({ kind: 'round', d: 20 })), b = ok(section({ kind: 'round', d: 40 }));
    expect(n(a.Ix, 0)).toBe('7,854'); expect(n(b.Ix, 0)).toBe('125,664');
    expect(n(a.Ztop, 1)).toBe('785.4'); expect(n(b.Ztop, 1)).toBe('6,283.2');
    expect(n(a.J!, 0)).toBe('15,708');
    expect(st(ok(section({ kind: 'pipe', D: 40, d: 20 })))).toContain('무게 75.00 %, 강성(I) 93.75 %');
  });
});

describe('MD04 인장 · MD06 열', () => {
  const E = 200_000;
  it('풀이 ① Ø10·1 m·5 kN: 63.66 MPa · 3.183 × 10⁻⁴ · 0.318 mm', () => {
    const A = (Math.PI * 100) / 4;
    const r = ok(tension(5000, A, 1000, E, 0.3, 10, 275));
    expect(n(r.sigma, 2)).toBe('63.66');
    expect(sci(r.eps, 3)).toBe('3.183 × 10⁻⁴');
    expect(n(r.delta, 3)).toBe('0.318');
    expect(n(r.dLat!, 5)).toBe('0.00095'); // 푸아송 카드 0.3 × ε × 10
  });
  it('풀이 ② M10 Aₛ 58.0 · 10 kN · 50 mm: 172.4 MPa · 0.0431 mm · k 232,000 N/mm', () => {
    const r = ok(tension(10000, 58.0, 50, E, 0.3));
    expect(n(r.sigma, 1)).toBe('172.4');
    expect(n(r.delta, 4)).toBe('0.0431');
    expect(n(r.k, 0)).toBe('232,000');
    expect(n(ok(tension(10000, 100, 2000, E, 0.3)).delta, 1)).toBe('1.0'); // q5
  });
  it('10 m·30 K: 강 3.6 · SUS304 5.1 · PVC 21 mm', () => {
    expect(n(ok(thermal(12e-6, 10000, 30, E, 0)).free, 1)).toBe('3.6');
    expect(n(ok(thermal(17e-6, 10000, 30, 193000, 0)).free, 1)).toBe('5.1');
    expect(n(ok(thermal(70e-6, 10000, 30, 3000, 0)).free, 0)).toBe('21');
  });
  it('구속: 강 100 K → 240 MPa · 50 K·500 mm² → 120 MPa·60 kN · PVC 30 K → 6.3 MPa · 한계 114.6 K', () => {
    expect(n(ok(thermal(12e-6, 1000, 100, E, 0)).sigma, 0)).toBe('240');
    const r = ok(thermal(12e-6, 1000, 50, E, 0, 500, 275));
    expect(n(r.sigma, 0)).toBe('120'); expect(n(r.force!, 0)).toBe('60,000');
    expect(n(r.dTlimit!, 1)).toBe('114.6');
    expect(n(ok(thermal(70e-6, 1000, 30, 3000, 0)).sigma, 1)).toBe('6.3');
    expect(n(ok(thermal(17e-6, 1000, 100, 193000, 0)).sigma, 1)).toBe('328.1');
  });
  it('틈: 1 m·50 K·0.3 mm → 60 MPa · q5 2 m·40 K·0.5 mm → 46 MPa · 틈 안이면 0', () => {
    const r = ok(thermal(12e-6, 1000, 50, E, 0.3));
    expect(n(r.free, 1)).toBe('0.6'); expect(n(r.sigma, 0)).toBe('60');
    expect(n(ok(thermal(12e-6, 2000, 40, E, 0.5)).sigma, 0)).toBe('46');
    expect(ok(thermal(12e-6, 1000, 10, E, 0.3)).sigma).toBe(0);
  });
});

describe('MD07 동력–토크–축', () => {
  const base = { mode: 'PN' as const, PkW: 2.2, rpm: 1740, TNm: 0, d: 20, di: 0, tauA: 40, L: 500, G: 80_000 };
  it('2.2 kW·1,740 rpm: ω 182.2 · T 12.07 N·m · Z_p 1,570.8 · d ≥ 11.54 · φ 0.00480 rad · 0.275°', () => {
    const r = ok(shaft(base));
    expect(n(r.w!, 1)).toBe('182.2');
    expect(n(r.T, 2)).toBe('12.07');
    expect(n(r.Zp!, 1)).toBe('1,570.8');
    expect(n(r.dMin!, 2)).toBe('11.54');
    expect(r.phi!.toFixed(5)).toBe('0.00480');
    expect(n((r.phi! * 180) / Math.PI, 3)).toBe('0.275');
  });
  it('토크를 레슨처럼 12,070 N·mm 로 넣으면 τ 7.68 MPa', () => {
    expect(n(ok(shaft({ ...base, mode: 'T', TNm: 12.07 })).tau!, 2)).toBe('7.68');
  });
  it('q1 5.5 kW·1,450 rpm → 36.2 N·m · q4 Ø25·100 N·m → 32.6 MPa', () => {
    expect(n(ok(shaft({ ...base, PkW: 5.5, rpm: 1450 })).T, 1)).toBe('36.2');
    expect(n(ok(shaft({ ...base, mode: 'T', TNm: 100, d: 25 })).tau!, 1)).toBe('32.6');
  });
});

describe('MD08–MD09 보', () => {
  const flatUp = { E: 200_000, I: (10 * 50 ** 3) / 12, Z: (10 * 50 ** 2) / 6 };
  const flat = { E: 200_000, I: (50 * 10 ** 3) / 12, Z: (50 * 10 ** 2) / 6 };
  const ss = (L: number, loads: BeamIn['loads'], s = flatUp): BeamIn => ({ support: 'ss', L, loads, ...s });
  it('평강 단순보 1 m·1 kN 가운데: M 250 N·m · 세움 60.0 MPa·1.00 mm · 눕힘 300.0 MPa·25.0 mm', () => {
    const up = beam(ss(1, [{ id: 1, kind: 'P', P: 1000, a: 0.5 }]));
    expect(up.Mmax).toBeCloseTo(250, 9); expect(up.xM).toBeCloseTo(0.5, 12);
    expect(n(up.sigma, 1)).toBe('60.0');
    expect(n(up.dmax, 2)).toBe('1.00'); expect(up.xd).toBeCloseTo(0.5, 6);
    expect(up.RA).toBeCloseTo(500, 9); expect(up.RB!).toBeCloseTo(500, 9);
    const dn = beam(ss(1, [{ id: 1, kind: 'P', P: 1000, a: 0.5 }], flat));
    expect(n(dn.sigma, 1)).toBe('300.0'); expect(n(dn.dmax, 1)).toBe('25.0');
    expect(st(up)).toContain('δ = PL³ ÷ (48EI)');
    expect(up.Vmax).toBeCloseTo(500, 9); // 보 전단 응력 1.5 × 500 ÷ 500
  });
  it('풀이 ① 6 kN @ 1 m · 3 m: R_A 4 · R_B 2 kN · M 4 kN·m @ 1 m (Pab/L)', () => {
    const r = beam(ss(3, [{ id: 1, kind: 'P', P: 6000, a: 1 }]));
    expect(r.RA).toBeCloseTo(4000, 9); expect(r.RB!).toBeCloseTo(2000, 9);
    expect(r.Mmax).toBeCloseTo(4000, 9); expect(r.xM).toBeCloseTo(1, 12);
    expect(r.V(0.5)).toBeCloseTo(4000, 9); expect(r.V(2)).toBeCloseTo(-2000, 9);
    expect(r.M(2)).toBeCloseTo(2000, 9); // R_B × 1… 오른쪽에서 2 × 1 (검사의 2 × 2 = 4 는 하중 자리)
    // q2: 8 kN 가운데 2 m → 4 kN·m
    expect(beam(ss(2, [{ id: 1, kind: 'P', P: 8000, a: 1 }])).Mmax).toBeCloseTo(4000, 9);
  });
  it('배관 받침 w 300 N/m: 3 m → 337.5 N·m, 6 m → 1,350 N·m (4배) · 꼭짓점이 정확히 가운데', () => {
    const a = beam(ss(3, [{ id: 1, kind: 'w', w: 300, a: 0, b: 3 }]));
    expect(a.Mmax).toBeCloseTo(337.5, 9); expect(a.xM).toBeCloseTo(1.5, 9);
    const b = beam(ss(6, [{ id: 1, kind: 'w', w: 300, a: 0, b: 6 }]));
    expect(n(b.Mmax, 0)).toBe('1,350');
  });
  it('풀이 ② 외팔 브래킷 2,000 N·0.5 m: M 1,000 N·m · 42.1 / 63.3 MPa · 처짐 0.351 / 1.055 mm · θ 0.00105 rad', () => {
    const cant = (I: number, Z: number) => beam({ support: 'cant', L: 0.5, loads: [{ id: 1, kind: 'P', P: 2000, a: 0.5 }], E: 200_000, I, Z });
    const up = cant(1_187_000, 1_187_000 / 50), dn = cant(395_000, 395_000 / 25);
    expect(up.MA!).toBeCloseTo(1000, 9); expect(Math.abs(up.Mmax)).toBeCloseTo(1000, 9); expect(up.xM).toBe(0);
    expect(n(up.sigma, 1)).toBe('42.1'); expect(n(dn.sigma, 1)).toBe('63.3');
    expect(n(up.dmax, 3)).toBe('0.351'); expect(n(dn.dmax, 3)).toBe('1.055');
    expect(n(up.xd, 3)).toBe('0.500');
    expect(Math.abs(up.thTip!).toFixed(5)).toBe('0.00105');
    expect(st(up)).toContain('δ = PL³ ÷ (3EI) = 2,000 × 500³ ÷ (3 × 200,000 × 1,187,000.0) = **0.351 mm**');
    // q3: 100 N·1 m·I 104,166.7 → 1.6 mm
    expect(n(beam({ support: 'cant', L: 1, loads: [{ id: 1, kind: 'P', P: 100, a: 1 }], E: 200_000, I: 104_166.7, Z: 4166.7 }).dmax, 1)).toBe('1.6');
  });
  it('풀이 ② 중첩: 0.5 N/mm × 2 m + 1,000 N 가운데 → 0.439 + 0.702 = 1.141 mm', () => {
    const s = { E: 200_000, I: 1_187_000, Z: 23_740 };
    const r = beam(ss(2, [{ id: 1, kind: 'w', w: 500, a: 0, b: 2 }, { id: 2, kind: 'P', P: 1000, a: 1 }], s));
    expect(n(r.dmax, 3)).toBe('1.141');
    expect(r.xd).toBeCloseTo(1, 6);
    expect(st(r)).toContain('0.439 + 0.702 = **1.141 mm**');
    expect(st(r)).toContain('L/1,000 = 2 mm → 안');
    // q5: 1 N/mm·1 m·I 104,166.7 → 0.625 mm
    expect(n(beam(ss(1, [{ id: 1, kind: 'w', w: 1000, a: 0, b: 1 }], { E: 200_000, I: 104_166.7, Z: 4166.7 })).dmax, 3)).toBe('0.625');
  });
  it('외팔보 전체 등분포 wL⁴/8EI · 부분 등분포·여러 하중도 평형이 맞는다', () => {
    const I = 1e6, E = 200_000;
    const r = beam({ support: 'cant', L: 2, loads: [{ id: 1, kind: 'w', w: 1000, a: 0, b: 2 }], E, I, Z: 1e4 });
    expect(r.dmax).toBeCloseTo((1 * 2000 ** 4) / (8 * E * I), 9);
    const q = beam(ss(4, [{ id: 1, kind: 'w', w: 2000, a: 1, b: 3 }, { id: 2, kind: 'P', P: 500, a: 3.5 }]));
    expect(q.RA + q.RB!).toBeCloseTo(4500, 9);
    expect(q.M(0)).toBeCloseTo(0, 9); expect(q.M(4)).toBeCloseTo(0, 6);
    expect(q.y(0)).toBeCloseTo(0, 12); expect(q.y(4)).toBeCloseTo(0, 9);
    // 대칭이 아니어도 M 꼭짓점 = V 가 0 인 자리
    expect(Math.abs(q.V(q.xM, 1)) < 1e-6 || q.breaks.some((b) => Math.abs(b - q.xM) < 1e-12)).toBe(true);
    const sm = samples(ss(4, [{ id: 1, kind: 'P', P: 500, a: 2 }]), beam(ss(4, [{ id: 1, kind: 'P', P: 500, a: 2 }])));
    expect(sm.V.some(([x, v]) => x === 2 && Math.abs(v - 250) < 1e-9)).toBe(true);
    expect(sm.V.some(([x, v]) => x === 2 && Math.abs(v + 250) < 1e-9)).toBe(true);
  });
});

describe('MD10 좌굴', () => {
  const I20 = (Math.PI * 20 ** 4) / 64, A20 = (Math.PI * 20 ** 2) / 4;
  const run = (L: number, K: number) => ok(buckling({ I: I20, A: A20, L, K, E: 200_000, sy: 275 }));
  it('풀이 ① Ø20·1 m: 15,503 N · λ 200 · 49.3 MPa · 고정–자유 3,876 N', () => {
    const r = run(1000, 1);
    expect(n(r.Pe, 0)).toBe('15,503'); expect(n(r.lam, 0)).toBe('200'); expect(n(r.se, 1)).toBe('49.3');
    expect(r.mode).toBe('euler');
    expect(n(run(1000, 2).Pe, 0)).toBe('3,876');
    expect(n(run(1000, 0.5).Pe / r.Pe, 6)).toBe('4.000000');
    expect(n(r.lamY, 1)).toBe('84.7'); expect(n(r.lamC, 1)).toBe('119.8');
  });
  it('풀이 ② 0.2 m: λ 40 · 오일러 1,233.7 MPa > 275 → 항복 86,394 N · 존슨 λ 100 → 179.2 MPa', () => {
    const r = run(200, 1);
    expect(n(r.lam, 0)).toBe('40'); expect(n(r.se, 1)).toBe('1,233.7');
    expect(n(r.Py, 0)).toBe('86,394'); expect(r.mode).toBe('johnson');
    expect(st(r)).toContain('항복(눌려 찌그러짐)**이 먼저');
    const j = run(500, 1); // λ 100
    expect(n(j.sj!, 1)).toBe('179.2');
  });
});

describe('MD11 압력 용기', () => {
  it('Ø50·2 mm·0.7 MPa: 8.75 / 4.375 · Ø600·6·0.8: 40 / 20 · 라메 a 20 b 30 100 MPa: 260 / 160', () => {
    const a = ok(vessel(0.7, 50, 2));
    expect(a.hoop).toBe(8.75); expect(a.axial).toBe(4.375);
    const b = ok(vessel(0.8, 600, 6));
    expect(n(b.hoop, 0)).toBe('40'); expect(n(b.axial, 0)).toBe('20'); expect(n(b.rt, 0)).toBe('50');
    const c = ok(vessel(100, 40, 10));
    expect(c.lameIn).toBeCloseTo(260, 9); expect(c.lameOut).toBeCloseTo(160, 9); expect(c.hoop).toBe(200); expect(c.thin).toBe(false);
    expect(ok(vessel(2, 100, 5)).hoop).toBe(20); // q2
  });
  it('풀이 ① 필요 두께 5.88 + 1 = 6.88 → 7 mm · q5 5 + 1 = 6 mm · PN SDR 11 → 16 bar', () => {
    const r = ok(wallThickness(1.0, 1000, 100, 0.85, 1));
    expect(n(r.ts, 2)).toBe('5.88'); expect(n(r.tr, 2)).toBe('6.88'); expect(r.tn).toBe(7);
    expect(st(r)).toContain('500 ÷ 7 ≈ 71');
    const q = ok(wallThickness(1.5, 800, 120, 1, 1));
    expect(q.ts).toBe(5); expect(q.tn).toBe(6);
    expect(ok(pipePN(8, 11)).PN).toBe(16);
  });
});

describe('MD12 모어 원', () => {
  it('60·0·40: 80 / −20 / 50 · 50·−30·30: C 10 R 50 · 60 / −40 · 2θ 36.87° · θ 18.43°', () => {
    const a = ok(mohr(60, 0, 40));
    expect(a.s1).toBeCloseTo(80, 12); expect(a.s2).toBeCloseTo(-20, 12); expect(a.R).toBeCloseTo(50, 12);
    const b = ok(mohr(50, -30, 30));
    expect(b.C).toBe(10); expect(b.R).toBeCloseTo(50, 12);
    expect(n(2 * b.thp, 2)).toBe('36.87'); expect(n(b.thp, 2)).toBe('18.43');
    const r = rotate(50, -30, 30, b.thp);
    expect(r.s).toBeCloseTo(60, 9); expect(r.tau).toBeCloseTo(0, 9);
    expect(st(b)).toContain('(50.0 + (−30.0)) ÷ 2 = 10.00 MPa');
  });
  it('q2 80·0·30 → 90 · q5 폰 미제스 95.4 · q6 100·20·30 → 110 · 압력 용기 40·20 → 진짜 τ 20 · vM 34.6', () => {
    expect(ok(mohr(80, 0, 30)).s1).toBeCloseTo(90, 12);
    expect(n(ok(mohr(80, 0, 30)).vm, 1)).toBe('95.4');
    expect(ok(mohr(100, 20, 30)).s1).toBeCloseTo(110, 12);
    const v = ok(mohr(40, 20, 0));
    expect(v.tauIn).toBe(10); expect(v.tauAbs).toBe(20); expect(n(v.vm, 1)).toBe('34.6');
  });
  it('풀이 ② Ø30·M 150·T 100: 56.59 · 18.86 · vM 65.3 · 트레스카 68.0 · T_e 180.28 · σ₁ 62.3', () => {
    const c = ok(shaftCombined(30, 150, 100));
    expect(n(c.sigma, 2)).toBe('56.59'); expect(n(c.tau, 2)).toBe('18.86');
    expect(n(c.Te, 2)).toBe('180.28'); expect(n(c.Me, 2)).toBe('165.14');
    const m = ok(mohr(c.sigma, 0, c.tau));
    expect(n(m.vm, 1)).toBe('65.3'); expect(n(m.tresca, 1)).toBe('68.0'); expect(n(m.s1, 1)).toBe('62.3');
    expect(n(275 / m.vm, 1)).toBe('4.2');
  });
});

describe('MD13 피로', () => {
  const base = { Su: 600, Sy: 0, seMode: 'auto' as const, kProd: 0.6, SeDirect: 0, sa: 60, sm: 100, Kf: 1 };
  it('풀이 ①: S_e′ 300 · S_e 180 · 굿맨 n 2.0 · 평균 무시 3.0', () => {
    const r = ok(fatigue(base));
    expect(r.Se1).toBe(300); expect(r.Se).toBeCloseTo(180, 9);
    expect(n(r.n, 1)).toBe('2.0'); expect(n(r.nInf!, 1)).toBe('3.0');
    expect(st(r)).toContain('= 0.333 + 0.167 = 0.500 = 1/n');
  });
  it('풀이 ②: Kf 1.8 (Kt 2.0·q 0.8) · ±40 → 72 MPa n 2.5 · ±110 → 198 MPa n 0.91', () => {
    expect(kfOf(2.0, 0.8)).toBeCloseTo(1.8, 12);
    const a = ok(fatigue({ ...base, sa: 40, sm: 0, Kf: 1.8 }));
    expect(n(a.saK, 0)).toBe('72'); expect(n(a.n, 1)).toBe('2.5'); expect(a.life).toBe(Infinity);
    const b = ok(fatigue({ ...base, sa: 110, sm: 0, Kf: 1.8 }));
    expect(n(b.saK, 0)).toBe('198'); expect(n(b.n, 2)).toBe('0.91'); expect(Number.isFinite(b.life)).toBe(true);
  });
  it('q4: σ_a 50·σ_m 120·S_e 200·S_u 600 → 2.22 · q5 Kf 1 + 0.8 × 1.5 = 2.2', () => {
    expect(n(ok(fatigue({ ...base, seMode: 'direct', SeDirect: 200, sa: 50, sm: 120 })).n, 2)).toBe('2.22');
    expect(n(kfOf(2.5, 0.8), 1)).toBe('2.2');
  });
  it('S–N 어림 직선: 10³ ↔ 0.9 S_u, 10⁶ ↔ S_e, 되돌리면 같은 횟수', () => {
    expect(snStress(1e3, 600, 180)).toBeCloseTo(540, 9);
    expect(snStress(1e6, 600, 180)).toBeCloseTo(180, 9);
    expect(snLife(snStress(3e4, 600, 180), 600, 180)).toBeCloseTo(3e4, 3);
    expect(snLife(150, 600, 180)).toBe(Infinity);
  });
});

describe('MD15 볼트', () => {
  it('ISO 898-1 Aₛ: M10 58.0 · M12 84.3 mm²', () => {
    expect(n(stressArea(10, 1.5), 1)).toBe('58.0');
    expect(n(stressArea(12, 1.75), 1)).toBe('84.3');
  });
  const b = { d: 10, As: 58.0, K: 0.2, F: 20000, T: 40, sy: 640 };
  it('M10·20 kN·K 0.2 → 40 N·m · 344.8 MPa (54 %) · 윤활 K 0.10 → 40 kN · 689.7 MPa > 640', () => {
    const a = ok(boltTorque({ ...b, mode: 'F2T' }));
    expect(n(a.T, 0)).toBe('40'); expect(n(a.sigma, 1)).toBe('344.8'); expect(Math.round(a.ratio * 100)).toBe(54);
    const l = ok(boltTorque({ ...b, mode: 'T2F', K: 0.1 }));
    expect(n(l.F, 0)).toBe('40,000'); expect(n(l.sigma, 1)).toBe('689.7'); expect(l.ratio).toBeGreaterThan(1);
  });
  it('q3 M12·30 kN → 72 N·m · q5 40 N·m·K 0.15 → 26.7 kN', () => {
    expect(n(ok(boltTorque({ ...b, mode: 'F2T', d: 12, As: 84.3, F: 30000 })).T, 0)).toBe('72');
    expect(n(ok(boltTorque({ ...b, mode: 'T2F', K: 0.15 })).F / 1000, 1)).toBe('26.7');
  });
  it('풀이 ② C 0.25 · 20 kN · 8 kN → 22 / 14 / 26.7 · q6 25·0.2·10 → 27 / 17', () => {
    const j = ok(jointLoad(20, 8, 232 / (232 + 696)));
    expect(j.Fb).toBeCloseTo(22, 12); expect(j.Fm).toBeCloseTo(14, 12); expect(n(j.Psep, 1)).toBe('26.7');
    const q = ok(jointLoad(25, 10, 0.2));
    expect(q.Fb).toBeCloseTo(27, 12); expect(q.Fm).toBeCloseTo(17, 12);
  });
});

describe('MD18 베어링', () => {
  const base = { C: 14000, Fr: 1400, Fa: 0, X: 1, Y: 0, rpm: 1800, p: 3 as const };
  it('풀이 ①: C/P 10 → 10⁹ 회전 · 9,259 h · P 2배 → 1,157 h · q4 20/4 kN·1,500 rpm → 1,389 h', () => {
    const r = ok(bearingLife(base));
    expect(r.L10).toBeCloseTo(1000, 9); expect(n(r.L10h, 0)).toBe('9,259');
    expect(n(ok(bearingLife({ ...base, Fr: 2800 })).L10h, 0)).toBe('1,157');
    expect(n(ok(bearingLife({ ...base, C: 20000, Fr: 4000, rpm: 1500 })).L10h, 0)).toBe('1,389');
    expect(n(ok(bearingLife({ ...base, p: 3.333 })).L10, 0)).toBe('2,154'); // 롤러 10^(10/3)
  });
  it('동등가 하중 0.56 × 3,000 + 1.5 × 1,000 = 3,180 N', () => {
    expect(ok(bearingLife({ ...base, Fr: 3000, Fa: 1000, X: 0.56, Y: 1.5 })).P).toBeCloseTo(3180, 9);
  });
  it('호칭 번호: 6205ZZ C3 → 깊은 홈 볼·25 mm·실드·C3 · 6308 → 40 · 00–03 · 608 → 8 · 62/22 → 22 · NU205 → 25', () => {
    const d = decodeBearing('6205ZZ C3');
    expect(d.ok).toBe(true); expect(d.type).toBe('깊은 홈 볼 베어링'); expect(d.series).toBe('2'); expect(d.bore).toBe(25);
    expect(d.suffix.map((s) => s.code)).toEqual(['ZZ', 'C3']);
    expect(d.boreWhy).toContain('05 × 5 = 25 mm');
    expect(decodeBearing('6308').bore).toBe(40);
    expect([0, 1, 2, 3].map((c) => decodeBearing(`620${c}`).bore)).toEqual([10, 12, 15, 17]);
    expect(decodeBearing('608ZZ').bore).toBe(8);
    expect(decodeBearing('62/22').bore).toBe(22);
    const nu = decodeBearing('NU205E');
    expect(nu.bore).toBe(25); expect(nu.type).toContain('원통 롤러');
    expect(decodeBearing('30205').type).toBe('테이퍼 롤러 베어링');
    expect(decodeBearing('6205-2RS').suffix[0].mean).toContain('고무 실');
    expect(decodeBearing('abc').ok).toBe(false);
  });
});

describe('MD19 기어', () => {
  const base = { m: 2, z1: 20, z2: 60, N1: 1750, T1: 0, eta: 0.98, b: 0, Y: 0, alpha: 20 };
  it('풀이 ①: d 40 / 120 · a 80 · 바깥 44 · 피치 6.283 · i 3 · 583.3 rpm · 토크 2.94배', () => {
    const r = ok(gear(base));
    expect(r.d1).toBe(40); expect(r.d2).toBe(120); expect(r.a).toBe(80); expect(r.da1).toBe(44);
    expect(n(r.p, 3)).toBe('6.283'); expect(r.i).toBe(3); expect(n(r.N2, 1)).toBe('583.3');
    expect(n(ok(gear({ ...base, T1: 10 })).T2! / 10, 2)).toBe('2.94');
  });
  it('풀이 ②: T 20 N·m·1,800 rpm → F_t 1,000 N · v 3.770 m/s · 3,770 W · GMF 600 Hz · 루이스 78.1 MPa', () => {
    const r = ok(gear({ ...base, N1: 1800, T1: 20, b: 20, Y: 0.32 }));
    expect(n(r.Ft!, 0)).toBe('1,000'); expect(n(r.v, 3)).toBe('3.770'); expect(n(r.P!, 0)).toBe('3,770');
    expect(r.gmf).toBe(600); expect(n(r.sigma!, 1)).toBe('78.1');
  });
  it('q1 15/45·1,800 → 600 rpm · q5 a 100 · q6 24 이·1,500 rpm → 600 Hz · 언더컷 17.1', () => {
    expect(ok(gear({ ...base, z1: 15, z2: 45, N1: 1800 })).N2).toBeCloseTo(600, 9);
    expect(ok(gear({ ...base, z1: 25, z2: 75 })).a).toBe(100);
    expect(ok(gear({ ...base, z1: 24, N1: 1500 })).gmf).toBe(600);
    const u = ok(gear(base));
    expect(n(u.zmin, 1)).toBe('17.1');
    expect(st(ok(gear({ ...base, z1: 14 })))).toContain('부족');
  });
});

describe('MD21 O링', () => {
  it('3.53/2.75/4.80 → 22.1 % · 9.787 / 13.20 → 74.1 % · 늘림 44.0 → 45.5 = 3.41 %', () => {
    const r = ok(oring({ d2: 3.53, h: 2.75, b: 4.8, id: 44, seat: 45.5 }));
    expect(n(r.squeeze, 1)).toBe('22.1'); expect(n(r.area, 3)).toBe('9.787'); expect(n(r.gland, 2)).toBe('13.20');
    expect(n(r.fill, 1)).toBe('74.1'); expect(n(r.stretch!, 2)).toBe('3.41');
    expect(r.sqOk && r.fillOk && r.stOk).toBe(true);
  });
  it('q2 2.62/2.0 → 23.7 % · q5 5.33/4.3/7.1 → 73.1 % · 너무 깊은 홈은 막는다', () => {
    expect(n(ok(oring({ d2: 2.62, h: 2, b: 3.6, id: 0, seat: 0 })).squeeze, 1)).toBe('23.7');
    expect(n(ok(oring({ d2: 5.33, h: 4.3, b: 7.1, id: 0, seat: 0 })).fill, 1)).toBe('73.1');
    expect(oring({ d2: 3.53, h: 3.6, b: 4.8, id: 0, seat: 0 }).ok).toBe(false);
  });
});

describe('MD25 진동', () => {
  const base = { mode: 'fn' as const, m: 0, k: 0, delta: 0, fn: 0, zeta: 0.05, fUnit: 'rpm' as const, f: 1750, U: 0 };
  it('정적 처짐: 3 mm → 9.10 Hz · 4 mm → 7.88 Hz · 15.76', () => {
    expect(n(fnFromDelta(3), 2)).toBe('9.10'); expect(n(fnFromDelta(4), 2)).toBe('7.88');
    expect(n(fnFromDelta(1), 2)).toBe('15.76');
  });
  it('증폭률: 공진 10·25배 · r 0.5 → 1.33 · r 3 → 0.125 · 전달률 √2 → 1 · r 3 ζ 0 / 0.2 → 0.125 / 0.193', () => {
    expect(magnif(1, 0.05)).toBeCloseTo(10, 9); expect(magnif(1, 0.02)).toBeCloseTo(25, 9);
    expect(n(magnif(0.5, 0.05), 2)).toBe('1.33'); expect(n(magnif(3, 0.05), 3)).toBe('0.125');
    for (const z of [0, 0.05, 0.2, 0.5]) expect(transm(Math.SQRT2, z)).toBeCloseTo(1, 9);
    expect(n(transm(3, 0), 3)).toBe('0.125'); expect(n(transm(3, 0.2), 3)).toBe('0.193');
  });
  it('풀이 ① 불평형 0.003 kg·m·1,750 rpm: 100.8 N · 공진 25.2 → 252 µm · 단단한 받침 r 0.5: 6.30 × 1.33 = 8.38 µm', () => {
    const res = ok(vib({ ...base, fn: 1750 / 60, k: 4000, U: 0.003 }));
    expect(n(res.F!, 1)).toBe('100.8'); expect(n(res.x0!, 1)).toBe('25.2'); expect(n(res.X!, 0)).toBe('252');
    const stiff = ok(vib({ ...base, fn: (1750 / 60) * 2, k: 16000, U: 0.003 }));
    expect(n(stiff.x0!, 2)).toBe('6.30'); expect(n(stiff.M, 2)).toBe('1.33'); expect(n(stiff.X!, 2)).toBe('8.38');
  });
  it('풀이 ② 4 mm 처짐·1,750 rpm: fₙ 7.88 · r 3.70 · TR 0.084 (ζ 0 → 0.079) · 고르기: r 3.32 · 8.79 Hz · 3.21 mm · 981 N · 306 N/mm', () => {
    const r = ok(vib({ ...base, mode: 'delta', delta: 4 }));
    expect(n(r.fn, 2)).toBe('7.88'); expect(n(r.r, 2)).toBe('3.70'); expect(n(r.TR, 3)).toBe('0.084');
    expect(n(ok(vib({ ...base, mode: 'delta', delta: 4, zeta: 0 })).TR, 3)).toBe('0.079');
    const p = ok(isolatorPick(1750 / 60, 90, 400, 4));
    expect(n(p.r, 2)).toBe('3.32'); expect(n(p.fnMax, 2)).toBe('8.79'); expect(n(p.dMin, 2)).toBe('3.21');
    expect(n(p.perMount, 0)).toBe('981'); expect(n(p.kMax, 0)).toBe('306');
  });
  it('m·k 로: 질량 100 kg·k 1,000 N/mm → fₙ = √(10⁶/100)/2π = 15.92 Hz · q3 r 1.2 · q4 3,000 rpm·0.002 kg·m → 197 N', () => {
    const r = ok(vib({ ...base, mode: 'mk', m: 100, k: 1000, f: 30, fUnit: 'Hz' }));
    expect(n(r.fn, 2)).toBe('15.92');
    expect(n(ok(vib({ ...base, fn: 25, f: 30, fUnit: 'Hz' })).r, 1)).toBe('1.2');
    expect(n(ok(vib({ ...base, fn: 25, f: 3000, U: 0.002 })).F!, 0)).toBe('197');
  });
});

describe('재료 표', () => {
  it('레슨 값 그대로', () => {
    expect(mat('steel').E).toBe(200_000); expect(mat('sus').E).toBe(193_000); expect(mat('pvc').alpha).toBe(70e-6);
  });
});

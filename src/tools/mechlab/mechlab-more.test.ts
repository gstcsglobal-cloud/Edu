// 기계 계산기 묶음 — 인장(MD05)·정렬(MD16·MN08)·플랜지 체결 순서(MD15) 탭이 레슨 숫자를 그대로 내는지.
import { describe, it, expect } from 'vitest';
import { n } from './fmt';
import { TMATS, curve, offsetYield, pointAt, slopeE, tensileTest, tmat, trueStress, unload } from './tensile';
import { reverseDial, rimFace, softFoot, thermalGrowth, sg } from './align';
import { badPasses, lessonPasses, maxTilt, passTorque, simulate, starOrder } from './flange';

const ok = <T extends { ok: boolean }>(r: T) => { if (!r.ok) throw new Error(JSON.stringify(r)); return r as Extract<T, { ok: true }>; };
const st = (r: { steps: string[] }) => r.steps.join('\n');

describe('MD05 시험 결과 정리 (풀이 ①)', () => {
  const r = ok(tensileTest({ d0: 10, L0: 50, Fy: 21.6, Fmax: 34.6, Lf: 61.5, df: 6.0, S: 2 }));
  it('78.54 mm² · 275.0 · 440.5 MPa · 23.0 % · 64.0 % · 137.5 MPa · ln(1/0.36) 1.02', () => {
    expect(n(r.A0, 2)).toBe('78.54');
    expect(n(r.sy, 1)).toBe('275.0');
    expect(n(r.su, 1)).toBe('440.5');
    expect(n(r.elong, 1)).toBe('23.0');
    expect(n(r.ra, 1)).toBe('64.0');
    expect(n(r.sa, 1)).toBe('137.5');
    expect(n(r.epsTrueBreak, 2)).toBe('1.02');
  });
  it('풀이 줄이 레슨 글자 그대로', () => {
    const t = st(r);
    expect(t).toContain('A₀ = π × 10² ÷ 4 = 78.54 mm²');
    expect(t).toContain('0.2 % 내력 = 21,600 N ÷ 78.54 mm² = 275.0 MPa');
    expect(t).toContain('인장 강도 = 34,600 N ÷ 78.54 mm² = 440.5 MPa');
    expect(t).toContain('연신율 = (61.5 − 50) ÷ 50 × 100 = 23.0 %');
    expect(t).toContain('단면 수축률 = (1 − (6.0 ÷ 10)²) × 100 = (1 − 0.36) × 100 = 64.0 %');
    expect(t).toContain('허용 응력 = 275.0 ÷ 2 = 137.5 MPa');
    expect(t).toContain('ln(1 ÷ 0.36) = 1.02');
  });
  it('문항: q4 62 mm → 24 % · q5 7 mm → 51 % · q2 240 ÷ 3 = 80 MPa · 허용 응력 카드 10.8 kN', () => {
    expect(n(ok(tensileTest({ d0: 10, L0: 50, Fy: 21.6, Fmax: 34.6, Lf: 62, df: 6, S: 2 })).elong, 0)).toBe('24');
    expect(n(ok(tensileTest({ d0: 10, L0: 50, Fy: 21.6, Fmax: 34.6, Lf: 61.5, df: 7, S: 2 })).ra, 0)).toBe('51');
    const A0 = (Math.PI * 100) / 4;
    const q2 = ok(tensileTest({ d0: 10, L0: 50, Fy: (240 * A0) / 1000, Fmax: 30, Lf: 60, df: 6, S: 3 }));
    expect(n(q2.sa, 0)).toBe('80');
    expect(Math.round((137.5 * r.A0) / 100) * 100).toBe(10800);
  });
  it('말이 안 되는 값은 막는다', () => {
    expect(tensileTest({ d0: 10, L0: 50, Fy: 30, Fmax: 20, Lf: 60, df: 6, S: 2 }).ok).toBe(false);
    expect(tensileTest({ d0: 10, L0: 50, Fy: 20, Fmax: 30, Lf: 40, df: 6, S: 2 }).ok).toBe(false);
    expect(tensileTest({ d0: 10, L0: 50, Fy: 20, Fmax: 30, Lf: 60, df: 12, S: 2 }).ok).toBe(false);
  });
});

describe('MD05 힘을 빼면 (풀이 ② · q6) · 진응력 (전문 · q7)', () => {
  it('700 MPa · 0.60 % · E 200 GPa · 50 mm → 0.0035 · 0.0025 · 0.125 mm', () => {
    const r = ok(unload({ sigma: 700, eps: 0.006, E: 200_000, L: 50, sy: 640 }));
    expect(r.back).toBeCloseTo(0.0035, 12);
    expect(r.perm).toBeCloseTo(0.0025, 12);
    expect(r.dL.toFixed(3)).toBe('0.125');
    expect(r.yielded).toBe(true);
    const t = st(r);
    expect(t).toContain('700 ÷ 200,000 = 0.0035 (0.35 %)');
    expect(t).toContain('0.0060 − 0.0035 = 0.0025 (0.25 %)');
    expect(t).toContain('0.0025 × 50 mm = 0.125 mm');
  });
  it('q6: 300 MPa · 0.60 % → 0.45 % 남음', () => {
    const r = ok(unload({ sigma: 300, eps: 0.006, E: 200_000, L: 50 }));
    expect(n(r.perm * 100, 2)).toBe('0.45');
    expect(n(r.back * 100, 2)).toBe('0.15');
  });
  it('탄성 몫보다 작은 변형률은 막는다', () => {
    expect(unload({ sigma: 700, eps: 0.003, E: 200_000, L: 50 }).ok).toBe(false);
  });
  it('진응력 440 × 1.20 = 528 · ln 1.20 = 0.182 · q7 400 × 1.25 = 500', () => {
    const a = ok(trueStress(440, 0.2));
    expect(n(a.st, 0)).toBe('528');
    expect(a.et.toFixed(3)).toBe('0.182');
    expect(st(a)).toContain('σ_t = σ × (1 + ε) = 440 × 1.20 = **528 MPa**');
    expect(n(ok(trueStress(400, 0.25)).st, 0)).toBe('500');
  });
});

describe('MD05 곡선 모델', () => {
  it('세 재료 모두 0.2 % 오프셋 작도가 넣은 항복값을 다시 낸다', () => {
    for (const m of TMATS) {
      const y = offsetYield(curve(m));
      expect(y.sigma).toBeCloseTo(m.sy, 1);
    }
  });
  it('연강: 레슨 값 275 · 440.5 MPa · 23 % · E 200 GPa(기울기)', () => {
    const c = curve(tmat('steel'));
    expect(c.sigma(c.epsU)).toBeCloseTo(440.5, 9);
    // 파단점에서 기울기 E 로 내려오면 영구 늘음 = 연신율 23 %
    const f = pointAt(c, c.epsF);
    expect(f.perm).toBeCloseTo(0.23, 9);
    expect(f.region).toBe('break');
    expect(n(slopeE(c).E / 1000, 0)).toBe('200');
    expect(st(slopeE(c))).toContain('= **200 GPa**');
    // 구간 이름
    expect(pointAt(c, 0.001).region).toBe('elastic');
    expect(pointAt(c, 0.01).region).toBe('yield');
    expect(pointAt(c, 0.1).region).toBe('harden');
    expect(pointAt(c, 0.2).region).toBe('neck');
    expect(pointAt(c, 0.01).sigma).toBe(275);
  });
  it('인장 강도가 곡선의 꼭대기(넥킹 앞뒤로 더 낮다) · 스테인리스 E 193 · 알루미늄 E 70', () => {
    for (const m of TMATS) {
      const c = curve(m);
      let max = 0;
      for (let e = 0; e <= c.epsF; e += c.epsF / 2000) max = Math.max(max, c.sigma(e));
      expect(max).toBeLessThanOrEqual(m.su + 1e-6);
      expect(max).toBeGreaterThan(m.su - 0.5);
      expect(slopeE(c).E).toBeCloseTo(m.E, 6);
      expect(pointAt(c, c.epsF).perm).toBeCloseTo(m.elong, 9);
    }
    expect(tmat('sus').E).toBe(193_000);
    expect(tmat('al').E).toBe(70_000);
  });
});

describe('MD16 정렬 — 림–페이스 (풀이 ② · q5 · q6)', () => {
  const r = ok(rimFace({ plane: 'v', tir: 0.4, rimSign: -1, gap: 0.1, dia: 200, faceSign: 1, front: 200, back: 500 }));
  it('평행 −0.20 · 기울기 0.0005 · 앞발 −0.10 → 심 0.10 더하기 · 뒷발 +0.05 → 0.05 빼기', () => {
    expect(r.offset).toBeCloseTo(-0.2, 12);
    expect(r.angle).toBeCloseTo(0.05, 12);
    expect(sg(r.yFront)).toBe('−0.10');
    expect(sg(r.yBack)).toBe('+0.05');
    const t = st(r);
    expect(t).toContain('0.40 ÷ 2 = 0.20 mm → 모터 축 높이 −0.20 mm');
    expect(t).toContain('0.10 ÷ 200 = 0.0005 (= 0.05 mm/100 mm), 뒤로 갈수록 +');
    expect(t).toContain('−0.20 + 0.0005 × 200 = −0.10 mm → 0.10 mm 낮다');
    expect(t).toContain('−0.20 + 0.0005 × 500 = +0.05 mm → 0.05 mm 높다');
    expect(t).toContain('앞발 심 0.10 mm 더하기, 뒷발 심 0.05 mm 빼기');
  });
  it('q5: TIR 0.30 → 0.15 mm', () => {
    expect(ok(rimFace({ plane: 'v', tir: 0.3, rimSign: 1, gap: 0, dia: 200, faceSign: 1, front: 200, back: 500 })).offset).toBeCloseTo(0.15, 12);
  });
  it('q6: −0.10 · 0.04 mm/100 mm · 150/450 → 뒷발 +0.08 → 심 0.08 빼기 · 앞발 −0.04', () => {
    const q = ok(rimFace({ plane: 'v', tir: 0.2, rimSign: -1, gap: 0.08, dia: 200, faceSign: 1, front: 150, back: 450 }));
    expect(st(q)).toContain('−0.10 + 0.0004 × 450 = +0.08 mm');
    expect(q.fixBack).toBe('뒷발 심 0.08 mm 빼기');
    expect(sg(q.yFront)).toBe('−0.04');
  });
  it('수평은 옆으로 민다(부호 반대)', () => {
    const h = ok(rimFace({ plane: 'h', tir: 0.4, rimSign: -1, gap: 0.1, dia: 200, faceSign: 1, front: 200, back: 500 }));
    expect(h.fixFront).toBe('앞발을 오른쪽으로 0.10 mm 밀기');
    expect(h.fixBack).toBe('뒷발을 왼쪽으로 0.05 mm 밀기');
  });
  it('역 다이얼로 같은 축을 재면 같은 발 값(면 A = 커플링, 면 B 100 mm)', () => {
    // 모터 축 y = −0.20 + 0.0005x → 면 A −0.20(TIR 0.40 낮다), 면 B −0.15(TIR 0.30 낮다)
    const v = ok(reverseDial({ plane: 'v', tirA: 0.4, signA: -1, tirB: 0.3, signB: -1, D: 100, c: 0, front: 200, back: 500 }));
    expect(v.yFront).toBeCloseTo(r.yFront, 12);
    expect(v.yBack).toBeCloseTo(r.yBack, 12);
    expect(v.angle).toBeCloseTo(0.05, 12);
    expect(v.fixFront).toBe(r.fixFront);
    expect(v.fixBack).toBe(r.fixBack);
  });
  it('잘못된 거리는 막는다', () => {
    expect(rimFace({ plane: 'v', tir: 0.4, rimSign: -1, gap: 0.1, dia: 200, faceSign: 1, front: 500, back: 200 }).ok).toBe(false);
    expect(reverseDial({ plane: 'v', tirA: 0.4, signA: -1, tirB: 0.3, signB: -1, D: 300, c: 0, front: 200, back: 500 }).ok).toBe(false);
  });
});

describe('MN08 소프트 풋 · MD16 열 성장 (전문 · q7)', () => {
  it('0.05 mm 기준: 0.08 인 발만 고치기, 가장 뜬 발부터', () => {
    const s = ok(softFoot([0.02, 0.08, 0.03, 0.05]));
    expect(s.bad).toEqual([1]);
    expect(s.worst).toBe(1);
    expect(st(s)).toContain('앞 오른발: 0.08 mm > 0.05 → **고치기**');
    expect(st(s)).toContain('뒤 오른발: 0.05 mm ≤ 0.05 → 통과');
    expect(ok(softFoot([0, 0.01, 0.02, 0.03])).bad).toEqual([]);
  });
  it('250 mm · 40 K / 20 K → 0.12 · 0.06 · 차이 0.06 → 모터 0.06 높게 · q7 300 mm · 50 K → 0.18', () => {
    const g = ok(thermalGrowth(12e-6, 250, 40, 20));
    expect(st(g)).toContain('12 × 10⁻⁶ × 250 × 40 = **0.12 mm**');
    expect(st(g)).toContain('12 × 10⁻⁶ × 250 × 20 = **0.06 mm**');
    expect(st(g)).toContain('차이 0.06 mm → 차가울 때 **모터를 0.06 mm 높게**');
    expect(n(ok(thermalGrowth(12e-6, 300, 50, 0)).gp, 2)).toBe('0.18');
  });
});

describe('MD15 플랜지 체결 순서', () => {
  it('별 순서: 4 → 1-3-2-4 · 8 → 1-5-3-7-2-6-4-8 · 12 · 16', () => {
    expect(starOrder(4)).toEqual([1, 3, 2, 4]);
    expect(starOrder(8)).toEqual([1, 5, 3, 7, 2, 6, 4, 8]);
    expect(starOrder(12)).toEqual([1, 7, 4, 10, 2, 8, 5, 11, 3, 9, 6, 12]);
    expect(starOrder(16)).toEqual([1, 9, 5, 13, 3, 11, 7, 15, 2, 10, 6, 14, 4, 12, 8, 16]);
  });
  it('레슨 원칙: 모든 볼트 한 번씩 · 1번 다음은 맞은편 · 그다음 90° 옆', () => {
    for (const N of [4, 8, 12, 16] as const) {
      const s = starOrder(N);
      expect([...s].sort((a, b) => a - b)).toEqual(Array.from({ length: N }, (_, i) => i + 1));
      expect(s[1] - s[0]).toBe(N / 2);
      expect(s[2] - s[0]).toBe(N / 4);
      expect(s[3] - s[2]).toBe(N / 2);
    }
  });
  it('단계 30 → 60 → 100 % 뒤 둘레 확인, 끝나면 모든 볼트 100 %', () => {
    const p = lessonPasses(8);
    expect(p.map((x) => x.pct).slice(1)).toEqual([30, 60, 100, 100]);
    expect(p[4].order).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const s = simulate(8, p);
    expect(s.length).toBe(5 * 8);
    expect(s[s.length - 1].levels.every((v) => v === 100)).toBe(true);
    expect(passTorque(200, 30)).toBe(60);
  });
  it('별 + 단계는 «1번부터 차례로 100 %»보다 한쪽 쏠림이 훨씬 작다(8개: 5 % vs 33 %)', () => {
    const good = maxTilt(simulate(8, lessonPasses(8)));
    const badT = maxTilt(simulate(8, badPasses(8)));
    expect(good).toBeCloseTo(40 / 800, 9); // 60 → 100 % 단계에서 볼트 하나 몫
    expect(badT).toBeCloseTo((1 / Math.sin(Math.PI / 8)) * (100 / 800), 9); // 반 바퀴 조였을 때
    expect(badT / good).toBeGreaterThan(6);
  });
});

// 계측 실험실 — 레슨(IN01·IN02·IN04·IN05·IN06·IN07·IN09·IN11·IN18·IN19·IN20, MN09)의 풀이 숫자를 도구가 그대로 다시 내는지 대조한다.
// 대조하는 글자가 레슨에 정말 있는지도 함께 본다(레슨 숫자가 바뀌면 여기서 붉게 뜬다).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { band, calibrate, crossover, driftInterval } from './measure';
import { headPa, impulseTrend, stdev, wetLeg } from './pressure';
import { emfK, ptR, ptRcvd, ptT, rtdWiring, tempK, thermocouple, type TcInput } from './temp';
import { dpForFlow, flowErrPct, flowForDp, flowPctFromMa, maFromFlowPct, orificeFlow, rotameter } from './flow';
import { densityFromTaps, soundSpeed, tank, type TankInput } from './level';
import { nernst, phCal } from './ph';
import { eqpStepRatio, gpmFromCv, inherent, installed, kvNeeded, KV_PER_CV, L_PER_GAL, openingFor } from './valve';
import { ARCHS, CHALLENGES, evaluate, failProb, responseTime, spuriousProb, type ChState } from './vote';
import { alias, avgHide, filterTrip, maLag, PUZZLES } from './trend';

const lesson = (id: string) => {
  const dir = id.startsWith('MN') ? 'maint' : 'inst';
  return readFileSync(new URL(`../../content/subjects/${dir}/lessons/${id}.json`, import.meta.url), 'utf8');
};
/** 레슨 본문에 그 글자가 있는지(도구가 맞추는 숫자의 출처) */
const has = (id: string, ...ss: string[]) => { const t = lesson(id); for (const s of ss) expect(t, `${id} 에 «${s}»`).toContain(s); };
const must = <T extends { ok: boolean }>(r: T) => { if (!r.ok) throw new Error((r as unknown as { errors: string[] }).errors.join(' ')); return r as Extract<T, { ok: true }>; };

describe('IN01 · %F.S. vs %R.D. 오차 띠', () => {
  it('100 SLM ±1 % FS → 100·50·10 SLM 에서 ±1 SLM = 1·2·10 %', () => {
    has('IN01', '±10 %', '50 SLM 일 때 ±1 SLM = 읽음값의 **±2 %**');
    for (const [q, p] of [[100, 1], [50, 2], [10, 10]]) {
      const r = must(band(q, 100, { rd: 0, fs: 1 }));
      expect(r.abs).toBeCloseTo(1, 12);
      expect(r.pctRd).toBeCloseTo(p, 12);
    }
  });
  it('현장: 50 SLM MFC 로 5 SLM → ±0.5 SLM(±10 %), 10 SLM MFC 면 ±0.1 SLM(±2 %)', () => {
    has('IN01', '**±0.5 SLM**', '±0.1 SLM = 읽음값의 **±2 %**');
    const a = must(band(5, 50, { rd: 0, fs: 1 }));
    expect(a.abs).toBeCloseTo(0.5, 12); expect(a.pctRd).toBeCloseTo(10, 12);
    const b = must(band(5, 10, { rd: 0, fs: 1 }));
    expect(b.abs).toBeCloseTo(0.1, 12); expect(b.pctRd).toBeCloseTo(2, 12);
  });
  it('혼합 사양 ±(0.5 % RD + 0.1 % FS), 100 SLM: 0.6·0.2·0.15 SLM, 교차 20 SLM', () => {
    has('IN01', '±0.6 SLM', '±0.15 SLM (1.5 %)', '**Q = 20 SLM**');
    const s = { rd: 0.5, fs: 0.1 };
    expect(must(band(100, 100, s)).abs).toBeCloseTo(0.6, 12);
    expect(must(band(20, 100, s)).pctRd).toBeCloseTo(1.0, 12);
    const r10 = must(band(10, 100, s));
    expect(r10.abs).toBeCloseTo(0.15, 12); expect(r10.pctRd).toBeCloseTo(1.5, 12);
    expect(crossover(100, s)).toBeCloseTo(20, 12);
  });
  it('풀이 ①: 200 SLM 에 40 SLM — (A) ±2(5 %) (B) ±0.4(1 %) (C) ±0.6(1.5 %)', () => {
    has('IN01', '(A) ±2 SLM(±5 %) · (B) ±0.4 SLM(±1 %) · (C) ±0.6 SLM(±1.5 %)');
    const A = must(band(40, 200, { rd: 0, fs: 1 })), B = must(band(40, 200, { rd: 1, fs: 0 })), C = must(band(40, 200, { rd: 0.5, fs: 0.2 }));
    expect([A.abs, A.pctRd]).toEqual([2, 5]);
    expect(B.abs).toBeCloseTo(0.4, 12); expect(B.pctRd).toBeCloseTo(1, 12);
    expect(C.abs).toBeCloseTo(0.6, 12); expect(C.pctRd).toBeCloseTo(1.5, 12);
  });
  it('0 유량·음수는 오류', () => {
    expect(band(0, 100, { rd: 0, fs: 1 }).ok).toBe(false);
    expect(band(10, 100, { rd: -1, fs: 1 }).ok).toBe(false);
  });
});

describe('IN02 · 교정 기록 판정', () => {
  const found = [[0, 0.3], [50, 50.9], [100, 101.5], [150, 152.1], [200, 202.7]];
  it('풀이 ①: 0~200 kPa, ±0.5 % → 0·50 합격, 100·150·200 불합격, 기울기 1.012, 영점 +0.3', () => {
    has('IN02', '0.15 · 0.45 · 0.75 · 1.05 · 1.35 %', '1.012', '0 · 50 kPa 합격, 100 · 150 · 200 kPa 불합격');
    const r = must(calibrate(0, 200, 0.5, found.map(([ref, f]) => ({ ref, found: f }))));
    expect(r.tolAbs).toBeCloseTo(1.0, 12);
    expect(r.rows.map((x) => Number(x.errPct.toFixed(2)))).toEqual([0.15, 0.45, 0.75, 1.05, 1.35]);
    expect(r.rows.map((x) => x.pass)).toEqual([true, true, false, false, false]);
    expect(r.slope).toBeCloseTo(1.012, 12);
    expect(r.zero).toBeCloseTo(0.3, 12);
    expect(r.shape).toBe('both');
    expect(r.foundPass).toBe(false);
  });
  it('as-left 를 넣으면 따로 판정', () => {
    const r = must(calibrate(0, 200, 0.5, found.map(([ref, f]) => ({ ref, found: f, left: ref + 0.2 }))));
    expect(r.leftPass).toBe(true);
    expect(r.rows[4].leftPct).toBeCloseTo(0.1, 12);
  });
  it('스팬 예: 0~100 kPa 에 50.0 → 50.6 = +0.6 %, −50~+50 Pa 는 스팬 100 Pa', () => {
    has('IN02', '**+0.6 %**', '스팬은 **100 Pa**');
    expect(must(calibrate(0, 100, 1, [{ ref: 0, found: 0 }, { ref: 50, found: 50.6 }])).rows[1].errPct).toBeCloseTo(0.6, 12);
    expect(must(calibrate(-50, 50, 1, [{ ref: -50, found: -50 }, { ref: 0, found: 1 }])).span).toBe(100);
  });
  it('모양 짐작: 같은 양 → 영점, 비례 → 스팬', () => {
    expect(must(calibrate(0, 100, 0.5, [0, 25, 50, 75, 100].map((x) => ({ ref: x, found: x + 0.3 })))).shape).toBe('zero');
    expect(must(calibrate(0, 100, 0.5, [0, 25, 50, 75, 100].map((x) => ({ ref: x, found: x * 1.006 })))).shape).toBe('span');
    expect(must(calibrate(0, 100, 0.5, [0, 25, 50, 75, 100].map((x) => ({ ref: x, found: x + (x === 50 ? 0.5 : 0) })))).shape).toBe('nonlinear');
  });
  it('풀이 ②: as-found 0.15·0.14·0.16 % → 0.15 %/년, 약 3.3 년 · 0.6 %/년이면 약 10 개월', () => {
    has('IN02', '(1) 0.15 %/년 (2) 약 3.3 년 (3) 약 10 개월');
    const a = must(driftInterval([0.15, 0.14, 0.16], 0.5));
    expect(a.rate).toBeCloseTo(0.15, 12); expect(a.years).toBeCloseTo(3.33, 2);
    expect(must(driftInterval([0.6], 0.5)).months).toBeCloseTo(10, 0);
  });
});

describe('IN04 · 액주계·임펄스 배관', () => {
  it('물 15 mm ≈ 147.1 Pa, 25 mm ≈ 245.2 Pa', () => {
    has('IN04', '**147.1 Pa**', '245.2 Pa');
    expect(headPa(15)).toBeCloseTo(147.1, 1);
    expect(headPa(25)).toBeCloseTo(245.2, 1);
    expect(headPa(25, 998)).toBeCloseTo(244.7, 1);
  });
  it('풀이 ②: L 측 응축수 30 mm → 294.2 Pa(58.8 % 스팬) 낮게, 400 Pa 가 105.8 Pa 로', () => {
    has('IN04', '294.2 Pa', '58.8 %', '105.8 Pa');
    const r = must(wetLeg(400, 500, 30, 'L'));
    expect(r.legPa).toBeCloseTo(294.2, 1);
    expect(r.errPct).toBeCloseTo(-58.8, 1);
    expect(r.indicated).toBeCloseTo(105.8, 1);
    expect(must(wetLeg(400, 500, 30, 'H')).indicated).toBeCloseTo(694.2, 1);
  });
  it('막힘 트렌드: 완전히 막히면 막힌 뒤 값이 멈추고 잔떨림이 0, 일부 막힘은 잔떨림이 준다', () => {
    const none = impulseTrend('none'), full = impulseTrend('full'), part = impulseTrend('partial');
    expect(none.shown).toEqual(none.process);
    const b = full.blockAt;
    expect(new Set(full.shown.slice(b)).size).toBe(1);
    expect(full.shown[b]).toBe(full.process[b - 1]);
    expect(stdev(full.shown, b)).toBeCloseTo(0, 9);
    expect(stdev(none.shown, b, b + 100)).toBeGreaterThan(2);
    expect(stdev(part.shown, b + 20, b + 100)).toBeLessThan(stdev(none.shown, b + 20, b + 100) / 2);
    // 공정이 바뀌어도(300 s 의 −60 Pa) 완전히 막힌 지시는 안 움직인다
    expect(full.process[350] - full.process[250]).toBeLessThan(-30);
  });
});

describe('IN05 · K형 열전대', () => {
  it('기전력 표: 25 °C 1.000 · 35 °C 1.407 · 60 °C 2.436 · 100 °C 4.096 · 800 °C 33.275 mV', () => {
    has('IN05', '25 °C 1.000 mV', '35 °C 1.407 mV', '60 °C 2.436 mV', '800 °C 33.275 mV', '**4.096 mV**');
    expect(emfK(0)).toBeCloseTo(0, 3);
    expect(emfK(25)).toBeCloseTo(1.000, 3);
    expect(emfK(35)).toBeCloseTo(1.407, 3);
    expect(emfK(60)).toBeCloseTo(2.436, 3);
    expect(emfK(100)).toBeCloseTo(4.096, 3);
    expect(emfK(800)).toBeCloseTo(33.275, 3);
    // NIST 표 그 밖의 점
    expect(emfK(1000)).toBeCloseTo(41.276, 3);
    expect(emfK(500)).toBeCloseTo(20.644, 3);
    expect(emfK(-100)).toBeCloseTo(-3.554, 3);
  });
  it('거꾸로 읽기는 앞 함수의 역', () => {
    for (const t of [-150, -20, 0, 25, 333.3, 800, 1200]) expect(tempK(emfK(t))).toBeCloseTo(t, 6);
  });
  const base: TcInput = { tHot: 800, tHead: 25, tTerm: 25, tCjc: 25, cjc: true, wiring: 'ext' };
  it('풀이 ①: 32.275 mV · 보상 없으면 약 775.7 °C · 보상 센서가 25 인데 단자 35 → 약 790.1 °C', () => {
    has('IN05', '(1) 32.275 mV (2) 약 775.7 °C(약 24 °C 낮음) (3) 약 790.1 °C(약 10 °C 낮음)');
    const ok = must(thermocouple(base));
    expect(ok.eTerm).toBeCloseTo(32.275, 3);
    expect(ok.indicated).toBeCloseTo(800, 6);
    expect(must(thermocouple({ ...base, cjc: false })).indicated).toBeCloseTo(775.7, 1);
    const wrong = must(thermocouple({ ...base, tHead: 35, tTerm: 35, tCjc: 25 }));
    expect(wrong.eTerm).toBeCloseTo(31.868, 3);
    expect(wrong.indicated).toBeCloseTo(790.1, 1);
  });
  it('풀이 ②: 머리 60 °C — 극성 반대 30.403 mV(약 730.5 °C), 구리선 31.839 mV(약 765.1 °C)', () => {
    has('IN05', '30.403 mV', '약 730.5 °C', '31.839 mV', '약 765.1 °C');
    const head = { ...base, tHead: 60 };
    const rev = must(thermocouple({ ...head, wiring: 'reversed' }));
    expect(rev.eTotal).toBeCloseTo(30.403, 3);
    expect(rev.indicated).toBeCloseTo(730.5, 1);
    const cu = must(thermocouple({ ...head, wiring: 'copper' }));
    expect(cu.eTotal).toBeCloseTo(31.839, 3);
    expect(cu.indicated).toBeCloseTo(765.1, 1);
    expect(must(thermocouple({ ...head, wiring: 'ext' })).indicated).toBeCloseTo(800, 6);
  });
  it('현장: 단자 근처 단락이면 보상값(단자 온도)만 보인다', () => {
    expect(must(thermocouple({ ...base, wiring: 'short' })).indicated).toBeCloseTo(25, 6);
  });
  it('범위 밖은 오류', () => { expect(thermocouple({ ...base, tHot: 1500 }).ok).toBe(false); });
});

describe('IN06 · 측온 저항체 선식별 오차', () => {
  it('Pt100: 100 °C 138.5 Ω, 50 °C 119.25 Ω, 119.25 Ω → 50 °C, 정밀식 50 °C 119.40 Ω', () => {
    has('IN06', '**138.5 Ω**', '**119.25 Ω**', '119.40 Ω');
    expect(ptR(100)).toBeCloseTo(138.5, 12);
    expect(ptR(50)).toBeCloseTo(119.25, 12);
    expect(ptT(119.25)).toBeCloseTo(50, 12);
    expect(ptRcvd(50)).toBeCloseTo(119.40, 2);
  });
  const i = { r0: 100 as const, wires: 2 as const, lengthM: 15, areaMm2: 0.5, rho: 1.724e-8, imbalance: 0.1, tTrue: 30 };
  it('풀이 ①: 0.0345 Ω/m, 2선 1.03 Ω → 약 2.7 °C, 3선 불균형 0.1 Ω → 0.26 °C, Pt1000 → 0.27 °C', () => {
    has('IN06', '0.0345 Ω/m', '1.03 ÷ 0.385 ≈ 2.7 °C', '0.1 ÷ 0.385 ≈ 0.26 °C', '1.03 ÷ 3.85 ≈ 0.27 °C');
    const two = must(rtdWiring(i));
    expect(two.rPerM).toBeCloseTo(0.0345, 4);
    expect(two.added).toBeCloseTo(1.03, 2);
    expect(two.err).toBeCloseTo(2.7, 1);
    expect(must(rtdWiring({ ...i, wires: 3 })).err).toBeCloseTo(0.26, 2);
    expect(must(rtdWiring({ ...i, r0: 1000 })).err).toBeCloseTo(0.27, 2);
    expect(must(rtdWiring({ ...i, wires: 4 })).err).toBe(0);
  });
});

describe('IN07 · 오리피스', () => {
  it('풀이 ①: D 80·d 40·C 0.62·998 kg/m³·20 kPa → β 0.5, 17.76 m³/h · 5 kPa 8.88 · 10 m³/h 에 6.34 kPa', () => {
    has('IN07', '17.76 m³/h', '8.88 m³/h', '6.34 kPa', '1.2566×10⁻³ m²', '6.331 m/s');
    const r = must(orificeFlow(80, 40, 0.62, 998, 20000));
    expect(r.beta).toBe(0.5);
    expect(r.area).toBeCloseTo(1.2566e-3, 7);
    expect(r.v).toBeCloseTo(6.331, 3);
    expect(r.qh).toBeCloseTo(17.76, 2);
    expect(flowForDp(r.qh, 20, 5)).toBeCloseTo(8.88, 2);
    expect(dpForFlow(20, r.qh, 10)).toBeCloseTo(6.34, 2);
  });
  it('풀이 ②: 12 mA → 70.7 %, 유량 50 % → 8 mA, ±0.1 % 스팬 → 100·50·10 % 에서 ±0.05·0.2·5 %', () => {
    has('IN07', '70.7 %', '8 mA', '±0.05 % · ±0.2 % · ±5 %');
    expect(flowPctFromMa(12)).toBeCloseTo(70.71, 2);
    expect(maFromFlowPct(50)).toBeCloseTo(8, 12);
    expect(flowErrPct(0.1, 100)).toBeCloseTo(0.05, 12);
    expect(flowErrPct(0.1, 50)).toBeCloseTo(0.2, 12);
    expect(flowErrPct(0.1, 10)).toBeCloseTo(5, 12);
  });
  it('현장: 로타미터 대기압 교정 → 게이지 200 kPa, 눈금 50 → 보정 1.72, 약 86 SL/min, 약 42 % 적게', () => {
    has('IN07', '= 1.72', '**약 86 SL/min**', '**약 42 % 적게**');
    const r = must(rotameter(50, 0, 200));
    expect(r.factor).toBeCloseTo(1.72, 2);
    expect(r.qStd).toBeCloseTo(86, 0);
    expect(r.qStd / 50 - 1).toBeCloseTo(0.72, 2); // 실제가 눈금보다 72 % 많다 = 눈금이 «약 42 %» 적게 보임(1 − 1/1.72)
    expect(r.under).toBeCloseTo(42, 0);
  });
  it('구멍이 관보다 크면 오류', () => { expect(orificeFlow(40, 80, 0.6, 1000, 1000).ok).toBe(false); });
});

describe('IN09 · 수위', () => {
  const base: TankInput = { h: 1.0, rhoAct: 1000, rhoSet: 1000, foam: 0, wetLeg: 0, mount: 2.0, tCal: 20, tAir: 20, ll: 0.3 };
  it('물 바닥 차압 14.7 kPa → 1.50 m', () => {
    has('IN09', '**1.50 m**');
    expect(must(tank({ ...base, h: 14700 / (1000 * 9.80665) })).dpPa).toBeCloseTo(14700, 6);
  });
  it('풀이 ①: 1,050 kg/m³ — 1.00 m 가 1.050 m 로, 지시 0.80 → 실제 0.762, LL 0.30 → 실제 0.286 m', () => {
    has('IN09', '1.050 m', '0.762 m', '0.286 m');
    const heavy = { ...base, rhoAct: 1050 };
    expect(must(tank(heavy)).dpLevel).toBeCloseTo(1.05, 12);
    expect(must(tank({ ...heavy, h: 0.80 * 1000 / 1050 })).dpLevel).toBeCloseTo(0.8, 12);
    expect(0.8 * 1000 / 1050).toBeCloseTo(0.762, 3);
    expect(must(tank(heavy)).llActual).toBeCloseTo(0.286, 3);
  });
  it('젖은 관 0.40 m → 3.92 kPa, 지시 0.40 m 낮게', () => {
    has('IN09', '≈ 3.92 kPa', '0.40 m 낮게');
    const r = must(tank({ ...base, wetLeg: 0.4 }));
    expect(1000 * 9.80665 * 0.4).toBeCloseTo(3923, 0);
    expect(r.dpLevel).toBeCloseTo(0.6, 12);
  });
  it('풀이 ②: 초음파 6.00 ms — 20 °C 343.3 m/s 지시 0.970 m, 40 °C 354.8 m/s 실제 0.936 m', () => {
    has('IN09', '343.3 m/s', '354.8 m/s', '0.970 m', '0.936 m');
    expect(soundSpeed(20)).toBeCloseTo(343.3, 1);
    expect(soundSpeed(40)).toBeCloseTo(354.8, 1);
    // 실제 수위 0.936 m(왕복 6.00 ms 가 나오는 높이) 를 넣으면 지시 약 0.970 m
    const hAct = 2.0 - (soundSpeed(40) * 0.006) / 2;
    expect(hAct).toBeCloseTo(0.936, 3);
    const r = must(tank({ ...base, h: hAct, tAir: 40 }));
    expect(r.usLevel).toBeCloseTo(0.970, 3);
  });
  it('거품: 초음파는 거품 윗면을 읽고 차압식은 그대로', () => {
    const r = must(tank({ ...base, foam: 0.15 }));
    expect(r.usLevel).toBeCloseTo(1.15, 12);
    expect(r.dpLevel).toBeCloseTo(1.0, 12);
    expect(r.usSeesFoam).toBe(true);
  });
  it('두 탭 밀도: 0.50 m, 5.15 kPa → 약 1,050 kg/m³', () => {
    has('IN09', '≈ **1,050 kg/m³**');
    expect(densityFromTaps(5150, 0.5)).toBeCloseTo(1050, 0);
  });
});

describe('IN11 · pH 2점 교정', () => {
  it('네른스트: 25 °C 59.16, 50 °C 64.12 mV/pH', () => {
    has('IN11', '59.16 mV/pH', '64.12 mV/pH');
    expect(nernst(25)).toBeCloseTo(59.16, 2);
    expect(nernst(50)).toBeCloseTo(64.12, 2);
  });
  it('기울기 56.2 mV/pH → 95.0 %', () => {
    has('IN11', '**95.0 %**');
    expect((56.2 / nernst(25)) * 100).toBeCloseTo(95.0, 1);
  });
  it('풀이 ①: 7.00 −6.0 · 4.00 +165.0 → 57.0 mV/pH, 96.3 %, 오프셋 −6.0, +60.0 mV → 5.84, 교정 없이 5.99', () => {
    has('IN11', '57.0 mV/pH, 96.3 %', '(3) pH 5.84 (4) 5.99');
    const r = must(phCal(7, -6, 4, 165, 25, 60));
    expect(r.slope).toBeCloseTo(57.0, 12);
    expect(r.slopePct).toBeCloseTo(96.3, 1);
    expect(r.offset).toBeCloseTo(-6, 12);
    expect(r.samplePh!).toBeCloseTo(5.84, 2);
    expect(r.rawPh!).toBeCloseTo(5.99, 2);
    expect(r.slopeVerdict).toBe('ok');
    expect(r.offsetOk).toBe(true);
  });
  it('MN09 풀이 ①: 7.00 −8 · 4.01 +160 → 56.19 mV/pH(95.0 %), 영점 −8 통과, +100 mV → 5.08, 교정 없이 5.31', () => {
    has('MN09', '56.19 mV/pH', '95.0 %', '5.08', '5.31');
    const r = must(phCal(4.01, 160, 7, -8, 25, 100));
    expect(r.slope).toBeCloseTo(56.19, 2);
    expect(r.slopePct).toBeCloseTo(95.0, 1);
    expect(r.offsetOk).toBe(true);
    expect(r.samplePh!).toBeCloseTo(5.08, 2);
    expect(r.rawPh!).toBeCloseTo(5.31, 2);
  });
  it('판정: 92 % 세척, 85 % 교체 검토, 오프셋 25 mV 밖, 버퍼 바뀜은 오류', () => {
    const s = (pct: number) => nernst(25) * pct / 100;
    expect(must(phCal(7, 0, 4, 3 * s(92), 25, undefined)).slopeVerdict).toBe('clean');
    expect(must(phCal(7, 0, 4, 3 * s(85), 25, undefined)).slopeVerdict).toBe('replace');
    expect(must(phCal(7, 25, 4, 25 + 3 * s(98), 25, undefined)).offsetOk).toBe(false);
    expect(phCal(7, 170, 4, -6, 25, undefined).ok).toBe(false);
  });
});

describe('IN18 · 밸브 특성', () => {
  it('등비율 R 50: 50 % → 0.141, 80 % → 0.457, 90 % → 0.676, 행정 10 % 마다 약 1.48배', () => {
    has('IN18', '**0.141**', '**0.457**', '**0.676**', '**약 1.48배**');
    expect(inherent(0.5, 'eqp')).toBeCloseTo(0.141, 3);
    expect(inherent(0.8, 'eqp')).toBeCloseTo(0.457, 3);
    expect(inherent(0.9, 'eqp')).toBeCloseTo(0.676, 3);
    expect(eqpStepRatio(50)).toBeCloseTo(1.48, 2);
    expect(inherent(0.37, 'linear')).toBe(0.37);
    expect(inherent(1, 'quick')).toBe(1);
  });
  it('설치 특성: 권한 1 이면 고유 그대로, 끝점은 늘 1, 권한이 작으면 등비율이 선형 쪽으로 펴진다', () => {
    for (const x of [0.1, 0.5, 0.9]) expect(installed(inherent(x, 'eqp'), 1)).toBeCloseTo(inherent(x, 'eqp'), 12);
    expect(installed(1, 0.2)).toBeCloseTo(1, 12);
    const dev = (N: number) => Math.max(...[0.2, 0.4, 0.6, 0.8].map((x) => Math.abs(installed(inherent(x, 'eqp'), N) - x)));
    expect(dev(0.3)).toBeLessThan(dev(1));
    // 선형 밸브는 권한이 작으면 급개 쪽으로 휜다
    expect(installed(0.3, 0.2)).toBeGreaterThan(0.3);
  });
  it('Cv 10·16 psi → 40 gpm ≈ 151 L/min, Kv 8.65·1.103 bar → 9.09 m³/h', () => {
    has('IN18', '**40 gpm**', '**약 151 L/min**', '**9.09 m³/h**');
    expect(gpmFromCv(10, 16, 1)).toBe(40);
    expect(40 * L_PER_GAL).toBeCloseTo(151, 0);
    const kv = 10 * KV_PER_CV;
    expect(kv * Math.sqrt(16 * 0.0689476)).toBeCloseTo(9.09, 2);
  });
  it('풀이 ①: 120 L/min · 0.5 bar · SG 1.0 → Kv 10.2, Cv 11.8', () => {
    has('IN18', 'Kv ≈ 10.2, Cv ≈ 11.8');
    const r = must(kvNeeded(120, 0.5, 1));
    expect(r.kv).toBeCloseTo(10.18, 2);
    expect(r.cv).toBeCloseTo(11.8, 1);
  });
  it('풀이 ②: (가) Kv 16 선형 64 %·1.6 % (나) Kv 63 선형 16 %·6.2 % (다) 등비율 Kv 25 → 77 %', () => {
    has('IN18', '(가) 약 64 %, 1.6 % (나) 약 16 %, 6.2 % (다) 약 77 %');
    const kv = must(kvNeeded(120, 0.5, 1)).kv;
    const a = must(openingFor(kv, 16, 'linear')), b = must(openingFor(kv, 63, 'linear')), c = must(openingFor(kv, 25, 'eqp'));
    expect(a.x).toBeCloseTo(0.636, 3); expect(a.perPct!).toBeCloseTo(1.6, 1);
    expect(b.x).toBeCloseTo(0.162, 3); expect(b.perPct!).toBeCloseTo(6.2, 1);
    expect(c.x).toBeCloseTo(0.770, 3);
    expect(openingFor(kv, 8, 'linear').ok).toBe(false);
  });
});

describe('IN19 · 투표 논리', () => {
  it('풀이 ①: q 0.01·s 0.1 → 못 지킴 0.01·0.0001·0.0199·0.000298, 헛멈춤 0.1·0.19·0.01·0.028', () => {
    has('IN19', '0.000298', '0.028', '0.0199', '0.19');
    const q = 0.01, s = 0.1;
    expect(failProb('1oo1', q)).toBeCloseTo(0.01, 12);
    expect(failProb('1oo2', q)).toBeCloseTo(0.0001, 12);
    expect(failProb('2oo2', q)).toBeCloseTo(0.0199, 12);
    expect(failProb('2oo3', q)).toBeCloseTo(0.000298, 9);
    expect(spuriousProb('1oo1', s)).toBeCloseTo(0.1, 12);
    expect(spuriousProb('1oo2', s)).toBeCloseTo(0.19, 12);
    expect(spuriousProb('2oo2', s)).toBeCloseTo(0.01, 12);
    expect(spuriousProb('2oo3', s)).toBeCloseTo(0.028, 12);
  });
  it('정상 채널만이면 위험엔 트립, 정상엔 운전 — 네 구조 모두', () => {
    for (const a of ARCHS) {
      expect(evaluate(a, true, ['ok', 'ok', 'ok']).outcome).toBe('trip');
      expect(evaluate(a, false, ['ok', 'ok', 'ok']).outcome).toBe('run');
    }
  });
  it('표의 뜻: 1oo2 숨은 고장 하나 지킴·헛신호 하나 섬, 2oo2 반대, 2oo3 둘 다 견딤', () => {
    expect(evaluate('1oo2', true, ['stuck', 'ok']).outcome).toBe('trip');
    expect(evaluate('1oo2', false, ['spurious', 'ok']).outcome).toBe('spurious');
    expect(evaluate('2oo2', true, ['stuck', 'ok']).outcome).toBe('fail');
    expect(evaluate('2oo2', false, ['spurious', 'ok']).outcome).toBe('run');
    expect(evaluate('2oo3', true, ['stuck', 'ok', 'ok']).outcome).toBe('trip');
    expect(evaluate('2oo3', false, ['spurious', 'ok', 'ok']).outcome).toBe('run');
    expect(evaluate('2oo3', true, ['stuck', 'stuck', 'ok']).outcome).toBe('fail');
  });
  it('심화: 2oo3 고장 = 위험 표 → 1oo2, 빼고 → 2oo2 · 바이패스 정상 표 → 2oo2, 위험 표 → 1oo2', () => {
    has('IN19', '사실상 **1oo2**', '**2oo2** 로 내려가', '2oo3 → **2oo2**');
    const ch: ChState[] = ['fault', 'ok', 'ok'];
    expect(evaluate('2oo3', false, ch, { fault: 'danger', bypass: 'normal' }).effective).toBe('1oo2');
    expect(evaluate('2oo3', false, ch, { fault: 'exclude', bypass: 'normal' }).effective).toBe('2oo2');
    const bp: ChState[] = ['bypass', 'ok', 'ok'];
    expect(evaluate('2oo3', false, bp, { fault: 'danger', bypass: 'normal' }).effective).toBe('2oo2');
    expect(evaluate('2oo3', false, bp, { fault: 'danger', bypass: 'danger' }).effective).toBe('1oo2');
    // 빼고 투표하면 1oo1 은 보호가 사라진다
    expect(evaluate('1oo1', true, ['fault'], { fault: 'exclude', bypass: 'normal' }).outcome).toBe('fail');
    expect(evaluate('1oo1', true, ['fault'], { fault: 'exclude', bypass: 'normal' }).alarms.length).toBe(1);
  });
  it('게임 문제 열 개 — 모두 결과가 정해지고 네 결과가 모두 한 번 이상 나온다', () => {
    const seen = new Set(CHALLENGES.map((c) => evaluate(c.arch, c.demand, c.ch, c.pol).outcome));
    expect(seen).toEqual(new Set(['run', 'trip', 'spurious', 'fail']));
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
    expect(evaluate('2oo3', true, ['bypass', 'stuck', 'ok'], { fault: 'danger', bypass: 'normal' }).outcome).toBe('fail');
  });
  it('풀이 ②: 1 + 5 + 0.5 + 2 = 8.5 s ≤ 15 s 만족, 지연 20 s 면 23.5 s 불만족', () => {
    has('IN19', '(1) 8.5 s — 만족 (2) 23.5 s — 불만족');
    const a = responseTime([1, 5, 0.5, 2], 30); expect(a.total).toBe(8.5); expect(a.pass).toBe(true);
    const b = responseTime([1, 20, 0.5, 2], 30); expect(b.total).toBe(23.5); expect(b.pass).toBe(false);
  });
});

describe('IN20 · 트렌드 퍼즐과 기록이 숨기는 것', () => {
  it('풀이 ①: 4 s 물결을 5 s 마다 → 불만족, 20 s 가짜 물결', () => {
    has('IN20', '0.05 Hz → 1 ÷ 0.05 = 20 s');
    const r = must(alias(4, 5));
    expect(r.nyquistOk).toBe(false);
    expect(r.period).toBeCloseTo(20, 9);
    expect(must(alias(4, 1.5)).nyquistOk).toBe(true);
  });
  it('풀이 ②: τf 10 s → 16.1 s, 10점 이동평균 4.5 s', () => {
    has('IN20', '16.1 s', '4.5 s');
    expect(must(filterTrip(50, 100, 90, 10)).t).toBeCloseTo(16.1, 1);
    expect(must(filterTrip(50, 100, 90, 0)).t).toBe(0);
    expect(maLag(10, 1)).toBe(4.5);
  });
  it('5 s·+20 % 를 1분 평균 → 1.67 %', () => {
    has('IN20', '**1.67 %**');
    expect(avgHide(20, 5, 60)).toBeCloseTo(1.67, 2);
  });
  it('장면 여섯 개: 정답 자리·선택지·레슨이 맞고, 모양이 이름과 같다', () => {
    expect(PUZZLES.length).toBe(6);
    for (const p of PUZZLES) {
      expect(p.answer).toBeGreaterThanOrEqual(0);
      expect(p.answer).toBeLessThan(p.choices.length);
      expect(new Set(p.choices).size).toBe(p.choices.length);
      for (const pn of p.panels) for (const l of pn.lines) expect(l.ys.length).toBe(p.xs.length);
      for (const id of p.lessons) expect(() => lesson(id)).not.toThrow();
    }
    const by = (id: string) => PUZZLES.find((p) => p.id === id)!;
    // 단선: −25 % 에 딱 멈춤
    const w = by('wireoff').panels[0].lines[0].ys; expect(w[w.length - 1]).toBe(-25); expect(new Set(w.slice(120)).size).toBe(1);
    has('IN03', '**−25 %**');
    // 평평함: 막힌 뒤 압력 값 하나, 그 사이 MV 는 두 번 바뀜
    const fl = by('flat'); const pv = fl.panels[0].lines[0].ys, mv = fl.panels[1].lines[0].ys;
    expect(new Set(pv.slice(60)).size).toBe(1); expect(Math.max(...mv.slice(60)) - Math.min(...mv.slice(60))).toBeGreaterThan(20);
    // 잡음: 사건 뒤 A 의 떨림이 B 의 열 배 넘게
    const nz = by('noise').panels[0].lines;
    const dif = (ys: number[]) => ys.slice(121).map((v, k) => v - ys[120 + k]);
    expect(stdev(dif(nz[0].ys))).toBeGreaterThan(10 * stdev(dif(nz[1].ys)));
    // 드리프트: A − B 가 끝에서 2 % 넘게
    const dr = by('drift').panels[0].lines; const n = dr[0].ys.length;
    const tail = (ys: number[]) => ys.slice(n - 10).reduce((a, b) => a + b, 0) / 10;
    expect(tail(dr[0].ys) - tail(dr[1].ys)).toBeGreaterThan(2);
    // 경사: MV 가 100 % 에 닿은 뒤 압력이 알람(−0.7)을 넘는다
    const rp = by('ramp'); expect(Math.max(...rp.panels[1].lines[0].ys)).toBeGreaterThan(99); expect(rp.panels[0].lines[0].ys[rp.xs.length - 1]).toBeGreaterThan(-0.7);
    // 스틱션: PV 는 몇 개의 단으로(네모), MV 는 계속 움직인다(톱니)
    const st = by('stiction'); const sv = st.panels[0].lines[0].ys, smv = st.panels[1].lines[0].ys;
    const jumps = sv.slice(1).filter((v, k) => Math.abs(v - sv[k]) > 1.5).length;
    expect(jumps).toBeGreaterThanOrEqual(4);
    const still = smv.slice(1).filter((v, k) => Math.abs(v - smv[k]) < 1e-9).length;
    expect(still).toBe(0);
  });
});

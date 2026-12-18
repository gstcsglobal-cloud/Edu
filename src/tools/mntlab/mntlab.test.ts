// 보전 실험실 — 레슨 풀이 숫자를 도구 모듈로 다시 낸다(레슨이 바뀌면 여기가 붉어진다).
import { describe, it, expect } from 'vitest';
import { load, text, card } from '../../content/checks/_lesson';
import { fx } from './fmt';
import { reliability, system, seriesMtbf, redundancy } from './rel';
import { fitWeibull, R as wR, bLife, hazard, adjustedRanks, parseTimes, betaReading } from './weibull';
import { blockRate, tStar, gamma, mttf, ageOptimum, interval } from './interval';
import { reorderPoint, simpleRop, eoq, coverProb, poissonCdf } from './rop';
import { parseRecords, pareto, compareSites, SAMPLE_SUMMARY } from './pareto';
import { rpn, rankRows, distinctRpnValues, SAMPLE_ROWS, loadRows, toTsv } from './fmea';
import { bearingFreqs, zoneOf, makeSpectrum, makeQuestion, lessonCase, dominant, explain, type Cause } from './spectrum';
import { netaClass, loadCorrect, unbalancePct, makeTQuestion, makeScene } from './thermal';
import { SORT_ITEMS, isCorrectSort, SEQUENCES, checkOrder, shuffledIdx } from './games';

const has = (hay: string, s: string) => expect(hay.includes(s), `«${s}» 가 레슨에 없음`).toBe(true);

describe('신뢰성(MN02)', () => {
  const r = reliability({ units: 20, hours: 8760, failures: 30, repair: 120, basis: 'calendar', t: 720 });
  it('20대·1년·30건·120 h → 175,200 · 5,840 · 4 · 0.99932 · 1.5 · R(720) 0.884', () => {
    if (!r.ok) throw new Error('fail');
    expect(r.T).toBe(175200); expect(r.mtbf).toBe(5840); expect(r.mttr).toBe(4);
    expect(fx(r.A, 5)).toBe('0.99932'); expect(r.perUnitYear).toBeCloseTo(1.5, 12);
    expect(fx(r.R, 3)).toBe('0.884'); expect(fx(r.lambda, 6)).toBe('0.000171');
    const ex = text(card(load('MN02'), '풀이 ①'));
    for (const s of ['175,200 대·h', '**5,840 h**', '**0.99932**', '**0.884**']) has(ex, s);
    expect(r.steps.join('\n')).toContain('175,200 대·h');
  });
  it('운전 기준 5,836 h · MTTR 24 h → 99.59 %', () => {
    const o = reliability({ units: 20, hours: 8760, failures: 30, repair: 120, basis: 'operating', t: 0 });
    expect(o.ok && o.mtbf).toBe(5836);
    const b = reliability({ units: 20, hours: 8760, failures: 30, repair: 720, basis: 'calendar', t: 0 });
    expect(b.ok && fx(b.A * 100, 2)).toBe('99.59');
  });
  it('직렬 0.922 · 병렬 0.99 · λ 합 MTBF 5,000 · 공통 원인 0.001081', () => {
    const s = system([0.95, 0.98, 0.99], 'series'); expect(s.ok && fx(s.R, 3)).toBe('0.922');
    const p = system([0.9, 0.9], 'parallel'); expect(p.ok && fx(p.R, 2)).toBe('0.99');
    const m = seriesMtbf([10000, 20000, 20000]); expect(m.ok && Math.round(m.mtbf)).toBe(5000);
    const c = redundancy(0.01, 0.1); expect(c.ok && fx(c.sys, 6)).toBe('0.001081');
    expect(c.ok && Math.round(c.ratio)).toBe(11);
  });
  it('고장 0건은 나누지 않는다', () => {
    expect(reliability({ units: 1, hours: 100, failures: 0, repair: 0, basis: 'calendar', t: 1 }).ok).toBe(false);
  });
});

describe('와이블(MN03)', () => {
  it('풀이 ①: 2,000·3,500·4,500·5,500·7,000 → 메디안 랭크·β 2.154·η ≈ 5,200 h', () => {
    const w = fitWeibull([2000, 3500, 4500, 5500, 7000].map((t) => ({ t, failed: true })));
    if (!w.ok) throw new Error('fail');
    expect(w.points.map((p) => fx(p.F, 4))).toEqual(['0.1296', '0.3148', '0.5000', '0.6852', '0.8704']);
    expect(w.points.map((p) => fx(p.y, 4).replace('−', '-'))).toEqual(['-1.9745', '-0.9727', '-0.3665', '0.1448', '0.7145']);
    expect(fx(w.beta, 3)).toBe('2.154');
    expect(Math.round(w.eta / 100) * 100).toBe(5200);
    const ex = text(card(load('MN03'), '풀이 ①'));
    has(ex, '0.1296 · 0.3148 · 0.5000 · 0.6852 · 0.8704'); has(ex, '**5,200 h**');
    expect(betaReading(w.beta).kind).toBe('wear');
  });
  it('풀이 ②: β 2·η 10,000 → R(5,000) 0.779 · B10 3,246 h · h(t) 0.0001 → 0.0002', () => {
    expect(fx(wR(5000, 2, 10000), 3)).toBe('0.779');
    expect(Math.round(bLife(0.1, 2, 10000))).toBe(3246);
    expect(hazard(5000, 2, 10000)).toBeCloseTo(0.0001, 12);
    expect(hazard(10000, 2, 10000)).toBeCloseTo(0.0002, 12);
  });
  it('검열: 없으면 순위 = 1,2,3… · 있으면 그 뒤 순위가 소수로 밀린다(존슨)', () => {
    expect(adjustedRanks([3, 1, 2].map((t) => ({ t, failed: true }))).map((x) => x.order)).toEqual([1, 2, 3]);
    // n = 5: 고장 10, 검열 20, 고장 30·40·50 → 1, 2.25, 3.5, 4.75
    const a = adjustedRanks([{ t: 10, failed: true }, { t: 20, failed: false }, { t: 30, failed: true }, { t: 40, failed: true }, { t: 50, failed: true }]);
    expect(a.map((x) => x.order)).toEqual([1, 2.25, 3.5, 4.75]);
  });
  it('입력 읽기: 천 단위 쉼표·검열 표시·잘못된 줄', () => {
    const p = parseTimes('2,000\n3500+\n4500 s\n오류\n5,500, 7000');
    expect(p.obs).toEqual([{ t: 2000, failed: true }, { t: 3500, failed: false }, { t: 4500, failed: false }, { t: 5500, failed: true }, { t: 7000, failed: true }]);
    expect(p.bad).toEqual(['오류']);
  });
});

describe('교체 주기(MN10)', () => {
  it('풀이 ①: T⋆ 3,162 h · 31.6 / 35.0 / 35.0 / 55.0 만 원', () => {
    expect(Math.round(tStar(50, 500, 10000, 2))).toBe(3162);
    expect(fx(blockRate(50, 500, tStar(50, 500, 10000, 2), 10000, 2), 1)).toBe('31.6');
    expect([2000, 5000, 10000].map((T) => fx(blockRate(50, 500, T, 10000, 2), 1))).toEqual(['35.0', '35.0', '55.0']);
    const r = interval({ Cp: 50, Cf: 500, eta: 10000, beta: 2, compare: [2000, 5000, 10000] });
    // 레슨은 31.6 으로 반올림한 뒤 나눠 10.8 %, 도구는 반올림 전 값으로 10.7 % (차이 0.1 %p)
    expect(r.ok && r.rows.map((x) => fx(x.over, 1))).toEqual(['10.7', '10.7', '73.9']);
    expect(fx((35.0 - 31.6) / 31.6 * 100, 1)).toBe('10.8');
    has(text(card(load('MN10'), '풀이 ①')), '**3,162 h**');
  });
  it('β 효과 0.32η · 0.43η, β ≤ 1 이면 최적 없음', () => {
    expect(fx(tStar(1, 10, 1, 2), 2)).toBe('0.32'); expect(fx(tStar(1, 10, 1, 4), 2)).toBe('0.43');
    expect(Number.isNaN(tStar(1, 10, 1, 1))).toBe(true);
    expect(ageOptimum(1, 10, 1000, 0.8)).toBeNull();
  });
  it('연령 교체 약 3,360 h · 30.3, 고장 때만 56.4 (Γ(1.5) = √π/2)', () => {
    expect(gamma(1.5)).toBeCloseTo(Math.sqrt(Math.PI) / 2, 12);
    expect(gamma(5)).toBeCloseTo(24, 10);
    expect(Math.round(mttf(10000, 2))).toBe(8862);
    const a = ageOptimum(50, 500, 10000, 2)!;
    expect(a.T).toBeGreaterThan(3355); expect(a.T).toBeLessThan(3375);
    expect(fx(a.rate, 1)).toBe('30.3');
    const r = interval({ Cp: 50, Cf: 500, eta: 10000, beta: 2, compare: [] });
    expect(r.ok && fx(r.runToFail, 1)).toBe('56.4');
  });
  it('q4 2,000 h · q5 42/39/46/66', () => {
    expect(tStar(40, 640, 8000, 2)).toBeCloseTo(2000, 9);
    expect([1000, 2000, 3000, 5000].map((T) => Math.round(blockRate(30, 300, T, 5000, 2)))).toEqual([42, 39, 46, 66]);
  });
});

describe('재주문점(MN11)', () => {
  it('기초 3 × 4 + 4 = 16 · q2 21', () => { expect(simpleRop(3, 4, 4)).toBe(16); expect(simpleRop(5, 3, 6)).toBe(21); });
  it('풀이 ①: m 2.77 · 정규 5.52 → 6 · 포아송 누적표 · 6개 97.68 %', () => {
    const r = reorderPoint({ perYear: 24, leadWeeks: 6, leadSdWeeks: 0, sl: 0.95, z: 1.65 });
    if (!r.ok) throw new Error('fail');
    expect(fx(r.m, 2)).toBe('2.77'); expect(fx(r.ss, 2)).toBe('2.75'); expect(r.ropNormalUp).toBe(6);
    expect(r.cdf.map((c) => fx(c, 4))).toEqual(['0.0627', '0.2364', '0.4768', '0.6988', '0.8524', '0.9375', '0.9768']);
    expect(r.ropPoisson).toBe(6);
    expect(fx(coverProb(r.m, 3) * 100, 1)).toBe('69.9');
    has(text(card(load('MN11'), '풀이 ①')), '0개까지 0.0627 · 1개 0.2364');
  });
  it('리드 타임 σ 3주 → σ 2.165 · 6.34 → 7', () => {
    const r = reorderPoint({ perYear: 24, leadWeeks: 6, leadSdWeeks: 3, sl: 0.95, z: 1.65 });
    expect(r.ok && fx(r.sigma, 3)).toBe('2.165');
    expect(r.ok && fx(r.ropNormal, 2)).toBe('6.34');
    expect(r.ok && r.ropNormalUp).toBe(7);
  });
  it('EOQ √64 = 8 · q4 31.6 · q5 m 2 재고 3 → 85.7 %', () => {
    const e = eoq(24, 10, 7.5); expect(e.ok && e.q).toBe(8); expect(e.ok && e.orders).toBe(3);
    const q = eoq(200, 5, 2); expect(q.ok && fx(q.q, 1)).toBe('31.6');
    expect(fx(poissonCdf(2, 3) * 100, 1)).toBe('85.7');
  });
});

describe('파레토(MN12)', () => {
  const p = parseRecords(SAMPLE_SUMMARY, 'summary');
  it('풀이 ①: 건수 누적 35.0 · 60.0 · 75.0 · 85.0 · 93.3 · 100.0', () => {
    const r = pareto(p.cats, 'count', '건');
    if (!r.ok) throw new Error('fail');
    expect(r.total).toBe(120);
    expect(r.rows.map((x) => fx(x.cum, 1))).toEqual(['35.0', '60.0', '75.0', '85.0', '93.3', '100.0']);
    has(text(card(load('MN12'), '풀이 ①')), '42 ÷ 120 = **35.0 %**');
  });
  it('정지 시간: 합 277 h, 1등 펌프 144 h = 52.0 %', () => {
    expect(p.hasHours).toBe(true);
    const r = pareto(p.cats, 'hours', 'h');
    if (!r.ok) throw new Error('fail');
    expect(r.total).toBe(277); expect(r.rows[0].name).toBe('순환 펌프'); expect(r.rows[0].value).toBe(144);
    expect(fx(r.rows[0].pct, 1)).toBe('52.0');
  });
  it('기록형(한 줄 = 1건)도 모아 센다, 잘못된 줄은 따로', () => {
    const q = parseRecords('노즐, 1\n노즐, 2\n펌프, 8\n펌프, x', 'records');
    expect(q.cats).toEqual([{ name: '노즐', count: 2, hours: 3 }, { name: '펌프', count: 1, hours: 8 }]);
    expect(q.bad).toEqual(['펌프, x']);
  });
  it('대당 비교: 1.5 ± 0.19 vs 2.0 ± 0.45, 차이 흔들림 0.49', () => {
    const c = compareSites({ n: 60, uy: 40 }, { n: 20, uy: 10 });
    if (!c.ok) throw new Error('fail');
    expect(c.a.rate).toBe(1.5); expect(c.b.rate).toBe(2);
    expect(fx(c.a.sd, 2)).toBe('0.19'); expect(fx(c.b.sd, 2)).toBe('0.45'); expect(fx(c.sdDiff, 2)).toBe('0.49');
  });
});

describe('FMEA(MN04)', () => {
  it('현장 표: 105 · 96 · 168 · 20, 공회전이 1위 · 조치 후 48 (71 % 감소)', () => {
    expect(SAMPLE_ROWS.map((r) => rpn(r.S, r.O, r.D))).toEqual([105, 96, 168, 20]);
    const k = rankRows(SAMPLE_ROWS);
    expect(k[0].row.mode).toContain('공회전');
    expect(k[0].after).toBe(48); expect(Math.round(k[0].drop!)).toBe(71);
    has(text(card(load('MN04'), '현장')), 'S 8 · O 3 · D 7 → **RPN 168**');
  });
  it('심각도 9 이상은 RPN 이 작아도 위로 · 서로 다른 RPN 120가지', () => {
    const k = rankRows([...SAMPLE_ROWS, { ...SAMPLE_ROWS[3], id: 'x', mode: '폭발', S: 10, O: 1, D: 1 }]);
    expect(k[0].row.mode).toBe('폭발'); expect(k[0].rpn).toBe(10);
    expect(distinctRpnValues().length).toBe(120);
  });
  it('저장 글자 되읽기 · 깨진 글자는 무시 · TSV 머리줄', () => {
    expect(loadRows(JSON.stringify(SAMPLE_ROWS))).toEqual(SAMPLE_ROWS);
    expect(loadRows('{bad')).toBeNull(); expect(loadRows('[{"x":1}]')).toBeNull();
    expect(toTsv(SAMPLE_ROWS).split('\n')[0].split('\t')[8]).toBe('RPN');
  });
});

describe('스펙트럼(MN05)', () => {
  it('풀이 ②: BPFO 108 · BPFI 162 · FTF 12 · BSF 72 · q5 75 Hz', () => {
    const b = bearingFreqs(9, 0.2, 30);
    expect(b.bpfo).toBeCloseTo(108, 9); expect(b.bpfi).toBeCloseTo(162, 9); expect(b.ftf).toBeCloseTo(12, 9); expect(b.bsf).toBeCloseTo(72, 9);
    expect(bearingFreqs(8, 0.25, 25).bpfo).toBeCloseTo(75, 9);
  });
  it('구역 예시 1.2 → B · 3.6 → C · 레슨 사례는 1× 수평 우세, 전체 약 3.6', () => {
    expect(zoneOf(1.2)).toBe('B'); expect(zoneOf(3.6)).toBe('C'); expect(zoneOf(2.5)).toBe('C');
    const s = lessonCase();
    expect(dominant(s, 'H').f).toBe(30); expect(fx(s.overall, 1)).toBe('3.6'); expect(s.zone).toBe('C');
  });
  it('원인마다 «레슨 규칙»이 그림에 들어 있다(씨앗 40개씩)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const u = makeSpectrum({ cause: 'unbalance', seed });
      expect(dominant(u, 'H').f).toBeCloseTo(u.fr, 9);
      const p1 = u.peaks.find((p) => Math.abs(p.f - u.fr) < 1e-9)!; expect(p1.amp.A).toBeLessThan(p1.amp.H / 2);
      const m = makeSpectrum({ cause: 'misalign', seed });
      expect(dominant(m, 'A').f).toBeCloseTo(2 * m.fr, 9);
      const b = makeSpectrum({ cause: 'bearing', seed });
      const top = dominant(b, 'H').f / b.fr; expect(Math.abs(top - Math.round(top))).toBeGreaterThan(0.15);
      const l = makeSpectrum({ cause: 'looseness', seed });
      expect(l.peaks.filter((p) => p.amp.V > 0.3).length).toBeGreaterThanOrEqual(6);
      const v = makeSpectrum({ cause: 'vanepass', seed });
      expect(dominant(v, 'H').f).toBeCloseTo(v.blades * v.fr, 9);
      const e = makeSpectrum({ cause: 'electrical', seed });
      expect(dominant(e, 'H').f).toBe(120); expect(Math.abs(120 / e.fr - Math.round(120 / e.fr))).toBeGreaterThan(0.1);
    }
  });
  it('보기 넷에 정답 하나, 자리가 섞인다, 풀이 문장에 숫자', () => {
    const pos = new Set<number>();
    for (let s = 1; s <= 30; s++) {
      const q = makeQuestion(s);
      expect(q.options.length).toBe(4); expect(new Set(q.options).size).toBe(4);
      expect(q.options.filter((o) => o === q.answer).length).toBe(1);
      pos.add(q.options.indexOf(q.answer));
    }
    expect(pos.size).toBeGreaterThanOrEqual(3);
    const ex = explain(makeQuestion(7, 'bearing' as Cause).spec).join(' ');
    expect(ex).toMatch(/BPFO = \(\d+\/2\)/);
  });
});

describe('열화상(MN07)', () => {
  it('NETA 구간: 17 → 즉시 · 5 → 일정 · 2 → 조사 · 0.5 → 정상', () => {
    expect(netaClass(17)).toBe('즉시 수리'); expect(netaClass(5)).toBe('일정 잡아 수리');
    expect(netaClass(2)).toBe('조사 필요'); expect(netaClass(0.5)).toBe('정상');
  });
  it('풀이 ② 5 °C @40 % → 31.25 · q5 4 °C @50 % → 16 · 전류 불평형 5 % · 0.42 %', () => {
    expect(loadCorrect(5, 1, 0.4)).toBeCloseTo(31.25, 10); expect(loadCorrect(4, 1, 0.5)).toBeCloseTo(16, 10);
    expect(unbalancePct([21, 20, 19])).toBeCloseTo(5, 10); expect(fx(unbalancePct([24.1, 24, 23.9]), 2)).toBe('0.42');
  });
  it('장면 규칙: 연결 불량은 전류가 고르고 한 상만 뜨겁다 · 부하형은 그 상 전류가 크다', () => {
    for (let s = 1; s <= 30; s++) {
      const c = makeScene('conn', s);
      expect(unbalancePct(c.currents)).toBeLessThan(2);
      const others = c.temps.filter((_, i) => i !== c.hot);
      expect(c.temps[c.hot] - Math.max(...others)).toBeGreaterThanOrEqual(8);
      const l = makeScene('load', s);
      expect(l.currents[l.hot]).toBeGreaterThan(Math.max(...l.currents.filter((_, i) => i !== l.hot)) * 1.2);
      const n = makeScene('normal', s);
      expect(Math.max(...n.temps) - Math.min(...n.temps)).toBeLessThan(1);
      const q = makeTQuestion(s);
      expect(q.options.length).toBe(4); expect(new Set(q.options).size).toBe(4); expect(q.options).toContain(q.answer);
    }
    expect(makeTQuestion(3, 'lowload').answer).toMatch(/즉시 수리/);
  });
});

describe('놀이(MN01·MN08 …)', () => {
  it('분류 정답이 레슨 문장과 맞는다', () => {
    const by = (id: string) => SORT_ITEMS.find((x) => x.id === id)!;
    expect(isCorrectSort(by('brg'), 'CBM')).toBe(true); expect(isCorrectSort(by('brg'), 'PM')).toBe(false);
    expect(isCorrectSort(by('nozzle-rep'), 'CM')).toBe(true);
    const mn01 = text(card(load('MN01'), '현장'));
    has(mn01, '순환 펌프 베어링'); has(mn01, '**개량 보전**');
  });
  it('순서: 정답 순서는 맞고, 같은 rank 끼리 바꿔도 맞고, 섞은 순서는 정답이 아니다', () => {
    for (const s of SEQUENCES) {
      const right = s.steps.map((_, i) => i).sort((a, b) => s.steps[a].rank - s.steps[b].rank);
      expect(checkOrder(s, right).ok).toBe(true);
      expect(checkOrder(s, shuffledIdx(s, 5)).ok).toBe(false);
    }
    const b = SEQUENCES.find((x) => x.id === 'burner')!;
    expect(checkOrder(b, [0, 1, 2, 3, 6, 5, 4, 7]).ok).toBe(true);
    expect(checkOrder(b, [1, 0, 2, 3, 4, 5, 6, 7])).toMatchObject({ ok: false, firstWrong: 0 });
    has(text(card(load('MN08'), '분해 정비')), '작업 허가 · [[LOTO]]');
  });
});

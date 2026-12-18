// 안전 실험실 — 레슨의 숫자·문장을 그대로 다시 내는지 본다(레슨 JSON 을 직접 읽어 대조).
import { describe, it, expect } from 'vitest';
import { load, card, text } from '../../content/checks/_lesson';
import { score, grade, reduction, priority, rate, PRESETS, toText as riskText } from './risk';
import { POINTS, SCENARIOS, gradeLoto, cylinderForce, capEnergy, dischargeTime } from './loto';
import { needApf, maxUse, APF, o2After, pickResp, gloves, TASKS, shuffle, rng } from './ppe';
import { DECKS, checkOrder } from './order';
import { island, stoichInAir, locEstimate, inIsland, pathCrosses, purgeTargets, pathPresets, verdict, onAir, pctLel } from './flam';
import { GUIDE_WORDS, NODES, KEY_ROWS, deviation, gradeSort, keyRow, rowsToText } from './hazop';
import { andGate, orGate, orApprox, evalTree, ductTree, eventTree, lopa, silOf, pfdAvg, treeSteps } from './fta';
import { lint, SAMPLE, BAD_SAMPLE, toText as rcaText, parseStore, BONES, emptyDoc } from './rca';
import { lelToVol, volToPpm, addMinutes, circleArea, FT, bypassDemand, FORMS, gradeForm } from './permit';
import { CARDS, DEFER, parseContacts } from './aid';

/** 레슨 전체 글자(굵게 ** 빼고) */
const all = (id: string) => {
  const out: string[] = [];
  const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(load(id));
  return out.join('\n').replace(/\*\*/g, '').replace(/\[\[([^\]]+)\]\]/g, '$1');
};

describe('위험성 행렬 (SF01)', () => {
  const t = all('SF01');
  it('3 × 4 = 12 높음 · 잣대 1~5 · 등급 경계', () => {
    expect(score(3, 4)).toBe(12); expect(grade(12)).toBe('high');
    expect(score(5, 5)).toBe(25);
    expect([grade(4), grade(5), grade(9), grade(10)]).toEqual(['low', 'mid', 'mid', 'high']);
    for (const s of ['1~4 낮음', '5~9 보통', '10~25 높음', '1 거의 없음 · 2 드묾 · 3 가끔 · 4 자주 · 5 매우 자주', '5 사망']) expect(t).toContain(s);
    expect(() => score(0, 3)).toThrow();
  });
  it('현장 표 12 · 10 · 8 · 6 과 등급', () => {
    const r = PRESETS.tank.rows.map(rate);
    expect(r.map((x) => `${x.score} ${x.grade}`)).toEqual(['12 high', '10 high', '8 mid', '6 mid']);
    expect(r[1].fatal).toBe(true);
    const f = text(card(load('SF01'), '탱크 청소의 위험성 평가표')).replace(/\*\*/g, '');
    for (const s of ['3 × 중대성 4 = 12 높음', '2 × 5 = 10 높음', '2 × 4 = 8 보통', '3 × 2 = 6 보통']) expect(f).toContain(s);
  });
  it('풀이 ①: 15 → 5 (66.7 %), 교육만 10 (33.3 %)', () => {
    const [a, b] = PRESETS.entry.rows.map(rate);
    expect(a.score).toBe(15); expect(a.after?.score).toBe(5); expect(a.after?.cut.toFixed(1)).toBe('66.7');
    expect(b.after?.score).toBe(10); expect(b.after?.grade).toBe('high'); expect(b.after?.cut.toFixed(1)).toBe('33.3');
    expect(reduction(15, 5).toFixed(1)).toBe('66.7');
    expect(text(card(load('SF01'), '풀이 ①'))).toContain('66.7 %');
  });
  it('풀이 ②: 다(12) → 가(10) → 나(8) → 라(5)', () => {
    const order = priority(PRESETS.four.rows).map((r) => `${r.hazard[0]}(${r.score})`).join(' → ');
    expect(order).toBe('다(12) → 가(10) → 나(8) → 라(5)');
    expect(text(card(load('SF01'), '풀이 ②'))).toContain('다(12) → 가(10) → 나(8) → 라(5)');
    expect(riskText(PRESETS.four.rows)).toContain('중대성 5 따로 검토');
  });
});

describe('LOTO 지점 (SF04)', () => {
  const t = all('SF04');
  it('정답표의 자리가 모두 그림에 있고, 제어 장치는 함정', () => {
    const ids = new Set(POINTS.map((p) => p.id));
    for (const s of SCENARIOS) for (const n of s.need) { expect(ids.has(n), n).toBe(true); expect(POINTS.find((p) => p.id === n)!.trap).toBeUndefined(); }
    expect(POINTS.filter((p) => p.trap).map((p) => p.id).sort()).toEqual(['ESD', 'HMI', 'LSLL-301', 'XV-001A']);
    expect(t).toContain('제어를 차단으로 착각 — 비상 정지·PLC 정지·인터록만 믿음');
    expect(new Set(POINTS.map((p) => `${p.x},${p.y}`)).size).toBe(POINTS.length);
  });
  it('펌프 교체: 전기·흡입·토출·배수·약품 — 레슨 현장 카드', () => {
    const f = text(card(load('SF04'), '순환 펌프 교체')).replace(/\*\*/g, '');
    for (const s of ['펌프 모터 차단기 잠금', '흡입 밸브·토출 밸브 닫고 잠금', '배수 밸브로 갇힌 물을 빼고', '약품(NaOH 등) 주입 펌프·라인도 차단', '사이트 절차서가 우선']) expect(f).toContain(s);
    const pump = SCENARIOS.find((s) => s.id === 'pump')!;
    const ok = gradeLoto(pump, new Set(pump.need));
    expect(ok.pass).toBe(true); expect(ok.hits).toBe(6);
    const trap = gradeLoto(pump, new Set([...pump.need.filter((n) => n !== 'DV-301'), 'ESD']));
    expect(trap.pass).toBe(false); expect(trap.marks['DV-301']).toBe('miss'); expect(trap.marks.ESD).toBe('trap');
    const extra = gradeLoto(pump, new Set([...pump.need, 'LV-301']));
    expect(extra.pass).toBe(true); expect(extra.marks['LV-301']).toBe('extra');
  });
  it('버너: 수동 밸브 + 블리드 + 공정 배기 입구 · 탱크: N2 퍼지 라인', () => {
    expect(t).toContain('이중 차단과 블리드');
    expect(t).toContain('공정 장비에서 들어오는 배기 입구');
    expect(SCENARIOS.find((s) => s.id === 'burner')!.need).toEqual(expect.arrayContaining(['HV-005', 'XV-002', 'XV-010']));
    expect(SCENARIOS.find((s) => s.id === 'tank')!.need).toContain('HV-402');
    expect(all('SF01')).toContain('N2 라인 잠금(SF04)');
  });
  it('잔류 에너지: 982 N(100 kgf) · 1,870 N(191 kgf) · 345 J · 231 s', () => {
    const a = cylinderForce(0.5, 50);
    expect(a.area.toFixed(6)).toBe('0.001963'); expect(Math.round(a.force)).toBe(982); expect(Math.round(a.kgf)).toBe(100);
    const b = cylinderForce(0.6, 63);
    expect(b.area.toFixed(6)).toBe('0.003117'); expect(Math.round(b.force)).toBe(1870); expect(Math.round(b.kgf)).toBe(191);
    expect(Math.round(capEnergy(2200, 560))).toBe(345);
    const d = dischargeTime(47, 2200, 560, 60);
    expect(d.tau.toFixed(1)).toBe('103.4'); expect(Math.round(d.t)).toBe(231);
    for (const s of ['982 N', '1,870 N', '191 kgf', '345 J', '231 s']) expect(t).toContain(s);
  });
});

describe('보호구 (SF03)', () => {
  const t = all('SF03');
  it('풀이 ①: APF 17.5 · 반면형 20 ppm × · 전면형 100 ppm ○ · 산소 17.5 % → 공기 공급식', () => {
    expect(needApf(35, 2)).toBe(17.5);
    expect(maxUse(APF.half, 2)).toBe(20); expect(maxUse(APF.full, 2)).toBe(100);
    expect(pickResp(20.5, 35, 2).pick).toBe('full');
    expect(pickResp(17.5, 35, 2).pick).toBe('supplied');
    expect(pickResp(20.9, 15, 2).pick).toBe('half');
    expect(pickResp(20.9, 150, 2).pick).toBe('supplied');
    for (const s of ['35 ÷ 2 = 17.5', '10 × 2 = 20 ppm', '50 × 2 = 100 ppm', '산소 17.5 % < 18 %']) expect(t).toContain(s);
  });
  it('산소 18 % ← 다른 기체 13.9 % · 장갑 2등급 90분 → 3켤레', () => {
    expect(o2After(0.139).toFixed(1)).toBe('18.0');
    expect(gloves(2, 90)).toBe(3); expect(gloves(4, 90)).toBe(1);
    expect(t).toContain('20.9 × (1 − 0.139) = 18.0 %');
    expect(t).toContain('최소 3켤레');
  });
  it('문제의 정답은 보기 안에 하나뿐 · 정답 글자가 레슨에 있다', () => {
    for (const task of TASKS) for (const s of task.slots) {
      expect(s.options.filter((o) => o === s.answer)).toHaveLength(1);
      expect(new Set(s.options).size).toBe(s.options.length);
    }
    for (const s of ['고글 + 안면 보호구', '산성 가스용 정화통 전면형 방독 마스크', '유기화합물용 갈색', '암모니아용 녹색', '아황산용 노란색', '할로겐용 · 황화수소용 · 시안화수소용 회색', '불산 투과 시간이 확인된 재질']) expect(t).toContain(s);
  });
  it('섞기는 같은 씨앗이면 같고, 원소를 잃지 않는다', () => {
    const xs = ['a', 'b', 'c', 'd'];
    expect(shuffle(xs, rng(7))).toEqual(shuffle(xs, rng(7)));
    expect([...shuffle(xs, rng(3))].sort()).toEqual(xs);
  });
});

describe('순서 카드', () => {
  it('카드 글자가 레슨 본문에 그대로 있다', () => {
    for (const d of DECKS) {
      const t = all(d.lesson);
      // HF 카드는 레슨 동사(멈춘다·씻는다…)를 명사구로 줄였다 — 핵심 낱말만 대조
      const keys = d.id === 'hf' ? ['알린다', '다량의 물', '칼슘 글루코네이트 겔', '의료기관', '보고'] : d.steps;
      for (const s of keys) expect(t.includes(s), `${d.lesson} «${s}»`).toBe(true);
    }
    expect(all('SF05')).toContain('차단 → 검전 → 접지 → 작업');
    expect(all('SF01')).toContain('제거 → 대체 → 공학적 → 관리적 → 보호구');
    expect(all('SF14')).toContain('알리고, 피하고, 막고, 돕는다');
  });
  it('채점', () => {
    const d = DECKS[0];
    expect(checkOrder(d, d.steps).perfect).toBe(true);
    const sw = [...d.steps]; [sw[0], sw[1]] = [sw[1], sw[0]];
    const r = checkOrder(d, sw);
    expect(r.right).toBe(d.steps.length - 2); expect(r.perfect).toBe(false);
  });
});

describe('연소 범위 삼각 선도 (SF06 · L25)', () => {
  const m = island('CH4');
  it('메탄: LFL 5 · UFL 15 · LOC 12 · 양론 9.50 % · LOC 어림 10 %', () => {
    expect([m.lfl, m.ufl, m.loc, m.z]).toEqual([5, 15, 12, 2]);
    expect(stoichInAir(2).toFixed(2)).toBe('9.50');
    expect(locEstimate(2, 5)).toBe(10);
    const t = all('L25');
    for (const s of ['9.50 %', '2 × 5.0 = 10 %', '메탄 5~15 %', 'O2 = 약 12 %']) expect(t).toContain(s);
    expect(all('SF06')).toContain('메탄의 폭발 하한은 약 5 vol%');
  });
  it('공기선 위 5~15 % 만 탄다 · LOC 아래는 섬이 없다 · 산소 부화 쪽은 범위 밖', () => {
    expect(inIsland(m, onAir(10))).toBe(true);
    expect(inIsland(m, onAir(4.9))).toBe(false);
    expect(inIsland(m, onAir(15.1))).toBe(false);
    expect(inIsland(m, { f: 6, o: 11.9 })).toBe(false);
    expect(inIsland(m, { f: 6, o: 12.1 })).toBe(true);
    expect(verdict(m, { f: 10, o: 40 })).toBe('enriched');
    expect(verdict(m, { f: 80, o: 30 })).toBe('invalid');
    expect(pctLel(1, 5)).toBe(20); expect(pctLel(1, 4.4).toFixed(1)).toBe('22.7');
  });
  it('연료 → 공기 바로는 섬을 관통 · N2 를 거치면 안 지난다', () => {
    const P = pathPresets(m);
    expect(pathCrosses(m, P.outDirect.pts[0], P.outDirect.pts[1])).toBe(true);
    expect(pathCrosses(m, P.outPurge.pts[0], P.outPurge.pts[1]) || pathCrosses(m, P.outPurge.pts[1], P.outPurge.pts[2])).toBe(false);
    expect(pathCrosses(m, P.inDirect.pts[0], P.inDirect.pts[1])).toBe(true);
    expect(pathCrosses(m, P.inPurge.pts[0], P.inPurge.pts[1]) || pathCrosses(m, P.inPurge.pts[1], P.inPurge.pts[2])).toBe(false);
    expect(all('L25')).toContain('연료 → 공기로 바로 가는 선은 섬을 관통');
  });
  it('퍼지 목표: OSFC 14.0 % · ISOC 12.8 % (직선 섬 기하 = LOC ÷ (z(1 − LOC/21)), z·LOC ÷ (z − LOC/100))', () => {
    const { osfc, isoc } = purgeTargets(m);
    expect(osfc.toFixed(1)).toBe('14.0'); expect(osfc).toBeCloseTo(12 / (2 * (1 - 12 / 21)), 10);
    expect(isoc.toFixed(1)).toBe('12.8'); expect(isoc).toBeCloseTo((2 * 12) / (2 - 0.12), 10);
  });
  it('프로판도 같은 작도(LFL 2.1 · UFL 9.5 · LOC 11.5 · z 5)', () => {
    const p = island('C3H8');
    expect([p.lfl, p.ufl, p.loc, p.z]).toEqual([2.1, 9.5, 11.5, 5]);
    expect(inIsland(p, onAir(5))).toBe(true);
  });
});

describe('HAZOP 연습 표 (SF10)', () => {
  const t = all('SF10');
  it('가이드워드 일곱 — 레슨 글자 그대로', () => {
    expect(GUIDE_WORDS.map((g) => g.ko)).toEqual(['없음', '증가', '감소', '부가', '부분', '반대', '기타']);
    expect(t).toContain('없음·증가·감소·부가(As well as)·부분(Part of)·반대·기타(Other than)');
    const q = NODES.find((n) => n.id === 'quench')!;
    expect(deviation(q.params[0], GUIDE_WORDS[0])).toBe('유량 없음');
    expect(t).toContain(q.intent);
  });
  it('«퀜치 유량 없음» 정답 줄의 항목이 현장 카드에 그대로 있다', () => {
    const row = keyRow('quench', 'flow', 'no')!;
    const f = text(card(load('SF10'), '퀜치 노드')).replace(/\*\*/g, '').replace(/\[\[([^\]]+)\]\]/g, '$1');
    for (const it of row.items.filter((i) => i.col !== 'trap')) expect(f.includes(it.text), it.text).toBe(true);
    expect(row.items.filter((i) => i.col === 'cause')).toHaveLength(4);
    const good = Object.fromEntries(row.items.map((i) => [i.text, i.col]));
    expect(gradeSort(row, good).right).toBe(row.items.length);
    expect(gradeSort(row, {}).right).toBe(0);
  });
  it('정답 줄의 노드·변수·가이드워드가 실제로 고를 수 있는 조합', () => {
    for (const r of KEY_ROWS) {
      const n = NODES.find((x) => x.id === r.node)!; const p = n.params.find((x) => x.id === r.param)!;
      expect(p.words).toContain(r.word);
      expect(r.items.some((i) => i.col === 'trap')).toBe(true);
    }
    expect(rowsToText([{ id: '1', node: 'quench', param: 'flow', word: 'no', cause: 'a', conseq: 'b', guard: 'c', rec: 'd' }])).toContain('이탈: 유량 없음');
  });
});

describe('FTA · ETA · LOPA (SF10 · SF11)', () => {
  const t = all('SF10');
  it('AND 0.1 × 0.01 = 0.001 · OR 0.1, 0.02 → 0.118 (합 0.12)', () => {
    expect(andGate([0.1, 0.01])).toBeCloseTo(0.001, 12);
    expect(orGate([0.1, 0.02])).toBeCloseTo(0.118, 12);
    expect(orApprox([0.1, 0.02])).toBeCloseTo(0.12, 12);
    expect(t).toContain('1 − 0.9 × 0.98 = 0.118');
  });
  it('풀이 ①: 덕트 과열 0.118 × 0.01 = 0.00118', () => {
    const v = evalTree(ductTree());
    expect(v).toBeCloseTo(0.00118, 12);
    expect(treeSteps(ductTree(), (x) => String(Number(x.toPrecision(4)))).join('\n')).toContain('0.118 × 0.01 = 0.00118');
    expect(t).toContain('0.118 × 0.01 = 0.00118');
  });
  it('ETA: 0.018 · 0.0014 · 0.0006 /년 (합 0.02)', () => {
    const e = eventTree(0.02, 0.9, 0.3);
    expect(e.detected).toBeCloseTo(0.018, 12); expect(e.dispersed).toBeCloseTo(0.0014, 12); expect(e.fire).toBeCloseTo(0.0006, 12);
    expect(e.sum).toBeCloseTo(0.02, 12);
    expect(t).toContain('0.02 × 0.1 × 0.3 = 0.0006 /년');
  });
  it('LOPA 풀이 ②: 0.2 × 0.1 = 0.02 → 0.005 → SIL 2 (200배)', () => {
    const r = lopa(0.2, [0.1], 1e-4);
    expect(r.now).toBeCloseTo(0.02, 12); expect(r.needPfd).toBeCloseTo(0.005, 12); expect(r.rrf).toBeCloseTo(200, 6); expect(r.sil).toBe(2);
    expect([silOf(0.05), silOf(0.005), silOf(0.0005), silOf(0.2)]).toEqual([1, 2, 3, 0]);
    expect(t).toContain('0.0001 ÷ 0.02 = 0.005');
  });
  it('SF11 PFD ≈ λT/2: 0.01 × 1 ÷ 2 = 0.005 (SIL 2) · 3년 0.015 (SIL 1)', () => {
    expect(pfdAvg(0.01, 1)).toBe(0.005); expect(silOf(pfdAvg(0.01, 3))).toBe(1);
    expect(all('SF11')).toContain('0.01 × 3 ÷ 2 = 0.015');
  });
});

describe('5 Why · 피시본 (SF15)', () => {
  const t = all('SF15');
  it('뼈 여섯 갈래 — 레슨 글자', () => {
    expect(t).toContain(BONES.join(' · '));
  });
  it('나쁜 5 Why: «부주의» · 추측 · «조심하라» 대책을 잡는다', () => {
    const l = lint(BAD_SAMPLE).map((x) => x.text).join('\n');
    expect(l).toContain('2번 답이 «사람»에서 멈췄어요');
    expect(l).toContain('3번 답이 «사람»에서 멈췄어요');
    expect(l).toContain('«사실 확인»으로 표시되지 않았어요');
    expect(l).toContain('대책이 «조심하라» 쪽');
    expect(t).toContain('작업자가 부주의했다');
    expect(t).toContain('작업자 안전 교육 강화, 주의 당부');
  });
  it('고쳐 쓴 예시는 «bad» 경고 없음 · 레슨 문장 그대로', () => {
    expect(lint(SAMPLE).filter((x) => x.level === 'bad')).toHaveLength(0);
    for (const w of SAMPLE.whys.slice(1)) expect(t.includes(w.a.replace(/\(.*\)$/, '').trim()), w.a).toBe(true);
    expect(t).toContain(SAMPLE.root);
    expect(rcaText(SAMPLE)).toContain('[사실 확인]');
  });
  it('저장 글자 — 이상한 값에 넘어지지 않는다', () => {
    expect(parseStore(null)).toEqual([]);
    expect(parseStore('{')).toEqual([]);
    expect(parseStore('[1,{"x":2}]')).toEqual([]);
    const back = parseStore(JSON.stringify([SAMPLE]));
    expect(back[0].title).toBe(SAMPLE.title);
    expect(parseStore(JSON.stringify([{ ...emptyDoc(), bones: {} }]))[0].bones.사람).toEqual([]);
  });
});

describe('허가서 (SF13 · SF11)', () => {
  it('6 %LEL = 0.30 vol% (3,000 ppm) · 15 %LEL = 0.75 vol% (7,500 ppm)', () => {
    expect(lelToVol(6, 5)).toBeCloseTo(0.3, 12); expect(volToPpm(lelToVol(6, 5))).toBeCloseTo(3000, 6);
    expect(lelToVol(15, 5)).toBeCloseTo(0.75, 12); expect(volToPpm(lelToVol(15, 5))).toBeCloseTo(7500, 6);
    expect(lelToVol(10, 4.4)).toBeCloseTo(0.44, 12);
    const t = all('SF13');
    for (const s of ['0.30 vol% = 3,000 ppm', '0.75 vol% = 7,500 ppm', '반경 11 m', '380.1 m²', '15:50', '16:20']) expect(t).toContain(s);
  });
  it('35 ft = 10.7 m · π × 11² = 380.1 m² · 15:20 + 30분 = 15:50, + 60분 = 16:20', () => {
    expect((35 * FT).toFixed(1)).toBe('10.7');
    expect(circleArea(11).toFixed(1)).toBe('380.1');
    expect(addMinutes('15:20', 30)).toBe('15:50'); expect(addMinutes('15:20', 60)).toBe('16:20'); expect(addMinutes('23:50', 20)).toBe('00:10');
  });
  it('바이패스 2주: 0.2 × 14 ÷ 365 = 0.0077 ≈ 평소 7.7년 치', () => {
    const d = bypassDemand(0.2, 14);
    expect(d.toFixed(4)).toBe('0.0077'); expect((d / 0.001).toFixed(1)).toBe('7.7');
    expect(all('SF11')).toContain('0.2 × 14 ÷ 365 = 0.0077');
    expect(all('SF11')).toContain('바이패스 = 허가 + 기간 + 보상 조치 + 원복 확인');
  });
  it('빈칸마다 정답이 보기 안에 하나, 보기는 서로 다르다 · 채점', () => {
    for (const f of FORMS) {
      for (const b of f.blanks) {
        expect(b.options.filter((o) => o === b.answer), b.id).toHaveLength(1);
        expect(new Set(b.options).size, b.id).toBe(b.options.length);
      }
      const all1 = Object.fromEntries(f.blanks.map((b) => [b.id, b.answer]));
      expect(gradeForm(f, all1).right).toBe(f.blanks.length);
    }
    expect(all('SF13')).toContain('허가서 = 위험 확인 + 대책 + 서명 + 종료 확인');
  });
});

describe('응급 절차 카드', () => {
  it('사이트 절차 우선 · 레슨 원칙 문장', () => {
    expect(DEFER).toContain('사이트 비상·의료 절차와 SDS 가 우선');
    const hf = all('SF08');
    for (const s of ['아프지 않아도, HF 가 닿았을지 모르면 — 즉시 씻고 즉시 알린다', '겔을 눈에 넣지 않는다', '억지로 토하게 하지 않는다', '추측하지 말고 아는 사실만']) expect(hf).toContain(s);
    expect(all('SF07')).toContain('바람이 불어오는 쪽');
    expect(all('SF12')).toContain('맨몸으로 들어가지 않는다');
    expect(all('SF14')).toContain('초기 진압이 안 되면 즉시 대피');
    for (const c of CARDS) { expect(c.steps.length).toBeGreaterThan(0); expect(c.lessons.length).toBeGreaterThan(0); }
  });
  it('연락처 저장 글자', () => {
    expect(parseContacts('[{"label":"a","value":"1"},{"x":1}]')).toEqual([{ label: 'a', value: '1' }]);
    expect(parseContacts('nope')).toEqual([]);
  });
});

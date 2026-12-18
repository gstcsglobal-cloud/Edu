// 측정 기록 템플릿(SE17·SE18)과 사이트 이전 체크리스트(SE19) — 레슨 숫자와 «빠진 조건» 알림을 다시 낸다.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  GAS_SAMPLE, WATER, WATER_SAMPLE, calib, checkGas, checkWater, dupDiff, fieldsOf, loadGd, parseRec, recordDre, recovery, ssMgL, toCsv, toText,
} from './record';
import { ALL_ITEMS, PHASES, SITE_FIRST, moveText, parseMove, progress } from './move';

const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => {
  if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' '));
  return r as T & { ok: true };
};
const lessonText = (id: string) => readFileSync(new URL(`../../content/subjects/semi/lessons/${id}.json`, import.meta.url), 'utf8');

describe('SE17 계산 — 레슨 숫자', () => {
  it('SS: 0.1250 → 0.1312 g, 200 mL → 6.2 mg → 31 mg/L', () => {
    const r = ok(ssMgL(0.125, 0.1312, 200));
    expect(r.dmg).toBeCloseTo(6.2, 6);
    expect(r.ss).toBeCloseTo(31, 6);
  });
  it('SS 퀴즈 4: 0.1180 → 0.1225 g, 250 mL → 18 mg/L', () => {
    expect(ok(ssMgL(0.118, 0.1225, 250)).ss).toBeCloseTo(18, 6);
  });
  it('SS 는 W₂ < W₁ 이면 거절', () => { expect(ssMgL(0.13, 0.12, 200).ok).toBe(false); });
  it('부하량: F 15 mg/L × 20 m³/일 = 300 g/일', () => { expect(ok(loadGd(15, 20)).gd).toBe(300); });
  it('검량선 풀이 ①: A = 0.012 + 0.180 C, 0.237, 10배 → 1.25 → 12.5 mg/L (절편 빼먹으면 ≈ 13.2)', () => {
    const r = ok(calib(0.012, 0.18, 0.237, 10));
    expect(r.cd).toBeCloseTo(1.25, 6);
    expect(r.c).toBeCloseTo(12.5, 6);
    expect(r.steps.join(' ')).toContain('13.2');
  });
  it('검량선 퀴즈 6: A = 0.010 + 0.200 C, 0.290, 5배 → 7.0 mg/L', () => { expect(ok(calib(0.01, 0.2, 0.29, 5)).c).toBeCloseTo(7, 6); });
  it('중복 풀이 ②: 12.5 · 13.5 → 약 7.7 %', () => { expect(ok(dupDiff(12.5, 13.5)).rel).toBeCloseTo(7.69, 2); });
  it('회수율 풀이 ②: 2.0 → 2.9 (첨가 1.0) → 90 % · 퀴즈 5: 3.0 → 4.6 (2.0) → 80 %', () => {
    expect(ok(recovery(2, 2.9, 1)).pct).toBeCloseTo(90, 6);
    expect(ok(recovery(3, 4.6, 2)).pct).toBeCloseTo(80, 6);
  });
});

describe('SE17 기록 칸 — 레슨 템플릿 글자', () => {
  it('묶음은 레슨의 시료·운전 상태·현장값·보관·분석·결과', () => {
    expect(WATER.map((g) => g.title)).toEqual(['시료', '운전 상태', '현장값', '보관', '분석', '결과']);
  });
  it('레슨 «꼭 적는 것»·템플릿의 낱말이 칸 이름에 있다', () => {
    const labels = fieldsOf('water').map((f) => f.label).join(' ');
    for (const w of ['시료 번호', '일시', '자리', '순간', '복합', '채취자', '용기', '보존', '운반 시간', '인수인계', '기관', '희석', '정량 범위', '정도 관리', '허가 조건', 'TISAB', '25 °C 보정'])
      expect(labels).toContain(w);
    const t = lessonText('SE17');
    for (const w of ['인수인계', '정량 범위', '정도 관리', '25 °C 보정', 'TISAB']) expect(t).toContain(w);
  });
});

describe('SE17 빠진 조건 알림', () => {
  it('빈 기록 → 시료 번호·일시·자리·순간/복합·채취자가 «빠짐»', () => {
    const need = checkWater({}).filter((h) => h.level === 'need').map((h) => h.field);
    expect(need).toEqual(expect.arrayContaining(['no', 'at', 'spot', 'kind', 'by']));
  });
  it('복합 시료인데 기간·방식이 없으면 빠짐, 적으면 사라짐', () => {
    expect(checkWater({ kind: '복합 시료(유량 비례)' }).some((h) => h.field === 'period' && h.level === 'need')).toBe(true);
    expect(checkWater({ kind: '복합 시료(유량 비례)', period: '24 h' }).some((h) => h.field === 'period')).toBe(false);
  });
  it('불소를 유리병에 담으면 알림(폴리에틸렌 병)', () => {
    expect(checkWater({ item: '불소(F)', container: '유리병' }).some((h) => h.field === 'container' && /폴리에틸렌/.test(h.text))).toBe(true);
    expect(checkWater({ item: '불소(F)', container: '폴리에틸렌 병' }).some((h) => h.field === 'container')).toBe(false);
  });
  it('COD 는 종류(CODMn·CODCr), 불소는 전체/용존이 없으면 빠짐', () => {
    expect(checkWater({ item: 'COD' }).some((h) => h.field === 'codType' && h.level === 'need')).toBe(true);
    expect(checkWater({ item: '불소(F)' }).some((h) => h.field === 'fForm' && h.level === 'need')).toBe(true);
  });
  it('pH·온도를 현장에서 안 적으면 알림 · 값에 단위가 없으면 빠짐', () => {
    expect(checkWater({}).some((h) => /현장에서 바로/.test(h.text))).toBe(true);
    expect(checkWater({ value: '12' }).some((h) => h.field === 'unit' && h.level === 'need')).toBe(true);
  });
  it('현장 간이 F 8 과 분석 14 가 다르면 차이 해석 알림(레슨 현장 카드)', () => {
    expect(checkWater({ item: '불소(F)', fField: '8', value: '14' }).some((h) => h.field === 'note' && /자유 F⁻/.test(h.text))).toBe(true);
  });
});

describe('SE18·SE09 배기 입·출구 기록 — DRE', () => {
  it('레슨 예제(SE09 풀이 ①): 200 SLM·5,000 ppm → 1,000 SLM·50 ppm = 95.0 %, 농도만 99.0 %', () => {
    const r = ok(recordDre(GAS_SAMPLE));
    expect(r.dre).toBeCloseTo(95.0, 6);
    expect(r.concOnly).toBeCloseTo(99.0, 6);
    expect(r.inAmt).toBeCloseTo(1.0, 9);
    expect(r.outAmt).toBeCloseTo(0.05, 9);
  });
  it('SE18 전문: DRE 99 %, 출구 양 ±20 % → 98.8 ~ 99.2 %', () => {
    const r = ok(recordDre({ qIn: '100', cIn: '10000', qOut: '100', cOut: '100', uOut: '20' }));
    expect(r.dre).toBeCloseTo(99, 6);
    expect(r.band!.lo).toBeCloseTo(98.8, 6);
    expect(r.band!.hi).toBeCloseTo(99.2, 6);
  });
  it('입·출구 습/건이나 기준 온도가 다르면 계산하지 않는다', () => {
    expect(recordDre({ ...GAS_SAMPLE, outWet: '습가스' }).ok).toBe(false);
    expect(recordDre({ ...GAS_SAMPLE, outT: '20 °C, 1 atm' }).ok).toBe(false);
    expect(checkGas({ ...GAS_SAMPLE, outWet: '습가스' }).some((h) => h.field === 'outWet' && h.level === 'need')).toBe(true);
  });
  it('출구 유량 없이는 DRE 를 내지 않는다(농도만 비교 금지)', () => {
    expect(recordDre({ ...GAS_SAMPLE, qOut: '' }).ok).toBe(false);
    expect(checkGas({ ...GAS_SAMPLE, qOut: '' }).some((h) => h.field === 'qOut')).toBe(true);
  });
  it('검출 한계 미만은 «≥» 최소 DRE · 한계 값이 없으면 빠짐', () => {
    const r = ok(recordDre({ ...GAS_SAMPLE, belowLod: '예', lod: '5' }));
    expect(r.atLeast).toBe(true);
    expect(r.dre).toBeCloseTo(99.5, 6);
    expect(checkGas({ ...GAS_SAMPLE, belowLod: '예' }).some((h) => h.field === 'lod' && h.level === 'need')).toBe(true);
  });
  it('설계 유량이면 알림', () => {
    expect(checkGas({ flowBy: '설계값(측정 아님)' }).some((h) => h.field === 'flowBy' && h.level === 'warn')).toBe(true);
  });
});

describe('내보내기·저장본', () => {
  it('CSV 는 머리줄 + 한 줄, 쉼표·따옴표는 감싼다', () => {
    const csv = toCsv('water', { ...WATER_SAMPLE, note: '가설: "착물", 확인 중' });
    const [head, row] = csv.split('\n');
    expect(head.split(',')[0]).toBe('시료 번호');
    expect(row).toContain('"가설: ""착물"", 확인 중"');
    expect(toCsv('gas', GAS_SAMPLE).split('\n')[1].endsWith(',95.00')).toBe(true);
  });
  it('글은 묶음 제목·빈칸·확인할 것을 담는다', () => {
    const t = toText('water', {});
    expect(t).toContain('■ 시료');
    expect(t).toContain('(빈칸)');
    expect(t).toContain('[빠짐]');
    expect(toText('gas', GAS_SAMPLE)).toContain('DRE(양 기준): 95 %');
  });
  it('저장본: 모르는 칸·글자 아닌 값·망가진 JSON 은 버린다', () => {
    expect(parseRec('water', JSON.stringify({ no: 'W-1', bogus: 'x', ph: 7 }))).toEqual({ no: 'W-1' });
    expect(parseRec('water', '{oops')).toEqual({});
    expect(parseRec('gas', null)).toEqual({});
  });
});

describe('SE19 사이트 이전 체크리스트', () => {
  it('항목 id 는 하나뿐, 모든 항목이 SE19 를 근거로 단다', () => {
    const ids = ALL_ITEMS.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const it of ALL_ITEMS) expect(it.refs).toContain('SE19');
  });
  it('단계는 SE19 의 판단 순서(가정 → 위험 → 허가·SOP → 시운전 실측 → 기준선 → 변경 관리)', () => {
    expect(PHASES.map((p) => p.id)).toEqual(['assume', 'risk', 'local', 'commission', 'baseline', 'moc']);
  });
  it('항목의 숫자는 SE19 본문에 있는 글자뿐', () => {
    const t = lessonText('SE19');
    const nums = ALL_ITEMS.flatMap((x) => x.text.match(/\d+(?:\.\d+)?/g) ?? []);
    for (const n of nums) expect(t).toContain(n);
  });
  it('«사이트 절차·제조사 매뉴얼 우선» 문구가 있다', () => {
    expect(SITE_FIRST).toBe('사이트 절차·제조사 매뉴얼 우선');
    expect(moveText({})).toContain(SITE_FIRST);
  });
  it('진행률·확인 기록 빈 칸 세기', () => {
    const p = progress({ hz: { done: true, home: '60 Hz', here: '50 Hz', who: '명판 확인' }, volt: { done: true, home: '', here: '', who: '' } });
    expect(p.done).toBe(2);
    expect(p.total).toBe(ALL_ITEMS.length);
    expect(p.unproved).toBe(1);
    expect(p.per.find((x) => x.id === 'assume')!.done).toBe(2);
  });
  it('저장본: 모르는 id·모양이 틀린 값은 버린다', () => {
    const s = parseMove(JSON.stringify({ hz: { done: true, home: 1, here: '50 Hz' }, nope: { done: true } }));
    expect(s).toEqual({ hz: { done: true, home: '', here: '50 Hz', who: '' } });
    expect(parseMove('not json')).toEqual({});
  });
});

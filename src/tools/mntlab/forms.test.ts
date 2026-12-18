// 윤활 점검표(MN06) · 센서별 PM 카드(MN09) · 보고서 템플릿(MN14·L35) — 레슨 숫자를 모듈로 다시 내고, 글이 레슨에서 왔는지 본다.
import { describe, it, expect } from 'vitest';
import { load, text, card } from '../../content/checks/_lesson';
import { allText } from '../../content/subjects/maint/checks/_mn';
import { fx } from './fmt';
import { LUBE_ITEMS, LUBE_GROUPS, vgRange, regrease, tenDegree, loadLube, emptyLube, tally, lubeCsv, lubeText, rowsOf, type LubeState } from './lube';
import { PM_CARDS, INTERVAL_TEXT, filterCards, RETURN_CHECKS, heaterCheck, mfcZero, flameTrend } from './pmcard';
import { REPAIR_FIELDS, PROPOSAL_FIELDS, checkReport, reportText, loadReport, emptyReport, EXAMPLE_REPAIR, EXAMPLE_PROPOSAL, payback, zeroChance, PHRASES } from './report';

const has = (hay: string, s: string) => expect(hay.includes(s), `«${s}» 가 레슨에 없음`).toBe(true);
const MN06 = allText(load('MN06'));
const MN09 = allText(load('MN09'));
const MN14 = allText(load('MN14'));
const MN13 = allText(load('MN13'));
const L35 = allText(load('L35'));
/** 굵게·용어 고리를 벗긴 글 — 화면 글은 마크다운 없이 쓴다 */
const plain = (t: string) => t.replace(/\*\*|\[\[|\]\]/g, '');

describe('윤활 점검표(MN06)', () => {
  it('ISO VG 46 → 41.4 ~ 50.6 mm²/s, 측정 52 는 폭 밖', () => {
    const r = vgRange(46, 52);
    if (!r.ok) throw new Error('fail');
    expect(fx(r.lo, 1)).toBe('41.4'); expect(fx(r.hi, 1)).toBe('50.6');
    expect(r.inRange).toBe(false); expect(fx(r.dev!, 1)).toBe('13.0');
    has(MN06, '46 × 0.9 = **41.4** ~ 46 × 1.1 = **50.6** mm²/s');
    const r2 = vgRange(46, 50.6); expect(r2.ok && r2.inRange).toBe(true);
    expect(vgRange(0).ok).toBe(false);
  });
  it('풀이 ①: G = 0.005 × 100 × 25 = 12.5 g → 1.25 g/번 → 10번', () => {
    const r = regrease(100, 25, 1.25);
    if (!r.ok) throw new Error('fail');
    expect(r.g).toBeCloseTo(12.5, 12); expect(r.presses).toBeCloseTo(10, 12);
    expect(r.steps.join('\n')).toContain('**12.5 g**'); expect(r.steps.join('\n')).toContain('**10번**');
    const ex = text(card(load('MN06'), '풀이 ①'));
    has(ex, '0.005 × 100 × 25 = **12.5 g**'); has(ex, '12.5 g ÷ 1.25 g/번 = **10번**');
    expect(regrease(-1, 25).ok).toBe(false);
  });
  it('풀이 ②: 70 °C 10,000 h → 85 °C 3,536 h · 60 °C 20,000 h', () => {
    const a = tenDegree(10000, 70, 85), b = tenDegree(10000, 70, 60);
    if (!a.ok || !b.ok) throw new Error('fail');
    expect(Math.round(a.life2)).toBe(3536); expect(fx(a.factor, 5)).toBe('0.35355');
    expect(Math.round(b.life2)).toBe(20000);
    const ex = text(card(load('MN06'), '풀이 ②'));
    has(ex, '**3,536 h**'); has(ex, '**20,000 h**'); has(ex, '0.35355');
  });
  it('점검 줄의 근거 카드가 MN06 에 실제로 있다 · 묶음이 정해진 것뿐', () => {
    const l = load('MN06');
    for (const it of LUBE_ITEMS) {
      expect(() => card(l, it.src), it.id).not.toThrow();
      expect(LUBE_GROUPS as readonly string[]).toContain(it.group);
    }
    expect(new Set(LUBE_ITEMS.map((x) => x.id)).size).toBe(LUBE_ITEMS.length);
    // 레슨 낱말 그대로
    for (const w of ['배출구(드레인)', '호환표', '산가', 'ISO 4406', '과불화폴리에테르(PFPE)', '저수위·저유량 보호', '같은 자리·같은 운전 상태', '번호가 **1 오르면 입자 수 상한이 약 2배**', '±10 % 넘게 변하면 원인 조사']) has(MN06, w);
  });
  it('저장 되읽기 · 집계 · CSV(쉼표·따옴표 감싸기) · 글(조치 먼저)', () => {
    expect(loadLube(null)).toEqual(emptyLube());
    expect(loadLube('not json')).toEqual(emptyLube());
    expect(loadLube('{"marks":{"temp":{"j":"bad","note":1}}}').marks).toEqual({});
    const st: LubeState = {
      head: { equip: '순환 펌프 모터(가상)', date: '2026-12-18', who: '' },
      marks: { temp: { j: 'act', note: '75 °C, 급유 뒤 "넉넉히"' }, grams: { j: 'warn', note: '' }, drain: { j: 'ok', note: '' }, c1: { j: 'ok', note: '' } },
      custom: [{ id: 'c1', point: '팬 베어링, 북쪽', look: '' }],
    };
    const back = loadLube(JSON.stringify(st));
    expect(back).toEqual(st);
    const t = tally(st);
    expect([t.act, t.warn, t.ok, t.none, t.total]).toEqual([1, 1, 2, LUBE_ITEMS.length - 3, LUBE_ITEMS.length + 1]);
    const csv = lubeCsv(st).split('\r\n');
    expect(csv).toHaveLength(LUBE_ITEMS.length + 2);
    expect(csv[1]).toContain('"75 °C, 급유 뒤 ""넉넉히"""');
    expect(csv[csv.length - 1]).toContain('"팬 베어링, 북쪽"');
    const txt = lubeText(st);
    expect(txt.indexOf('■ 조치')).toBeLessThan(txt.indexOf('■ 주의'));
    expect(txt).toContain('조치 1 · 주의 1 · 정상 2');
    expect(rowsOf(st)[rowsOf(st).length - 1].group).toBe('내가 더한 항목');
  });
});

describe('센서별 PM 카드(MN09)', () => {
  it('주기는 모든 카드가 «사이트 절차·제조사 매뉴얼» — 고정 주기 숫자가 없다', () => {
    for (const c of PM_CARDS) {
      expect(c.interval).toBe(INTERVAL_TEXT);
      const all = [c.what, c.trend, ...c.check, ...c.faults, c.safety ?? ''].join(' ');
      expect(all, c.id).not.toMatch(/\d+\s*(?:주|개월|달|년|일|시간|h)(?![a-z])/);
    }
    expect(INTERVAL_TEXT).toContain('사이트 절차·제조사 매뉴얼');
  });
  it('카드 글의 숫자·낱말이 MN09 에 있다', () => {
    for (const w of ['석영', '번아웃', '범프 테스트', '59.16 mV/pH', '95~105 %', '±15~30 mV', '점화 변압기', '«청소 후 회복값»', 'as-found', '성적서·유효기간', '맨손 지문 금지', 'R = V² ÷ P']) has(MN09, w);
    for (const c of PM_CARDS) expect(c.lessons).toContain('MN09');
    expect(RETURN_CHECKS).toHaveLength(8);
    for (const r of RETURN_CHECKS) has(plain(MN09), r.split(' — ')[0]);
  });
  it('검색·거르기', () => {
    expect(filterCards('', 'all')).toHaveLength(PM_CARDS.length);
    expect(filterCards('', 'burner').map((c) => c.id)).toEqual(['ign', 'ins', 'uv', 'nozzle']);
    expect(filterCards('드리프트', 'all').map((c) => c.id)).toContain('tc');
    expect(filterCards('Flame fail', 'all').map((c) => c.id)).toContain('uv');
    expect(filterCards('렌즈', 'analyzer')).toHaveLength(0);
    expect(filterCards('영점 MFC', 'all').map((c) => c.id)).toEqual(['mfc']);
  });
  it('히터: 220 V · 2.0 kW → 24.2 Ω, 24.0·24.4·28.0 → 셋째 15.7 % 높음', () => {
    const r = heaterCheck(220, 2000, [24.0, 24.4, 28.0]);
    if (!r.ok) throw new Error('fail');
    expect(fx(r.R, 1)).toBe('24.2');
    expect(fx(r.rows[2].pct, 1)).toBe('15.7'); expect(r.rows[2].flag).toContain('열화 후보');
    expect(r.rows[0].flag).toBe(''); expect(r.rows[1].flag).toBe('');
    has(MN09, '= **24.2 Ω**'); has(MN09, '= **15.7 %** 높다');
    const short = heaterCheck(220, 2000, [24.1, 24.3, 0.2]);
    expect(short.ok && short.rows[2].flag).toContain('단락');
  });
  it('MFC 영점 0.2 SLM: 2 SLM → 10 % · 20 SLM → 1 %', () => {
    const r = mfcZero(0.2, [2, 20]);
    if (!r.ok) throw new Error('fail');
    expect(r.rows.map((x) => fx(x.pct, 1))).toEqual(['10.0', '1.0']);
    has(MN09, '0.2 ÷ 2 × 100 = **10 %**'); has(MN09, '20 SLM이면 1 %');
  });
  it('풀이 ②: 80·75·70·65·60 %, 기준 30 %, 청소 50 % → 5.0 %p/주 · 10주 · 6주 · 연 약 9번', () => {
    const r = flameTrend([80, 75, 70, 65, 60], 30, 50);
    if (!r.ok) throw new Error('fail');
    expect(fx(r.rate, 1)).toBe('5.0'); expect(r.weeksToTrip).toBeCloseTo(10, 12); expect(r.interval).toBeCloseTo(6, 12);
    expect(fx(r.perYear, 2)).toBe('8.67'); expect(r.steps.join('\n')).toContain('약 **9번**');
    const ex = text(card(load('MN09'), '풀이 ②'));
    has(ex, '**5.0 %p/주**'); has(ex, '**10주**'); has(ex, '**6주**'); has(ex, '1년 약 **9번**');
    expect(flameTrend([60, 60], 30, 50).ok).toBe(false);
    expect(flameTrend([80, 70], 50, 40).ok).toBe(false);
  });
});

describe('보고서 템플릿(MN14 · L35)', () => {
  it('정비 보고서 뼈대 = MN14 의 여섯 칸 + L35 의 데이터·가설과 판별·검증', () => {
    const titles = REPAIR_FIELDS.map((f) => f.title).join(' ');
    for (const w of ['요약', '증상', '원인', '조치', '근거', '재발 방지', '데이터', '가설과 판별', '검증']) expect(titles).toContain(w);
    has(MN14, '요약(세 줄)');
    for (const w of ['증상', '원인', '조치', '근거', '재발 방지']) has(MN14, `**${w}**`);
    for (const w of ['가설과 판별', '검증', '재발 방지·수평 전개', '시정 계획']) has(L35, w);
    expect(PROPOSAL_FIELDS).toHaveLength(7);
    for (const w of ['제안(한 줄)', '문제(숫자)', '원인(증거)', '대안 비교', '효과(근거)', '위험과 대책']) has(MN14, w);
  });
  it('레슨 예 불러오기 — 세 줄 요약이 MN14 풀이 ② 글 그대로', () => {
    for (const k of ['sum1', 'sum2', 'sum3']) has(MN14, EXAMPLE_REPAIR.fields[k]);
    for (const k of ['p1', 'p2', 'p3', 'p6']) has(plain(MN14), EXAMPLE_PROPOSAL.fields[k]);
    const c = checkReport(EXAMPLE_REPAIR);
    expect(c.ready).toBe(true); expect(c.mustDone).toBe(c.mustTotal);
    expect(c.findings.filter((x) => x.level === 'warn').map((x) => x.field)).toEqual(expect.arrayContaining(['data', 'actPerm']));
    expect(checkReport(EXAMPLE_PROPOSAL).ready).toBe(true);
  });
  it('빈 보고서: 필수 칸·꼬리표가 «빠짐», 순서는 빠짐 → 주의 → 길잡이', () => {
    const c = checkReport(emptyReport());
    expect(c.ready).toBe(false); expect(c.mustDone).toBe(0);
    expect(c.findings.filter((x) => x.level === 'miss').map((x) => x.field)).toEqual(['sum1', 'sum2', 'sum3', 'symptom', 'cause', 'actNow', 'evidence', 'prevent', 'cause']);
    const lv = c.findings.map((x) => x.level);
    expect([...lv].sort((a, b) => ['miss', 'warn', 'tip'].indexOf(a) - ['miss', 'warn', 'tip'].indexOf(b))).toEqual(lv);
  });
  it('말투 점검 — L35 의 «피해야 할 말»과 MN14 약어', () => {
    const st = { ...emptyReport(), causeTag: 'est' as const, fields: { cause: '운전자가 N2를 과다하게 흘려서', sum3: '완전히 해결됨', symptom: 'CO 폭증, FF 잦음', evidence: 'MOC 후 좋아짐' } };
    const msgs = checkReport(st).findings.map((x) => x.msg).join('\n');
    for (const w of ['사람 탓', '완전히 해결', '폭증', '«FF»', '잦음', '«MOC»', '증상에 숫자', '근거에 전후 숫자', '판별 측정']) expect(msgs).toContain(w);
    // FFT 같은 낱말은 약어 경고가 아니다
    expect(checkReport({ ...emptyReport(), fields: { symptom: 'FFT 1× 우세 3.2 mm/s' } }).findings.map((x) => x.msg).join()).not.toContain('FF»');
    for (const w of ['완전히 해결됨', '폭증', '운전자가 N2를 과다하게 흘려서', '기준 초과']) has(L35, w);
    has(MN14, '약어(FF·MOC)는 풀어 쓰고');
    expect(PHRASES.length).toBeGreaterThan(5);
  });
  it('글 내보내기 — 첫 줄 뒤에 세 줄 요약, 꼬리표, 빈 칸은 «(비어 있음)»', () => {
    const t = reportText(EXAMPLE_REPAIR);
    const lines = t.split('\n');
    expect(lines[3]).toBe('■ 요약(세 줄)');
    expect(lines[4].startsWith('① 3호기 Flame Fail')).toBe(true);
    expect(t).toContain('원인 (확인 — 판별 측정으로)');
    expect(t).toContain('(비어 있음)');
    expect(t).not.toContain('시정 계획'); // 선택 칸은 비면 뺀다
    expect(reportText(EXAMPLE_PROPOSAL)).toContain('7. 일정·담당(부서)·효과 확인 방법');
  });
  it('저장 되읽기 — 이상한 값은 버린다', () => {
    expect(loadReport(null)).toEqual(emptyReport());
    expect(loadReport('{"kind":"x","audience":"boss","causeTag":"maybe","fields":{"sum1":"a","n":3}}')).toEqual({ ...emptyReport(), fields: { sum1: 'a' } });
    expect(loadReport(JSON.stringify(EXAMPLE_PROPOSAL))).toEqual(EXAMPLE_PROPOSAL);
  });
  it('풀이 ①: 42건·시범 7 → 2·30만원·1,800만원 → 12건 · 900만원/년 · 2.0년 · 절반 450 · 4.0년', () => {
    const r = payback({ yearly: 42, pilotBefore: 7, pilotAfter: 2, costPer: 30, invest: 1800 });
    if (!r.ok) throw new Error('fail');
    expect(r.after).toBeCloseTo(12, 12); expect(r.saving).toBeCloseTo(900, 9);
    expect(fx(r.years, 1)).toBe('2.0'); expect(r.halfSaving).toBeCloseTo(450, 9); expect(fx(r.halfYears, 1)).toBe('4.0');
    const ex = text(card(load('MN14'), '풀이 ①'));
    has(ex, '**12건/년**'); has(ex, '**900만원/년**'); has(ex, '**2.0년**'); has(ex, '**450만원/년**'); has(ex, '**4.0년**');
    expect(payback({ yearly: 42, pilotBefore: 2, pilotAfter: 2, costPer: 30, invest: 1800 }).ok).toBe(false);
  });
  it('풀이 ②: 30일 12건 → 평균 2.5일, 14일 0건 우연 e^(−5.6) = 0.0037 · 5 % 판정 기간 7.5일(MN13)', () => {
    const r = zeroChance(30, 12, 14);
    if (!r.ok) throw new Error('fail');
    expect(r.mean).toBe(2.5); expect(fx(r.p, 4)).toBe('0.0037'); expect(fx(r.p * 100, 1)).toBe('0.4'); expect(fx(r.t5, 1)).toBe('7.5');
    has(MN14, 'e^(−5.6) = **0.0037**'); has(MN14, '약 **0.4 %**'); has(MN13, '**7.5일**');
    expect(r.steps.join('\n')).toContain('넘었다');
    expect(zeroChance(30, 0, 14).ok).toBe(false);
  });
});

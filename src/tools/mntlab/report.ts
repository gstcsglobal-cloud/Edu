// 보고서 템플릿(MN14 · chem L35 확장) — 칸 정의·빠진 칸 검사·말투 점검·글로 내보내기·근거 숫자 도우미.
// 뼈대: MN14 정비 보고서(요약 세 줄 → 증상 → 원인 → 조치 → 근거 → 재발 방지)에 L35 의 데이터 기준·가설과 판별·검증·시정 계획을 더했다.
// 개선 제안서는 MN14 현장 카드의 일곱 칸. 숫자 도우미는 MN14 풀이 ①·② 그대로(회수 기간, «조치 뒤 0건»의 우연 확률).
import { f, fx, pos, fin, type Fail } from './fmt';

export type Kind = 'repair' | 'proposal';
export type Need = 'must' | 'should' | 'opt';
export type Audience = '' | 'customer' | 'hq' | 'peer';
export type CauseTag = '' | 'fact' | 'est' | 'assume' | 'unknown';

export interface Field { id: string; title: string; hint: string; need: Need; src: string; rows?: number }

export const KINDS: readonly { v: Kind; label: string }[] = [{ v: 'repair', label: '정비 보고서' }, { v: 'proposal', label: '개선 제안서' }];

export const REPAIR_FIELDS: readonly Field[] = [
  { id: 'sum1', title: '요약 ① 무슨 일', hint: '설비·증상·영향 — 숫자로(예: «30일간 12회»)', need: 'must', src: 'MN14', rows: 2 },
  { id: 'sum2', title: '요약 ② 원인과 조치', hint: '원인(확인/추정)과 한 일', need: 'must', src: 'MN14', rows: 2 },
  { id: 'sum3', title: '요약 ③ 지금 상태와 남은 일', hint: '지금 숫자, 감시·수평 전개 등 남은 일', need: 'must', src: 'MN14', rows: 2 },
  { id: 'symptom', title: '증상·영향', hint: '경보 이름·시각·값, 언제부터, 무엇에 영향', need: 'must', src: 'MN14 · L35' },
  { id: 'data', title: '데이터 — 숫자의 기준', hint: '단위 · 건가스/습가스 · O₂ 기준 · 계기와 시각(순간값/평균) · 불확도(±)', need: 'should', src: 'L35' },
  { id: 'hypo', title: '가설과 판별', hint: '후보 원인마다 그것을 가려낸 측정과 결과', need: 'should', src: 'L35' },
  { id: 'cause', title: '원인', hint: '왜–왜–왜, 고칠 수 있는 «구조»에서 멈춘다. 아래에서 꼬리표를 고른다', need: 'must', src: 'MN14 · L35' },
  { id: 'actNow', title: '조치 — 즉시', hint: '무엇을, 어떤 부품으로, 몇 시간 · 위험과 영향을 멈춘 것', need: 'must', src: 'MN14 · L35' },
  { id: 'actPerm', title: '조치 — 항구', hint: '같은 원인이 다시 못 생기게 구조를 바꾼 것', need: 'should', src: 'L35' },
  { id: 'evidence', title: '근거', hint: '전후 숫자(같은 조건)·사진·트렌드 — 떼어 낸 부품도 증거', need: 'must', src: 'MN14' },
  { id: 'verify', title: '검증', hint: '무엇을 · 어느 조건에서 · 얼마 동안 · 어떤 판정선(결과를 보기 전에 정한다)', need: 'should', src: 'L35' },
  { id: 'prevent', title: '재발 방지·수평 전개', hint: '바꾼 것, 같은 구성의 다른 설비에 할 일', need: 'must', src: 'MN14 · L35' },
  { id: 'plan', title: '시정 계획', hint: '항목마다 무엇을 · 언제까지 · 어느 부서가(개인 이름 말고) · 어떻게 확인', need: 'opt', src: 'L35' },
  { id: 'attach', title: '첨부(사진·데이터)', hint: '전후 같은 각도 · 크기 기준 · 가까이+멀리 · 파일 이름에 날짜·설비·부위 · 보안 규정 확인', need: 'opt', src: 'MN14' },
];

export const PROPOSAL_FIELDS: readonly Field[] = [
  { id: 'p1', title: '제안(한 줄)', hint: '무엇을 바꾸자 — 투자와 회수 기간까지 한 줄', need: 'must', src: 'MN14', rows: 2 },
  { id: 'p2', title: '문제(숫자)', hint: '건수·건당 비용·연간 손실(파레토 순위 — MN12)', need: 'must', src: 'MN14' },
  { id: 'p3', title: '원인(증거)', hint: '분해 사진·위치·성분·간격 기록', need: 'must', src: 'MN14' },
  { id: 'p4', title: '대안 비교', hint: '대안마다 비용·효과·위험(그대로 두기도 한 대안)', need: 'must', src: 'MN14' },
  { id: 'p5', title: '효과(근거)', hint: '시범 결과 → 전체 어림, 효과가 절반일 때도 계산', need: 'must', src: 'MN14' },
  { id: 'p6', title: '위험과 대책', hint: '무엇이 나빠질 수 있나, 시범 때 무엇을 확인하나, 변경 관리', need: 'must', src: 'MN14' },
  { id: 'p7', title: '일정·담당(부서)·효과 확인 방법', hint: '무엇을 언제, 어떤 숫자로 확인할지', need: 'must', src: 'MN14' },
];

export const fieldsOf = (k: Kind) => (k === 'repair' ? REPAIR_FIELDS : PROPOSAL_FIELDS);

export const AUDIENCE: readonly { v: Exclude<Audience, ''>; label: string; tips: string[] }[] = [
  { v: 'customer', label: '고객', tips: ['영향: 처리가 멈춘 시간, 지금 정상인가', '원인은 이해할 수 있는 말로, 재발 방지와 일정', '확인되지 않은 것은 단정하지 않는다 — «조사 중, ○일까지 회신»', '다른 고객·다른 사이트의 정보는 넣지 않는다'] },
  { v: 'hq', label: '본사·설계', tips: ['설비 형식·소프트웨어 버전·운전 조건, 원자료(트렌드·사진·떼어 낸 부품)', '«같은 일이 다른 설비에서도 날 수 있나» — 설계 개선·부품 변경 요청', '수평 전개 요청: 같은 구성의 다른 설비 점검'] },
  { v: 'peer', label: '현장 동료', tips: ['어떻게 찾았나(MN13 순서), 무엇을 했나(단계·부품·토크·시간), 주의할 점', '→ SOP 개정·원 포인트 레슨(OPL)으로 이어진다'] },
];

export const CAUSE_TAGS: readonly { v: Exclude<CauseTag, ''>; label: string; suffix: string }[] = [
  { v: 'fact', label: '확인', suffix: '(확인 — 판별 측정으로)' },
  { v: 'est', label: '추정', suffix: '(추정)' },
  { v: 'assume', label: '가정', suffix: '(가정 — 실측 없음)' },
  { v: 'unknown', label: '모름', suffix: '(모른다 — 확인 예정)' },
];

export interface ReportState {
  kind: Kind; title: string; equip: string; date: string; audience: Audience; causeTag: CauseTag;
  fields: Record<string, string>;
}
export const STORE_REPORT = 'mntlab.report.v1';
export const emptyReport = (kind: Kind = 'repair'): ReportState => ({ kind, title: '', equip: '', date: '', audience: '', causeTag: '', fields: {} });

const s = (v: unknown) => (typeof v === 'string' ? v : '');
export function loadReport(raw: string | null): ReportState {
  if (!raw) return emptyReport();
  try {
    const v = JSON.parse(raw) as Partial<ReportState>;
    if (!v || typeof v !== 'object') return emptyReport();
    const kind: Kind = v.kind === 'proposal' ? 'proposal' : 'repair';
    const audience: Audience = AUDIENCE.some((a) => a.v === v.audience) ? (v.audience as Audience) : '';
    const causeTag: CauseTag = CAUSE_TAGS.some((t) => t.v === v.causeTag) ? (v.causeTag as CauseTag) : '';
    const fields: Record<string, string> = {};
    if (v.fields && typeof v.fields === 'object') for (const [k, x] of Object.entries(v.fields)) if (typeof x === 'string') fields[k] = x;
    return { kind, title: s(v.title), equip: s(v.equip), date: s(v.date), audience, causeTag, fields };
  } catch { return emptyReport(); }
}

// ───────────── 빠진 칸·말투 점검 ─────────────

export type Level = 'miss' | 'warn' | 'tip';
export interface Finding { level: Level; field: string; msg: string }

/** L35 «피해야 할 말» · MN14 «약어는 풀어 쓴다» — 낱말 → 바꿀 방향 */
export const PHRASES: readonly { re: RegExp; word: string; fix: string }[] = [
  { re: /완전히\s*해결/, word: '완전히 해결', fix: '«조치 뒤 같은 조건에서 ~가 판정선 안 — 계속 감시 중»처럼 숫자와 감시로(L35)' },
  { re: /폭증|급증/, word: '폭증', fix: '숫자와 기준으로 — 가능하면 양(g/h)(L35)' },
  { re: /많이\s*나빠|크게\s*나빠/, word: '많이 나빠짐', fix: '얼마에서 얼마로, 무슨 기준인지 숫자로(L35)' },
  { re: /잦음|자주\s*발생/, word: '잦음', fix: '«30일간 12회»처럼 건수와 기간으로(MN14 풀이 ②)' },
  { re: /대부분/, word: '대부분', fix: '«12회 중 10회»처럼 숫자로(MN14 풀이 ②)' },
  { re: /적당히/, word: '적당히', fix: '숫자 기준으로 — «토크 ○ N·m(제조사 값)»(MN14 SOP)' },
  { re: /운전자가|작업자\s*실수|작업자가\s*잘못|부주의|실수로/, word: '사람 탓', fix: '사람이 아니라 «구조»를 — 왜 그 실수가 가능했나(L35)' },
  { re: /(^|[^A-Za-z])FF([^A-Za-z]|$)/, word: 'FF', fix: '약어는 풀어 쓴다 → «Flame Fail»(MN14)' },
  { re: /(^|[^A-Za-z])MOC([^A-Za-z]|$)/, word: 'MOC', fix: '약어는 풀어 쓴다 → «변경 관리»(MN14)' },
  { re: /위반|책임\s*소재/, word: '위반·책임', fix: '법적 판단은 쓰지 않거나 담당 부서 판단으로(L35)' },
  { re: /기준\s*초과/, word: '기준 초과', fix: '무슨 기준, 어떤 측정 방법의 값인지(감시용 연속 분석기 값과 공식 측정은 다를 수 있다 — L35)' },
];

const hasDigit = (t: string) => /\d/.test(t);

export function checkReport(st: ReportState): { findings: Finding[]; mustDone: number; mustTotal: number; ready: boolean } {
  const fs = fieldsOf(st.kind);
  const val = (id: string) => (st.fields[id] ?? '').trim();
  const out: Finding[] = [];
  const must = fs.filter((x) => x.need === 'must');
  let mustDone = 0;
  for (const x of fs) {
    const v = val(x.id);
    if (!v) {
      if (x.need === 'must') out.push({ level: 'miss', field: x.id, msg: `«${x.title}» 칸이 비었어요.` });
      else if (x.need === 'should') out.push({ level: 'warn', field: x.id, msg: `«${x.title}» 칸이 비었어요(${x.src} 권장).` });
    } else if (x.need === 'must') mustDone++;
  }
  if (!st.equip.trim()) out.push({ level: 'warn', field: 'equip', msg: '설비 칸이 비었어요(가상 이름·설비 내 위치로 — 실명·S/N 은 넣지 않아요).' });
  if (st.kind === 'repair') {
    if (!st.causeTag) out.push({ level: 'miss', field: 'cause', msg: '원인에 «확인/추정/가정/모름» 꼬리표를 골라요(L35).' });
    if ((st.causeTag === 'est' || st.causeTag === 'assume') && !val('hypo')) out.push({ level: 'warn', field: 'hypo', msg: '추정·가정이면 «어떤 판별 측정으로 사실이 될지»를 가설과 판별 칸에(L35).' });
    if (val('symptom') && !hasDigit(val('symptom'))) out.push({ level: 'warn', field: 'symptom', msg: '증상에 숫자(값·시각·건수)가 없어요.' });
    if (val('evidence') && !hasDigit(val('evidence'))) out.push({ level: 'warn', field: 'evidence', msg: '근거에 전후 숫자가 없어요 — «고쳤다»고 말할 근거가 숫자예요.' });
    if (val('verify') && !hasDigit(val('verify'))) out.push({ level: 'warn', field: 'verify', msg: '검증 칸에 판정선·기간 숫자가 없어요(미리 정한다).' });
    if (val('sum1') && !hasDigit(val('sum1'))) out.push({ level: 'tip', field: 'sum1', msg: '요약 ①에 숫자가 있으면 첫 줄만 읽어도 크기를 알아요.' });
  } else {
    if (val('p5') && !/절반/.test(val('p5'))) out.push({ level: 'tip', field: 'p5', msg: '효과가 절반일 때의 회수 기간도 함께 쓰면 보수적인 판단을 돕는다(MN14 풀이 ①).' });
    if (val('p2') && !hasDigit(val('p2'))) out.push({ level: 'warn', field: 'p2', msg: '문제 칸에 건수·비용 숫자가 없어요.' });
  }
  for (const x of fs) {
    const v = val(x.id);
    if (!v) continue;
    for (const p of PHRASES) if (p.re.test(v)) out.push({ level: 'warn', field: x.id, msg: `«${x.title}»의 «${p.word}» → ${p.fix}` });
  }
  const order: Record<Level, number> = { miss: 0, warn: 1, tip: 2 };
  out.sort((a, b) => order[a.level] - order[b.level]);
  return { findings: out, mustDone, mustTotal: must.length, ready: !out.some((x) => x.level === 'miss') };
}

/** 글로 내보내기 — 첫 세 줄이 결론(MN14). 빈 칸은 «(비어 있음)»으로 남겨 빠진 것이 보이게 */
export function reportText(st: ReportState): string {
  const fs = fieldsOf(st.kind);
  const v = (id: string) => (st.fields[id] ?? '').trim();
  const kindLabel = KINDS.find((k) => k.v === st.kind)!.label;
  const aud = AUDIENCE.find((a) => a.v === st.audience)?.label;
  const lines = [`[${kindLabel}] ${st.title.trim() || '(제목)'}`, [st.equip.trim() || '(설비)', st.date.trim() || '(날짜)', aud ? `읽는 사람: ${aud}` : ''].filter(Boolean).join(' · '), ''];
  if (st.kind === 'repair') {
    const tag = CAUSE_TAGS.find((t) => t.v === st.causeTag);
    lines.push('■ 요약(세 줄)');
    lines.push(`① ${v('sum1') || '(비어 있음)'}`, `② ${v('sum2') || '(비어 있음)'}`, `③ ${v('sum3') || '(비어 있음)'}`, '');
    let n = 1;
    for (const x of fs.filter((y) => !y.id.startsWith('sum'))) {
      const body = v(x.id);
      if (!body && x.need === 'opt') continue;
      lines.push(`${n++}. ${x.title}${x.id === 'cause' && tag ? ` ${tag.suffix}` : ''}`);
      lines.push(...(body || '(비어 있음)').split('\n').map((l) => `   ${l}`));
    }
  } else {
    fs.forEach((x, i) => {
      lines.push(`${i + 1}. ${x.title}`);
      lines.push(...(v(x.id) || '(비어 있음)').split('\n').map((l) => `   ${l}`));
    });
  }
  lines.push('', '(실제 보고는 사이트 절차·회사 양식 우선 · 실명·고객사·S/N 은 보안 규정대로)');
  return lines.join('\n');
}

// ───────────── 레슨 예(가상) 불러오기 ─────────────

/** MN14 풀이 ② — 흩어진 메모를 세 줄 요약으로(3호기 Flame Fail, 가상) */
export const EXAMPLE_REPAIR: ReportState = {
  kind: 'repair', title: 'Flame Fail 반복 — 공정 N₂ 퍼지 시간대(가상 예 · MN14 풀이 ②)', equip: '3호기(가상)', date: '', audience: 'hq', causeTag: 'fact',
  fields: {
    sum1: '3호기 Flame Fail 30일간 12회, 그중 10회가 공정 N₂ 퍼지 시간대(시간당 25배)',
    sum2: '퍼지 직후 화염 신호가 먼저 떨어짐을 트렌드로 확인(렌즈 오염 아님) — 퍼지 시간대 화력 하한 조정(변경 관리 승인)',
    sum3: '조치 후 14일 0회(퍼지 포함, 효과 없을 때 우연 확률 약 0.4 %) · 감시 계속 · 같은 구성 2대 수평 전개 예정',
    symptom: 'Flame Fail 30일간 12회(조치 전 평균 간격 2.5일). 12회 중 10회가 공정 N₂ 퍼지 시간대.',
    hypo: '렌즈 오염? → 렌즈 깨끗함, 화염 신호 평소 정상 — 지움\n퍼지 때 작은 화력이 흔들림? → 퍼지 때 화염 신호 출렁임을 트렌드로 확인',
    cause: '퍼지 때 작은 화력이 흔들린 것으로 판별(퍼지 직후 화염 신호가 먼저 떨어짐 — 트렌드)',
    actNow: '퍼지 시간대 화력 하한 조정(변경 관리 승인)',
    evidence: '조치 후 14일 0회. 효과가 없는데 14일 0건일 확률 = e^(−14 ÷ 2.5) = e^(−5.6) ≈ 0.4 %',
    verify: '판정 기간 7.5일(5 % 기준, 결과 보기 전에 정함)을 넘었다 — 그 14일에 퍼지가 평소처럼 있었는지 함께 적는다',
    prevent: '감시 계속 · 같은 구성 2대 수평 전개 예정',
  },
};

/** MN14 현장 카드 — 반복 고장 개선 제안서 한 장(가상 단가, 만원) */
export const EXAMPLE_PROPOSAL: ReportState = {
  kind: 'proposal', title: '순환수 노즐 형식 변경(가상 예 · MN14)', equip: '순환수 노즐(가상)', date: '', audience: 'hq', causeTag: '',
  fields: {
    p1: '순환수 노즐을 막힘에 강한 형식으로 바꾸자 — 투자 1,800만원, 회수 2.0년',
    p2: '노즐 막힘 1년 42건(BM 건수 1위 — MN12 파레토), 건당 30만원 → 1,260만원/년',
    p3: '막힌 노즐 분해 사진, 막힘 위치·파우더 성분, 막힘 간격 기록',
    p4: '① 그대로 + 세척 주기 단축 ② 노즐 형식 변경 ③ 상류 필터 강화 — 각각 비용·효과·위험',
    p5: '시범 2대 3개월 7 → 2건 → 전체 42 → 12건 어림, 절감 900만원/년·회수 2.0년. 효과가 절반이어도 450만원/년·4.0년',
    p6: '분사 모양이 바뀌어 처리 성능이 달라질 위험 → 시범 때 출구 농도·차압 확인, 변경 관리',
    p7: '적용 후 6개월 동안 전체 건수로 효과를 다시 확인',
  },
};

// ───────────── 근거 숫자 도우미(MN14 풀이 그대로) ─────────────

/** 개선 제안: 시범 비율로 연간 건수 어림 → 절감액·단순 회수 기간, 효과 절반일 때도 */
export function payback(i: { yearly: number; pilotBefore: number; pilotAfter: number; costPer: number; invest: number }):
  { ok: true; after: number; cut: number; saving: number; years: number; halfSaving: number; halfYears: number; steps: string[] } | Fail {
  const errors: string[] = [];
  if (!pos(i.yearly)) errors.push('연간 건수는 0보다 큰 수예요.');
  if (!pos(i.pilotBefore)) errors.push('시범 전 건수는 0보다 큰 수예요.');
  if (!fin(i.pilotAfter) || i.pilotAfter < 0) errors.push('시범 후 건수는 0 이상의 수예요.');
  if (!pos(i.costPer)) errors.push('건당 비용은 0보다 큰 수예요.');
  if (!pos(i.invest)) errors.push('투자비는 0보다 큰 수예요.');
  if (errors.length) return { ok: false, errors };
  if (i.pilotAfter >= i.pilotBefore) return { ok: false, errors: ['시범 뒤 건수가 줄지 않았어요 — 절감이 없어 회수 기간을 낼 수 없어요.'] };
  const after = (i.yearly * i.pilotAfter) / i.pilotBefore;
  const cut = i.yearly - after;
  const saving = cut * i.costPer;
  const years = i.invest / saving;
  const halfSaving = saving / 2, halfYears = i.invest / halfSaving;
  return {
    ok: true, after, cut, saving, years, halfSaving, halfYears,
    steps: [
      `개선 후 = ${f(i.yearly)} × ${f(i.pilotAfter)} ÷ ${f(i.pilotBefore)} = **${f(after, 1)}건/년**`,
      `줄어드는 건수 = ${f(i.yearly)} − ${f(after, 1)} = ${f(cut, 1)}건 → 절감 = ${f(cut, 1)} × ${f(i.costPer)} = **${f(saving, 1)}/년**`,
      `단순 회수 기간 = ${f(i.invest)} ÷ ${f(saving, 1)} = **${fx(years, 1)}년**`,
      `효과 절반: 절감 ${f(halfSaving, 1)}/년 → 회수 ${f(i.invest)} ÷ ${f(halfSaving, 1)} = **${fx(halfYears, 1)}년**`,
    ],
  };
}

/** 조치 뒤 0건: 효과가 없는데도 t 일 동안 0건일 확률 = e^(−t ÷ 평균 간격)(포아송) · 5 % 판정 기간 = 평균 간격 × ln 20 */
export function zeroChance(daysBefore: number, countBefore: number, daysAfter: number):
  { ok: true; mean: number; p: number; t5: number; steps: string[] } | Fail {
  const errors: string[] = [];
  if (!pos(daysBefore)) errors.push('조치 전 기간은 0보다 큰 수(일)예요.');
  if (!pos(countBefore)) errors.push('조치 전 건수는 0보다 큰 수예요.');
  if (!fin(daysAfter) || daysAfter < 0) errors.push('조치 후 기간은 0 이상의 수(일)예요.');
  if (errors.length) return { ok: false, errors };
  const mean = daysBefore / countBefore;
  const p = Math.exp(-daysAfter / mean);
  const t5 = mean * Math.log(20);
  return {
    ok: true, mean, p, t5,
    steps: [
      `평균 간격 = ${f(daysBefore)} ÷ ${f(countBefore)} = **${f(mean, 2)}일**`,
      `우연히 0건일 확률 = e^(−${f(daysAfter)} ÷ ${f(mean, 2)}) = e^(−${f(daysAfter / mean, 2)}) = **${fx(p, 4)}** (약 ${fx(p * 100, 1)} %)`,
      `5 % 판정 기간 = ${f(mean, 2)} × ln 20 = ${f(mean, 2)} × ${fx(Math.log(20), 3)} = **${fx(t5, 1)}일** — ${daysAfter >= t5 ? '넘었다' : '아직 못 미친다'}`,
    ],
  };
}

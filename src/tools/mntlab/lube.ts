// 윤활 점검표(MN06) — 점검 자리·볼 것·판정(정상/주의/조치)·메모. 글은 MN06 레슨 문장에서만 가져온다(숫자 기준은 레슨이 준 것뿐).
// 도우미 계산 셋도 레슨 풀이 그대로: ISO VG 허용 폭(±10 %), 재급유량 G = 0.005·D·B, «10 °C 에 절반» 경험 규칙.
import { f, fx, pos, fin, type Fail } from './fmt';

export type Judge = '' | 'ok' | 'warn' | 'act';
export const JUDGE_LABEL: Record<Exclude<Judge, ''>, string> = { ok: '정상', warn: '주의', act: '조치' };

export interface LubeItem {
  id: string;
  group: string;
  /** 점검 자리(무엇을) */ point: string;
  /** 볼 것·확인 방법 */ look: string;
  /** 판정 길잡이 — 레슨 문장에서 */ ok: string; warn: string; act: string;
  /** 근거 레슨 카드 */ src: string;
}

export const LUBE_GROUPS = ['그리스 베어링(모터·팬)', '기름 윤활·윤활유 분석', '특수 환경', '기록'] as const;

const G = LUBE_GROUPS;
/** MN06 의 현장 카드·심화·전문 카드에서 뽑은 점검 줄. 기준값이 레슨에 없으면 «평소·제조사 값과 비교»라고만 쓴다. */
export const LUBE_ITEMS: readonly LubeItem[] = [
  { id: 'temp', group: G[0], point: '베어링 온도', look: '평소 추세와 비교(같은 운전 상태). 그리스를 넣은 뒤라면 그 전후를 본다.',
    ok: '평소 범위', warn: '급유 뒤 평소보다 오름 — 그리스 과다(교반 열) 후보, 남는 그리스가 빠지며 내려오는지 추세 확인',
    act: '계속 높음 → 정지·점검(사이트 절차)', src: '현장 — 그리스를 «넉넉히» 넣었더니' },
  { id: 'grams', group: G[0], point: '넣은 양(g) 기록', look: '정량(g)을 넣었나, 넣은 g 을 적었나 — «몇 번 눌렀다»만으로는 모른다.',
    ok: '베어링별 정량(g)대로 넣고 기록함', warn: '누름 횟수만 기록', act: '양을 모름 → 정량·주기를 점검표에 정한다', src: '현장 — 그리스를 «넉넉히» 넣었더니' },
  { id: 'gun', group: G[0], point: '그리스 건 한 번 누름의 양', look: '저울로 재 둔 값(g/번)이 있나.',
    ok: '재 둔 값 있음', warn: '오래전 값·다른 건의 값', act: '없음 → 저울로 잰다', src: '현장 — 그리스를 «넉넉히» 넣었더니' },
  { id: 'drain', group: G[0], point: '배출구(드레인)', look: '열고 넣었나, 막혀 있지 않나(주입 방법은 제조사 지시).',
    ok: '열림·통함', warn: '확인 못 함', act: '막힘 → 정리 후 주입', src: '현장 — 그리스를 «넉넉히» 넣었더니' },
  { id: 'seal', group: G[0], point: '씰·권선 쪽 그리스', look: '그리스가 씰을 밀고 나오거나 권선 쪽으로 흘러들지 않았나.',
    ok: '없음', warn: '씰 주변에 묻어 나옴', act: '권선 쪽 유입·씰 밀림 → 점검', src: '현장 — 그리스를 «넉넉히» 넣었더니' },
  { id: 'type', group: G[0], point: '그리스 종류(혼용)', look: '넣는 그리스가 지정된 것과 같은가. 다르면 제조사 호환표 확인, 바꿀 땐 옛 그리스를 최대한 빼낸다.',
    ok: '같은 그리스', warn: '종류 확인 안 됨', act: '증주제가 다른 그리스 혼용 → 호환표·제조사 문의', src: '윤활 고장 다섯 가지' },
  { id: 'vg', group: G[1], point: '기름 등급(ISO VG)', look: '지정 등급과 같은 기름인가(이웃 등급은 약 1.5배씩 다르다).',
    ok: '지정 등급', warn: '등급 표시 없음', act: '다른 등급 혼용', src: 'ISO VG 허용 폭' },
  { id: 'leak', group: G[1], point: '누설·유면·급유구', look: '새는 곳, 유면, 급유구 막힘 — «부족»의 원인들.',
    ok: '누설 없음·유면 정상', warn: '번짐·유면 낮음', act: '누설·막힘 → 부족(경계 윤활·마모) 위험, 보수', src: '윤활 고장 다섯 가지' },
  { id: 'look', group: G[1], point: '물·이물(오염)', look: '물 섞임(유화)·입자·공정 가스 흔적.',
    ok: '깨끗함', warn: '의심 — 채유해 분석', act: '물·입자 확인 → 원인 차단·교체(사이트 절차)', src: '윤활 고장 다섯 가지' },
  { id: 'visc', group: G[1], point: '분석 — 점도', look: '새 기름 대비 변화. 낮아짐 = 혼용·연료/용제 유입·점도 지수 향상제 전단, 높아짐 = 산화·진한 기름 혼용·오염/수분 유화.',
    ok: '변화 작음', warn: '±10 % 근처', act: '±10 % 넘게 변함 → 원인 조사(흔한 출발점 — 분석 기관·제조사 기준 우선)', src: 'ISO VG 허용 폭' },
  { id: 'tan', group: G[1], point: '분석 — 산가(TAN)·수분·마모 금속', look: '산가 증가 = 산화 진행, 수분 = 유화·녹, 마모 금속(Fe·Cu 등)·큰 입자 = 어디가 닳는지(진동과 교차 확인, MN05).',
    ok: '추세 평탄', warn: '한 항목이 오르는 추세', act: '분석 기관 경보 → 원인 조사', src: '청정도 코드와 윤활유 분석' },
  { id: 'iso4406', group: G[1], point: '청정도 코드(ISO 4406)', look: '세 숫자(4 / 6 / 14 µm 이상). 번호 1 = 입자 상한 약 2배, 3 내리면 약 1/8.',
    ok: '목표 코드 안', warn: '목표보다 1 높음(입자 약 2배)', act: '목표보다 크게 높음 → 여과·오염원 차단', src: '청정도 코드와 윤활유 분석' },
  { id: 'sample', group: G[1], point: '채유 조건', look: '같은 자리·같은 운전 상태에서 뽑았나 — 그래야 추세가 의미 있다.',
    ok: '같은 자리·같은 조건', warn: '자리·조건 기록 없음', act: '매번 다름 → 채유점 고정', src: '청정도 코드와 윤활유 분석' },
  { id: 'pfpe', group: G[2], point: '약품 분위기 — PFPE 자리', look: '과불화폴리에테르(PFPE) 윤활제를 쓰는 자리에 탄화수소 윤활제가 섞이지 않았나(바꿀 땐 깨끗이 세정).',
    ok: '해당 없음 또는 지정 윤활제만', warn: '이력 불명', act: '혼용 의심 → 제조사 절차로 세정·교체', src: '특수 환경' },
  { id: 'hot', group: G[2], point: '고온 자리', look: '기유·증주제 사용 온도 범위를 제조사 표로 확인했나.',
    ok: '범위 안', warn: '확인 안 됨', act: '범위 밖 → 윤활제 재선정', src: '특수 환경' },
  { id: 'mag', group: G[2], point: '마그 펌프 — «액이 곧 윤활»', look: '내부 베어링은 펌핑하는 액으로 윤활·냉각된다. 저수위·저유량 보호가 살아 있나(기록·화면으로 확인 — 우회 금지).',
    ok: '보호 정상·액 있음', warn: '보호 상태 확인 못 함', act: '공회전 흔적·보호 꺼짐 → 정지, 사이트 절차', src: '특수 환경' },
  { id: 'plan', group: G[3], point: '정량·주기가 점검표에', look: '베어링별 정량(g)·주기가 적혀 있나(제조사 값 우선).',
    ok: '적혀 있음', warn: '일부만', act: '없음 → 제조사 값으로 정한다', src: '현장 — 그리스를 «넉넉히» 넣었더니' },
];

export interface LubeHead { equip: string; date: string; who: string }
export interface CustomItem { id: string; point: string; look: string }
export interface LubeState {
  head: LubeHead;
  marks: Record<string, { j: Judge; note: string }>;
  custom: CustomItem[];
}
export const STORE_LUBE = 'mntlab.lube.v1';
export const emptyLube = (): LubeState => ({ head: { equip: '', date: '', who: '' }, marks: {}, custom: [] });

const isJudge = (v: unknown): v is Judge => v === '' || v === 'ok' || v === 'warn' || v === 'act';
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** 저장된 글을 되읽는다 — 모양이 틀리면 버리고 빈 점검표 */
export function loadLube(raw: string | null): LubeState {
  const e = emptyLube();
  if (!raw) return e;
  try {
    const v = JSON.parse(raw) as Partial<LubeState>;
    if (!v || typeof v !== 'object') return e;
    const head = { equip: str(v.head?.equip), date: str(v.head?.date), who: str(v.head?.who) };
    const marks: LubeState['marks'] = {};
    if (v.marks && typeof v.marks === 'object') {
      for (const [k, m] of Object.entries(v.marks)) {
        if (m && typeof m === 'object' && isJudge((m as { j: unknown }).j)) marks[k] = { j: (m as { j: Judge }).j, note: str((m as { note: unknown }).note) };
      }
    }
    const custom = Array.isArray(v.custom)
      ? v.custom.filter((c): c is CustomItem => !!c && typeof c === 'object' && typeof c.id === 'string').map((c) => ({ id: c.id, point: str(c.point), look: str(c.look) }))
      : [];
    return { head, marks, custom };
  } catch { return e; }
}

export interface Row { id: string; group: string; point: string; look: string; j: Judge; note: string }
/** 표준 줄 + 내가 더한 줄 — 화면·CSV·글이 같은 순서 */
export function rowsOf(s: LubeState): Row[] {
  const m = (id: string) => s.marks[id] ?? { j: '' as Judge, note: '' };
  return [
    ...LUBE_ITEMS.map((it) => ({ id: it.id, group: it.group, point: it.point, look: it.look, ...m(it.id) })),
    ...s.custom.map((c) => ({ id: c.id, group: '내가 더한 항목', point: c.point || '(이름 없음)', look: c.look, ...m(c.id) })),
  ];
}

export interface Tally { ok: number; warn: number; act: number; none: number; total: number; acts: Row[]; warns: Row[] }
export function tally(s: LubeState): Tally {
  const rows = rowsOf(s);
  const c = { ok: 0, warn: 0, act: 0, none: 0 };
  for (const r of rows) c[r.j === '' ? 'none' : r.j]++;
  return { ...c, total: rows.length, acts: rows.filter((r) => r.j === 'act'), warns: rows.filter((r) => r.j === 'warn') };
}

const csvCell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
/** CSV — 엑셀이 한글을 알아보게 BOM 은 붙이는 쪽(화면)에서 */
export function lubeCsv(s: LubeState): string {
  const head = ['설비', '점검일', '점검자', '묶음', '점검 자리', '볼 것', '판정', '메모'];
  const lines = rowsOf(s).map((r) => [s.head.equip, s.head.date, s.head.who, r.group, r.point, r.look, r.j ? JUDGE_LABEL[r.j] : '미점검', r.note].map(csvCell).join(','));
  return [head.join(','), ...lines].join('\r\n');
}

/** 메신저·메일에 붙일 글 — 조치·주의를 먼저(보고서 첫 줄에 결론, MN14) */
export function lubeText(s: LubeState): string {
  const t = tally(s);
  const line = (r: Row) => `- ${r.point}${r.note ? ` — ${r.note}` : ''}`;
  const out = [
    `[윤활 점검표] ${s.head.equip || '(설비)'} · ${s.head.date || '(날짜)'}${s.head.who ? ` · ${s.head.who}` : ''}`,
    `요약: 조치 ${t.act} · 주의 ${t.warn} · 정상 ${t.ok} · 미점검 ${t.none} (전체 ${t.total})`,
  ];
  if (t.acts.length) out.push('', '■ 조치', ...t.acts.map(line));
  if (t.warns.length) out.push('', '■ 주의', ...t.warns.map(line));
  const oks = rowsOf(s).filter((r) => r.j === 'ok');
  if (oks.length) out.push('', '■ 정상', ...oks.map(line));
  const none = rowsOf(s).filter((r) => r.j === '');
  if (none.length) out.push('', '■ 미점검', ...none.map((r) => `- ${r.point}`));
  out.push('', '(판정 기준은 사이트 절차·제조사 매뉴얼 우선)');
  return out.join('\n');
}

// ───────────── 도우미 계산(레슨 풀이 그대로) ─────────────

/** ISO VG 허용 폭: 40 °C 동점도 = VG × 0.9 ~ VG × 1.1 (mm²/s) */
export function vgRange(vg: number, measured?: number): { ok: true; lo: number; hi: number; inRange: boolean | null; dev: number | null; steps: string[] } | Fail {
  if (!pos(vg)) return { ok: false, errors: ['VG 등급은 0보다 큰 수예요.'] };
  const lo = vg * 0.9, hi = vg * 1.1;
  const steps = [`허용 폭 = ${f(vg)} × 0.9 ~ ${f(vg)} × 1.1 = **${fx(lo, 1)} ~ ${fx(hi, 1)} mm²/s** (40 °C)`];
  if (measured === undefined || !fin(measured)) return { ok: true, lo, hi, inRange: null, dev: null, steps };
  if (measured <= 0) return { ok: false, errors: ['측정 점도는 0보다 큰 수예요.'] };
  const dev = ((measured - vg) / vg) * 100;
  const inRange = measured >= lo - 1e-9 && measured <= hi + 1e-9;
  steps.push(`가운데값 대비 = (${f(measured)} − ${f(vg)}) ÷ ${f(vg)} × 100 = **${fx(dev, 1)} %** → ${inRange ? '등급 폭 안' : '등급 폭 밖'}`);
  return { ok: true, lo, hi, inRange, dev, steps };
}

/** 재급유량 어림 G = 0.005 × D × B (g) — 베어링 제조사 자료의 어림식, 모터 제조사 값이 있으면 그것이 우선 */
export function regrease(D: number, B: number, perPress?: number): { ok: true; g: number; presses: number | null; steps: string[] } | Fail {
  const errors: string[] = [];
  if (!pos(D)) errors.push('바깥지름 D 는 0보다 큰 수(mm)예요.');
  if (!pos(B)) errors.push('폭 B 는 0보다 큰 수(mm)예요.');
  if (perPress !== undefined && fin(perPress) && perPress <= 0) errors.push('한 번 누름의 양은 0보다 커야 해요.');
  if (errors.length) return { ok: false, errors };
  const g = 0.005 * D * B;
  const steps = [`G = 0.005 × D × B = 0.005 × ${f(D)} × ${f(B)} = **${g3(g)} g**`];
  let presses: number | null = null;
  if (perPress !== undefined && pos(perPress)) {
    presses = g / perPress;
    steps.push(`누름 횟수 = ${g3(g)} g ÷ ${f(perPress)} g/번 = **${g3(presses)}번**`);
  }
  return { ok: true, g, presses, steps };
}
const g3 = (v: number) => String(Number(v.toPrecision(4))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** «10 °C 마다 절반» 경험 규칙: 수명₂ ≈ 수명₁ × 2^(−(T₂ − T₁) ÷ 10) — 광유 산화 수명의 어림 */
export function tenDegree(life1: number, T1: number, T2: number): { ok: true; life2: number; factor: number; steps: string[] } | Fail {
  if (!pos(life1)) return { ok: false, errors: ['기준 수명은 0보다 큰 수예요.'] };
  if (!fin(T1) || !fin(T2)) return { ok: false, errors: ['온도 두 개를 넣어 주세요.'] };
  const dT = T2 - T1;
  const factor = 2 ** (-dT / 10);
  const life2 = life1 * factor;
  return {
    ok: true, life2, factor,
    steps: [
      `T₂ − T₁ = ${f(T2)} − ${f(T1)} = ${f(dT)} °C → 2^(${f(-dT / 10)}) = ${fx(factor, 5)}`,
      `수명 ≈ ${f(life1)} × ${fx(factor, 5)} = **${f(Math.round(life2))} h**`,
    ],
  };
}

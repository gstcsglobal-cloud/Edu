// 5 Why · 피시본 작성기 — SF15 «왜–왜–왜, 그리고 뼈 여섯 갈래» 카드와 풀이 ② 의 «나쁜 5 Why» 함정을 그대로 검사한다.
// 저장은 이 기기의 localStorage 에만 — 서버로 보내지 않는다. 사건 기록에 실명·고객사·사이트 이름을 쓰지 않게 화면에서 알린다.

/** 피시본 여섯 갈래(chem L35 · SF15) */
export const BONES = ['사람', '설비', '방법', '재료', '측정', '환경'] as const;
export type Bone = (typeof BONES)[number];

export interface Why { q: string; a: string; fact: boolean }
export interface RcaDoc {
  title: string;
  problem: string;
  whys: Why[];
  bones: Record<Bone, string[]>;
  root: string;
  actions: string;
}

export const emptyDoc = (): RcaDoc => ({
  title: '', problem: '',
  whys: [{ q: '', a: '', fact: false }],
  bones: { 사람: [], 설비: [], 방법: [], 재료: [], 측정: [], 환경: [] },
  root: '', actions: '',
});

/** SF15 풀이 ② 를 «고쳐 쓴» 모범 — 예시 불러오기 */
export const SAMPLE: RcaDoc = {
  title: '(예시) 정비 후 플랜지 누출',
  problem: '연료 가스 배관 플랜지 가스켓 교체 후 약 4시간 만에 누출 — 감지기 경보·자동 차단',
  whys: [
    { q: '왜 가스가 샜나?', a: '플랜지 볼트가 덜 조여졌다', fact: true },
    { q: '왜 덜 조였나?', a: '토크 렌치 없이 손 감으로 조였다(정비 기록·인터뷰로 확인)', fact: true },
    { q: '왜 토크 렌치를 안 썼나?', a: '절차서에 토크값이 없고, 현장에 교정된 토크 공구가 없었다', fact: true },
    { q: '왜 덜 조인 것이 걸러지지 않았나?', a: '허가 종료 점검표에 리크 테스트 확인 칸이 없었다', fact: true },
  ],
  bones: {
    사람: ['야간 마감 압박'],
    설비: ['교정된 토크 공구 없음'],
    방법: ['절차서에 체결 순서·토크값 없음', '허가 종료 점검표에 리크 테스트 칸 없음'],
    재료: ['가스켓 규격 확인(조사 질문)'],
    측정: ['정비 후 리크 테스트 생략'],
    환경: ['야간 작업 조명(조사 질문)'],
  },
  root: '정비 절차서·허가 종료 점검표에 «체결 순서·토크값·리크 테스트 확인» 칸이 없음, 토크 공구 관리 체계 없음',
  actions: '절차서에 체결 순서·토크값, 교정된 토크 공구 지급, 리크 테스트 없이는 허가 종료 불가. 효과 확인과 수평 전개.',
};

/** SF15 풀이 ② 의 «나쁜 5 Why» — 고쳐 보기 연습용 */
export const BAD_SAMPLE: RcaDoc = {
  ...emptyDoc(),
  title: '(연습) 나쁜 5 Why 고쳐 쓰기',
  problem: '정비 후 플랜지에서 가스가 샜다',
  whys: [
    { q: '왜 가스가 샜나?', a: '플랜지 볼트가 덜 조여졌다', fact: true },
    { q: '왜 덜 조였나?', a: '작업자가 부주의했다', fact: false },
    { q: '왜 부주의했나?', a: '집중력이 부족했다', fact: false },
  ],
  actions: '작업자 안전 교육 강화, 주의 당부',
};

// «사람»에서 멈추는 말 · «조심하라» 대책 — SF15 풀이 ② 문제 ①·③
const BLAME = ['부주의', '집중력', '실수했', '방심', '안일', '정신', '태만', '잘못했'];
const WEAK = ['주의 당부', '주의하', '조심', '교육 강화', '재교육', '경각심', '당부'];

export interface Lint { level: 'bad' | 'warn'; text: string }

export function lint(d: RcaDoc): Lint[] {
  const out: Lint[] = [];
  const filled = d.whys.filter((w) => w.a.trim());
  filled.forEach((w, i) => {
    if (BLAME.some((b) => w.a.includes(b)))
      out.push({ level: 'bad', text: `${i + 1}번 답이 «사람»에서 멈췄어요 — «부주의»는 원인이 아니라 결과예요. «왜 그 부주의가 가능했나»를 물어요.` });
    if (!w.fact)
      out.push({ level: 'warn', text: `${i + 1}번 답이 «사실 확인»으로 표시되지 않았어요 — 추측으로 이어 가면 그럴듯한 소설이 돼요.` });
  });
  if (d.actions.trim() && WEAK.some((w) => d.actions.includes(w)))
    out.push({ level: 'bad', text: '대책이 «조심하라» 쪽이에요 — 망각·실수에는 효과가 거의 없어요. 절차·공구·점검표·인터록처럼 «구조»를 바꿔요.' });
  if (filled.length > 0 && filled.length < 3)
    out.push({ level: 'warn', text: '«왜»가 아직 짧아요 — 고칠 수 있는 체계(절차·공구·점검표·설계)에 닿을 때까지 내려가요.' });
  const empty = BONES.filter((b) => d.bones[b].length === 0);
  if (empty.length > 0 && empty.length < BONES.length)
    out.push({ level: 'warn', text: `피시본에서 빈 갈래: ${empty.join(' · ')} — 빠짐없이 펼쳐 봤나요?` });
  return out;
}

export function toText(d: RcaDoc): string {
  const L: string[] = [];
  L.push(`# ${d.title || '근본 원인 분석'}`);
  L.push(`현상: ${d.problem || '-'}`, '', '## 5 Why');
  d.whys.filter((w) => w.q.trim() || w.a.trim()).forEach((w, i) =>
    L.push(`${i + 1}. ${w.q || '왜?'} → ${w.a || '-'} [${w.fact ? '사실 확인' : '확인 필요'}]`));
  L.push('', '## 피시본(특성 요인도)');
  for (const b of BONES) L.push(`- ${b}: ${d.bones[b].length ? d.bones[b].join(' / ') : '-'}`);
  L.push('', `## 근본 원인\n${d.root || '-'}`, '', `## 대책\n${d.actions || '-'}`);
  return L.join('\n');
}

// ── 저장 ────────────────────────────────────────────────────
export const STORE_KEY = 'safelab.rca.v1';

/** 저장 글자를 문서 목록으로 — 모양이 다르면 버리고 빈 목록(남의 데이터·옛 형식에 넘어지지 않게) */
export function parseStore(raw: string | null): RcaDoc[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter(isDoc).map((x) => ({ ...emptyDoc(), ...x, bones: { ...emptyDoc().bones, ...x.bones } }));
  } catch { return []; }
}
function isDoc(x: unknown): x is RcaDoc {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return typeof o.title === 'string' && typeof o.problem === 'string' && Array.isArray(o.whys) && !!o.bones && typeof o.bones === 'object';
}

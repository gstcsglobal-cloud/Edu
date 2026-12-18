// HAZOP 연습 표 — 가상 스크러버(pnid 장비 지도·DR13 가상 P&ID 와 같은 태그)의 노드 × 변수 × 가이드워드.
// 가이드워드 일곱은 SF10(IEC 61882 — 시험 단골) 글자 그대로. «퀜치 · 유량 없음» 정답 줄은 SF10 현장 카드 그대로,
// 나머지 두 줄은 pnid 지도의 인터록(I-04·I-06)과 계기 설명에서 엮은 연습용이다 — 실제 표는 그 장비 P&ID·제조사 자료로.

export interface GuideWord { id: string; ko: string; en: string; meaning: string }
export const GUIDE_WORDS: readonly GuideWord[] = [
  { id: 'no', ko: '없음', en: 'No', meaning: '의도가 전혀 안 됨' },
  { id: 'more', ko: '증가', en: 'More', meaning: '양이 많음' },
  { id: 'less', ko: '감소', en: 'Less', meaning: '양이 적음' },
  { id: 'aswell', ko: '부가', en: 'As well as', meaning: '의도는 그대로에 다른 것이 더' },
  { id: 'part', ko: '부분', en: 'Part of', meaning: '의도의 일부만' },
  { id: 'reverse', ko: '반대', en: 'Reverse', meaning: '거꾸로' },
  { id: 'other', ko: '기타', en: 'Other than', meaning: '전혀 다른 것' },
];

export interface Param { id: string; ko: string; words: string[] }
export interface Node { id: string; name: string; intent: string; tags: string; params: Param[] }

export const NODES: readonly Node[] = [
  { id: 'quench', name: '퀜치', tags: 'FT-101 · FSL-101 · TT-102 · I-02',
    intent: '세정수를 정해진 유량으로 노즐에서 뿌려 고온 배기를 식힌다',
    params: [
      { id: 'flow', ko: '유량', words: ['no', 'more', 'less', 'aswell', 'part', 'reverse', 'other'] },
      { id: 'temp', ko: '출구 온도', words: ['more', 'less'] },
    ] },
  { id: 'tank', name: '순환수 탱크', tags: 'T-301 · LT-301 · LV-301 · XV-303 · I-04',
    intent: '순환수를 정해진 수위로 담아 순환 펌프에 보낸다',
    params: [
      { id: 'level', ko: '수위', words: ['more', 'less'] },
      { id: 'ph', ko: 'pH', words: ['more', 'less'] },
      { id: 'flow', ko: '보충수 유량', words: ['no', 'more', 'less', 'other'] },
    ] },
  { id: 'exhaust', name: '배기 팬·덕트', tags: 'EF-501 · PT-501 · PSH-501 · I-06',
    intent: '팬이 부압을 만들어 처리된 가스를 덕트로 빼낸다',
    params: [
      { id: 'vac', ko: '부압', words: ['no', 'more', 'less', 'reverse'] },
      { id: 'flow', ko: '유량', words: ['more', 'less', 'aswell'] },
    ] },
  { id: 'fuel', name: '연료 공급', tags: 'HV-005 · PCV-006 · PSL-003 · XV-001A/B · I-05',
    intent: 'LNG 를 정해진 압력·유량으로 버너에 보낸다',
    params: [
      { id: 'press', ko: '압력', words: ['more', 'less'] },
      { id: 'flow', ko: '유량', words: ['no', 'more', 'less', 'reverse', 'other'] },
    ] },
];

/** 가이드워드 × 변수 = 이탈 (예: 유량 + 없음 → «유량 없음») */
export function deviation(p: Param, g: GuideWord): string {
  return `${p.ko} ${g.ko}`;
}

export type Col = 'cause' | 'conseq' | 'guard' | 'rec' | 'trap';
export const COL_LABEL: Record<Col, string> = {
  cause: '원인', conseq: '결과', guard: '기존 안전장치', rec: '권고', trap: '표에 쓰면 안 됨',
};
export interface Item { text: string; col: Col; note?: string }
export interface KeyRow { node: string; param: string; word: string; source: string; items: Item[] }

const TRAP_NO_PROBLEM: Item = { text: '인터록이 막으니 결과는 «문제없음»', col: 'trap',
  note: '결과 칸은 방호가 없다고 보고 써요. 방호는 따로 칸에 적어요(SF10 함정).' };
const TRAP_OPERATOR: Item = { text: '원인: 운전원 실수', col: 'trap',
  note: '«운전원 실수»로 뭉뚱그리지 않고, 무엇을 왜 잘못하게 되는지(표시·절차·동선)까지 적어요.' };

export const KEY_ROWS: readonly KeyRow[] = [
  { node: 'quench', param: 'flow', word: 'no', source: 'SF10 현장 카드 그대로',
    items: [
      { text: '순환 펌프 정지(전원·과부하)', col: 'cause' },
      { text: '수동 밸브 닫힘(정비 후 원복 누락)', col: 'cause' },
      { text: '스트레이너 막힘', col: 'cause' },
      { text: '탱크 저수위로 펌프 공회전', col: 'cause' },
      { text: '고온 배기가 그대로 덕트로 → 플라스틱 덕트 변형·화재 위험', col: 'conseq' },
      { text: '산성 가스 처리 안 됨', col: 'conseq' },
      { text: '저유량 인터록(버너·히터 정지, 공정 장비에 알림)', col: 'guard' },
      { text: '덕트 고온 경보', col: 'guard' },
      { text: '저수위 인터록', col: 'guard' },
      { text: '정비 후 밸브 위치 확인을 점검표에', col: 'rec' },
      { text: '저유량 인터록 정기 기능 시험', col: 'rec' },
      { text: '스트레이너 차압 감시 검토', col: 'rec' },
      TRAP_NO_PROBLEM, TRAP_OPERATOR,
    ] },
  { node: 'tank', param: 'level', word: 'less', source: '연습용 — pnid 지도 LV-301·XV-303·I-04 에서',
    items: [
      { text: '보충수 밸브 LV-301 이 안 열림', col: 'cause' },
      { text: '블로우다운 밸브 XV-303 이 열린 채 굳음', col: 'cause' },
      { text: '펌프가 공기를 먹어 씰이 탐', col: 'conseq' },
      { text: '퀜치 물이 끊겨 고온 배기가 타워·덕트로', col: 'conseq' },
      { text: '저수위 경보(LAL)', col: 'guard' },
      { text: '저저수위 인터록 I-04 — 순환 펌프와 버너 정지', col: 'guard' },
      { text: '보충수 밸브 동작 점검을 정기 점검에', col: 'rec' },
      { text: '수위 전송기 오염·거품 점검, 저저수위 인터록 기능 시험', col: 'rec' },
      TRAP_NO_PROBLEM,
    ] },
  { node: 'exhaust', param: 'vac', word: 'less', source: '연습용 — pnid 지도 EF-501·SC-501·PSH-501·I-06 에서',
    items: [
      { text: '팬 인버터 트립으로 팬 정지', col: 'cause' },
      { text: '팬 부식·불균형으로 부압 약해짐', col: 'cause' },
      { text: '뜨겁고 독한 가스가 장비 밖으로 샘', col: 'conseq' },
      { text: '부압 상실 스위치 PSH-501 → 인터록 I-06(장비 정지, 공정 배기 바이패스)', col: 'guard' },
      { text: '팬 진동·전류 추세 감시를 PM 에', col: 'rec' },
      { text: '바이패스로 나간 시간 기록·보고 절차 확인', col: 'rec' },
      TRAP_OPERATOR,
    ] },
];

export function keyRow(node: string, param: string, word: string): KeyRow | undefined {
  return KEY_ROWS.find((r) => r.node === node && r.param === param && r.word === word);
}

/** 분류 채점 — 항목마다 고른 칸이 맞았나 */
export function gradeSort(row: KeyRow, picks: Record<string, Col | undefined>) {
  let right = 0;
  const at = row.items.map((it) => {
    const ok = picks[it.text] === it.col;
    if (ok) right++;
    return ok;
  });
  return { right, total: row.items.length, at };
}

/** 내가 쓴 한 줄 */
export interface MyRow { id: string; node: string; param: string; word: string; cause: string; conseq: string; guard: string; rec: string; risk?: string }

export function rowsToText(rows: MyRow[]): string {
  const out = ['HAZOP 연습 표 (가상 스크러버 — 연습용, 실제 표는 그 장비 P&ID·제조사 자료로)', ''];
  for (const r of rows) {
    const n = NODES.find((x) => x.id === r.node);
    const p = n?.params.find((x) => x.id === r.param);
    const g = GUIDE_WORDS.find((x) => x.id === r.word);
    out.push(`[${n?.name ?? r.node}] 이탈: ${p && g ? deviation(p, g) : '?'}`);
    out.push(`  원인: ${r.cause || '-'}`);
    out.push(`  결과(방호 없다고 보고): ${r.conseq || '-'}`);
    out.push(`  기존 안전장치: ${r.guard || '-'}`);
    out.push(`  권고: ${r.rec || '-'}`);
    if (r.risk) out.push(`  위험성: ${r.risk}`);
  }
  return out.join('\n');
}

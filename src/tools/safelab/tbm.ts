// TBM 대본 카드(SF16) — 작업 종류를 고르면 SF16 이 가르친 TBM 마디(오늘 할 일 · 위험 · 대책 · 역할 · 비상 · 멈춤 말 · 질문 · 목표)를
// 그 작업의 레슨 글로 채운 초안을 만든다. 사람이 고쳐 쓰는 «초안»이다 — 사이트 TBM 양식·언어 규정이 우선.
// 작업별 위험·대책 글은 각 레슨(SF04·SF09·SF12·SF13·SF02·SF08)의 본문 그대로다(검사가 대조).

export type SectionKey = 'job' | 'hazards' | 'controls' | 'roles' | 'emergency' | 'stop' | 'questions' | 'goal';

export const SECTIONS: readonly { key: SectionKey; title: string; hint: string }[] = [
  { key: 'job', title: '오늘 할 일과 순서', hint: '그림·도면으로 — 말보다 정확해요' },
  { key: 'hazards', title: '위험', hint: '이 작업 · 이 장소 · 오늘 특별한 것(옆 작업·날씨·교대)' },
  { key: 'controls', title: '대책', hint: '손으로 가리키며 — 이 차단기, 이 밸브, 이 보호구' },
  { key: 'roles', title: '역할', hint: '이름이 아니라 자리로 — 교대·휴가에도 비지 않게' },
  { key: 'emergency', title: '비상 때 할 일', hint: '집결지 방향을 손으로, 비상 번호 카드 보여 주기' },
  { key: 'stop', title: '멈춤 말', hint: '«멈춰»를 함께 연습 — 누구든 외치면 모두 멈춘다' },
  { key: 'questions', title: '질문·되말하기', hint: '«알겠어요?»에 «네»는 이해의 증거가 아니에요' },
  { key: 'goal', title: '오늘의 행동 목표', hint: '팀 행동 목표 한 줄, 함께 외치기(지적 확인)' },
];

export interface TbmTask {
  id: string;
  label: string;
  lessons: string[];
  job: string[];
  hazards: string[];
  controls: string[];
  roles: string[];
  /** 되말하기 질문 */
  check: string;
  goal: string;
}

export const TASKS: readonly TbmTask[] = [
  { id: 'pump', label: '펌프 교체', lessons: ['SF16', 'SF04', 'SF03'],
    job: ['오늘 할 일: 펌프 교체 — P&ID 위에 LOTO 지점 표시', '순서: 준비·통보 → 정지 → 차단 → 잠금·표지 → 잔류 에너지 해소 → 확인 → 교체'],
    hazards: ['전기', '잔압', '약품'],
    controls: ['이 차단기 — 잠금·표지(내 자물쇠·내 열쇠)', '이 밸브 — 잠그고 잔압을 빼고 압력 0 확인', '비상 정지·인터록은 제어일 뿐 에너지 차단이 아니다', '확인: 검전·압력 0·기동 시도', '보호구 — SDS 8번 항목대로'],
    roles: ['진행자(작업 지휘)', '잠금·확인 담당', '비상 연락 담당'],
    check: '«오늘 잠글 곳을 말해 볼래요?»',
    goal: '잠금 확인 좋아!' },
  { id: 'confined', label: '밀폐 공간 진입(탱크·덕트)', lessons: ['SF16', 'SF12', 'SF13'],
    job: ['오늘 할 일: 탱크(또는 덕트) 안 작업 — 머리만 넣어도 진입', '순서: 밀폐 공간 작업 허가 → 차단·분리 → 측정 → 진입 → 계속 측정 → 나오기·인원 확인'],
    hazards: ['산소 결핍 — N2 는 경고 없이 쓰러지게 한다', '가연성 가스', '독성 가스', '드나들기 어렵고 공기가 안 바뀐다'],
    controls: ['N2 라인은 맹판·분리', '측정: 산소 먼저 → 가연성 → 독성, 위·가운데·아래, 들어가서도 계속', '적정 공기 산소 18 % 이상 23.5 % 미만(국내) — 사이트 기준 확인', '감시인은 밖에', '맨몸 구조 금지 — 구조 계획 먼저'],
    roles: ['진행자(작업 지휘)', '측정 담당', '감시인(밖)', '비상 연락 담당'],
    check: '«측정 순서를 말해 볼래요?»',
    goal: '측정 먼저, 감시인 밖에 좋아!' },
  { id: 'hot', label: '화기 작업(용접·연삭)', lessons: ['SF16', 'SF13', 'SF11'],
    job: ['오늘 할 일: 화기 작업 — 불 안 쓰는 방법이 먼저였는지 확인', '순서: 화기 작업 허가 → 가연물 정리 → %LEL 측정 → 작업 → 끝난 뒤 감시'],
    hazards: ['내가 점화원을 들고 간다', '주변 가연물', '가연성 가스'],
    controls: ['허가서에 적힌 조건에서만 — 범위가 바뀌면 멈추고 다시', '반경 안 가연물 치우기(국내 11 m — 사이트 기준 확인)', '%LEL 측정, 시각까지 기록', '소화기를 곁에', '화재 감지기를 막는 것도 바이패스 — 허가·기간·원복 확인', '화재 감시자는 끝난 뒤에도'],
    roles: ['진행자(작업 지휘)', '작업자', '측정 담당', '화재 감시자'],
    check: '«허가서에 적힌 조건을 말해 볼래요?»',
    goal: '가연물 정리, 감시자 끝까지 좋아!' },
  { id: 'lift', label: '중량물·회전체 정비', lessons: ['SF16', 'SF09', 'SF04'],
    job: ['오늘 할 일: 팬·모터 정비와 부품 인양', '순서: LOTO → 온도 재기 → 인양 → 정비 → 복귀'],
    hazards: ['고온 — 끈 뒤에도 뜨겁다', '회전체 — 끼임·말림', '중량물 — 매단 물건 아래', '고소 — 2 m 이상'],
    controls: ['정비는 덮개가 아니라 LOTO', '온도는 재서 확인', '몸에 붙여 다리로', '매단 물건 아래 들어가지 않는다', '2 m 이상: 작업 발판 → 방호망 → 안전대'],
    roles: ['진행자(작업 지휘)', '신호수', '잠금·확인 담당'],
    check: '«매단 물건이 지나갈 길을 말해 볼래요?»',
    goal: '매단 물건 아래 안 들어간다 좋아!' },
  { id: 'chem', label: '약품 배관 분해', lessons: ['SF16', 'SF02', 'SF08', 'SF14'],
    job: ['오늘 할 일: 세정수 배관 분해 — 불화수소가 섞일 수 있다', '순서: SDS 확인 → 차단·잔압 해소 → 보호구 → 분해'],
    hazards: ['약품 — 불산은 처음엔 안 아플 수 있다', '잔압·남은 액', '눈·피부에 튐'],
    controls: ['MSDS 2 → 8 → 4 → 6 → 10 순서로 확인', '보호구 — 8번 항목대로', '응급조치 위치를 작업 전에 — 비상 샤워·세안기·겔', '차단하고 잔압을 빼고 0 확인'],
    roles: ['진행자(작업 지휘)', '잠금·확인 담당', '비상 연락 담당'],
    check: '«약품이 튀면 어디로 가죠?»',
    goal: '튀면 바로 샤워 좋아!' },
];

/** 다국어 짧은 말(SF16 현장 카드 그대로 — 한국어 · 영어 · 대만 · 일본) */
export const PHRASES: readonly [string, string, string, string][] = [
  ['멈춰', 'Stop', '停', '止めて'],
  ['위험', 'Danger', '危險', '危険'],
  ['잠갔나요?', 'Locked out?', '上鎖了嗎?', 'ロックしましたか?'],
  ['보호구', 'PPE', '防護具', '保護具'],
  ['질문 있어요?', 'Any questions?', '有問題嗎?', '質問はありますか?'],
];

export type Draft = Record<SectionKey, string>;

export interface Header { place: string; when: string; leader: string; crew: string }

const lines = (xs: readonly string[]) => xs.map((s) => `- ${s}`).join('\n');

/** 작업 종류 → 마디별 초안 글(사람이 고쳐 쓴다) */
export function template(t: TbmTask): Draft {
  return {
    job: lines(t.job),
    hazards: lines([...t.hazards, '오늘 특별한 것: (옆 작업·날씨·교대)']),
    controls: lines(t.controls),
    roles: lines(t.roles.map((r) => `${r}: (이름)`)),
    emergency: lines(['집결지: (사이트에서 확인해 적기)', '비상 번호: (사이트 방재 센터)', '알리고 → 피하고 → 막고 → 돕는다 — 내가 두 번째 피해자가 되지 않는다']),
    stop: lines(['누구든 «멈춰»를 외치면 모두 멈춘다 — 지금 함께 한 번', '멈추고 → 안전하게 → 알리고 → 함께 확인 → 다시 시작', '모르면 멈추고 묻는다']),
    questions: lines(['«모르는 것 있나요?» — 대답이 없으면 한 사람씩 짚어서', `되말하기: ${t.check}`]),
    goal: `(예) ${t.goal}`,
  };
}

export function phraseLines(): string {
  return PHRASES.map((p) => p.join(' — ')).join('\n');
}

/** 대본 전체를 글로 — 복사·내려받기·인쇄가 같은 글을 쓴다 */
export function scriptText(t: TbmTask, d: Draft, h: Header, withPhrases: boolean): string {
  const head = [
    `[TBM 대본] ${t.label}`,
    `장소: ${h.place || '(적기)'} · 일시: ${h.when || '(적기)'}`,
    `진행: ${h.leader || '(적기)'} · 참석: ${h.crew || '(적기)'}`,
  ];
  const body = SECTIONS.flatMap((s, i) => ['', `${i + 1}. ${s.title}`, d[s.key].trim() || '- (비어 있음)']);
  const ph = withPhrases ? ['', '짧은 말 카드(한국어 — 영어 — 대만 — 일본)', phraseLines()] : [];
  return [...head, ...body, ...ph, '', `근거 레슨: ${t.lessons.join(' · ')}`, '※ 사이트 TBM 양식·언어 규정·제조사 매뉴얼이 우선. 5~10분 안에.'].join('\n');
}

/** 저장된 글 읽기 — 망가진 값이면 빈 것 */
export function parseStore(raw: string | null): Partial<Record<string, Partial<Draft>>> {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as unknown;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: Partial<Record<string, Partial<Draft>>> = {};
    for (const [k, d] of Object.entries(v as Record<string, unknown>)) {
      if (!d || typeof d !== 'object') continue;
      const o: Partial<Draft> = {};
      for (const s of SECTIONS) { const x = (d as Record<string, unknown>)[s.key]; if (typeof x === 'string') o[s.key] = x; }
      out[k] = o;
    }
    return out;
  } catch { return {}; }
}

/** 초안 = 템플릿 위에 사람이 고친 글 */
export function draftOf(t: TbmTask, saved: Partial<Draft> | undefined): Draft {
  return { ...template(t), ...(saved ?? {}) };
}

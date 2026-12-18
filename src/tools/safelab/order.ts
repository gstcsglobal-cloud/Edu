// 순서 맞추기 카드 — 순서가 곧 안전인 절차들. 카드 글자는 레슨 본문의 단계 이름 그대로(검사가 대조한다).
// 실제 절차의 단계·세부는 사이트 절차가 정한다 — 이 카드는 «순서의 생각»만 연습한다.

export interface Deck {
  id: string;
  title: string;
  lesson: string;
  /** 바른 순서 */
  steps: string[];
  /** 왜 이 순서인가 — 한 줄 */
  why: string;
}

export const DECKS: readonly Deck[] = [
  { id: 'loto', lesson: 'SF04', title: 'LOTO 6단계 — 잠그기',
    steps: ['준비·통보', '정지', '차단', '잠금·표지', '잔류 에너지 해소', '확인'],
    why: '멈추고 끊은 뒤에 잠그고, 남은 것을 빼고, 마지막에 «0 임을 확인»해요 — 끈 것을 믿지 않아요.' },
  { id: 'unlock', lesson: 'SF04', title: 'LOTO — 풀기',
    steps: ['공구·부품 치우기', '덮개 원위치', '사람 모두 비켜났는지 확인', '잠근 본인이 자물쇠 제거', '통보', '기동'],
    why: '사람이 비켜난 것을 본 뒤에야, 잠근 사람이 직접 풀어요.' },
  { id: 'dead', lesson: 'SF05', title: '정전 작업 순서',
    steps: ['차단', '잔류 전기 빼기', '검전', '접지', '작업'],
    why: '«차단 → 검전 → 접지 → 작업». 커패시터·인버터는 검전 전에 표시된 대기 시간을 지켜요.' },
  { id: 'hier', lesson: 'SF01', title: '대책의 우선순위',
    steps: ['제거', '대체', '공학적 대책', '관리적 대책', '보호구'],
    why: '아래로 갈수록 사람이 매번 잘해야만 효과가 있어요 — 보호구는 마지막 방어선.' },
  { id: 'ra', lesson: 'SF01', title: '위험성 평가 절차',
    steps: ['사전 준비', '유해·위험요인 파악', '위험성 추정·결정', '감소 대책 수립·실행', '공유·기록'],
    why: '기준표를 먼저 정해야 같은 잣대로 매겨요. 대책 뒤엔 점수를 다시 매기고 기록해요.' },
  { id: 'emerg', lesson: 'SF14', title: '비상 대응 네 동사',
    steps: ['알리고', '피하고', '막고', '돕는다'],
    why: '내가 두 번째 피해자가 되지 않는다. 초기 진압이 안 되면 즉시 대피.' },
  { id: 'ext', lesson: 'SF14', title: '소화기 쓰는 법',
    steps: ['안전핀 뽑기', '노즐을 불꽃이 아니라 타는 물질 밑동으로', '손잡이 누르기', '좌우로 쓸기'],
    why: '불꽃이 아니라 밑동을 겨눠요. 수십 초 안에 다 나오니, 안 꺼지면 피해요.' },
  { id: 'hf', lesson: 'SF08', title: 'HF 노출 의심 — 첫 행동',
    steps: ['멈추고 알린다', '즉시 다량의 물로 씻는다', '사이트 절차대로 칼슘 글루코네이트 겔', '아프지 않아도 의료기관(SDS 지참)', '보고'],
    why: '씻기가 먼저예요. 겔은 보조, 진료는 필수 — 세부는 SDS 4번과 사이트 의료 절차.' },
  { id: 'bypass', lesson: 'SF11', title: '인터록 바이패스 — 생각의 순서',
    steps: ['먼저 다른 길', '허가', '기간', '보상 조치', '표시·인계', '원복 확인'],
    why: '바이패스 = 허가 + 기간 + 보상 조치 + 원복 확인. 하나라도 빠지면 «인터록 제거»예요.' },
  { id: 'inv', lesson: 'SF15', title: '사고 조사 4단계',
    steps: ['사실 확인', '직접 원인과 문제점 확인', '근본 원인 결정', '대책 수립'],
    why: '사실 없이 원인으로 뛰면 그럴듯한 소설이 돼요. 대책 뒤엔 실행·효과 확인.' },
  { id: 'kyt', lesson: 'SF16', title: '위험 예지 훈련 4라운드',
    steps: ['현상 파악', '본질 추구', '대책 수립', '목표 설정'],
    why: '무엇이 위험한지 → 가장 중요한 것 → 대책 → 우리 팀이 할 한 가지.' },
];

export interface OrderResult { right: number; total: number; perfect: boolean; at: boolean[] }

/** 고른 순서 채점 — 자리마다 맞았나 */
export function checkOrder(deck: Deck, picked: readonly string[]): OrderResult {
  const at = deck.steps.map((s, i) => picked[i] === s);
  const right = at.filter(Boolean).length;
  return { right, total: deck.steps.length, perfect: right === deck.steps.length && picked.length === deck.steps.length, at };
}

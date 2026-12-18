// 결함 카드 맞히기(MD22) — 카드 내용은 MD22 «용접 결함»·«비파괴 검사»·«스테인리스 용접» 카드에 적힌 것만.
// 사진이 없어 손으로 그린 SVG(DefectSvg.tsx)를 쓴다. 문제 만들기·보기 섞기·채점은 여기, 화면은 TabDefect.tsx.

export type DefectId = 'porosity' | 'undercut' | 'overlap' | 'crack' | 'fusion' | 'penetration' | 'slag' | 'tint';
export interface Defect {
  id: DefectId;
  name: string;
  /** 겉에서 보이나, 속에 숨었나 — MD22 결함 카드의 두 묶음 */
  where: '겉' | '속' | '겉(스테인리스)';
  /** 그림이 어느 쪽에서 본 모습인가 — 답을 흘리지 않는 그림 설명 */
  view: '위에서 본 용접 비드' | '잘라 본 단면';
  what: string;
  /** 레슨이 적은 원인만. 레슨에 없으면 비운다(지어내지 않는다) */
  cause?: string;
  /** 레슨의 비파괴 검사 카드가 짚은 «잘 보이는 검사» — 레슨이 짝짓지 않았으면 비운다 */
  check?: string;
  note?: string;
}

export const DEFECTS: readonly Defect[] = [
  { id: 'porosity', name: '기공', where: '겉', view: '위에서 본 용접 비드',
    what: '녹은 쇠에 갇힌 가스 구멍이에요.',
    cause: '습기 먹은 용접봉, 기름·녹, 보호 가스 부족(바람).',
    check: '겉은 육안(VT). 속에 있는 기공처럼 부피 있는 결함은 방사선 투과(RT)가 잘 봐요.' },
  { id: 'undercut', name: '언더컷', where: '겉', view: '잘라 본 단면',
    what: '용접 끝(토)을 따라 모재가 파여 홈이 남은 것이에요. 기어의 언더컷(MD19)과는 다른 말이에요.',
    cause: '전류가 너무 세거나 각도·속도가 맞지 않음.',
    check: '육안(VT).', note: '피로가 시작되는 자리가 돼요.' },
  { id: 'overlap', name: '오버랩', where: '겉', view: '잘라 본 단면',
    what: '녹은 쇠가 모재 위로 흘러 붙지 않은 채 덮인 것이에요.',
    check: '육안(VT).' },
  { id: 'crack', name: '균열', where: '겉', view: '위에서 본 용접 비드',
    what: '금이에요. 용접 결함 가운데 가장 위험해요.',
    cause: '식으면서 생기는 고온 균열, 수소 때문에 시간이 지나 생기는 저온 균열.',
    check: '표면에 열린 금은 침투 탐상(PT — 스테인리스·비철도 됨)이나 자분 탐상(MT — 자석에 붙는 탄소강만). 속의 납작한 금은 초음파 탐상(UT).' },
  { id: 'fusion', name: '융합 불량', where: '속', view: '잘라 본 단면',
    what: '용접 금속과 모재(또는 앞 층)가 녹아 붙지 않은 것이에요. 겉으로는 붙은 것처럼 보여요.',
    cause: '덜 녹음(열이 모자람).',
    check: '납작한 결함이라 초음파 탐상(UT)이 잘 찾아요.' },
  { id: 'penetration', name: '용입 불량', where: '속', view: '잘라 본 단면',
    what: '뿌리(맨 안쪽)까지 녹지 않은 것이에요.',
    note: '겉이 예뻐도 속 결함은 안 보여요 — 비파괴 검사로 확인해요.' },
  { id: 'slag', name: '슬래그 섞임', where: '속', view: '잘라 본 단면',
    what: '앞 층의 슬래그(껍질)를 떼지 않고 그 위를 덮어 용접한 것이에요.',
    cause: '피복 아크 용접에서 층마다 슬래그를 떼지 않음.',
    check: '부피 있는 결함이라 방사선 투과(RT)가 잘 봐요.' },
  { id: 'tint', name: '변색(산화 착색)', where: '겉(스테인리스)', view: '위에서 본 용접 비드',
    what: '스테인리스 용접 옆의 무지개·갈색 띠예요. 크롬이 산화돼 겉 크롬이 줄어든 흔적이라 내식성이 떨어져요.',
    note: '산세·부동태화로 되살려요(절차·약품 안전을 따라요). 배관 안쪽 뿌리는 백 퍼지(아르곤)로 보호해요.' },
];
export const defectOf = (id: DefectId) => DEFECTS.find((d) => d.id === id)!;

/** 씨앗을 주면 같은 순서가 나오는 난수(테스트용) — mulberry32 */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(xs: readonly T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface Question { id: DefectId; options: DefectId[] }
/** 한 판 = 모든 카드 한 번씩(섞은 순서). 보기는 정답 + 다른 카드 3장, 자리도 섞는다. */
export function makeDeck(r: () => number, nOptions = 4): Question[] {
  const ids = DEFECTS.map((d) => d.id);
  return shuffle(ids, r).map((id) => {
    const others = shuffle(ids.filter((x) => x !== id), r).slice(0, nOptions - 1);
    return { id, options: shuffle([id, ...others], r) };
  });
}

export interface Score { right: number; done: number; total: number }
export const grade = (q: Question, pick: DefectId) => pick === q.id;
export function addScore(s: Score, ok: boolean): Score { return { ...s, right: s.right + (ok ? 1 : 0), done: s.done + 1 }; }

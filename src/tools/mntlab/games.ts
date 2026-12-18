// 놀이 두 가지의 데이터와 채점 — 부품 → 보전 방식 분류(MN01), 정비 절차 순서 맞추기(MN05·07·08·09·13).
// 정답은 레슨 본문의 문장에서 가져왔다(각 항목 lesson 칸). «정답이 둘»인 부품은 둘 다 맞게 친다 — 레슨도 그렇게 쓴다.
import { rng, shuffle } from './fmt';

export type Method = 'BM' | 'PM' | 'CBM' | 'CM';
export const METHODS: readonly { id: Method; label: string; sub: string }[] = [
  { id: 'BM', label: 'BM', sub: '고장 나면 고친다' },
  { id: 'PM', label: 'PM', sub: '정해진 때 미리' },
  { id: 'CBM', label: 'CBM', sub: '상태를 보고' },
  { id: 'CM', label: 'CM', sub: '안 나게 개량' },
];
export interface SortItem { id: string; part: string; hint: string; ok: Method[]; why: string; lesson: string }

export const SORT_ITEMS: readonly SortItem[] = [
  { id: 'brg', part: '순환 펌프 베어링', hint: '고장 몇 주 전부터 진동·온도가 오른다', ok: ['CBM'], why: '고장 전에 신호(진동·온도)가 오고 P–F 간격이 있다 → 상태를 재다가 손본다.', lesson: 'MN01' },
  { id: 'heater', part: '전기 히터 소자', hint: '단선은 예고 없이 온다, 값은 크지 않다', ok: ['BM', 'CBM'], why: '갑작스런 단선은 미리 알기 어렵다 → 예비품을 두고 고장 시 교체(BM). 저항·전류 추세로 일부는 잡을 수 있다(CBM).', lesson: 'MN01' },
  { id: 'nozzle', part: '퀜치 노즐', hint: '파우더로 서서히 막히고, 막힘 이력이 쌓여 있다', ok: ['PM', 'CBM'], why: '서서히 나빠지는 마모형 → 막힘 이력으로 정한 주기에 세척(PM) 또는 차압·유량을 보고(CBM).', lesson: 'MN01' },
  { id: 'nozzle-rep', part: '같은 자리 노즐이 세정해도 계속 막힘', hint: '주기를 당겨도 반복된다', ok: ['CM'], why: '같은 고장이 반복되면 노즐 형상·세정수 조건을 바꾸는 개량 보전.', lesson: 'MN01' },
  { id: 'uvlens', part: 'UV 화염 센서 렌즈', hint: '오염이 쌓이며 화염 신호가 몇 주에 걸쳐 내려간다', ok: ['CBM', 'PM'], why: '신호 세기 추세(CBM)로 보고, 오염이 «나이»에 따라 쌓이니 주기 청소(PM)도 맞다(MN09).', lesson: 'MN01' },
  { id: 'lamp', part: '판넬 표시등 램프', hint: '꺼져도 운전에 영향 없고 값싸다', ok: ['BM'], why: '고장 영향이 작고 싸다 → 고장 나면 바꾼다.', lesson: 'MN01' },
  { id: 'fanimp', part: '배기 팬 임펠러 파우더 부착', hint: '쌓일수록 1× 진동이 오른다', ok: ['CBM'], why: '진동 1× 추세로 세정 시기를 정한다(MN05 현장).', lesson: 'MN05' },
  { id: 'magdry', part: '마그 펌프 공회전으로 내부 베어링 파손 반복', hint: '탱크 수위가 내려간 채 돌았다', ok: ['CM'], why: '부품만 바꾸면 또 깨진다 → 저수위·저유량 인터록을 더하는 개량(변경 관리 거쳐).', lesson: 'MN08' },
  { id: 'insul', part: '모터 권선 절연', hint: '절연 저항이 해마다 조금씩 내려간다', ok: ['CBM'], why: '같은 온도에서 잰 절연 저항·PI 추세로 판단한다(MN08).', lesson: 'MN08' },
  { id: 'lug', part: '히터 접촉기 단자 조임', hint: '풀리면 열화상에 뜨겁게 보인다', ok: ['CBM'], why: '정기 열화상으로 상간 비교 → 차이가 나면 손본다(MN07).', lesson: 'MN07' },
  { id: 'gasdet', part: '가스 감지기 센서', hint: '평소엔 울릴 일이 없어 고장 나도 모른다(숨은 고장)', ok: ['PM'], why: '숨은 고장은 상태 신호가 없다 → 정해진 주기의 범프 시험·교정(기능 시험)으로 찾는다(MN04·MN09).', lesson: 'MN04' },
  { id: 'fuse', part: '제어 회로 퓨즈', hint: '값싸고, 끊어지면 원인부터 보고 바꾼다', ok: ['BM'], why: '나이와 관계없이 과전류로 끊어진다 → 예비품을 두고 고장 시 교체(원인 확인 먼저).', lesson: 'MN01' },
];

export function sortRound(seed: number): SortItem[] { return shuffle(SORT_ITEMS, rng(seed)); }
export const isCorrectSort = (item: SortItem, m: Method) => item.ok.includes(m);

/* ───────── 순서 맞추기 ───────── */
export interface SeqStep { text: string; rank: number; why?: string }
export interface Sequence { id: string; title: string; lesson: string; intro: string; steps: SeqStep[] }

/** rank 가 같은 단계끼리는 순서를 바꿔도 맞다(레슨이 순서를 정하지 않은 묶음). */
export const SEQUENCES: readonly Sequence[] = [
  {
    id: 'pump', title: '펌프 분해 정비', lesson: 'MN08', intro: '약액 순환 펌프를 분해 정비해요. 사이트 절차·제조사 매뉴얼이 우선이에요.',
    steps: [
      { text: '작업 허가 · LOTO(전기·유체 에너지 차단, 0 확인)', rank: 1, why: '에너지가 남아 있으면 무엇도 만지지 않는다.' },
      { text: '배액·세정 — 보호구, 플랜지는 천천히', rank: 2, why: '약액이 남아 있을 수 있다.' },
      { text: '맞춤 표시·사진', rank: 3, why: '원래 자리로 돌아가게 — 분해 전에.' },
      { text: '분해 → 점검·측정(마모 링 틈, 축 흔들림, 실 면, 베어링)', rank: 4 },
      { text: '부품 교체 — 실 면은 맨손 금지', rank: 5 },
      { text: '조립 → 정렬 → 재조립 후 확인 다섯 가지', rank: 6, why: '회전 방향·정렬·진동·누설·전류(액을 채운 뒤).' },
    ],
  },
  {
    id: 'fan', title: '배기 팬 1× 진동 상승 조치', lesson: 'MN05', intro: '1× 반경 방향이 커져 불평형이 1순위예요.',
    steps: [
      { text: '사이트 절차·LOTO 후 임펠러 점검 — 파우더 부착·날개 변형·부식, 세정', rank: 1 },
      { text: '재가동 후 같은 점·같은 조건으로 재측정', rank: 2, why: '조건이 다르면 비교가 안 된다.' },
      { text: '1× 가 남으면 현장 밸런싱 또는 다른 원인(공진·축 휨) 확인', rank: 3 },
      { text: '세정 주기를 진동 추세로 정한다(CBM)', rank: 4 },
    ],
  },
  {
    id: 'lug', title: '뜨거운 단자(열화상) 조치', lesson: 'MN07', intro: '히터 접촉기 R상 단자가 다른 상보다 17 °C 높아요.',
    steps: [
      { text: '정비 일정 잡고 LOTO', rank: 1 },
      { text: '단자 풀림·산화·전선 압착·접점 마모 확인', rank: 2 },
      { text: '손질·교체 → 정격 토크로 조임', rank: 3 },
      { text: '재가동 후 부하가 충분할 때 다시 촬영 — 차이가 사라졌나', rank: 4, why: '조치 = 해결이 아니다. 숫자로 확인.' },
    ],
  },
  {
    id: 'burner', title: '버너 정비 후 정상 복귀 확인', lesson: 'MN09', intro: '버너·센서를 만진 뒤 끝내기 전에 하나씩 지워요. 목록과 기준값은 사이트 절차 우선.',
    steps: [
      { text: '리크 테스트(연료·O₂ 라인을 풀었으면 — 비눗물·압력 유지, 불꽃 금지)', rank: 1 },
      { text: '인터록 원복 — 우회·강제한 것이 모두 돌아왔나', rank: 2, why: '운전 전에. «우회된 채 잊힌 인터록»이 가장 위험.' },
      { text: '퍼지 → 점화 순서 정상, 한 번에 붙나', rank: 3 },
      { text: '화염 신호가 정비 전보다 올랐나', rank: 4 },
      { text: '온도 — 반응실·출구가 평소 범위로', rank: 5 },
      { text: '배기 CO — 평소 수준인가', rank: 5 },
      { text: '압력 — 가스압·차압·부압이 평소 범위인가', rank: 5 },
      { text: '값을 숫자로 적어 새 기준선으로', rank: 6 },
    ],
  },
  {
    id: 'ts', title: '트러블슈팅의 걸음', lesson: 'MN13', intro: '«가끔 Flame Fail» 을 만났을 때의 순서예요.',
    steps: [
      { text: '안전 먼저 — 위험을 멈추고, 손대기 전에 LOTO', rank: 0 },
      { text: '증상 확인 — 어떤 경보가, 언제, 몇 번, 어떤 값으로', rank: 1 },
      { text: '정보 모으기 — 고장 기록·경보 순서·트렌드·최근 변경', rank: 2 },
      { text: '범위 좁히기 — 정상인 부분을 지워 나간다(반분법)', rank: 3 },
      { text: '가설 세우고 하나씩 확인', rank: 4 },
      { text: '조치 — 한 번에 한 가지만 바꾼다', rank: 5 },
      { text: '복귀 확인 — 숫자가 정상으로 돌아왔나', rank: 6 },
      { text: '기록 — 다음 사람이 다시 할 수 있게', rank: 7 },
    ],
  },
];

/** 고른 순서가 맞나: rank 가 줄지 않으면 맞다. 틀린 자리(앞 단계보다 rank 가 작은 첫 자리)도 돌려준다. */
export function checkOrder(seq: Sequence, picked: number[]): { ok: boolean; firstWrong: number; correctCount: number } {
  let firstWrong = -1;
  // 자리마다 «정답 순서로 그 자리에 올 수 있는 rank»와 같은가로 센다
  const sortedRanks = seq.steps.map((s) => s.rank).sort((a, b) => a - b);
  let correctCount = 0;
  picked.forEach((idx, pos) => {
    const okHere = seq.steps[idx].rank === sortedRanks[pos];
    if (okHere) correctCount++;
    else if (firstWrong < 0) firstWrong = pos;
  });
  const ok = picked.length === seq.steps.length && firstWrong < 0;
  return { ok, firstWrong, correctCount };
}
export function shuffledIdx(seq: Sequence, seed: number): number[] {
  const r = rng(seed);
  const n = seq.steps.length;
  let a = shuffle([...Array(n).keys()], r);
  // 이미 정답 순서로 섞이면 놀이가 안 되니 한 번 더
  for (let k = 0; k < 5 && checkOrder(seq, a).ok; k++) a = shuffle(a, r);
  return a;
}

// 저장 형식 — localStorage['eq.v1'] 한 덩어리. 바꾸면 STATE_VERSION 을 올리고 migrate.ts 에 이전 단계를 더한다.

export const STATE_VERSION = 2; // v2: 장부 해시 사슬 · 시계 기준 · 익힘 코인 열쇠 · 아이별 상한 · PIN 보호(PBKDF2)

export type GameId = 'pop' | 'match' | 'spell' | 'train' | 'bingo' | 'rush' | 'phonics' | 'speak' | 'battle' | 'story' | 'ladder' | 'accents';
export const GAME_IDS: GameId[] = ['pop', 'match', 'spell', 'train', 'bingo', 'rush', 'phonics', 'speak', 'battle', 'story', 'ladder', 'accents'];
/** 발음 놀이 — 별만(말소리는 확인할 수 없어 코인·SRS 익힘에 들어가지 않는다) */
export const STARS_ONLY: readonly GameId[] = ['ladder', 'accents'];

export type SrsCard = {
  box: 1 | 2 | 3 | 4 | 5;
  due: string; // 'YYYY-MM-DD'
  seen: number;
  correct: number;
  wrong: number;
  lapses: number;
  /** 한 번이라도 2칸 이상에 올라갔나 — 코인은 이때 «한 번만» */
  mastered: boolean;
  masteredAt?: string;
  /** 익힐 때까지 3번 이상 틀렸으면 희귀 카드 */
  rare?: boolean;
  first: string;
  last: string;
};

export type PetKind = 'dragon' | 'cat' | 'bird' | 'dino';
export type Pet = { kind: PetKind; name: string; xp: number; fedDay?: string };

export type DayStat = {
  answered: number;
  correct: number;
  learned: number; // 새로 익힌(2칸) 항목
  newSeen: number; // 처음 본 항목
  ms: number; // 푼 시간(대략)
  adventure?: boolean;
  reviewDone?: boolean;
  coins: number;
  stars: number;
};

export type Profile = {
  id: string;
  name: string;
  avatar: string; // 이모지
  grade: number; // 3, 6 …
  createdAt: string;
  placementDone: boolean;
  startWorld: number;
  /** 부모가 직접 연 월드 */
  unlocked: number[];
  srs: Record<string, SrsCard>;
  stars: number; // 쓸 수 있는 별
  starsTotal: number;
  starsWeek: { week: string; n: number };
  streak: { count: number; best: number; last?: string; shieldWeek?: string };
  pet: Pet;
  inventory: string[];
  equipped: { hat?: string; theme?: string };
  badges: string[];
  bests: Partial<Record<GameId, number>>;
  stats: Record<string, DayStat>; // dayKey → 통계
  /** 적정 난이도(1–5) + 최근 정답 기록 */
  difficulty: number;
  recent: boolean[];
  sinceChange: number;
  bossesBeaten: number;
  storiesRead: string[];
  weeklyChallenge?: { week: string; score: number; passed: boolean; done?: boolean };
  prefs: { rate: number; koHints: boolean; showKo: boolean };
  /** 오늘의 모험에서 «패턴/단어» 번갈아 고르기 */
  learnToggle: number;
  /** 익힘 코인을 이미 받은 SRS 열쇠 — «학습 기록 초기화» 뒤에도 남아 열쇠마다 평생 한 번만 준다 */
  coinedKeys: string[];
  /** 아이별 환율(없으면 설정값) · 아이별 주간 지급 상한(없으면 학년 기본) */
  wonPerCoin?: number;
  payoutCapWon?: number;
  /** 이야기 id → 마지막으로 읽은 날(같은 날 다시 읽으면 덤 별 없음) */
  storyLast?: Record<string, string>;
  /** 이긴 보스 id(도감 «보스 카드») */
  bossDex?: string[];
  /** 깜짝 상자를 연 날 */
  chestDay?: string;
  /** 발음 챌린지 계단 — 오른 가장 높은 계단(0–6) · 계단별 최고 정확도(%) · 도전 횟수 */
  ladder?: { top: number; acc: Record<string, number>; plays: number };
};

/** audit = 코인 0 인 기록 줄(PIN 설정·시계 재설정·백업 가져옴) */
export type LedgerType = 'earn' | 'payout' | 'correction' | 'audit';
export type LedgerEntry = Readonly<{
  seq: number;
  at: string; // ISO
  day: string;
  profileId: string;
  type: LedgerType;
  coins: number; // + 받음 / − 나감
  won?: number;
  reason?: string;
  note?: string;
  requestId?: string;
  /** 앞 줄의 h + 이 줄 → cyrb53 (줄 하나를 고치면 사슬이 끊긴다) */
  h?: string;
}>;

export type RequestStatus = 'pending' | 'held' | 'approved' | 'rejected' | 'cancelled';
export type AllowanceRequest = {
  id: string;
  profileId: string;
  coins: number;
  won: number;
  /** 요청 당시 환율(1코인 = ?원) */
  rate: number;
  createdAt: string;
  status: RequestStatus;
  decidedAt?: string;
  message?: string;
  /** 아이가 축하/결과 화면을 봤나 */
  seen?: boolean;
  /** 실제로 준 코인·원(일부 승인·다시 매김) */
  paidCoins?: number;
  paidWon?: number;
  /** 승인할 때 기기 날짜(부모 확인용) */
  deviceDay?: string;
};

export type Settings = {
  wonPerCoin: number; // 1코인 = ?원 (기본 10 → 10코인 = 100원)
  minRequestCoins: number;
  /** 하루 상한 — «익힘» 코인에만(완주·복습·주간·연속 보너스는 따로) */
  dailyCoinCap: number;
  recommendedMinutes: number;
  nightLock: { enabled: boolean; start: string; end: string };
  familyGoalStars: number;
  sound: boolean;
};

export type PinRecord = {
  salt: string;
  hash: string;
  /** 없으면 옛 SHA-256 */
  algo?: 'sha256' | 'pbkdf2';
  iter?: number;
  setAt?: string;
  /** 복구 코드(한 번만 보여 주고 해시만 남긴다) */
  recovery?: { salt: string; hash: string; iter?: number };
};
export type PinGuard = { fails: number; until: number; total: number; sinceOk: number };
export type ClockAnomaly = { at: string; maxAt: string; kind: 'back' | 'server' };
export type ClockState = {
  /** 지금까지 본 가장 늦은 기기 시각 */
  maxAt: string;
  anomalies: ClockAnomaly[];
  /** 마지막 서버 시각 대조(기기 − 서버, ms) */
  server?: { at: string; gapMs: number };
};

export type AppState = {
  version: number;
  /** 저장할 때마다 1 씩 — 여러 창이 서로 덮어쓰지 않게 */
  rev: number;
  profiles: Profile[];
  activeId?: string;
  settings: Settings;
  pin?: PinRecord;
  pinGuard: PinGuard;
  clock: ClockState;
  requests: AllowanceRequest[];
  ledger: LedgerEntry[];
  family: { week: string; claimed: boolean; badges: number };
};

export const DEFAULT_SETTINGS: Settings = {
  wonPerCoin: 10,
  minRequestCoins: 100,
  dailyCoinCap: 30,
  recommendedMinutes: 15,
  nightLock: { enabled: true, start: '21:30', end: '07:00' },
  familyGoalStars: 1000,
  sound: true
};

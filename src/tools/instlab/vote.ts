// IN19 투표 논리 — MooN 구조에 센서 고장을 넣어 «트립 / 허위 트립 / 못 지킴 / 정상 운전»을 가린다.
// 고장 신호(NE43)·바이패스를 «위험 표»로 셀지 «빼고/정상 표»로 셀지에 따라 구조가 어떻게 내려가는지도 계산한다.
import { f } from './fmt';

export type Arch = '1oo1' | '1oo2' | '2oo2' | '2oo3';
export const ARCHS: readonly Arch[] = ['1oo1', '1oo2', '2oo2', '2oo3'];
export const archMN = (a: Arch) => ({ M: Number(a[0]), N: Number(a[3]) });

/** 채널 상태 — 정상 · 헛신호(안전 쪽 고장) · 숨은 고장(위험 쪽, 값이 굳음) · 고장 신호(감지됨, 3.6 mA 이하 등) · 바이패스 */
export type ChState = 'ok' | 'spurious' | 'stuck' | 'fault' | 'bypass';
export const CH_NAME: Record<ChState, string> = {
  ok: '정상', spurious: '헛신호', stuck: '숨은 고장', fault: '고장 신호', bypass: '바이패스',
};
export const CH_HINT: Record<ChState, string> = {
  ok: '공정이 위험하면 «위험», 아니면 «정상»이라 말해요.',
  spurious: '공정이 멀쩡해도 «위험»이라 말해요(안전 쪽 고장 — 헛짚음).',
  stuck: '값이 굳어 공정이 위험해도 «정상»이라 말해요(위험 쪽 고장 — 겉으로 안 보임).',
  fault: '전류가 NAMUR NE43 고장 범위(3.6 mA 이하·21 mA 이상) — 논리가 고장을 알아요.',
  bypass: '정비 중이라 이 채널의 판단을 강제로 정해 둬요.',
};

export interface VotePolicy {
  /** 감지된 고장 신호: 위험 표로 셈 / 빼고 남은 것으로 투표(+센서 고장 알람) */
  fault: 'danger' | 'exclude';
  /** 바이패스 채널: 정상 표로 고정 / 위험 표로 고정 */
  bypass: 'normal' | 'danger';
}
export const POLICY_DEFAULT: VotePolicy = { fault: 'danger', bypass: 'normal' };

export type Vote = 'danger' | 'normal' | 'out';
export type Outcome = 'run' | 'trip' | 'spurious' | 'fail';
export const OUTCOME_NAME: Record<Outcome, string> = {
  run: '정상 운전', trip: '정상 트립', spurious: '허위 트립', fail: '못 지킴',
};

export interface VoteResult {
  votes: Vote[];
  dangerCount: number;
  /** 고장 제외 뒤 실제로 필요한 «위험 표» 수와 투표에 남은 채널 수 */
  need: number;
  live: number;
  trip: boolean;
  outcome: Outcome;
  /** 논리가 «아는» 상태(고장 신호·바이패스)만 보고 정한 지금의 실효 구조 */
  effective: string;
  alarms: string[];
  steps: string[];
}

/** 한 번의 투표. demand = 공정이 실제로 위험한가 */
export function evaluate(arch: Arch, demand: boolean, chans: ChState[], pol: VotePolicy = POLICY_DEFAULT): VoteResult {
  const { M, N } = archMN(arch);
  const ch = chans.slice(0, N);
  while (ch.length < N) ch.push('ok');
  const votes: Vote[] = ch.map((s) => {
    switch (s) {
      case 'ok': return demand ? 'danger' : 'normal';
      case 'spurious': return 'danger';
      case 'stuck': return 'normal';
      case 'fault': return pol.fault === 'danger' ? 'danger' : 'out';
      case 'bypass': return pol.bypass === 'danger' ? 'danger' : 'normal';
    }
  });
  const out = votes.filter((v) => v === 'out').length;
  const live = N - out;
  const need = Math.min(M, live); // 빼고 투표: 2oo3 → 2oo2, 1oo2 → 1oo1 …
  const dangerCount = votes.filter((v) => v === 'danger').length;
  const trip = live > 0 && dangerCount >= need;
  const outcome: Outcome = trip ? (demand ? 'trip' : 'spurious') : (demand ? 'fail' : 'run');

  // 실효 구조: 논리가 아는 고정 표(고장 신호·바이패스)를 빼고, 남은 «살아 있는» 채널 중 몇 개가 위험이라 해야 서나
  const fixedDanger = ch.filter((s) => (s === 'fault' && pol.fault === 'danger') || (s === 'bypass' && pol.bypass === 'danger')).length;
  const fixedNormal = ch.filter((s) => s === 'bypass' && pol.bypass === 'normal').length;
  const freeCh = live - fixedDanger - fixedNormal;
  const needFree = need - fixedDanger;
  let effective: string;
  if (live === 0) effective = '보호 없음(투표할 채널이 없음)';
  else if (needFree <= 0) effective = '늘 트립(고정된 위험 표만으로 충분)';
  else if (needFree > freeCh) effective = '트립 불가(살아 있는 채널이 모자람)';
  else effective = `${needFree}oo${freeCh}`;

  const alarms: string[] = [];
  ch.forEach((s, k) => {
    if (s === 'fault') alarms.push(`센서 ${'ABC'[k]} 고장 신호 알람`);
    if (s === 'bypass') alarms.push(`센서 ${'ABC'[k]} 바이패스 중 — 보상 조치 필요`);
  });

  const steps = [
    `구조 ${arch}: ${N} 개 중 ${M} 개가 «위험»이면 트립`,
    `표: ${votes.map((v, k) => `${'ABC'[k]} ${v === 'danger' ? '위험' : v === 'normal' ? '정상' : '제외'}`).join(' · ')}`,
    out > 0 ? `고장 신호 ${out} 개를 빼고 투표 → ${need}oo${live}` : `필요한 위험 표 ${need} 개`,
    `위험 표 ${dangerCount} 개 ${trip ? '≥' : '<'} ${need} → ${trip ? '트립' : '트립 안 함'} · 공정은 ${demand ? '실제로 위험' : '정상'} → ${OUTCOME_NAME[outcome]}`,
  ];
  if (effective !== arch) steps.push(`지금 실효 구조: ${effective}`);
  return { votes, dangerCount, need, live, trip, outcome, effective, alarms, steps };
}

// ───────── 확률 비교(IN19 풀이 ①) ─────────

const choose = (n: number, k: number) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - i + 1)) / i; return c; };
/** n 개 중 k 개 이상이 사건일 확률(독립, 각 p) */
export function atLeast(n: number, k: number, p: number): number {
  let s = 0;
  for (let j = k; j <= n; j++) s += choose(n, j) * p ** j * (1 - p) ** (n - j);
  return s;
}
/** 못 지킬 확률 — 숨은 고장이 N − M + 1 개 이상이면 위험 표가 M 개 안 됨 */
export const failProb = (a: Arch, q: number) => { const { M, N } = archMN(a); return atLeast(N, N - M + 1, q); };
/** 헛멈춤 확률 — 헛신호가 M 개 이상 */
export const spuriousProb = (a: Arch, s: number) => { const { M, N } = archMN(a); return atLeast(N, M, s); };

// ───────── 반응 시간(IN19 풀이 ②) ─────────
export interface RespOk { total: number; limit: number; pass: boolean; steps: string[] }
export function responseTime(parts: number[], pst: number, frac = 0.5): RespOk {
  const total = parts.reduce((a, b) => a + b, 0);
  const limit = pst * frac;
  const pass = total <= limit;
  return {
    total, limit, pass,
    steps: [
      `반응 시간 = ${parts.map((p) => f(p, 2)).join(' + ')} = ${f(total, 2)} s`,
      `기준 = ${f(pst, 2)} × ${f(frac, 2)} = ${f(limit, 2)} s → ${f(total, 2)} s ${pass ? '≤' : '>'} ${f(limit, 2)} s → ${pass ? '만족' : '불만족'}`,
    ],
  };
}

// ───────── 게임 문제 ─────────
export interface Challenge { id: string; arch: Arch; demand: boolean; ch: ChState[]; pol: VotePolicy; story: string; why: string }

/** 레슨 IN19 의 표·심화 카드를 그대로 장면으로. 정답은 evaluate() 가 낸다(문제마다 이야기·풀이만 사람이 쓴다). */
export const CHALLENGES: readonly Challenge[] = [
  { id: 'c1', arch: '1oo1', demand: false, ch: ['spurious'], pol: POLICY_DEFAULT,
    story: '센서 하나(1oo1). 공정은 멀쩡한데 센서가 헛신호를 냈어요.',
    why: '하나뿐이라 그 센서가 헛짚으면 그대로 멈춰요. 1oo1 의 약점 ①.' },
  { id: 'c2', arch: '1oo1', demand: true, ch: ['stuck'], pol: POLICY_DEFAULT,
    story: '센서 하나(1oo1). 실제로 위험한데 센서 값이 굳어 있었어요(숨은 고장).',
    why: '위험 표가 하나도 없어요. 숨은 고장 하나에 보호가 사라져요 — 1oo1 의 약점 ②.' },
  { id: 'c3', arch: '1oo2', demand: true, ch: ['stuck', 'ok'], pol: POLICY_DEFAULT,
    story: '두 개 중 하나(1oo2). 실제로 위험, A 는 숨은 고장.',
    why: 'B 하나만 «위험»이라 해도 충분해요. 1oo2 는 하나가 숨어 고장 나도 지켜요.' },
  { id: 'c4', arch: '1oo2', demand: false, ch: ['spurious', 'ok'], pol: POLICY_DEFAULT,
    story: '두 개 중 하나(1oo2). 공정은 정상, A 가 헛신호.',
    why: '하나만 위험이라 해도 서는 구조라 헛신호 하나에도 서요. 잘 지키는 대신 헛멈춤이 늘어요(풀이 ① 0.19).' },
  { id: 'c5', arch: '2oo2', demand: true, ch: ['stuck', 'ok'], pol: POLICY_DEFAULT,
    story: '둘 다(2oo2). 실제로 위험, A 는 숨은 고장.',
    why: '두 표가 다 필요한데 B 하나뿐이에요. 헛멈춤은 드물지만 하나만 숨어 고장 나도 못 지켜요.' },
  { id: 'c6', arch: '2oo3', demand: false, ch: ['spurious', 'ok', 'ok'], pol: POLICY_DEFAULT,
    story: '셋 중 둘(2oo3). 공정은 정상, A 가 헛신호.',
    why: '위험 표 하나로는 모자라요. 하나가 헛짚어도 안 서요.' },
  { id: 'c7', arch: '2oo3', demand: true, ch: ['stuck', 'ok', 'ok'], pol: POLICY_DEFAULT,
    story: '셋 중 둘(2oo3). 실제로 위험, A 는 숨은 고장.',
    why: 'B·C 두 표로 충분해요. 하나가 숨어 고장 나도 지켜요 — 안전과 가동의 균형.' },
  { id: 'c8', arch: '2oo3', demand: false, ch: ['fault', 'spurious', 'ok'], pol: { fault: 'danger', bypass: 'normal' },
    story: '2oo3, 고장 신호는 «위험 표»로 센다. A 가 고장 신호(3.6 mA 미만), 공정은 정상인데 B 가 헛신호.',
    why: 'A 의 고장이 이미 위험 표 하나 → 사실상 1oo2. 여기에 B 헛신호가 더해져 서요.' },
  { id: 'c9', arch: '2oo3', demand: true, ch: ['bypass', 'stuck', 'ok'], pol: { fault: 'danger', bypass: 'normal' },
    story: '2oo3, A 를 정비하느라 바이패스(«정상 표»로 고정). 실제로 위험, B 는 숨은 고장.',
    why: '바이패스를 정상 표로 두면 2oo3 → 2oo2. 남은 B 가 숨은 고장이라 위험 표가 C 하나뿐 — 못 지켜요. 그래서 바이패스 중엔 보상 조치를 정해요.' },
  { id: 'c10', arch: '2oo3', demand: true, ch: ['bypass', 'stuck', 'ok'], pol: { fault: 'danger', bypass: 'danger' },
    story: '같은 상황인데 바이패스를 «위험 표»로 고정했어요. 실제로 위험, B 는 숨은 고장.',
    why: '바이패스가 위험 표 하나 → 사실상 1oo2. C 의 표만 더해져도 서요. 대신 헛멈춤은 늘어요.' },
];

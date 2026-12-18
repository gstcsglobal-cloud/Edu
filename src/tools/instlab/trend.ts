// IN20 트렌드 퍼즐 — 고장 장면 여섯 개의 트렌드(모양)를 만들고, «기록이 숨기는 것»(에일리어싱·필터·평균)을 계산한다.
// 장면은 레슨 IN03·IN04·IN18·IN20·IN01 의 현장 카드 그대로다. 그림의 점은 씨앗이 정해진 난수라 늘 같은 모양.
import { f, pos, type Fail } from './fmt';
import { gauss, rng } from './pressure';

export interface Line { label: string; ys: number[]; dash?: boolean }
export interface Panel { title: string; unit: string; lines: Line[]; lo?: number; hi?: number; hlines?: { y: number; label: string }[] }
export interface Puzzle {
  id: string;
  shape: string;
  prompt: string;
  xLabel: string;
  xs: number[];
  /** 가로축 위 사건 표시(예: «펌프 기동») */
  events?: { x: number; label: string }[];
  panels: Panel[];
  choices: string[];
  answer: number;
  why: string;
  lessons: string[];
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function flat(): Puzzle {
  const r = rng(11), n = 241, xs = range(n).map((i) => i / 4); // 60 분
  const mv: number[] = [], pv: number[] = [];
  const base = -1.0;
  let m = 55, slow = 0;
  for (let i = 0; i < n; i++) {
    const t = xs[i];
    if (i === 100) m = 70;                                     // 운전원이 블로워 출력을 바꿈
    if (i === 170) m = 45;
    slow = 0.85 * slow + 0.15 * gauss(r) * 0.01;
    const live = base - (m - 55) * 0.01 + slow + gauss(r) * 0.015;
    mv.push(m + gauss(r) * 0.3);
    pv.push(t < 15 ? live : NaN);
  }
  const stuck = pv[59];
  for (let i = 60; i < n; i++) pv[i] = stuck;                 // 막힌 순간 값이 갇힘
  return {
    id: 'flat', shape: '평평함',
    prompt: '인렛 압력이 어느 순간부터 한 줄로 평평해요. 그 뒤 블로워 출력을 두 번 바꿨는데도 꿈쩍하지 않아요.',
    xLabel: '분', xs,
    events: [{ x: 25, label: '출력↑' }, { x: 42.5, label: '출력↓' }],
    panels: [
      { title: '인렛 압력', unit: 'kPa', lines: [{ label: '인렛 압력', ys: pv }], lo: -1.4, hi: -0.6 },
      { title: '블로워 출력(MV)', unit: '%', lines: [{ label: 'MV', ys: mv }], lo: 30, hi: 80 },
    ],
    choices: ['공정이 아주 안정해서 좋은 상태', '압력 포트·임펄스 배관이 막혔다', 'PID 이득이 너무 크다', '블로워 인버터가 고장 났다'],
    answer: 1,
    why: '살아 있는 압력은 늘 잔떨림이 있고, 블로워 출력을 바꾸면 따라 움직여야 해요. 잔떨림이 사라지고 공정 변화에도 안 움직이면 «막힌 순간의 압력이 관에 갇힌» 모양이에요. «너무 안정한 값»도 경보다(IN04). 확인: 블로워·댐퍼를 조금 움직여 보기, 근처 바늘 압력계와 견주기, 포트 퍼지 상태.',
    lessons: ['IN04', 'IN20'],
  };
}

function stiction(): Puzzle {
  const n = 241, xs = range(n).map((i) => i * 2); // 8 분, 2 s 간격
  const r = rng(5);
  const mv: number[] = [], pv: number[] = [];
  // 정지 마찰: 출력이 띠(±dead)를 넘어야 밸브가 «툭» 움직인다 → MV 톱니, PV 네모
  let pos = 50, u = 50, y = 48.5; const sp = 50, dead = 3, Ki = 0.04, load = 1.5; // load: 맞는 개도가 붙은 자리와 달라 오차가 남는다
  for (let i = 0; i < n; i++) {
    if (Math.abs(u - pos) > dead) pos = u;          // 붙었다가 한 번에 미끄러짐
    y = y + 0.5 * (pos - load - y);                  // 빠른 유량 응답
    u = u + Ki * (sp - y) * 2;                       // 적분이 천천히 쌓임
    mv.push(u); pv.push(y + gauss(r) * 0.08);
  }
  return {
    id: 'stiction', shape: '톱니',
    prompt: '유량 고리가 자동 운전 중 일정한 박자로 출렁여요. 제어기 출력(MV)은 천천히 오르다 꺾이고, 유량(PV)은 계단처럼 뛰었다 머물러요. 튜닝을 낮춰도 박자만 느려져요.',
    xLabel: '초', xs,
    panels: [
      { title: '유량(PV)·설정(SP)', unit: '%', lines: [{ label: 'PV', ys: pv }, { label: 'SP', ys: xs.map(() => 50), dash: true }] },
      { title: '제어기 출력(MV)', unit: '%', lines: [{ label: 'MV', ys: mv }] },
    ],
    choices: ['PID 이득이 커서 헌팅', '제어 밸브 스틱션(정지 마찰)', 'ON/OFF 제어의 정상 동작', '전기 잡음'],
    answer: 1,
    why: 'MV 톱니 + PV 네모(계단)는 스틱션의 지문이에요. 스템이 붙어 있는 동안 적분이 출력을 쌓고, 힘이 넘치면 «툭» 움직여 지나쳐요. 헌팅이라면 둘 다 부드러운 물결이고 튜닝을 낮추면 줄어요. 확인: 수동에서 MV 를 0.5 % 씩 바꿔 실제 개도가 따라오나, 포지셔너 진단(IN18).',
    lessons: ['IN18', 'IN20'],
  };
}

function ramp(): Puzzle {
  const r = rng(23), n = 211, xs = range(n).map((i) => i / 10); // 21 일
  const mv: number[] = [], pv: number[] = [];
  for (let i = 0; i < n; i++) {
    const d = xs[i];
    const need = 55 + d * 2.6;                       // 같은 부압을 만드는 데 드는 힘이 점점 늚
    const m = Math.min(100, need);
    const p = need > 100 ? -1.0 + (need - 100) * 0.06 : -1.0; // 100 % 에 닿은 뒤 부압이 약해짐
    mv.push(m + gauss(r) * 0.6);
    pv.push(p + gauss(r) * 0.02);
  }
  return {
    id: 'ramp', shape: '경사',
    prompt: '인렛 압력은 SV(−1.0 kPa) 근처를 잘 지켜 왔어요. 그런데 몇 주 동안 블로워 출력이 서서히 오르더니, 100 % 에 닿은 날부터 압력이 0 쪽으로 올라가 알람이 났어요.',
    xLabel: '일', xs,
    panels: [
      { title: '인렛 압력', unit: 'kPa', lines: [{ label: '인렛 압력', ys: pv }], hlines: [{ y: -0.7, label: '알람' }], lo: -1.2, hi: -0.4 },
      { title: '블로워 출력(MV)', unit: '%', lines: [{ label: 'MV', ys: mv }], lo: 40, hi: 105 },
    ],
    choices: ['압력 센서 드리프트', '흐름 길이 서서히 막히는 중(충진물·필터)', '누가 SV 를 바꿨다', '블로워가 갑자기 멈췄다'],
    answer: 1,
    why: '제어는 잘 되는데 같은 부압을 만드는 데 힘이 점점 더 든다 = 흐름 길 어딘가의 저항이 커지는 중이에요. 알람보다 며칠 앞서 MV 의 경사가 말해 주고 있었어요. 충진물·필터 차압이 같이 올랐는지 보면 위치가 좁혀져요(IN20 현장).',
    lessons: ['IN20', 'IN15'],
  };
}

function wireoff(): Puzzle {
  const r = rng(31), n = 181, xs = range(n).map((i) => i / 3); // 60 분
  const pv: number[] = [];
  for (let i = 0; i < n; i++) pv.push(i < 110 ? 52 + Math.sin(i / 9) * 3 + gauss(r) * 0.6 : -25);
  return {
    id: 'wireoff', shape: '계단(곤두박질)',
    prompt: '압력 트렌드(범위 0~100 %)가 갑자기 −25 % 로 떨어져 한 점에 딱 멈췄어요. 잔떨림도 전혀 없어요.',
    xLabel: '분', xs,
    panels: [{ title: '압력(범위 %)', unit: '%', lines: [{ label: '압력', ys: pv }], lo: -35, hi: 70, hlines: [{ y: 0, label: '0 %' }] }],
    choices: ['공정 압력이 실제로 급락했다', '4–20 mA 신호선이 끊겼다(0 mA)', '영점이 천천히 흘렀다', '센서 필터가 너무 크다'],
    answer: 1,
    why: '0 mA 를 공식에 넣으면 (0 − 4) ÷ 16 = −25 %. 범위 밖 «−25 % 에 딱 멈춘 값»은 단선의 지문이에요. 4–20 mA 가 4 부터인 이유가 이것 — 선이 끊기면 0 mA 라 고장인 줄 알아요(NAMUR NE43: 3.6 mA 이하 = 고장, IN03).',
    lessons: ['IN03', 'IN20'],
  };
}

function noise(): Puzzle {
  const r = rng(41), n = 241, xs = range(n).map((i) => i / 4); // 60 분
  const a: number[] = [], b: number[] = [];
  for (let i = 0; i < n; i++) {
    const base = 30 + Math.sin(i / 40) * 0.6;
    const on = i >= 120;
    a.push(base + gauss(r) * (on ? 1.6 : 0.12));
    b.push(base + 0.2 + gauss(r) * 0.12);
  }
  return {
    id: 'noise', shape: '잡음',
    prompt: '세정수 온도 A 가 순환 펌프가 기동한 순간부터 빠르고 불규칙하게 떨려요. 같은 탱크를 재는 휴대용 기록계 B 는 매끈해요.',
    xLabel: '분', xs, events: [{ x: 30, label: '펌프 기동' }],
    panels: [{ title: '세정수 온도', unit: '°C', lines: [{ label: 'A(설비 센서)', ys: a }, { label: 'B(휴대용)', ys: b, dash: true }], lo: 25, hi: 35 }],
    choices: ['물 온도가 실제로 요동친다', '접지 루프·차폐 불량으로 전기 잡음이 들어온다', '샘플링이 너무 느리다', '밸브 스틱션'],
    answer: 1,
    why: '같은 공정을 보는 다른 계기(B)는 조용한데 A 만 떨린다 → 공정이 아니라 신호 쪽. 펌프 기동과 시점이 같으면 전동기·인버터 잡음이 접지 루프·차폐 불량으로 들어오는 그림이에요(IN03). 필터로 가리기보다 접지·차폐부터 봐요.',
    lessons: ['IN03', 'IN20'],
  };
}

function drift(): Puzzle {
  const r = rng(53), n = 181, xs = range(n).map((i) => i / 2); // 90 일
  const a: number[] = [], b: number[] = [];
  for (let i = 0; i < n; i++) {
    const proc = 50 + Math.sin(i / 15) * 0.4 + gauss(r) * 0.15;
    a.push(proc + xs[i] * 0.025);            // 혼자만 천천히 기울어짐
    b.push(proc + gauss(r) * 0.1);
  }
  return {
    id: 'drift', shape: '경사(혼자만)',
    prompt: '같은 덕트 압력을 재는 전송기 두 대(A·B). 석 달 동안 A 만 천천히 올라가 지금은 B 보다 2 % 넘게 높아요. 둘 다 잔떨림은 살아 있어요.',
    xLabel: '일', xs,
    panels: [{ title: '덕트 압력(범위 %)', unit: '%', lines: [{ label: 'A', ys: a }, { label: 'B', ys: b, dash: true }], lo: 48, hi: 54 }],
    choices: ['공정이 서서히 변하는 중', 'A 센서의 드리프트', 'B 센서가 굳었다', '샘플링 에일리어싱'],
    answer: 1,
    why: '공정이 변했다면 둘 다 기울었을 거예요. 혼자만 천천히 한쪽으로 가면 그 센서의 드리프트(IN01). B 는 잔떨림이 살아 있어 굳은 게 아니에요. 기준과 비교해 as-found 를 적고(IN02), 교정 주기·센서 상태를 봐요.',
    lessons: ['IN01', 'IN02', 'IN20'],
  };
}

/** 장면 여섯 개 — 순서는 쉬운 것부터 */
export const PUZZLES: readonly Puzzle[] = [wireoff(), flat(), noise(), drift(), ramp(), stiction()];

// ───────── 기록이 숨기는 것 ─────────

/** 접힌(보이는) 주파수 — 샘플링 fs 로 찍은 f 의 물결 */
export function aliasFreq(fHz: number, fsHz: number): number {
  const k = Math.round(fHz / fsHz);
  return Math.abs(fHz - k * fsHz);
}
export interface AliasOk { ok: true; nyquistOk: boolean; fa: number; period: number; steps: string[] }
export function alias(periodS: number, sampleS: number): AliasOk | Fail {
  if (!pos(periodS) || !pos(sampleS)) return { ok: false, errors: ['주기와 샘플링 간격은 0 보다 커야 해요.'] };
  const fq = 1 / periodS, fs = 1 / sampleS;
  const nyquistOk = fs > 2 * fq;
  const fa = nyquistOk ? fq : aliasFreq(fq, fs);
  const period = fa > 0 ? 1 / fa : Infinity;
  const steps = [
    `f = 1 ÷ ${f(periodS, 3)} = ${f(fq, 4)} Hz · f_s = 1 ÷ ${f(sampleS, 3)} = ${f(fs, 4)} Hz · 필요 f_s > 2 × ${f(fq, 4)} = ${f(2 * fq, 4)} Hz → ${nyquistOk ? '만족' : '불만족'}`,
    nyquistOk ? `물결이 제 주기(${f(periodS, 3)} s)로 보여요. 모양까지 보려면 한 주기에 5~10 점(${f(periodS / 10, 3)}~${f(periodS / 5, 3)} s 간격)`
      : fa === 0 ? '보이는 주파수 0 → 물결이 «평평한 값»으로 숨어요'
        : `보이는 주파수 = |${f(fq, 4)} − ${f(Math.round(fq / fs), 0)} × ${f(fs, 4)}| = ${f(fa, 4)} Hz → 1 ÷ ${f(fa, 4)} = ${f(period, 2)} s 주기의 가짜 물결`,
  ];
  return { ok: true, nyquistOk, fa, period, steps };
}

export interface FilterOk { ok: true; t: number; steps: string[] }
/** 1차 필터를 지난 계단이 트립 설정에 닿는 시간: y = y0 + (y1 − y0)(1 − e^(−t/τ)) */
export function filterTrip(y0: number, y1: number, trip: number, tau: number): FilterOk | Fail {
  if (!(y1 > trip && trip > y0)) return { ok: false, errors: ['설정은 처음 값과 나중 값 사이여야 해요(처음 < 설정 < 나중).'] };
  if (!(tau >= 0)) return { ok: false, errors: ['필터 시상수는 0 이상이어야 해요.'] };
  if (tau === 0) return { ok: true, t: 0, steps: ['필터가 없으면 다음 계산 주기에 바로 설정을 넘어요 → 필터 늦음 0'] };
  const ratio = (y1 - trip) / (y1 - y0);
  const t = -tau * Math.log(ratio);
  return {
    ok: true, t,
    steps: [
      `y = ${f(y0, 2)} + ${f(y1 - y0, 2)} × (1 − e^(−t/${f(tau, 2)})) = ${f(trip, 2)} → e^(−t/${f(tau, 2)}) = ${f(y1 - trip, 2)} ÷ ${f(y1 - y0, 2)} = ${f(ratio, 3)}`,
      `t = ${f(tau, 2)} × ln ${f(1 / ratio, 3)} = ${f(t, 1)} s`,
    ],
  };
}
/** N 점 이동평균의 늦음 ≈ (N − 1) ÷ 2 × 간격 */
export const maLag = (N: number, dt: number) => ((N - 1) / 2) * dt;
/** 짧은 사건(높이·길이)이 평균 창에서 남는 크기 */
export const avgHide = (peak: number, dur: number, win: number) => (peak * dur) / win;

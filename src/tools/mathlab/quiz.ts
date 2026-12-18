// MA01 어림 퀴즈 — 레슨이 쓰는 현장 양(LPM·kW·mm·L)으로 문제를 만들고, 보기는 «자릿수»만 다르다.
// 보기 넷은 참값 × 10ᵏ(k 가 하나씩 다름) — 0 하나 빠뜨리는 실수를 잡는 연습(MA01 «어림» 카드).
import { f, g } from './calc';

export interface Question {
  id: string;
  prompt: string;
  unit: string;
  exact: number;
  options: number[];
  correct: number;
  /** 어림 길(둥근 수로) */
  rough: string[];
}

type Gen = (pick: <T>(xs: readonly T[]) => T) => Omit<Question, 'options' | 'correct'>;

/** 같은 씨앗이면 같은 문제(검사·다시 하기용) */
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

export const TEMPLATES: Record<string, Gen> = {
  // MA01 «어림» 예 2 — 100 LPM 한 시간 → 6 m³
  flowHours: (pick) => {
    const q = pick([20, 50, 100, 200, 500]);
    const h = pick([1, 8, 24]);
    const exact = (q * 60 * h) / 1000;
    return {
      id: `flowHours-${q}-${h}`, prompt: `${q} LPM 으로 ${h}시간 흘리면 몇 m³?`, unit: 'm³', exact,
      rough: [`1분에 ${q} L → ${h}시간 = ${f(h * 60)}분`, `${q} × ${f(h * 60)} = ${f(q * h * 60)} L`, `÷ 1,000 → ${g(exact, 3)} m³`],
    };
  },
  // MA01 풀이 ① — 49.8 LPM 하루 → 약 72 m³
  flowDay: (pick) => {
    const q = pick([9.8, 49.8, 102, 198]);
    const exact = (q * 1440) / 1000;
    const r = Math.round(q / 10) * 10 || 10;
    return {
      id: `flowDay-${q}`, prompt: `MFC 가 하루 종일 ${q} LPM 을 흘렸어요. 하루 몇 m³?`, unit: 'm³', exact,
      rough: [`${q} ≈ ${r}`, `하루 = 1,440분 ≈ 1,500분`, `${r} × 1,500 = ${f(r * 1500)} L ≈ ${g((r * 1500) / 1000, 2)} m³`, `참값 ${g(exact, 3)} m³`],
    };
  },
  // MA01 «어림» 예 1 — 49.8 × 61 ≈ 3,000
  multiply: (pick) => {
    const [a, b] = pick([[49.8, 61], [21, 0.48], [98, 1020], [3.1, 19], [0.52, 980], [7.9, 0.031]] as const);
    const exact = a * b;
    const ra = Number(a.toPrecision(1)), rb = Number(b.toPrecision(1));
    return {
      id: `multiply-${a}-${b}`, prompt: `${a} × ${f(b, 3)} 는 대략?`, unit: '', exact,
      rough: [`둥글게: ${a} ≈ ${f(ra, 3)}, ${f(b, 3)} ≈ ${f(rb, 3)}`, `${f(ra, 3)} × ${f(rb, 3)} = ${g(ra * rb, 2)}`, `참값 ${g(exact, 4)}`],
    };
  },
  // MA18 — 2.2 kW × 8,760 h = 19,272 kWh
  energyYear: (pick) => {
    const p = pick([0.75, 2.2, 5.5, 11]);
    const exact = p * 8760;
    return {
      id: `energyYear-${p}`, prompt: `${p} kW 펌프가 1년 내내 돌면 몇 kWh?`, unit: 'kWh', exact,
      rough: [`1년 = 24 × 365 = 8,760 h ≈ 10,000 h`, `${p} × 10,000 = ${f(p * 10000)} → 조금 작게`, `참값 ${f(exact)} kWh`],
    };
  },
  // MA04 — 200 mm × 300 mm = 0.06 m²
  duct: (pick) => {
    const [a, b] = pick([[200, 300], [100, 150], [400, 600], [250, 250], [50, 80]] as const);
    const exact = (a * b) / 1e6;
    return {
      id: `duct-${a}-${b}`, prompt: `${a} mm × ${b} mm 사각 덕트 단면은 몇 m²?`, unit: 'm²', exact,
      rough: [`m 로 먼저: ${a / 1000} m × ${b / 1000} m`, `= ${g(exact, 3)} m²`, `mm² 로 하면 ${f(a * b)} mm² ÷ 1,000,000 (÷ 1,000 이 아님)`],
    };
  },
  // MA11 — 50 L ÷ 100 LPM = 0.5분 = 30 s
  tau: (pick) => {
    const [v, q] = pick([[50, 100], [20, 10], [200, 50], [5, 20], [100, 25]] as const);
    const exact = (v / q) * 60;
    return {
      id: `tau-${v}-${q}`, prompt: `${v} L 반응실을 ${q} LPM 으로 퍼지 — 시상수 τ = V ÷ Q 는 몇 초?`, unit: 's', exact,
      rough: [`${v} ÷ ${q} = ${g(v / q, 3)} min`, `× 60 = ${g(exact, 3)} s`],
    };
  },
  // MA03 — 1 % = 10,000 ppm
  ppm: (pick) => {
    const p = pick([0.5, 2, 0.02, 4.4, 0.1]);
    const exact = p * 10000;
    return {
      id: `ppm-${p}`, prompt: `${p} vol% 는 몇 ppm?`, unit: 'ppm', exact,
      rough: [`1 % = 10,000 ppm`, `${p} × 10,000 = ${f(exact)} ppm`],
    };
  },
  // MA12 — 100 L/min 이 40 mm 관 → 약 1.3 m/s
  pipeV: (pick) => {
    const [q, d] = pick([[100, 40], [100, 20], [20, 15], [500, 80]] as const);
    const A = (Math.PI * (d / 1000) ** 2) / 4;
    const exact = q / 60000 / A;
    return {
      id: `pipeV-${q}-${d}`, prompt: `${q} L/min 이 안지름 ${d} mm 관을 흐르면 평균 유속은 몇 m/s?`, unit: 'm/s', exact,
      rough: [`Q = ${q} ÷ 60,000 ≈ ${g(q / 60000, 2)} m³/s`, `A = π${d}² ÷ 4 ≈ ${g(A, 2)} m² (≈ 0.8 × ${d / 1000}²)`, `v ≈ ${g(exact, 2)} m/s`],
    };
  },
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES);

/** 문제 하나: 보기 넷은 참값 × 10ᵏ, 정답 자리는 고르게 */
export function makeQuestion(next: () => number, template?: string): Question {
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)];
  const id = template ?? pick(TEMPLATE_IDS);
  const q = TEMPLATES[id](pick);
  const correct = Math.floor(next() * 4);
  const options = [0, 1, 2, 3].map((i) => q.exact * 10 ** (i - correct));
  return { ...q, options, correct };
}

/** 한 판 = n 문제(같은 틀이 연달아 나오지 않게) */
export function makeRound(seed: number, n = 8): Question[] {
  const next = rng(seed);
  const out: Question[] = [];
  let prev = '';
  while (out.length < n) {
    const ids = TEMPLATE_IDS.filter((t) => t !== prev);
    const t = ids[Math.floor(next() * ids.length)];
    out.push(makeQuestion(next, t));
    prev = t;
  }
  return out;
}

/** 보기 글자: 유효 숫자 2자리(작으면 소수, 크면 쉼표) */
export const optLabel = (v: number) => g(v, 2);

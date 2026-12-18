// IN05 열전대(K형 기전력·냉접점) · IN06 측온 저항체 선식별 오차.
import { f, fin, nonneg, pos, sf, type Fail } from './fmt';

// ───────── K형 기전력 — NIST ITS-90 기준 함수(냉접점 0 °C, mV) ─────────
// t ≥ 0 °C: Σ cᵢ tⁱ + a₀ exp(a₁ (t − a₂)²) · t < 0 °C: Σ cᵢ tⁱ (NIST Monograph 175 의 K형 계수)
const KPOS = [
  -0.176004136860e-1, 0.389212049750e-1, 0.185587700320e-4, -0.994575928740e-7, 0.318409457190e-9,
  -0.560728448890e-12, 0.560750590590e-15, -0.320207200030e-18, 0.971511471520e-22, -0.121047212750e-25,
];
const KA = [0.1185976, -0.1183432e-3, 0.1269686e3];
const KNEG = [
  0, 0.394501280250e-1, 0.236223735980e-4, -0.328589067840e-6, -0.499048287770e-8, -0.675090591730e-10,
  -0.574103274280e-12, -0.310888728940e-14, -0.104516093650e-16, -0.198892668780e-19, -0.163226974860e-22,
];
export const K_MIN = -270, K_MAX = 1372;

/** K형 기전력 E(t), mV (냉접점 0 °C) */
export function emfK(t: number): number {
  const c = t >= 0 ? KPOS : KNEG;
  let e = 0, p = 1;
  for (const ci of c) { e += ci * p; p *= t; }
  if (t >= 0) e += KA[0] * Math.exp(KA[1] * (t - KA[2]) ** 2);
  return e;
}
/** 거꾸로: 기전력(mV) → 온도(°C). 기준 함수를 이분법으로 풀어 표와 같은 값을 낸다. */
export function tempK(mv: number): number {
  let lo = K_MIN, hi = K_MAX;
  if (mv <= emfK(lo)) return lo;
  if (mv >= emfK(hi)) return hi;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (emfK(mid) < mv) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export type TcWiring = 'ext' | 'reversed' | 'copper' | 'short';
export interface TcInput {
  /** 측온 접점(공정) 온도 */
  tHot: number;
  /** 센서 머리(헤드) 온도 — 열전대 선이 보상 도선·구리선으로 바뀌는 곳 */
  tHead: number;
  /** 계기 단자(실제 냉접점) 온도 */
  tTerm: number;
  /** 냉접점 보상 센서가 읽은 단자 온도(보상이 틀리면 tTerm 과 다름) */
  tCjc: number;
  /** 냉접점 보상을 하나 */
  cjc: boolean;
  wiring: TcWiring;
}
export interface TcOk { ok: true; eTerm: number; eAdd: number; eTotal: number; indicated: number; err: number; steps: string[] }

const mv = (v: number) => `${f(v, 3)} mV`;

/** 열전대 회로의 지시 온도 — 구간마다 생기는 기전력을 더하고, 계기가 보상값을 더해 표에서 읽는다 */
export function thermocouple(i: TcInput): TcOk | Fail {
  const all = [i.tHot, i.tHead, i.tTerm, i.tCjc];
  if (!all.every(fin)) return { ok: false, errors: ['온도를 모두 넣어 주세요.'] };
  if (all.some((t) => t < K_MIN || t > K_MAX)) return { ok: false, errors: [`K형 표 범위(${K_MIN}~${f(K_MAX, 0)} °C) 안의 온도를 넣어 주세요.`] };
  const E = emfK;
  const steps: string[] = [];
  let eTerm: number;
  switch (i.wiring) {
    case 'ext':
      eTerm = E(i.tHot) - E(i.tTerm);
      steps.push(`열전대 구간 E(${f(i.tHot, 1)}) − E(${f(i.tHead, 1)}) + 보상 도선 구간 E(${f(i.tHead, 1)}) − E(${f(i.tTerm, 1)}) = ${mv(E(i.tHot))} − ${mv(E(i.tTerm))} = ${mv(eTerm)}`);
      break;
    case 'reversed':
      eTerm = E(i.tHot) - E(i.tHead) - (E(i.tHead) - E(i.tTerm));
      steps.push(`열전대 구간 ${mv(E(i.tHot))} − ${mv(E(i.tHead))} 에, 극성이 반대인 보상 도선 구간 −(${mv(E(i.tHead))} − ${mv(E(i.tTerm))}) → ${mv(eTerm)}`);
      steps.push(`정상보다 ${mv(2 * (E(i.tHead) - E(i.tTerm)))} 적음 = 2 × (머리 − 단자 구간의 기전력)`);
      break;
    case 'copper':
      eTerm = E(i.tHot) - E(i.tHead);
      steps.push(`구리선은 기전력을 만들지 않아 냉접점이 머리로 옮겨감 → ${mv(E(i.tHot))} − ${mv(E(i.tHead))} = ${mv(eTerm)}`);
      break;
    case 'short':
      eTerm = 0;
      steps.push('두 선이 단자 가까이에서 닿음 → 그 자리가 새 측온 접점(단자 온도와 같음) → 단자 기전력 ≈ 0 mV');
      break;
  }
  const eAdd = i.cjc ? E(i.tCjc) : 0;
  steps.push(i.cjc
    ? `계기가 보상 센서 값 ${f(i.tCjc, 1)} °C 몫 E(${f(i.tCjc, 1)}) = ${mv(eAdd)} 을 더함 → ${mv(eTerm + eAdd)}`
    : `냉접점 보상 없음 → 단자 기전력 ${mv(eTerm)} 을 그대로 표에서 읽음`);
  const eTotal = eTerm + eAdd;
  const indicated = tempK(eTotal);
  const err = indicated - i.tHot;
  steps.push(`표(기준 함수)에서 ${mv(eTotal)} → 약 ${f(indicated, 1)} °C (실제 ${f(i.tHot, 1)} °C 보다 ${sf(err, 1)} °C)`);
  return { ok: true, eTerm, eAdd, eTotal, indicated, err, steps };
}

// ───────── IN06 · 측온 저항체 선식별 오차 ─────────

/** 구리 20 °C 저항률(Ω·m) — IN06 풀이 ① 의 값 */
export const RHO_CU = 1.724e-8;
/** Pt100 저항 온도계수(/°C, 0~100 °C 평균) */
export const ALPHA = 0.00385;

export const ptR = (t: number, r0 = 100) => r0 * (1 + ALPHA * t);
export const ptT = (r: number, r0 = 100) => (r / r0 - 1) / ALPHA;
/** IEC 60751 캘린더–반 뒤젠 식(0 °C 이상) — 직선 어림과 비교용 */
export const ptRcvd = (t: number, r0 = 100) => r0 * (1 + 3.9083e-3 * t - 5.775e-7 * t * t);

export interface RtdInput { r0: 100 | 1000; wires: 2 | 3 | 4; lengthM: number; areaMm2: number; rho: number; imbalance: number; tTrue: number }
export interface RtdOk { ok: true; rPerM: number; rLead: number; added: number; rTrue: number; rRead: number; err: number; tRead: number; sens: number; steps: string[] }

/** 결선 방식에 따라 센서 저항에 더해지는 선 저항과 온도 오차 */
export function rtdWiring(i: RtdInput): RtdOk | Fail {
  const errors: string[] = [];
  if (!pos(i.lengthM)) errors.push('선 길이(편도)는 0 보다 커야 해요.');
  if (!pos(i.areaMm2)) errors.push('선 굵기는 0 보다 커야 해요.');
  if (!pos(i.rho)) errors.push('저항률은 0 보다 커야 해요.');
  if (!fin(i.tTrue)) errors.push('실제 온도를 넣어 주세요.');
  if (i.wires === 3 && !nonneg(i.imbalance)) errors.push('두 선의 저항 차는 0 이상이어야 해요.');
  if (errors.length) return { ok: false, errors };
  const rPerM = i.rho / (i.areaMm2 * 1e-6);
  const rLead = rPerM * i.lengthM;
  const sens = ALPHA * i.r0; // Ω/°C
  const added = i.wires === 2 ? 2 * rLead : i.wires === 3 ? i.imbalance : 0;
  const rTrue = ptR(i.tTrue, i.r0);
  const rRead = rTrue + added;
  const err = added / sens;
  const tRead = i.tTrue + err;
  const name = i.r0 === 100 ? 'Pt100' : 'Pt1000';
  const steps = [
    `선 1 m 저항 = ${f(i.rho * 1e8, 3)}×10⁻⁸ Ω·m ÷ ${f(i.areaMm2, 3)}×10⁻⁶ m² = ${f(rPerM, 4)} Ω/m → 한 가닥 ${f(i.lengthM, 1)} m = ${f(rLead, 3)} Ω`,
    i.wires === 2 ? `2선: 왕복 두 가닥이 모두 더해짐 = 2 × ${f(rLead, 3)} = ${f(added, 3)} Ω`
      : i.wires === 3 ? `3선: 세 선이 같다는 가정으로 지우고, 남는 것은 두 선의 저항 차 ${f(i.imbalance, 3)} Ω`
        : '4선: 전류선과 전압선이 따로라 선 저항이 거의 완전히 빠짐 → 0 Ω',
    `${name} 감도 = ${f(i.r0, 0)} × ${ALPHA} = ${f(sens, 3)} Ω/°C`,
    `오차 = ${f(added, 3)} ÷ ${f(sens, 3)} ≈ ${f(err, 2)} °C ${added > 0 ? '높게' : ''}`.trim(),
    `센서 ${f(rTrue, 3)} Ω + 선 ${f(added, 3)} Ω = ${f(rRead, 3)} Ω → ${f(tRead, 2)} °C 로 읽힘`,
  ];
  return { ok: true, rPerM, rLead, added, rTrue, rRead, err, tRead, sens, steps };
}

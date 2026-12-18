// 재주문점 계산기(MN11) — 재주문점 = 리드 타임 동안 사용량 + 안전 재고.
// 소비는 포아송(드문 고장 부품의 흔한 출발 가정)으로 보고 두 가지로 낸다: 정규 근사(m + z√m) 와 포아송 누적 확률로 직접.
import { f, fx, type Fail } from './fmt';

/** 서비스 수준 → z (레슨 관례: 95 % = 1.65) */
export const Z_TABLE: readonly { sl: number; z: number }[] = [
  { sl: 0.9, z: 1.28 }, { sl: 0.95, z: 1.65 }, { sl: 0.975, z: 1.96 }, { sl: 0.99, z: 2.33 },
];

export function poissonPmf(m: number, k: number): number {
  // 로그로 계산해 큰 k 에서도 넘치지 않게
  let lf = 0;
  for (let i = 2; i <= k; i++) lf += Math.log(i);
  return Math.exp(-m + k * Math.log(m) - lf);
}
export function poissonCdf(m: number, k: number): number {
  let s = 0;
  for (let i = 0; i <= k; i++) s += poissonPmf(m, i);
  return Math.min(1, s);
}

export interface RopIn {
  perYear: number;    // 연간 사용량(개/년)
  leadWeeks: number;  // 리드 타임(주)
  leadSdWeeks: number; // 리드 타임 흔들림 σ_L (주), 0 이면 일정
  sl: number;         // 서비스 수준(0.9 / 0.95 / …)
  z: number;
}
export interface RopOk {
  ok: true; d: number; m: number; sigma: number; ss: number; ropNormal: number; ropNormalUp: number;
  ropPoisson: number; cdf: number[]; steps: string[];
}

export function reorderPoint(p: RopIn): RopOk | Fail {
  const e: string[] = [];
  if (!(p.perYear > 0)) e.push('연간 사용량은 0보다 커야 해요.');
  if (!(p.leadWeeks > 0)) e.push('리드 타임은 0보다 커야 해요.');
  if (!(p.leadSdWeeks >= 0)) e.push('리드 타임 흔들림은 0 이상이에요.');
  if (!(p.sl > 0 && p.sl < 1)) e.push('서비스 수준은 0 ~ 100 % 사이예요.');
  if (e.length) return { ok: false, errors: e };
  const d = p.perYear / 52;
  const m = d * p.leadWeeks;
  const varTotal = m + d * d * p.leadSdWeeks ** 2;
  const sigma = Math.sqrt(varTotal);
  const ss = p.z * sigma;
  const ropNormal = m + ss;
  const ropNormalUp = Math.ceil(ropNormal - 1e-9);
  const cdf: number[] = [];
  let k = 0;
  // 포아송 표는 «평균 리드 타임» 기준(리드 타임 흔들림은 정규 근사 쪽에만 들어간다)
  for (; k < 200; k++) { cdf.push(poissonCdf(m, k)); if (cdf[k] >= p.sl) break; }
  const ropPoisson = k;
  const steps = [
    `주당 사용 d = ${f(p.perYear)} ÷ 52 = ${fx(d, 4)} 개/주`,
    `리드 타임 동안 평균 m = ${f(p.perYear)} × ${f(p.leadWeeks)} ÷ 52 = **${fx(m, 2)}개**`,
    p.leadSdWeeks > 0
      ? `흔들림 σ = √(L·d + d²·σ_L²) = √(${fx(m, 3)} + ${fx(d * d, 4)} × ${f(p.leadSdWeeks ** 2)}) = √${fx(varTotal, 3)} = ${fx(sigma, 3)}`
      : `흔들림 σ = √m = √${fx(m, 2)} = ${fx(sigma, 3)} (포아송: 분산 = 평균)`,
    `안전 재고 = z × σ = ${f(p.z, 2)} × ${fx(sigma, 3)} = ${fx(ss, 2)}개 (서비스 수준 ${f(p.sl * 100, 1)} %)`,
    `재주문점(정규 근사) = ${fx(m, 2)} + ${fx(ss, 2)} = ${fx(ropNormal, 2)} → 올려서 **${ropNormalUp}개**`,
    `포아송 누적(m = ${fx(m, 2)}): ${cdf.map((c, i) => `${i}개 ${fx(c, 4)}`).join(' · ')}`,
    `처음으로 ${f(p.sl * 100, 1)} % 이상이 되는 개수 → 포아송 재주문점 **${ropPoisson}개** (${fx(cdf[ropPoisson] * 100, 2)} %)`,
  ];
  return { ok: true, d, m, sigma, ss, ropNormal, ropNormalUp, ropPoisson, cdf, steps };
}

/** 가장 단순한 꼴: 하루(주·월) 사용량 × 리드 타임 + 안전 재고 */
export const simpleRop = (use: number, lead: number, ss: number) => use * lead + ss;

/** 경제적 주문량 EOQ = √(2·D·S ÷ H) */
export function eoq(D: number, S: number, H: number): { ok: true; q: number; orders: number; steps: string[] } | Fail {
  if (!(D > 0 && S > 0 && H > 0)) return { ok: false, errors: ['연간 사용량·1회 주문 비용·1개 1년 보관 비용은 모두 0보다 커야 해요.'] };
  const q = Math.sqrt((2 * D * S) / H);
  return { ok: true, q, orders: D / q, steps: [`EOQ = √(2 × ${f(D)} × ${f(S)} ÷ ${f(H)}) = √${f((2 * D * S) / H, 2)} = **${fx(q, 1)}개**`, `연 주문 횟수 = ${f(D)} ÷ ${fx(q, 1)} ≈ ${f(D / q, 1)}번`] };
}

/** 재고를 k 개 두고 버틸 확률 — «3개 남으면 주문» 같은 규칙 점검 */
export const coverProb = (m: number, k: number) => poissonCdf(m, k);

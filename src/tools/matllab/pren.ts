// PREN(MT06)과 젖음–마름 농축(MT06 풀이 ② · MT14 풀이 ②) — 점수·배수 계산만. 수명·합격 판정은 하지 않는다.
import { f, sup, type Fail } from './fmt';

export interface Grade { id: string; label: string; Cr: number; Mo: number; N: number }
/** MT06 카드·풀이 ① 의 성분(질량 %) */
export const GRADES: readonly Grade[] = [
  { id: '304', label: '304', Cr: 18.2, Mo: 0, N: 0.05 },
  { id: '316L', label: '316L', Cr: 17.0, Mo: 2.1, N: 0.05 },
  { id: '2205', label: '2205 듀플렉스', Cr: 22.5, Mo: 3.2, N: 0.17 },
  { id: '2507', label: '2507 슈퍼 듀플렉스', Cr: 25.0, Mo: 4.0, N: 0.27 },
];

export const pren = (Cr: number, Mo: number, N: number) => Cr + 3.3 * Mo + 16 * N;

export function prenCalc(Cr: number, Mo: number, N: number): { ok: true; P: number; steps: string[]; band: string } | Fail {
  if ([Cr, Mo, N].some((v) => !Number.isFinite(v) || v < 0)) return { ok: false, errors: ['성분은 0 이상의 질량 % 로 넣어 주세요.'] };
  if (Cr + Mo + N > 100) return { ok: false, errors: ['성분 합이 100 % 를 넘어요.'] };
  const P = pren(Cr, Mo, N);
  const steps = [
    `PREN = Cr + 3.3 × Mo + 16 × N (질량 %)`,
    `= ${f(Cr, 2)} + 3.3 × ${f(Mo, 2)} + 16 × ${f(N, 3)}`,
    `= ${f(Cr, 2)} + ${f(3.3 * Mo, 2)} + ${f(16 * N, 2)} = ${f(P, 2)}`,
  ];
  if (Cr < 10.5) steps.push('크롬이 10.5 % 미만 — 스테인리스(부동태 피막)의 문턱 아래라 PREN 비교 자체가 맞지 않아요(MT06).');
  const band = P >= 40 ? '흔히 «슈퍼» 등급이라 부르는 구간(PREN 40 이상)' : P >= 30 ? '316L(약 24.7)보다 훨씬 높은 쪽 — 듀플렉스 2205(약 35.8) 근처' : P >= 22 ? '316L(약 24.7) 근처' : '304(약 19.0) 근처';
  return { ok: true, P, steps, band };
}

/** 증발로 부피가 frac(0~1) 만 남을 때 — 염(Cl⁻·H⁺ 를 내는 산)은 남는다고 본다 */
export function concentrate(c1: number, frac: number, pH1?: number): { ok: true; c2: number; factor: number; pH2?: number; steps: string[] } | Fail {
  if (!(c1 >= 0) || !Number.isFinite(c1)) return { ok: false, errors: ['처음 농도는 0 이상이어야 해요.'] };
  if (!(frac > 0 && frac <= 1)) return { ok: false, errors: ['남는 부피는 0 보다 크고 1(100 %) 이하예요.'] };
  const factor = 1 / frac, c2 = c1 * factor;
  const steps = [
    '녹은 양은 그대로: C₁ × V₁ = C₂ × V₂',
    `C₂ = C₁ × V₁ ÷ V₂ = ${f(c1, 3)} × 1 ÷ ${f(frac, 4)} = ${f(c2, 3)} mg/L`,
    `처음의 ${f(factor, 2)}배`,
  ];
  let pH2: number | undefined;
  if (pH1 !== undefined && Number.isFinite(pH1)) {
    const h1 = 10 ** -pH1;
    pH2 = pH1 - Math.log10(factor);
    steps.push(`산(H⁺)도 같이 진해진다고 보면: [H⁺] = 10${Number.isInteger(pH1) ? sup(-pH1) : `^(−${f(pH1, 2)})`} × ${f(factor, 2)} = ${sci(h1 * factor)} mol/L`);
    steps.push(`pH = ${f(pH1, 2)} − log ${f(factor, 2)} = ${f(pH1, 2)} − ${f(Math.log10(factor), 2)} = ${f(pH2, 2)}`);
  }
  return { ok: true, c2, factor, pH2, steps };
}

function sci(v: number): string {
  const e = Math.floor(Math.log10(v));
  const m = v / 10 ** e;
  const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return `${m.toFixed(1)} × 10${String(e).split('').map((ch) => SUP[ch] ?? ch).join('')}`;
}

// 플라스틱 배관의 온도–허용 압력(MT08·MT09). 감소 계수는 «그 제품의 표»가 정본이라 이 모듈은 숫자를 지어내지 않는다:
// 사용자가 넣은 (온도, 계수) 점을 직선으로 잇고, 20 °C 는 1.0(PN 의 정의). 프리셋은 레슨의 «연습용 가상값».
import { f, sup, type Fail } from './fmt';

/** 무압 대략 위쪽 온도(MT09) — 곡선을 그릴 끝 */
export const PLASTICS: readonly { id: string; name: string; lim: readonly [number, number] }[] = [
  { id: 'pvc', name: 'PVC', lim: [60, 60] },
  { id: 'cpvc', name: 'CPVC', lim: [90, 90] },
  { id: 'pp', name: 'PP', lim: [80, 100] },
  { id: 'pe', name: 'PE', lim: [NaN, NaN] },
  { id: 'pvdf', name: 'PVDF', lim: [120, 140] },
];

/** PN(bar) = 20 × σₛ ÷ (SDR − 1), σₛ = MRS ÷ C */
export function pnFromSdr(mrs: number, C: number, sdr: number): { ok: true; PN: number; s: number; steps: string[] } | Fail {
  if (!(mrs > 0) || !(C >= 1) || !(sdr > 1)) return { ok: false, errors: ['MRS > 0, 설계 계수 C ≥ 1, SDR > 1 이어야 해요.'] };
  const s = mrs / C, PN = (20 * s) / (sdr - 1);
  return { ok: true, PN, s, steps: [
    `설계 응력 σₛ = MRS ÷ C = ${f(mrs, 2)} ÷ ${f(C, 2)} = ${f(s, 2)} MPa`,
    `PN = 20 × ${f(s, 2)} ÷ (${f(sdr, 1)} − 1) = ${f(20 * s, 1)} ÷ ${f(sdr - 1, 1)} = ${f(PN, 2)} bar(20 °C)`,
    `함정 ①: MRS 를 그대로 넣으면 20 × ${f(mrs, 2)} ÷ ${f(sdr - 1, 1)} = ${f((20 * mrs) / (sdr - 1), 2)} bar — 여유 없이 과대`,
    `함정 ②: (SDR − 1) 대신 SDR 로 나누면 ${f(20 * s, 1)} ÷ ${f(sdr, 1)} = ${f((20 * s) / sdr, 1)} bar`,
  ] };
}

export interface FPt { T: number; k: number }
/** 20 °C = 1.0 을 앞에 두고 점들을 온도 순으로 — 범위 밖은 NaN(자료 없음) */
export function factorAt(pts: readonly FPt[], T: number): number {
  const ps = [{ T: 20, k: 1 }, ...pts.filter((p) => Number.isFinite(p.T) && Number.isFinite(p.k) && p.T > 20)].sort((a, b) => a.T - b.T);
  if (!Number.isFinite(T) || T < 20 - 1e-9 || T > ps[ps.length - 1].T + 1e-9) return T <= 20 && T >= 0 ? 1 : NaN;
  for (let i = 1; i < ps.length; i++) {
    if (T <= ps[i].T + 1e-9) {
      const a = ps[i - 1], b = ps[i];
      return a.k + ((b.k - a.k) * (T - a.T)) / (b.T - a.T);
    }
  }
  return ps[0].k;
}

export interface Allow { ok: true; k: number; Pa: number; margin?: number; pass?: boolean; steps: string[]; overTemp: boolean }
export function allowable(PN: number, pts: readonly FPt[], T: number, Pd: number | undefined, mat?: { name: string; lim: readonly [number, number] }): Allow | Fail {
  if (!(PN > 0)) return { ok: false, errors: ['PN(20 °C 압력 등급)은 0보다 커야 해요.'] };
  const errs: string[] = [];
  for (const p of pts) if (!(p.k > 0 && p.k <= 1.0001)) errs.push(`${f(p.T)} °C 계수 ${f(p.k, 3)} — 감소 계수는 0 보다 크고 1 이하예요.`);
  if (errs.length) return { ok: false, errors: errs };
  const steps: string[] = [];
  const overTemp = !!mat && Number.isFinite(mat.lim[1]) && T > mat.lim[1];
  if (overTemp && mat) steps.push(`1단계 온도: ${mat.name} 대략 한계 약 ${mat.lim[0] === mat.lim[1] ? mat.lim[0] : `${mat.lim[0]}~${mat.lim[1]}`} °C < ${f(T)} °C → 압력 계산 전에 탈락`);
  const k = factorAt(pts, T);
  if (!Number.isFinite(k)) return { ok: false, errors: [...steps.map((s) => `${s}.`), `${f(T)} °C 는 넣은 표 범위(20 °C ~ ${f(Math.max(20, ...pts.map((p) => p.T)))} °C) 밖이에요 — 제품 표에서 그 온도 칸을 찾아 넣어 주세요.`] };
  const Pa = PN * k;
  const near = pts.find((p) => Math.abs(p.T - T) < 1e-9);
  steps.push(near || T === 20 ? `${f(T)} °C 감소 계수 = ${f(k, 3)}(표 값)` : `${f(T)} °C 감소 계수 ≈ ${f(k, 3)}(이웃한 두 표 값 사이 직선)`);
  steps.push(`허용 압력 = ${f(PN, 2)} bar × ${f(k, 3)} = ${f(Pa, 2)} bar`);
  let margin: number | undefined, pass: boolean | undefined;
  if (Pd !== undefined && Pd > 0) {
    margin = Pa / Pd; pass = Pa >= Pd && !overTemp;
    steps.push(`${f(Pa, 2)} bar ${Pa >= Pd ? '≥' : '<'} 설계 ${f(Pd, 2)} bar → ${Pa >= Pd ? '통과' : '부족'}, 여유 ${f(Pa, 2)} ÷ ${f(Pd, 2)} = ${f(margin, 2)}배`);
    steps.push(`함정: 계수를 빼면 ${f(PN, 2)} ÷ ${f(Pd, 2)} = ${f(PN / Pd, 2)}배로 여유를 착각해요`);
  }
  return { ok: true, k, Pa, margin, pass, steps, overTemp };
}

/** 선팽창 ΔL = α × L × ΔT (MT08) */
export function expansion(alpha: number, Lmm: number, dT: number): { ok: true; dL: number; steps: string[] } | Fail {
  if (!(alpha > 0) || !(Lmm > 0) || !Number.isFinite(dT)) return { ok: false, errors: ['α·길이는 0보다 크고, 온도 차는 숫자여야 해요.'] };
  const dL = alpha * Lmm * dT;
  return { ok: true, dL, steps: [`ΔL = ${sciA(alpha)} × ${f(Lmm)} mm × ${f(dT)} K = ${f(dL, 2)} mm`] };
}

const sciA = (v: number) => { const [m, e] = v.toExponential(1).split('e'); return `${m} × 10${sup(Number(e))}`; };

// IN18 제어 밸브 — 고유 특성(선형·등비율·급개), 설치 특성(밸브 권한), Kv·Cv, 필요한 개도.
import { f, fin, pos, type Fail } from './fmt';

export type Char = 'linear' | 'eqp' | 'quick';
export const CHAR_NAME: Record<Char, string> = { linear: '선형', eqp: '등비율', quick: '급개' };

/**
 * 고유 특성 — 행정 x(0–1) 에서 최대 Kv 대비 비율(차압 일정).
 * 선형 x · 등비율 R^(x − 1) · 급개 √x(모양을 보이는 어림 — 실제 곡선은 제조사 자료)
 */
export function inherent(x: number, c: Char, R = 50): number {
  const xx = Math.min(1, Math.max(0, x));
  if (c === 'linear') return xx;
  if (c === 'quick') return Math.sqrt(xx);
  return R ** (xx - 1);
}

/**
 * 설치 특성 — 밸브 권한 N = (완전 열림 때 밸브 차압) ÷ (계통 전체 차압, 일정).
 * 밸브를 열수록 배관 손실이 늘어 밸브 차압이 준다: Q/Q₁₀₀ = φ ÷ √(N + (1 − N) φ²)
 */
export function installed(phi: number, N: number): number {
  const n = Math.min(1, Math.max(1e-6, N));
  return phi / Math.sqrt(n + (1 - n) * phi * phi);
}

/** 행정 +10 % 마다 등비율 밸브의 유량이 몇 배가 되나 = R^0.1 */
export const eqpStepRatio = (R: number, step = 0.1) => R ** step;

/** Kv ≈ 0.865 Cv */
export const KV_PER_CV = 0.865;
export const L_PER_GAL = 3.785;
export const BAR_PER_PSI = 0.0689476;

export interface KvOk { ok: true; qM3h: number; kv: number; cv: number; steps: string[] }
/** 필요한 Kv·Cv — 유량 L/min, 차압 bar, 비중 SG */
export function kvNeeded(qLmin: number, dpBar: number, sg: number): KvOk | Fail {
  if (!pos(qLmin) || !pos(dpBar) || !pos(sg)) return { ok: false, errors: ['유량·차압·비중은 0 보다 커야 해요.'] };
  const qM3h = (qLmin * 60) / 1000;
  const kv = qM3h / Math.sqrt(dpBar / sg);
  const cv = kv / KV_PER_CV;
  const steps = [
    `단위 맞추기: ${f(qLmin, 2)} L/min × 60 ÷ 1,000 = ${f(qM3h, 3)} m³/h`,
    `Kv = Q ÷ √(ΔP ÷ SG) = ${f(qM3h, 3)} ÷ √(${f(dpBar, 3)} ÷ ${f(sg, 3)}) = ${f(qM3h, 3)} ÷ ${f(Math.sqrt(dpBar / sg), 3)} = ${f(kv, 2)}`,
    `Cv = Kv ÷ ${KV_PER_CV} = ${f(kv, 2)} ÷ ${KV_PER_CV} = ${f(cv, 1)}`,
  ];
  return { ok: true, qM3h, kv, cv, steps };
}

/** Cv 밸브의 액체 유량(US gpm) = Cv √(ΔP psi ÷ SG) */
export const gpmFromCv = (cv: number, dpPsi: number, sg: number) => cv * Math.sqrt(dpPsi / sg);

export interface OpenOk { ok: true; x: number; perPct?: number; steps: string[] }
/** 필요한 Kv 를 최대 Kv 의 밸브로 낼 때의 개도(고유 특성대로, 차압 고정) */
export function openingFor(kvReq: number, kvMax: number, c: Char, R = 50): OpenOk | Fail {
  if (!pos(kvReq) || !pos(kvMax)) return { ok: false, errors: ['필요 Kv 와 최대 Kv 는 0 보다 커야 해요.'] };
  const r = kvReq / kvMax;
  if (r > 1) return { ok: false, errors: [`필요 Kv(${f(kvReq, 2)})가 최대 Kv(${f(kvMax, 2)})보다 커요 — 다 열어도 모자라요. 더 큰 밸브가 필요해요.`] };
  if (c === 'eqp' && !(fin(R) && R > 1)) return { ok: false, errors: ['범위비 R 은 1 보다 커야 해요.'] };
  if (c === 'eqp' && r < 1 / R) return { ok: false, errors: [`필요 Kv 가 최대의 1/${f(R, 0)} 보다 작아요 — 등비율 밸브가 조절할 수 있는 범위 밖(닫힘 근처)이에요.`] };
  let x: number;
  const steps: string[] = [];
  if (c === 'linear') {
    x = r;
    const perPct = (kvMax * 0.01) / kvReq * 100;
    steps.push(`x = ${f(kvReq, 2)} ÷ ${f(kvMax, 2)} = ${f(x, 3)} → 약 ${f(x * 100, 0)} %`);
    steps.push(`행정 1 % = ${f(kvMax * 0.01, 3)} Kv → ${f(kvMax * 0.01, 3)} ÷ ${f(kvReq, 2)} = 필요 유량의 ${f(perPct, 1)} %`);
    return { ok: true, x, perPct, steps };
  }
  if (c === 'eqp') {
    x = 1 + Math.log(r) / Math.log(R);
    steps.push(`${f(kvReq, 2)} ÷ ${f(kvMax, 2)} = ${f(r, 3)} = ${f(R, 0)}^(x − 1) → x = 1 + ln ${f(r, 3)} ÷ ln ${f(R, 0)} = ${f(x, 3)} → 약 ${f(x * 100, 0)} %`);
    const perPct = (R ** 0.01 - 1) * 100; // 지금 유량 대비, 행정 1 % 의 비율 변화
    steps.push(`행정 1 % = 지금 유량의 약 ${f(perPct, 1)} % (등비율 — 어느 개도에서나 같은 비율)`);
    return { ok: true, x, perPct, steps };
  }
  x = r * r;
  steps.push(`급개(√x 어림): ${f(r, 3)} = √x → x = ${f(x, 3)} → 약 ${f(x * 100, 0)} % — 조금만 열어도 크게 흘러 조절엔 거칠어요`);
  return { ok: true, x, steps };
}

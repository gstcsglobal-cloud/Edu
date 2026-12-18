// IN11 pH 전극 2점 교정 — 기울기(mV/pH·%)·오프셋(pH 7 의 mV)·시료 pH, 판정.
import { f, fin, pos, sf, type Fail } from './fmt';

/** 네른스트 이론 기울기(mV/pH) = 2.303 RT/F */
export function nernst(tC: number): number {
  const R = 8.314462618, F = 96485.33212;
  return (Math.LN10 * R * (tC + 273.15)) / F * 1000;
}

export interface PhCriteria {
  /** 정상 기울기 범위(%) */
  slopeLo: number;
  slopeHi: number;
  /** 이 아래면 교체 검토 */
  slopeReplace: number;
  /** 오프셋 허용(±mV) */
  offsetMax: number;
}
/** 기본 판정 예: 기울기 95~102 %(IN11·chem L17), 90 % 아래 교체 검토(IN11), 오프셋 ±15 mV(MN09 풀이 예) */
export const PH_DEFAULT: PhCriteria = { slopeLo: 95, slopeHi: 102, slopeReplace: 90, offsetMax: 15 };

export type PhVerdict = 'ok' | 'clean' | 'replace' | 'high';
export interface PhOk {
  ok: true;
  slope: number;
  theory: number;
  slopePct: number;
  offset: number;
  samplePh?: number;
  rawPh?: number;
  slopeVerdict: PhVerdict;
  offsetOk: boolean;
  steps: string[];
  verdict: string;
}

/**
 * 버퍼 두 점(pH₁, E₁)·(pH₂, E₂) 로 교정. 전극 식 E = E₇ − S × (pH − 7) — 산성일수록 + mV.
 * S = (E_낮은 pH − E_높은 pH) ÷ (pH 차), E₇(오프셋) = pH 7 에서의 mV.
 */
export function phCal(ph1: number, e1: number, ph2: number, e2: number, tC: number, sampleMv: number | undefined, c: PhCriteria = PH_DEFAULT): PhOk | Fail {
  const errors: string[] = [];
  if (![ph1, e1, ph2, e2, tC].every(fin)) errors.push('버퍼 pH·mV 와 온도를 모두 넣어 주세요.');
  else if (Math.abs(ph1 - ph2) < 0.5) errors.push('두 버퍼의 pH 가 너무 가까워요(보통 3 정도 떨어진 두 점).');
  if (fin(tC) && (tC < 0 || tC > 100)) errors.push('온도는 0~100 °C 로 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const [lo, hi] = ph1 < ph2 ? [{ ph: ph1, e: e1 }, { ph: ph2, e: e2 }] : [{ ph: ph2, e: e2 }, { ph: ph1, e: e1 }];
  const slope = (lo.e - hi.e) / (hi.ph - lo.ph);
  if (!(slope > 0)) return { ok: false, errors: ['기울기가 0 이하예요 — 산성 버퍼의 mV 가 더 커야 해요(버퍼를 바꿔 넣었거나 전극이 죽었어요).'] };
  const theory = nernst(tC);
  const slopePct = (slope / theory) * 100;
  const offset = hi.e + slope * (hi.ph - 7);
  const steps = [
    `기울기 = (${sf(lo.e, 1)} − (${sf(hi.e, 1)})) ÷ (${f(hi.ph, 2)} − ${f(lo.ph, 2)}) = ${f(lo.e - hi.e, 1)} ÷ ${f(hi.ph - lo.ph, 2)} = ${f(slope, 2)} mV/pH`,
    `이론 기울기(${f(tC, 1)} °C) = 2.303 RT/F = ${f(theory, 2)} mV/pH → ${f(slope, 2)} ÷ ${f(theory, 2)} × 100 = ${f(slopePct, 1)} %`,
    Math.abs(hi.ph - 7) < 1e-9 || Math.abs(lo.ph - 7) < 1e-9
      ? `오프셋 = pH 7.00 에서의 전압 = ${sf(offset, 1)} mV`
      : `오프셋 = pH 7 로 이은 직선의 전압 = ${sf(hi.e, 1)} + ${f(slope, 2)} × (${f(hi.ph, 2)} − 7) = ${sf(offset, 1)} mV`,
  ];
  let samplePh: number | undefined, rawPh: number | undefined;
  if (sampleMv !== undefined && fin(sampleMv)) {
    samplePh = 7 - (sampleMv - offset) / slope;
    rawPh = 7 - sampleMv / theory;
    steps.push(`시료 pH = 7.00 − (${sf(sampleMv, 1)} − (${sf(offset, 1)})) ÷ ${f(slope, 2)} = ${f(samplePh, 2)}`);
    steps.push(`교정 없이(0 mV·${f(theory, 2)} mV/pH) 보면 7 − ${sf(sampleMv, 1)} ÷ ${f(theory, 2)} = ${f(rawPh, 2)} → 차이 ${f(Math.abs(rawPh - samplePh), 2)} pH`);
  }
  const slopeVerdict: PhVerdict = slopePct > c.slopeHi ? 'high' : slopePct >= c.slopeLo ? 'ok' : slopePct >= c.slopeReplace ? 'clean' : 'replace';
  const offsetOk = Math.abs(offset) <= c.offsetMax;
  const SV: Record<PhVerdict, string> = {
    ok: `기울기 ${f(slopePct, 1)} % → 정상 범위(${f(c.slopeLo, 0)}~${f(c.slopeHi, 0)} %) 안`,
    clean: `기울기 ${f(slopePct, 1)} % → 정상 범위 아래 — 세척 후 재교정, 추세를 봐요`,
    replace: `기울기 ${f(slopePct, 1)} % → ${f(c.slopeReplace, 0)} % 아래 — 세척해도 안 돌아오면 교체 검토`,
    high: `기울기 ${f(slopePct, 1)} % → 이론보다 너무 커요 — 버퍼 값·온도 입력·버퍼 오염부터 확인`,
  };
  const verdict = `${SV[slopeVerdict]} · 오프셋 ${sf(offset, 1)} mV → ${offsetOk ? `±${f(c.offsetMax, 0)} mV 안(통과)` : `±${f(c.offsetMax, 0)} mV 밖 — 기준 전극(액락부 막힘·오염) 의심`}`;
  return { ok: true, slope, theory, slopePct, offset, samplePh, rawPh, slopeVerdict, offsetOk, steps, verdict };
}

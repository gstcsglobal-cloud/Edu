// 단순화한 Fe–C 상태도(강 쪽, 0~2.1 %C · 600~1,150 °C) — MT03 의 값만 쓴다.
// 점: 공석 0.77 %C·727 °C, 페라이트 최대 0.02 %C, 시멘타이트 6.67 %C, 순철 912 °C(MT01·MT04), 오스테나이트 최대 약 2.1 %C·약 1,147 °C.
// 선은 이 점들을 «직선»으로 이었다(실제 A3·Acm 선은 곡선). 비율은 727 °C 바로 아래의 지렛대 원리(MT03 풀이)만 낸다.
import { f } from './fmt';

export const FC = { A: 0.02, E: 0.77, CM: 6.67, T1: 727, T3: 912, CG: 2.1, TE: 1147 } as const;
export const RANGE = { c0: 0, c1: 2.1, t0: 600, t1: 1150 } as const;

/** A3: (0 %, 912 °C) → (0.77 %, 727 °C) 직선 */
export const A3 = (c: number) => FC.T3 - ((FC.T3 - FC.T1) * c) / FC.E;
/** Acm: (0.77 %, 727 °C) → (2.1 %, 1,147 °C) 직선 */
export const ACM = (c: number) => FC.T1 + ((FC.TE - FC.T1) * (c - FC.E)) / (FC.CG - FC.E);
/** α 의 한계: (0 %, 912 °C) → (0.02 %, 727 °C) 직선 */
export const AF = (c: number) => FC.T3 - ((FC.T3 - FC.T1) * c) / FC.A;

/** 시소: near 쪽 상의 분율 = (far − c) ÷ (far − near) */
export const lever = (c: number, near: number, far: number) => (far - c) / (far - near);

export type Region = 'g' | 'a' | 'ag' | 'gc' | 'a-low' | 'fp' | 'p' | 'pc';
export const REGION_NAME: Record<Region, string> = {
  g: '오스테나이트(γ)',
  a: '페라이트(α)',
  ag: '페라이트 + 오스테나이트(α + γ)',
  gc: '오스테나이트 + 시멘타이트(γ + Fe3C)',
  'a-low': '페라이트(α) — 탄소가 거의 없는 철',
  fp: '초석 페라이트 + 펄라이트(아공석강)',
  p: '펄라이트(공석강)',
  pc: '펄라이트 + 초석 시멘타이트(과공석강)',
};

export function region(c: number, t: number): Region {
  if (t >= FC.T1) {
    if (c <= FC.E) {
      if (t >= A3(c)) return 'g';
      if (c < FC.A && t < AF(c)) return 'a';
      return 'ag';
    }
    return t >= ACM(c) ? 'g' : 'gc';
  }
  if (c <= FC.A) return 'a-low';
  if (Math.abs(c - FC.E) < 0.005) return 'p';
  return c < FC.E ? 'fp' : 'pc';
}

export interface Micro {
  /** 조직(눈에 보이는 무늬) 분율 0~1 */
  ferrite: number; pearlite: number; cementite: number; austenite: number;
  /** 상(phase) 분율 — 727 °C 바로 아래만 */
  alpha?: number; fe3c?: number;
  steps: string[];
}

/** 727 °C 바로 아래의 지렛대 원리(MT03 풀이 ①·②, q4·q5) — 위쪽 두 상 영역은 비율을 내지 않는다 */
export function micro(c: number, t: number): Micro {
  const r = region(c, t);
  const z = { ferrite: 0, pearlite: 0, cementite: 0, austenite: 0 };
  if (r === 'g') return { ...z, austenite: 1, steps: ['오스테나이트(FCC) 한 상 — 탄소가 다 녹아 있어요.'] };
  if (r === 'a') return { ...z, ferrite: 1, steps: ['페라이트(BCC) 한 상 — 탄소를 거의 못 녹여요(최대 약 0.02 %).'] };
  if (r === 'ag' || r === 'gc') {
    const first = r === 'ag' ? '초석 페라이트' : '초석 시멘타이트';
    return {
      ...z, austenite: 1, steps: [
        `두 상 영역 — 식는 동안 ${first}가 오스테나이트 결정립 ${r === 'ag' ? '사이에서 자라요' : '경계를 따라 생겨요'}.`,
        '이 도구는 선을 직선으로 단순화해서 여기서는 비율을 내지 않아요 — 727 °C 바로 아래로 끌어 보세요.',
      ],
    };
  }
  const alpha = lever(c, FC.A, FC.CM), fe3c = 1 - alpha;
  const phase = `상 분율(페라이트 vs 시멘타이트): α = (${f(FC.CM, 2)} − ${f(c, 2)}) ÷ (${f(FC.CM, 2)} − ${f(FC.A, 2)}) = ${f(alpha, 3)} → Fe3C ${f(fe3c, 3)}`;
  if (r === 'a-low') return { ...z, ferrite: 1, alpha: 1, fe3c: 0, steps: ['탄소 0.02 % 이하 — 거의 페라이트만(아주 적은 시멘타이트는 그리지 않아요).'] };
  if (r === 'p') {
    return { ...z, pearlite: 1, alpha, fe3c, steps: ['공석 조성 0.77 %C — 727 °C 에서 오스테나이트가 한꺼번에 페라이트 + 시멘타이트 층(펄라이트)으로 갈라져요.', `펄라이트 속 페라이트 = (${f(FC.CM, 2)} − ${f(FC.E, 2)}) ÷ (${f(FC.CM, 2)} − ${f(FC.A, 2)}) = ${f(FC.CM - FC.E, 2)} ÷ ${f(FC.CM - FC.A, 2)} = ${f(lever(FC.E, FC.A, FC.CM), 3)}`, phase] };
  }
  if (r === 'fp') {
    const p = lever(c, FC.E, FC.A), fe = 1 - p;
    return {
      ...z, pearlite: p, ferrite: fe, alpha, fe3c, steps: [
        `아공석강(0.77 %C 미만) — 팔의 양 끝: 페라이트 ${f(FC.A, 2)} %C, 펄라이트 ${f(FC.E, 2)} %C`,
        `펄라이트 = (${f(c, 2)} − ${f(FC.A, 2)}) ÷ (${f(FC.E, 2)} − ${f(FC.A, 2)}) = ${f(c - FC.A, 2)} ÷ ${f(FC.E - FC.A, 2)} = ${f(p, 3)}`,
        `초석 페라이트 = (${f(FC.E, 2)} − ${f(c, 2)}) ÷ (${f(FC.E, 2)} − ${f(FC.A, 2)}) = ${f(FC.E - c, 2)} ÷ ${f(FC.E - FC.A, 2)} = ${f(fe, 3)}`,
        `검산: ${f(p, 3)} × ${f(FC.E, 2)} + ${f(fe, 3)} × ${f(FC.A, 2)} = ${f(p * FC.E + fe * FC.A, 2)} %C`,
        phase,
      ],
    };
  }
  const cm = lever(c, FC.CM, FC.E), p = 1 - cm;
  return {
    ...z, pearlite: p, cementite: cm, alpha, fe3c, steps: [
      `과공석강(0.77 %C 초과) — 팔의 양 끝: 펄라이트 ${f(FC.E, 2)} %C, 시멘타이트 ${f(FC.CM, 2)} %C`,
      `초석 시멘타이트 = (${f(c, 2)} − ${f(FC.E, 2)}) ÷ (${f(FC.CM, 2)} − ${f(FC.E, 2)}) = ${f(c - FC.E, 2)} ÷ ${f(FC.CM - FC.E, 2)} = ${f(cm, 3)}`,
      `펄라이트 = 1 − ${f(cm, 3)} = ${f(p, 3)}`,
      phase,
    ],
  };
}

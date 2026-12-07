/**
 * 단열화염온도 — 에너지 수지 Σn_r·h_r(T_in) = Σn_p·h_p(T_ad) 를 이분법으로 푼다.
 *
 * 왜 이분법인가: 생성물 엔탈피는 T 에 대해 단조 증가라 근이 하나뿐이고, 이분법은 발산하지 않는다.
 * 뉴턴법은 빠르지만 1000 K 의 다항식 구간 경계에서 cp 가 미세하게 꺾여 반복이 튈 수 있다.
 */
import { h, inFitRange, type Species } from './thermo';
import { productsComplete, productsRich, reactants, lambda as lam, type FeedInput, type Products } from './stoich';

/**
 * 해리 무시에 대한 경고문(화면에 그대로 싣는다).
 */
export const DISSOCIATION_NOTE =
  '이 화염온도는 해리(CO2→CO+O, H2O→OH+H 등)를 무시한 완전연소 에너지 수지 값입니다. ' +
  '해리는 열을 흡수하므로 실제(평형) 온도는 더 낮고, 양론 부근에서 약 100 K 과대평가합니다 ' +
  '(예: 메탄-공기 평형 약 2,226 K 대비 이 값 약 2,326 K). 순산소 연소처럼 고온일수록 차이가 커져 수백~수천 K 에 이릅니다.';

export interface FlameResult {
  /** 단열화염온도 [K]. 모델 범위 밖이면 NaN. */
  T: number;
  /** λ<1 단순 농후 근사를 썼다. */
  richApprox: boolean;
  /** 해가 NASA 다항식 맞춤 범위(대개 3500 K) 밖 — 외삽값이다. */
  extrapolated: boolean;
  products: Products | null;
  lambda: number;
  notes: string[];
}

const T_MIN = 300;
const T_MAX_PRIMARY = 5000;
/** 순산소 양론처럼 해리를 빼면 5000 K 를 넘는 경우가 있어 한 번만 넓힌다. */
const T_MAX_EXT = 6000;

function prodH(p: Products, T: number): number {
  const sp: [Species, number][] = [['CO2', p.CO2], ['H2O', p.H2O], ['O2', p.O2], ['N2', p.N2], ['Ar', p.Ar], ['CO', p.CO], ['H2', p.H2]];
  let s = 0;
  for (const [k, n] of sp) if (n > 0) s += n * h(k, T);
  return s;
}

/**
 * 단열화염온도. tIn = 반응물 온도 [K] (기본 298.15 — 모든 반응물이 같은 온도라고 둔다).
 */
export function adiabaticFlame(inp: FeedInput, tIn: number = 298.15): FlameResult {
  const notes: string[] = [];
  const r = reactants(inp);
  const L = lam(r.CH4, r.O2);
  if (!(r.CH4 > 0)) {
    return { T: NaN, richApprox: false, extrapolated: false, products: null, lambda: L, notes: ['연료가 없어 화염이 없습니다.'] };
  }
  const richApprox = L < 1;
  const p = richApprox ? productsRich(inp) : productsComplete(inp);
  if (!p) {
    return {
      T: NaN, richApprox: true, extrapolated: false, products: null, lambda: L,
      notes: ['산소가 너무 부족해(λ<0.75) 그을음이 생기는 영역 — 이 단순 모델로는 계산하지 않습니다.'],
    };
  }
  if (richApprox) notes.push('λ<1: 단순 농후 근사(H→H2O 우선, C→CO, 남은 O 로 CO→CO2). 평형 계산이 아닙니다.');

  const Hr = r.CH4 * h('CH4', tIn) + r.O2 * h('O2', tIn) + r.N2 * h('N2', tIn) + r.Ar * h('Ar', tIn) + r.CO2 * h('CO2', tIn);
  return solveFlame(p, Hr, L, richApprox, notes);
}

/**
 * 에너지 수지 풀이부 — 생성물 조성과 반응물 엔탈피 합만 받는다.
 *
 * 왜 따로 뺐나: 혼합 연료(mixFlame.ts)도 «같은» 탐색 범위·반복 횟수·경고문으로 풀어야
 * 순수 CH4 혼합이 adiabaticFlame 과 비트 단위로 같은 값을 낸다. 사본을 만들면 한쪽만 고쳐져 숫자가 갈린다.
 * notes 는 앞서 붙인 안내(농후 근사 등)를 받아 그 뒤에 덧붙인다.
 */
export function solveFlame(p: Products, Hr: number, L: number, richApprox: boolean, notes: string[] = []): FlameResult {
  const f = (T: number) => prodH(p, T) - Hr;

  let lo = T_MIN;
  let hi = T_MAX_PRIMARY;
  if (f(lo) > 0) {
    // 생성물이 300 K 에서도 반응물보다 엔탈피가 크다 = 연소열이 거의 없을 만큼 희석됐다.
    return { T: NaN, richApprox, extrapolated: false, products: p, lambda: L, notes: [...notes, '희석이 너무 커서 300 K 아래 — 계산 범위 밖입니다.'] };
  }
  if (f(hi) < 0) {
    hi = T_MAX_EXT;
    notes.push('해가 5000 K 를 넘어 탐색 범위를 6000 K 로 넓혔습니다.');
    if (f(hi) < 0) {
      return { T: NaN, richApprox, extrapolated: true, products: p, lambda: L, notes: [...notes, '6000 K 를 넘어 계산을 멈췄습니다.'] };
    }
  }
  for (let i = 0; i < 100 && hi - lo > 1e-6; i++) {
    const mid = 0.5 * (lo + hi);
    if (f(mid) > 0) hi = mid; else lo = mid;
  }
  const T = 0.5 * (lo + hi);
  const used: Species[] = (['CO2', 'H2O', 'O2', 'N2', 'Ar', 'CO', 'H2'] as Species[]).filter((k) => p[k as keyof Products] > 0);
  const extrapolated = used.some((k) => !inFitRange(k, T));
  if (extrapolated) notes.push('결과가 NASA 다항식 맞춤 범위(대개 3500 K)를 넘어 외삽값입니다.');
  notes.push(DISSOCIATION_NOTE);
  return { T, richApprox, extrapolated, products: p, lambda: L, notes };
}

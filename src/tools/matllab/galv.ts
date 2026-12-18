// 갈바닉 쌍(MT12) — 현장 순서(갈바닉 계열, 흐르는 바닷물·상온 대략 순서)와 면적비, 표준 전위로 전지 전압.
// 면적비 숫자는 레슨 풀이 ② 의 가정(캐소드가 1 cm² 당 10 µA 까지 받음)과 패러데이 환산(철)만 쓴다.
import { f, g, type Fail } from './fmt';

/** 활성(녹기 쉬움) → 귀한 쪽. rank 가 같은 무리는 서로 짝짓지 않는다 */
export const SERIES: readonly { id: string; name: string; rank: number; part: string }[] = [
  { id: 'mg', name: '마그네슘', rank: 0, part: '희생 양극' },
  { id: 'zn', name: '아연(도금)', rank: 1, part: '도금 볼트' },
  { id: 'al', name: '알루미늄 합금', rank: 2, part: '커버' },
  { id: 'cs', name: '탄소강', rank: 3, part: '브래킷' },
  { id: 'ci', name: '주철', rank: 3, part: '밸브 몸통' },
  { id: 'pb', name: '납·주석(땜)', rank: 4, part: '땜 이음' },
  { id: 'brass', name: '황동', rank: 5, part: '피팅' },
  { id: 'cu', name: '구리', rank: 5, part: '관' },
  { id: 'monel', name: 'Ni–Cu 합금', rank: 6, part: '밸브 트림' },
  { id: 'ni', name: '니켈', rank: 7, part: '판' },
  { id: 'ss', name: '스테인리스 316(부동태)', rank: 8, part: '볼트' },
  { id: 'ti', name: '티타늄', rank: 9, part: '판' },
  { id: 'hast', name: 'Ni–Mo–Cr 합금', rank: 9, part: '노즐' },
  { id: 'gr', name: '흑연(가스켓·패킹)', rank: 10, part: '가스켓' },
];
export const metal = (id: string) => SERIES.find((m) => m.id === id)!;

/** 표준 전극 전위(25 °C, V vs 표준 수소 전극) — MT12 표 */
export const E0: readonly { id: string; name: string; E: number }[] = [
  { id: 'au', name: '금', E: 1.5 }, { id: 'ag', name: '은', E: 0.8 }, { id: 'cu', name: '구리', E: 0.34 }, { id: 'h', name: '수소', E: 0 },
  { id: 'ni', name: '니켈', E: -0.25 }, { id: 'fe', name: '철', E: -0.44 }, { id: 'zn', name: '아연', E: -0.76 },
  { id: 'al', name: '알루미늄', E: -1.66 }, { id: 'mg', name: '마그네슘', E: -2.37 },
];

export function cell(a: string, b: string): { ok: true; V: number; anode: string; cathode: string; steps: string[] } | Fail {
  const A = E0.find((x) => x.id === a), B = E0.find((x) => x.id === b);
  if (!A || !B) return { ok: false, errors: ['두 금속을 골라 주세요.'] };
  if (A.id === B.id) return { ok: false, errors: ['같은 금속끼리는 전압이 생기지 않아요.'] };
  const [hi, lo] = A.E >= B.E ? [A, B] : [B, A];
  const s = (v: number) => (v < 0 ? `(−${f(-v, 2)})` : f(v, 2));
  const V = hi.E - lo.E;
  return { ok: true, V, anode: lo.name, cathode: hi.name, steps: [
    `더 낮은(−) 쪽 ${lo.name} ${s(lo.E)} V 가 애노드 — 전자를 내놓고 녹아요`,
    `E(전지) = E(캐소드) − E(애노드) = ${s(hi.E)} − ${s(lo.E)} = ${f(V, 2)} V`,
    '전압이 크면 «미는 힘»이 크지만, 얼마나 빨리 녹는지는 전해질·산소·보호막이 정해요',
  ] };
}

// ── 패러데이 환산(철) ──────────────────────────────────────────────
const F = 1.602176634e-19 * 6.02214076e23; // C/mol (SI 2019 정의값의 곱)
const YEAR = 365 * 24 * 3600;
const FE = { M: 55.845, n: 2, rho: 7.87 };
/** 1 µA/cm² 가 1년 흐를 때 철이 얇아지는 두께(mm/년) ≈ 0.0116 */
export const MM_PER_UA = (((1e-6 * YEAR * FE.M) / (FE.n * F)) / FE.rho) * 10;
/** 1 mA·1년 → 철 g ≈ 9.13 */
export const G_PER_MA_YEAR = (1e-3 * YEAR * FE.M) / (FE.n * F);

export interface Area { ok: true; I: number; ia: number; rate?: number; ratio: number; steps: string[]; danger: boolean }
/** 캐소드 넓이 Ac·애노드 넓이 Aa(cm²), 캐소드가 받는 전류 밀도 ic(µA/cm²) */
export function areaEffect(Ac: number, Aa: number, ic = 10, anodeIsSteel = true): Area | Fail {
  if (!(Ac > 0) || !(Aa > 0) || !(ic > 0)) return { ok: false, errors: ['넓이와 전류 밀도는 0보다 커야 해요.'] };
  const I = ic * Ac, ia = I / Aa, ratio = Ac / Aa;
  const steps = [
    `캐소드가 받는 전류 = ${f(ic, 2)} µA/cm² × ${f(Ac)} cm² = ${f(I)} µA(가정: 캐소드 1 cm² 당 ${f(ic, 2)} µA)`,
    `그 전류가 애노드 ${f(Aa)} cm² 로 나뉨 → ${f(I)} ÷ ${f(Aa)} = ${g(ia, 3)} µA/cm²`,
  ];
  let rate: number | undefined;
  if (anodeIsSteel) {
    rate = ia * MM_PER_UA;
    steps.push(`철이면 1 µA/cm² ≈ ${f(MM_PER_UA, 4)} mm/년 → ${g(ia, 3)} × ${f(MM_PER_UA, 4)} = ${g(rate, 2)} mm/년`);
  } else steps.push('mm/년 환산(0.0116)은 철 값이라 다른 애노드에는 쓰지 않아요 — 전류 밀도로만 비교해요');
  steps.push(ratio > 1 ? `캐소드/애노드 넓이 비 ${g(ratio, 3)} — 작은 애노드 + 큰 캐소드 = 위험` : `캐소드/애노드 넓이 비 ${g(ratio, 3)} — 큰 애노드 + 작은 캐소드 = 덜 위험`);
  return { ok: true, I, ia, rate, ratio, steps, danger: ratio > 1 };
}

// ── 게임 ──────────────────────────────────────────────────────────
export interface Round { a: string; b: string; areaA: number; areaB: number; anode: string; danger: boolean }
const AREAS = [10, 20, 50, 500, 1000, 2000] as const;
/** 계열에서 두 칸 이상 떨어진 두 금속과 넓이(같은 넓이는 내지 않음) — 이웃한 무리는 물·온도에 따라 순서가 바뀔 수 있어 문제로 내지 않는다 */
export function makeRound(r: () => number): Round {
  let a = SERIES[Math.floor(r() * SERIES.length)], b = a;
  while (Math.abs(b.rank - a.rank) < 2) b = SERIES[Math.floor(r() * SERIES.length)];
  let areaA = AREAS[Math.floor(r() * AREAS.length)], areaB = areaA;
  while (areaB === areaA || Math.max(areaA, areaB) / Math.min(areaA, areaB) < 5) { areaA = AREAS[Math.floor(r() * AREAS.length)]; areaB = AREAS[Math.floor(r() * AREAS.length)]; }
  const anode = a.rank < b.rank ? a.id : b.id;
  const [Aa, Ac] = anode === a.id ? [areaA, areaB] : [areaB, areaA];
  return { a: a.id, b: b.id, areaA, areaB, anode, danger: Ac > Aa };
}

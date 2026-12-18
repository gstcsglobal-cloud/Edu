// MA06 단위 맞추기 퍼즐 — 식의 칸마다 단위 카드를 놓으면 양변의 차원(M·L·T)과 «숫자 배율»을 따진다.
// 차원이 맞아도 SI 가 아닌 단위를 섞으면 숫자가 ×1,000·×3,600 틀린다(MA06 현장 카드). 배율 = Π(SI 환산 인자^지수) ÷ 목표 단위 인자.
import { g, sup } from './calc';

/** 차원 지수 [M, L, T] */
export type Dim = readonly [number, number, number];

export interface UnitDef { id: string; label: string; dim: Dim; /** 이 단위 1 = SI 몇 */ si: number }

export const UNITS: Record<string, UnitDef> = {
  'kg/m3': { id: 'kg/m3', label: 'kg/m³', dim: [1, -3, 0], si: 1 },
  'g/L': { id: 'g/L', label: 'g/L', dim: [1, -3, 0], si: 1 },
  'g/cm3': { id: 'g/cm3', label: 'g/cm³', dim: [1, -3, 0], si: 1000 },
  'm/s': { id: 'm/s', label: 'm/s', dim: [0, 1, -1], si: 1 },
  'm/min': { id: 'm/min', label: 'm/min', dim: [0, 1, -1], si: 1 / 60 },
  'm/s2': { id: 'm/s2', label: 'm/s²', dim: [0, 1, -2], si: 1 },
  'm3/s': { id: 'm3/s', label: 'm³/s', dim: [0, 3, -1], si: 1 },
  'L/min': { id: 'L/min', label: 'L/min', dim: [0, 3, -1], si: 1 / 60000 },
  m: { id: 'm', label: 'm', dim: [0, 1, 0], si: 1 },
  mm: { id: 'mm', label: 'mm', dim: [0, 1, 0], si: 1e-3 },
  m2: { id: 'm2', label: 'm²', dim: [0, 2, 0], si: 1 },
  mm2: { id: 'mm2', label: 'mm²', dim: [0, 2, 0], si: 1e-6 },
  m3: { id: 'm3', label: 'm³', dim: [0, 3, 0], si: 1 },
  L: { id: 'L', label: 'L', dim: [0, 3, 0], si: 1e-3 },
  Pa: { id: 'Pa', label: 'Pa', dim: [1, -1, -2], si: 1 },
  kPa: { id: 'kPa', label: 'kPa', dim: [1, -1, -2], si: 1000 },
  s: { id: 's', label: 's', dim: [0, 0, 1], si: 1 },
  min: { id: 'min', label: 'min', dim: [0, 0, 1], si: 60 },
  h: { id: 'h', label: 'h', dim: [0, 0, 1], si: 3600 },
  W: { id: 'W', label: 'W', dim: [1, 2, -3], si: 1 },
  kW: { id: 'kW', label: 'kW', dim: [1, 2, -3], si: 1000 },
  kWh: { id: 'kWh', label: 'kWh', dim: [1, 2, -2], si: 3.6e6 },
  'Pa.m3/s': { id: 'Pa.m3/s', label: 'Pa·m³/s', dim: [1, 2, -3], si: 1 },
  kg: { id: 'kg', label: 'kg', dim: [1, 0, 0], si: 1 },
  N: { id: 'N', label: 'N', dim: [1, 1, -2], si: 1 },
};

export interface Slot { sym: string; name: string; power: number }
export interface Puzzle {
  id: string; title: string; lesson: string;
  /** 화면에 보일 식(칸 기호 그대로) */
  formula: string;
  /** 숫자 계수(½ 등) — 차원 없음 */
  coef?: string;
  target: string;
  slots: Slot[];
  pool: string[];
  /** 정답(SI) — 처음 «정답 보기» 용 */
  answer: string[];
}

export const PUZZLES: readonly Puzzle[] = [
  {
    id: 'dyn', title: '동압 ΔP = ½ρv²', lesson: 'MA06', formula: 'ΔP = ½ × ρ × v²', coef: '½', target: 'Pa',
    slots: [{ sym: 'ρ', name: '밀도', power: 1 }, { sym: 'v', name: '속도', power: 2 }],
    pool: ['kg/m3', 'g/cm3', 'g/L', 'm/s', 'm/min', 'kPa'], answer: ['kg/m3', 'm/s'],
  },
  {
    id: 'pump', title: '수동력 P = ρgQH', lesson: 'MA06', formula: 'P = ρ × g × Q × H', target: 'W',
    slots: [{ sym: 'ρ', name: '밀도', power: 1 }, { sym: 'g', name: '중력 가속도', power: 1 }, { sym: 'Q', name: '유량', power: 1 }, { sym: 'H', name: '양정', power: 1 }],
    pool: ['kg/m3', 'm/s2', 'L/min', 'm3/s', 'm', 'mm', 'kW'], answer: ['kg/m3', 'm/s2', 'm3/s', 'm'],
  },
  {
    id: 'leak', title: '리크 레이트 Q = V·ΔP/Δt', lesson: 'MA15', formula: 'Q = V × ΔP ÷ Δt', target: 'Pa.m3/s',
    slots: [{ sym: 'V', name: '부피', power: 1 }, { sym: 'ΔP', name: '압력 변화', power: 1 }, { sym: 'Δt', name: '시간', power: -1 }],
    pool: ['L', 'm3', 'kPa', 'Pa', 'min', 's'], answer: ['m3', 'Pa', 's'],
  },
  {
    id: 'flow', title: '유량 Q = A·v', lesson: 'MA12', formula: 'Q = A × v', target: 'm3/s',
    slots: [{ sym: 'A', name: '단면적', power: 1 }, { sym: 'v', name: '유속', power: 1 }],
    pool: ['mm2', 'm2', 'm/min', 'm/s', 'mm'], answer: ['m2', 'm/s'],
  },
  {
    id: 'hydro', title: '수주 압력 P = ρgh', lesson: 'MA19', formula: 'P = ρ × g × h', target: 'Pa',
    slots: [{ sym: 'ρ', name: '밀도', power: 1 }, { sym: 'g', name: '중력 가속도', power: 1 }, { sym: 'h', name: '높이', power: 1 }],
    pool: ['g/cm3', 'kg/m3', 'm/s2', 'mm', 'm', 's'], answer: ['kg/m3', 'm/s2', 'm'],
  },
  {
    id: 'kwh', title: '전력량 E = P·t', lesson: 'MA18', formula: 'E = P × t', target: 'kWh',
    slots: [{ sym: 'P', name: '전력', power: 1 }, { sym: 't', name: '시간', power: 1 }],
    pool: ['W', 'kW', 's', 'min', 'h'], answer: ['kW', 'h'],
  },
];

const NAMES = ['kg', 'm', 's'] as const;
/** 차원을 SI 기본 단위 글자로: [1, −1, −2] → kg·m⁻¹·s⁻² */
export function dimLabel(d: Dim): string {
  const parts = d.map((p, i) => (p === 0 ? '' : p === 1 ? NAMES[i] : `${NAMES[i]}${sup(p)}`)).filter(Boolean);
  return parts.length ? parts.join('·') : '(무차원)';
}
export const dimEq = (a: Dim, b: Dim) => a.every((x, i) => x === b[i]);

export type Verdict = 'empty' | 'ok' | 'scale' | 'dim';
export interface Check { verdict: Verdict; dim: Dim; factor: number; steps: string[] }

/** 놓인 카드(없으면 null)로 판정 */
export function check(p: Puzzle, chosen: readonly (string | null)[]): Check {
  const tgt = UNITS[p.target];
  if (chosen.length !== p.slots.length || chosen.some((c) => !c)) return { verdict: 'empty', dim: [0, 0, 0], factor: NaN, steps: [] };
  const dim: [number, number, number] = [0, 0, 0];
  let factor = 1;
  const steps: string[] = [];
  p.slots.forEach((s, i) => {
    const u = UNITS[chosen[i]!];
    u.dim.forEach((x, k) => { dim[k] += x * s.power; });
    factor *= u.si ** s.power;
    steps.push(`${s.sym}${s.power !== 1 ? `^${s.power}` : ''}: ${u.label}${s.power !== 1 ? `^${s.power}` : ''} → ${dimLabel(u.dim.map((x) => x * s.power) as unknown as Dim)}${u.si !== 1 ? ` (1 ${u.label} = ${g(u.si, 4)} SI)` : ''}`);
  });
  factor /= tgt.si;
  steps.push(`좌변 목표 ${tgt.label} = ${dimLabel(tgt.dim)}`);
  steps.push(`우변 = ${dimLabel(dim)}`);
  if (!dimEq(dim, tgt.dim)) return { verdict: 'dim', dim, factor, steps: [...steps, '차원이 달라요 — 식에 넣을 수 없는 단위예요.'] };
  if (Math.abs(factor - 1) < 1e-9) return { verdict: 'ok', dim, factor: 1, steps: [...steps, `차원도 맞고 숫자 배율도 1 — 넣은 숫자 그대로 ${tgt.label} 가 나와요.`] };
  // 숫자 그대로 넣었을 때 답이 참값의 몇 배로 나오나 = 1 / factor
  const off = 1 / factor;
  return { verdict: 'scale', dim, factor: off, steps: [...steps, `차원은 맞지만 그 단위 숫자를 그대로 넣으면 답이 참값의 ${g(off, 4)}배로 나와요.`] };
}

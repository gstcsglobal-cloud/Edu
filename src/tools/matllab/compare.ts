// 재질 변경 비교(MT07 풀이 ①·② · MT16) — 같은 판의 무게(m = ρV)와 1년 비용 지수(교체 횟수 × (부품 + 정지)).
import { f, type Fail } from './fmt';

/** 상온 대략 밀도(g/cm³) — MT07 «밀도로 비교하기» 카드 */
export const RHO: readonly { id: string; name: string; rho: number }[] = [
  { id: 'al', name: '알루미늄', rho: 2.7 }, { id: 'ti', name: '티타늄', rho: 4.51 }, { id: 'fe', name: '철(탄소강)', rho: 7.87 },
  { id: 'ss', name: '316L', rho: 8.0 }, { id: 'c276', name: 'C-276 류', rho: 8.89 }, { id: 'ni', name: '니켈', rho: 8.9 }, { id: 'cu', name: '구리', rho: 8.96 },
];

/** 판 L × W(mm) × 두께 t(mm) → cm 로 바꿔 부피, 재질마다 무게(kg) */
export function plateMass(Lmm: number, Wmm: number, tmm: number): { ok: true; V: number; rows: { name: string; kg: number; line: string }[]; trap: string; steps: string[] } | Fail {
  if ([Lmm, Wmm, tmm].some((v) => !(v > 0) || !Number.isFinite(v))) return { ok: false, errors: ['가로·세로·두께는 0보다 커야 해요.'] };
  const L = Lmm / 10, W = Wmm / 10, t = tmm / 10, V = L * W * t;
  const rows = RHO.map((r) => ({ name: r.name, kg: (r.rho * V) / 1000, line: `${f(r.rho, 2)} × ${f(V, 1)} = ${f(r.rho * V, 0)} g ≈ ${f((r.rho * V) / 1000, 1)} kg` }));
  const tiWrong = (4.51 * L * W * tmm) / 1000;
  return { ok: true, V, rows, trap: `두께 ${f(tmm, 1)} mm 를 그대로 ${f(tmm, 1)} 로 넣으면 10배(티타늄 ${f(tiWrong, 1)} kg)`, steps: [
    `단위를 cm 로: ${f(L, 1)} cm × ${f(W, 1)} cm × ${f(t, 2)} cm`,
    `부피 V = ${f(L, 1)} × ${f(W, 1)} × ${f(t, 2)} = ${f(V, 1)} cm³`,
  ] };
}

export interface Opt { name: string; part: number; months: number }
/** 1년 비용 지수 = (12 ÷ 수명 개월) × (부품 지수 + 정지 지수) */
export function yearCost(opts: readonly Opt[], stop: number): { ok: true; rows: { name: string; n: number; total: number; line: string }[]; steps: string[] } | Fail {
  if (!(stop >= 0) || opts.some((o) => !(o.part >= 0) || !(o.months > 0))) return { ok: false, errors: ['부품·정지 지수는 0 이상, 수명은 0개월보다 길어야 해요.'] };
  const rows = opts.map((o) => {
    const n = 12 / o.months, total = n * o.part + n * stop;
    return { name: o.name, n, total, line: `${o.name}: 1년 ${f(n, 2)}회 → 부품 ${f(n, 2)} × ${f(o.part, 2)} = ${f(n * o.part, 2)}, 정지 ${f(n, 2)} × ${f(stop, 2)} = ${f(n * stop, 2)} → 합계 ${f(total, 2)}` };
  });
  const steps = rows.map((r) => r.line);
  if (rows.length === 2 && rows[0].total > 0) {
    const r = rows[1].total / rows[0].total;
    steps.push(`${rows[1].name} ÷ ${rows[0].name} = ${f(rows[1].total, 2)} ÷ ${f(rows[0].total, 2)} = ${f(r, 2)} → ${r < 1 ? `약 ${f((1 - r) * 100, 0)} % 적다` : `약 ${f((r - 1) * 100, 0)} % 많다`}`);
  }
  steps.push('한계: 수명은 같은 자리·같은 운전 조건의 기록이어야 비교가 돼요');
  return { ok: true, rows, steps };
}

// 두께 → 잔여 수명(MT13 풀이 ② · MT15 풀이 ② · q6), 공식 계수(MT13 풀이 ①), 쿠폰 부식 속도(MT12 풀이 ①), 산화 포물선(MT15).
// 균일 부식·직선 추세 가정. 남은 수명은 레슨처럼 «마지막으로 잰 두께»에서 센다.
import { f, g, type Fail } from './fmt';

export interface Pt { t: number; x: number }
export interface Life {
  ok: true;
  /** 두 점(처음·마지막) 속도, 최소제곱 속도(mm/년, 얇아지는 쪽 +) */
  r2: number; rL?: number;
  last: Pt; life2: number; lifeL?: number;
  /** 쓰는 속도(점 3개 이상이면 최소제곱) */
  rate: number; life: number; next: number;
  /** 직선 y = a + b t (최소제곱, 점 3개 이상) */
  fit?: { a: number; b: number };
  steps: string[];
}

export function lifeCalc(raw: readonly Pt[], min: number): Life | Fail {
  const pts = raw.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.x)).slice().sort((a, b) => a.t - b.t);
  const errors: string[] = [];
  if (pts.length < 2) errors.push('측정점이 두 개 이상 있어야 속도가 나와요.');
  if (!(min >= 0) || !Number.isFinite(min)) errors.push('최소 필요 두께는 0 이상이어야 해요.');
  if (pts.some((p) => !(p.x > 0))) errors.push('두께는 0보다 커야 해요.');
  if (new Set(pts.map((p) => p.t)).size !== pts.length) errors.push('같은 시점이 두 번 있어요.');
  if (errors.length) return { ok: false, errors };
  const first = pts[0], last = pts[pts.length - 1];
  if (last.x <= min) return { ok: false, errors: [`마지막 두께 ${f(last.x, 2)} mm 가 이미 최소 필요 두께 ${f(min, 2)} mm 이하예요 — 계산이 아니라 사이트 절차(사용 중지·평가)로.`] };
  const dt = last.t - first.t;
  const r2 = (first.x - last.x) / dt;
  const steps: string[] = [];
  steps.push(`두 점 속도 = (${f(first.x, 2)} − ${f(last.x, 2)}) ÷ ${f(dt, 2)} = ${f(first.x - last.x, 2)} ÷ ${f(dt, 2)} = ${f(r2, 3)} mm/년`);
  if (!(r2 > 0)) return { ok: false, errors: ['두께가 줄지 않았어요(속도 0 이하) — 측정점이 같은 자리인지, 측정 오차인지 먼저 확인해요.'] };
  const life2 = (last.x - min) / r2;
  steps.push(`남은 수명(두 점) = (${f(last.x, 2)} − ${f(min, 2)}) ÷ ${f(r2, 3)} = ${f(last.x - min, 2)} ÷ ${f(r2, 3)} = ${f(life2, 2)}년`);
  let rL: number | undefined, lifeL: number | undefined, fit: Life['fit'];
  if (pts.length >= 3) {
    const n = pts.length;
    const tm = pts.reduce((s, p) => s + p.t, 0) / n, xm = pts.reduce((s, p) => s + p.x, 0) / n;
    const sxy = pts.reduce((s, p) => s + (p.t - tm) * (p.x - xm), 0);
    const sxx = pts.reduce((s, p) => s + (p.t - tm) ** 2, 0);
    const b = sxy / sxx;
    fit = { a: xm - b * tm, b };
    rL = -b;
    steps.push(`최소제곱: 평균 t̄ = ${f(tm, 3)}, x̄ = ${f(xm, 3)}`);
    steps.push(`Σ(t − t̄)(x − x̄) = ${f(sxy, 3)}, Σ(t − t̄)² = ${f(sxx, 4)} → 기울기 = ${f(sxy, 3)} ÷ ${f(sxx, 4)} = ${f(b, 3)} mm/년`);
    if (rL > 0) {
      lifeL = (last.x - min) / rL;
      steps.push(`남은 수명(최소제곱) = ${f(last.x - min, 2)} ÷ ${f(rL, 3)} = ${f(lifeL, 2)}년`);
    } else steps.push('최소제곱 기울기가 0 이상 — 추세가 «얇아짐»이 아니에요. 두 점 값만 써요.');
  }
  const useL = rL !== undefined && rL > 0 && lifeL !== undefined;
  const rate = useL ? rL! : r2, life = useL ? lifeL! : life2, next = life / 2;
  steps.push(`다음 점검 = 남은 수명의 절반 안 = ${f(life, 2)} ÷ 2 = ${f(next, 2)}년 이내`);
  steps.push(`함정: 지금 두께 대신 처음 두께를 넣으면 (${f(first.x, 2)} − ${f(min, 2)}) ÷ ${f(rate, 3)} = ${f((first.x - min) / rate, 1)}년 — 이미 깎인 ${f(dt, 2)}년을 다시 세요`);
  return { ok: true, r2, rL, last, life2, lifeL, rate, life, next, fit, steps };
}

/** 공식 계수 = 가장 깊은 구멍 ÷ 평균 침투 깊이, 그리고 두 관통 시간 */
export function pitting(avgRate: number, years: number, maxPit: number, wall: number): { ok: true; pf: number; tAvg: number; tPit: number; steps: string[] } | Fail {
  if ([avgRate, years, maxPit, wall].some((v) => !(v > 0) || !Number.isFinite(v))) return { ok: false, errors: ['네 값 모두 0보다 커야 해요.'] };
  const avg = avgRate * years, pf = maxPit / avg, pitRate = maxPit / years;
  const tAvg = wall / avgRate, tPit = wall / pitRate;
  return {
    ok: true, pf, tAvg, tPit, steps: [
      `평균 침투 깊이 = ${f(avgRate, 3)} mm/년 × ${f(years, 2)}년 = ${f(avg, 3)} mm`,
      `공식 계수 = ${f(maxPit, 3)} ÷ ${f(avg, 3)} = ${f(pf, 2)}`,
      `평균으로 본 관통: ${f(wall, 2)} ÷ ${f(avgRate, 3)} = ${f(tAvg, 1)}년`,
      `구멍으로 본 관통(해마다 같은 깊이씩 자란다고 보면 ${f(pitRate, 3)} mm/년): ${f(wall, 2)} ÷ ${f(pitRate, 3)} = ${f(tPit, 1)}년`,
      `차이 ${f(tAvg / tPit, 1)}배 — 수명은 평균이 아니라 가장 깊은 구멍으로`,
    ],
  };
}

/** 쿠폰 무게 감소 → 부식 속도(mm/년) = 8.76 × 10⁴ × Δm ÷ (ρ × A × t) [g, g/cm³, cm², h] (ASTM G1) */
export function coupon(dm: number, rho: number, A: number, hours: number, allowance?: number): { ok: true; rate: number; years?: number; steps: string[] } | Fail {
  if ([dm, rho, A, hours].some((v) => !(v > 0) || !Number.isFinite(v))) return { ok: false, errors: ['무게 감소·밀도·넓이·시간은 0보다 커야 해요.'] };
  const num = 8.76e4 * dm, den = rho * A * hours, rate = num / den;
  const steps = [
    `분자: 8.76 × 10⁴ × ${f(dm, 4)} = ${f(num, 1)}`,
    `분모: ${f(rho, 2)} × ${f(A, 2)} × ${f(hours, 1)} = ${f(den, 1)}`,
    `부식 속도 = ${f(num, 1)} ÷ ${f(den, 1)} = ${g(rate, 3)} mm/년`,
  ];
  let years: number | undefined;
  if (allowance !== undefined && allowance > 0) { years = allowance / rate; steps.push(`부식 여유 ${f(allowance, 2)} mm ÷ ${g(rate, 3)} = ${f(years, 1)}년(균일 부식일 때)`); }
  steps.push(`함정: 무게를 mg(${f(dm * 1000, 1)})으로 넣으면 1,000배 큰 ${g(rate * 1000, 3)} mm/년`);
  return { ok: true, rate, years, steps };
}

/** 포물선 산화: x² = k t (MT15) — 한 점(t₀, x₀)으로 k, 다른 시간 t 의 두께 */
export function parabolic(t0: number, x0: number, t: number): { ok: true; k: number; x: number; lin: number; steps: string[] } | Fail {
  if ([t0, x0, t].some((v) => !(v > 0) || !Number.isFinite(v))) return { ok: false, errors: ['시간과 두께는 0보다 커야 해요.'] };
  const k = x0 ** 2 / t0, x = Math.sqrt(k * t), lin = x0 * (t / t0);
  return { ok: true, k, x, lin, steps: [
    `k = x₀² ÷ t₀ = ${f(x0, 2)}² ÷ ${f(t0)} = ${f(x0 ** 2, 2)} ÷ ${f(t0)} = ${g(k, 4)} µm²/h`,
    `x = √(k × t) = √(${g(k, 4)} × ${f(t)}) = √${g(k * t, 5)} = ${g(x, 4)} µm`,
    `시간이 ${f(t / t0, 2)}배면 두께는 √${f(t / t0, 2)} = ${f(Math.sqrt(t / t0), 3)}배 — 직선으로 늘리면 ${g(lin, 4)} µm 로 과장`,
  ] };
}

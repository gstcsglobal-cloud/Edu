// IN04 압력 — 액주계·임펄스 배관에 고인 물 기둥 오차, 막힌 임펄스 배관의 트렌드.
import { f, fin, G0, nonneg, pos, sf, type Fail } from './fmt';

/** 물 기둥 h(mm)의 압력(Pa) = ρ g h */
export const headPa = (hMm: number, rho = 1000) => rho * G0 * (hMm / 1000);

export interface LegOk { ok: true; legPa: number; indicated: number; errPa: number; errPct: number; steps: string[] }
/**
 * 차압 전송기 임펄스 배관에 액체가 hMm 만큼 고였을 때 — 고인 쪽(H 또는 L)의 압력이 그만큼 커 보인다.
 * 지시 차압 = 실제 차압 ± 물 기둥 압력 (L 쪽이면 −, H 쪽이면 +)
 */
export function wetLeg(actualPa: number, spanPa: number, hMm: number, side: 'H' | 'L', rho = 1000): LegOk | Fail {
  const errors: string[] = [];
  if (!fin(actualPa)) errors.push('실제 차압을 넣어 주세요.');
  if (!pos(spanPa)) errors.push('스팬은 0 보다 커야 해요.');
  if (!nonneg(hMm)) errors.push('고인 높이는 0 이상이어야 해요.');
  if (!pos(rho)) errors.push('밀도는 0 보다 커야 해요.');
  if (errors.length) return { ok: false, errors };
  const legPa = headPa(hMm, rho);
  const errPa = side === 'L' ? -legPa : legPa;
  const indicated = actualPa + errPa;
  const errPct = (errPa / spanPa) * 100;
  const steps = [
    `물 기둥 압력 = ${f(rho, 1)} × ${G0} × ${f(hMm / 1000, 4)} ≈ ${f(legPa, 1)} Pa`,
    side === 'L'
      ? `L 측에 고임 → L 측 압력이 ${f(legPa, 1)} Pa 더 커 보임 → 차압(H − L)이 그만큼 작게 읽힘`
      : `H 측에 고임 → H 측 압력이 ${f(legPa, 1)} Pa 더 커 보임 → 차압(H − L)이 그만큼 크게 읽힘`,
    `% 스팬 = ${f(legPa, 1)} ÷ ${f(spanPa, 1)} × 100 ≈ ${f(Math.abs(errPct), 1)} %`,
    `실제 ${f(actualPa, 1)} Pa → 지시 ≈ ${f(indicated, 1)} Pa (${sf(errPa, 1)} Pa)`,
  ];
  return { ok: true, legPa, indicated, errPa, errPct, steps };
}

// ───────── 막힌 임펄스 배관 트렌드 ─────────

/** 재현 가능한 작은 난수(같은 씨앗 → 같은 그림, 검사도 같은 값) */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 대략 정규 분포(평균 0, 표준 편차 1) — 열두 개 합 */
export function gauss(r: () => number) { let s = 0; for (let i = 0; i < 12; i++) s += r(); return s - 6; }

export type BlockMode = 'none' | 'partial' | 'full';
export interface ImpulseTrend { t: number[]; process: number[]; shown: number[]; blockAt: number }

/**
 * 인렛 압력(Pa, 게이지 — 부압) 10 분 트렌드. 블로워 출력을 바꾸는 사건(changes)이 공정 압력을 옮기고,
 * 팬 맥동이 잔떨림을 만든다. blockAt 초부터
 *  · full: 관이 막혀 막힌 순간의 압력이 갇힌다 → 지시는 그 값에 멈추고 잔떨림이 사라진다
 *  · partial: 좁아진 관이 느린 필터처럼 굴어(시상수 tauPartial) 잔떨림이 줄고 변화가 늦게 따라온다
 */
export function impulseTrend(mode: BlockMode, opts: { blockAt?: number; changes?: { t: number; dPa: number }[]; seed?: number; tauPartial?: number } = {}): ImpulseTrend {
  const blockAt = opts.blockAt ?? 180;
  const changes = opts.changes ?? [{ t: 300, dPa: -60 }, { t: 450, dPa: 40 }];
  const tau = opts.tauPartial ?? 40;
  const r = rng(opts.seed ?? 7);
  const dt = 1, T = 600;
  const t: number[] = [], process: number[] = [], shown: number[] = [];
  let base = -150, slow = 0, y = NaN;
  for (let k = 0; k <= T; k += dt) {
    for (const c of changes) if (k === c.t) base += c.dPa;
    slow = 0.9 * slow + 0.1 * gauss(r) * 3;          // 느린 출렁임
    const p = base + slow + gauss(r) * 2.5;           // + 팬 맥동·난류의 잔떨림
    let s: number;
    if (mode === 'none' || k < blockAt) { s = p; y = p; }
    else if (mode === 'full') { s = y; }              // 갇힌 값
    else { y = y + (dt / (tau + dt)) * (p - y); s = y; }
    t.push(k); process.push(p); shown.push(s);
  }
  return { t, process, shown, blockAt };
}

/** 표준 편차(잔떨림 크기) — 구간 [a, b) */
export function stdev(xs: number[], a = 0, b = xs.length): number {
  const v = xs.slice(a, b);
  if (v.length < 2) return 0;
  const m = v.reduce((p, c) => p + c, 0) / v.length;
  return Math.sqrt(v.reduce((p, c) => p + (c - m) ** 2, 0) / (v.length - 1));
}

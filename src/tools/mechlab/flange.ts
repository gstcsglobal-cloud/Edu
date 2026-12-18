// 플랜지 볼트 체결 순서 (MD15 현장 카드) — 대각선(별) 순서 × 단계(손 맞춤 → 30 → 60 → 100 %) → 마지막 둘레 확인.
// 번호: 볼트 자리를 12시에서 시계 방향으로 1, 2, … N. 별 순서는 «1번 → 맞은편 → 90° 옆 → 그 맞은편 …»을 그대로 짠 한 가지 예다.
// 실제 번호표·단계 비율은 사이트 절차(압력 경계 플랜지는 ASME PCC-1 같은 지침)가 정한다.

export const BOLT_COUNTS = [4, 8, 12, 16] as const;
export type BoltCount = (typeof BOLT_COUNTS)[number];

/** 90° 떨어진 네 자리 묶음을 차례로: 묶음 시작은 1번 옆으로 퍼지게(16개는 0·2·1·3 칸) */
export function starOrder(N: BoltCount): number[] {
  const q = N / 4;
  const starts = q === 4 ? [0, 2, 1, 3] : Array.from({ length: q }, (_, i) => i);
  const out: number[] = [];
  for (const k of starts) out.push(k, k + 2 * q, k + q, k + 3 * q);
  return out.map((i) => i + 1);
}
export const roundOrder = (N: number) => Array.from({ length: N }, (_, i) => i + 1);

export interface Pass { label: string; pct: number; order: number[]; kind: 'snug' | 'star' | 'round' }
/** 레슨의 단계: 손으로 고르게 맞춤 → 30 % → 60 % → 100 %(모두 별 순서) → 100 % 둘레 확인 */
export function lessonPasses(N: BoltCount, snug = 5): Pass[] {
  const s = starOrder(N);
  return [
    { label: '손 맞춤', pct: snug, order: s, kind: 'snug' },
    { label: '1단계 30 %', pct: 30, order: s, kind: 'star' },
    { label: '2단계 60 %', pct: 60, order: s, kind: 'star' },
    { label: '3단계 100 %', pct: 100, order: s, kind: 'star' },
    { label: '둘레 확인 100 %', pct: 100, order: roundOrder(N), kind: 'round' },
  ];
}
/** 나쁜 예(MD15 현장 카드): 1번부터 차례로 한 번에 끝까지 */
export function badPasses(N: BoltCount): Pass[] {
  return [{ label: '1번부터 차례로 100 %', pct: 100, order: roundOrder(N), kind: 'round' }];
}

export interface Step { pass: number; bolt: number; pct: number; levels: number[]; tilt: number }
/**
 * 한 볼트씩 조여 가며 각 볼트의 «목표 대비 %»를 기록한다(앞 단계보다 낮게는 안 내린다).
 * tilt = |Σ pᵢ·uᵢ| ÷ (N × 100) — 볼트 힘의 «무게 중심»이 플랜지 가운데서 벗어난 정도(0 = 고르게, 그림용 지표).
 * 옆 볼트를 조일 때 먼저 조인 볼트 축력이 빠지는 간섭(탄성 상호 작용)은 넣지 않았다.
 */
export function simulate(N: BoltCount, passes: Pass[]): Step[] {
  const lv = new Array<number>(N).fill(0);
  const ang = (i: number) => (2 * Math.PI * i) / N; // 0 = 12시, 시계 방향
  const steps: Step[] = [];
  passes.forEach((p, pi) => {
    for (const b of p.order) {
      lv[b - 1] = Math.max(lv[b - 1], p.pct);
      let x = 0, y = 0;
      lv.forEach((v, i) => { x += v * Math.sin(ang(i)); y += v * Math.cos(ang(i)); });
      steps.push({ pass: pi, bolt: b, pct: p.pct, levels: [...lv], tilt: Math.hypot(x, y) / (N * 100) });
    }
  });
  return steps;
}
export const maxTilt = (s: Step[]) => s.reduce((m, x) => Math.max(m, x.tilt), 0);

/** 단계별 토크(목표 토크 × 비율) — 목표는 제조사 토크표·사이트 절차의 값 */
export const passTorque = (target: number, pct: number) => (target * pct) / 100;

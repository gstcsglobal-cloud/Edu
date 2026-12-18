// 축 정렬 (MD16 · MN08) — 림–페이스·역 다이얼 값 → 평행·각도 어긋남 → 발마다 심(수직)·옆 밀기(수평), 소프트 풋, 열 성장.
// 모델: 고정 기계(펌프) 축을 기준선 y = 0 으로 두고, 움직일 기계(모터) 축 중심선을 직선 y(x) = y₀ + m·x 로 본다(MD16 풀이 ②의 «일차식»).
// 부호: 수직은 «모터 축이 높다 = +», 수평은 «모터 뒤에서 펌프 쪽을 볼 때 오른쪽 = +». 고칠 양 = −y.
import { n } from './fmt';

type Bad = { ok: false; errors: string[] };
const bad = (...errors: string[]): Bad => ({ ok: false, errors });
const pos = (v: number) => Number.isFinite(v) && v > 0;
const nonneg = (v: number) => Number.isFinite(v) && v >= 0;

export type Plane = 'v' | 'h';
/** 부호 붙인 mm: +0.05 · −0.10 (레슨 풀이 모양) */
export const sg = (v: number, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? n(0, d) : `${v > 0 ? '+' : ''}${n(v, d)}`);
/** 기울기 같은 작은 수를 레슨처럼 0.0005 로(유효 4자리, 끝 0 떼기) */
const sl = (v: number) => String(Number(v.toPrecision(4))).replace('-', '−');
const mmTxt = (v: number) => String(Number(v.toPrecision(10))).replace('-', '−');

function word(plane: Plane, y: number) {
  if (Math.abs(y) < 0.005) return '거의 0';
  if (plane === 'v') return y < 0 ? `${n(-y, 2)} mm 낮다` : `${n(y, 2)} mm 높다`;
  return y < 0 ? `${n(-y, 2)} mm 왼쪽` : `${n(y, 2)} mm 오른쪽`;
}
/** 발 하나를 고칠 말 */
export function fix(plane: Plane, y: number, foot: string) {
  const a = n(Math.abs(y), 2);
  if (Math.abs(y) < 0.005) return `${foot} 그대로`;
  if (plane === 'v') return y < 0 ? `${foot} 심 ${a} mm 더하기` : `${foot} 심 ${a} mm 빼기`;
  return y < 0 ? `${foot}을 오른쪽으로 ${a} mm 밀기` : `${foot}을 왼쪽으로 ${a} mm 밀기`;
}

export interface Line { y0: number; m: number; at: (x: number) => number }
export interface AlignOut {
  ok: true; plane: Plane; line: Line;
  offset: number; // 커플링 자리 어긋남 mm
  angle: number; // mm/100 mm
  yFront: number; yBack: number;
  fixFront: string; fixBack: string;
  front: number; back: number;
  steps: string[];
}

// ─────────────────────────── 림–페이스 (MD16 풀이 ②) ───────────────────────────
export interface RimFaceIn {
  plane: Plane;
  tir: number; // 림 전체 흔들림 mm(≥ 0)
  rimSign: 1 | -1; // 커플링 자리에서 모터 축이 높다(오른쪽) +1 · 낮다(왼쪽) −1
  gap: number; // 페이스 틈 차이 mm(≥ 0)
  dia: number; // 페이스를 잰 원의 지름 mm
  faceSign: 1 | -1; // 모터 축이 뒤로 갈수록 올라간다(오른쪽으로 간다) +1 · 내려간다 −1
  front: number; back: number; // 커플링(측정 면)에서 앞발·뒷발까지 mm
}
export function rimFace(o: RimFaceIn): Bad | AlignOut {
  if (!nonneg(o.tir) || !nonneg(o.gap)) return bad('림 흔들림과 페이스 틈 차이는 0 이상으로 넣어 주세요(방향은 아래 단추로).');
  if (!pos(o.dia)) return bad('페이스를 잰 원의 지름을 0 보다 크게 넣어 주세요.');
  if (!pos(o.front) || !(o.back > o.front)) return bad('앞발 거리는 0 보다 크고, 뒷발은 앞발보다 멀어야 해요.');
  const y0 = (o.rimSign * o.tir) / 2;
  const m = (o.faceSign * o.gap) / o.dia;
  const at = (x: number) => y0 + m * x;
  const yF = at(o.front), yB = at(o.back);
  const v = o.plane === 'v';
  const what = v ? '모터 축 높이' : '모터 축 옆 위치';
  const up = v ? '뒤로 갈수록 +' : '뒤로 갈수록 오른쪽 +';
  const steps = [
    `평행 어긋남(커플링 자리): ${n(o.tir, 2)} ÷ 2 = ${n(o.tir / 2, 2)} mm → ${what} ${sg(y0)} mm`,
    `각도 어긋남: ${n(o.gap, 2)} ÷ ${mmTxt(o.dia)} = ${sl(Math.abs(m))} (= ${n(Math.abs(m) * 100, 2)} mm/100 mm), ${m === 0 ? '꺾임 없음' : m > 0 ? up : (v ? '뒤로 갈수록 −' : '뒤로 갈수록 왼쪽 −')}`,
    `앞발 자리 ${what}: ${sg(y0).replace('+', '')} + ${m < 0 ? `(${sl(m)})` : sl(m)} × ${mmTxt(o.front)} = ${sg(yF)} mm → ${word(o.plane, yF)}`,
    `뒷발 자리 ${what}: ${sg(y0).replace('+', '')} + ${m < 0 ? `(${sl(m)})` : sl(m)} × ${mmTxt(o.back)} = ${sg(yB)} mm → ${word(o.plane, yB)}`,
    `고칠 양: ${fix(o.plane, yF, '앞발')}, ${fix(o.plane, yB, '뒷발')} → 다시 재서 확인`,
  ];
  return { ok: true, plane: o.plane, line: { y0, m, at }, offset: y0, angle: m * 100, yFront: yF, yBack: yB, fixFront: fix(o.plane, yF, '앞발'), fixBack: fix(o.plane, yB, '뒷발'), front: o.front, back: o.back, steps };
}

// ─────────────────────────── 역 다이얼 ───────────────────────────
/**
 * 두 다이얼 면 A(펌프 쪽 — 펌프에 단 다이얼이 모터 림을 읽음)·B(모터 쪽 — 모터에 단 다이얼이 펌프 림을 읽음).
 * 각 면에서 «그 자리의 모터 축이 펌프 축보다 높다/낮다»를 TIR ÷ 2 로 얻고, 두 점을 잇는 직선이 모터 축이다.
 * 거리는 모두 면 A 에서 모터 쪽으로 잰다(D = A–B 사이, c = 커플링 가운데, 앞발·뒷발).
 */
export interface RevIn { plane: Plane; tirA: number; signA: 1 | -1; tirB: number; signB: 1 | -1; D: number; c: number; front: number; back: number }
export function reverseDial(o: RevIn): Bad | AlignOut {
  if (!nonneg(o.tirA) || !nonneg(o.tirB)) return bad('두 림 값은 0 이상으로 넣어 주세요(방향은 단추로).');
  if (!pos(o.D)) return bad('두 다이얼 면 사이 거리 D 를 0 보다 크게 넣어 주세요.');
  if (!nonneg(o.c) || o.c > o.D) return bad('커플링 가운데는 두 다이얼 면 사이(0 ~ D)에 있어야 해요.');
  if (!(o.front > o.D) || !(o.back > o.front)) return bad('앞발은 면 B 보다 멀고, 뒷발은 앞발보다 멀어야 해요.');
  const yA = (o.signA * o.tirA) / 2, yB = (o.signB * o.tirB) / 2;
  const m = (yB - yA) / o.D;
  const at = (x: number) => yA + m * x;
  const yF = at(o.front), yBk = at(o.back), yc = at(o.c);
  const v = o.plane === 'v';
  const what = v ? '모터 축 높이' : '모터 축 옆 위치';
  const steps = [
    `면 A(펌프에 단 다이얼): ${n(o.tirA, 2)} ÷ 2 = ${n(o.tirA / 2, 2)} mm → ${what} ${sg(yA)} mm`,
    `면 B(모터에 단 다이얼): ${n(o.tirB, 2)} ÷ 2 = ${n(o.tirB / 2, 2)} mm → ${what} ${sg(yB)} mm`,
    `기울기: (${sg(yB)} − (${sg(yA)})) ÷ ${mmTxt(o.D)} = ${sl(m)} (= ${n(Math.abs(m) * 100, 2)} mm/100 mm)`,
    `커플링 가운데(면 A 에서 ${mmTxt(o.c)} mm): ${sg(yA).replace('+', '')} + ${m < 0 ? `(${sl(m)})` : sl(m)} × ${mmTxt(o.c)} = ${sg(yc)} mm`,
    `앞발 자리: ${sg(yA).replace('+', '')} + ${m < 0 ? `(${sl(m)})` : sl(m)} × ${mmTxt(o.front)} = ${sg(yF)} mm → ${word(o.plane, yF)}`,
    `뒷발 자리: ${sg(yA).replace('+', '')} + ${m < 0 ? `(${sl(m)})` : sl(m)} × ${mmTxt(o.back)} = ${sg(yBk)} mm → ${word(o.plane, yBk)}`,
    `고칠 양: ${fix(o.plane, yF, '앞발')}, ${fix(o.plane, yBk, '뒷발')} → 다시 재서 확인`,
  ];
  return { ok: true, plane: o.plane, line: { y0: yA, m, at }, offset: yc, angle: m * 100, yFront: yF, yBack: yBk, fixFront: fix(o.plane, yF, '앞발'), fixBack: fix(o.plane, yBk, '뒷발'), front: o.front, back: o.back, steps };
}

// ─────────────────────────── 소프트 풋 (MN08 — 흔히 0.05 mm 이하) ───────────────────────────
export const FEET = ['앞 왼발', '앞 오른발', '뒤 왼발', '뒤 오른발'] as const;
export function softFoot(lift: number[], limit = 0.05): Bad | { ok: true; worst: number; bad: number[]; steps: string[] } {
  if (lift.length !== 4 || lift.some((v) => !nonneg(v))) return bad('발 네 개의 들림을 0 이상으로 넣어 주세요(mm).');
  if (!pos(limit)) return bad('기준값을 0 보다 크게 넣어 주세요.');
  const over = lift.map((v, i) => (v > limit + 1e-12 ? i : -1)).filter((i) => i >= 0);
  const worst = lift.indexOf(Math.max(...lift));
  const steps = [
    ...lift.map((v, i) => `${FEET[i]}: ${n(v, 2)} mm ${v > limit + 1e-12 ? `> ${n(limit, 2)} → **고치기**` : `≤ ${n(limit, 2)} → 통과`}`),
    over.length
      ? `가장 많이 뜬 ${FEET[worst]}부터 심으로 고치고, 볼트를 다시 조인 뒤 네 발을 다시 재요 — 정렬은 그 다음이에요.`
      : '네 발 모두 기준 안 — 이제 정렬을 재요.',
  ];
  return { ok: true, worst, bad: over, steps };
}

// ─────────────────────────── 열 성장 (MD16 전문 카드) ───────────────────────────
export function thermalGrowth(alpha: number, H: number, dTp: number, dTm: number): Bad | { ok: true; gp: number; gm: number; diff: number; steps: string[] } {
  if (!pos(alpha) || !pos(H) || !Number.isFinite(dTp) || !Number.isFinite(dTm)) return bad('α·높이·온도 상승을 확인해 주세요.');
  const gp = alpha * H * dTp, gm = alpha * H * dTm, diff = gp - gm;
  const a6 = String(Number((alpha * 1e6).toPrecision(6)));
  return {
    ok: true, gp, gm, diff,
    steps: [
      `펌프: ${a6} × 10⁻⁶ × ${mmTxt(H)} × ${mmTxt(dTp)} = **${n(gp, 2)} mm**`,
      `모터: ${a6} × 10⁻⁶ × ${mmTxt(H)} × ${mmTxt(dTm)} = **${n(gm, 2)} mm**`,
      Math.abs(diff) < 0.005
        ? '차이 거의 0 → 냉간 오프셋이 필요 없어요(제조사 자료가 우선).'
        : `차이 ${n(Math.abs(diff), 2)} mm → 차가울 때 **모터를 ${n(Math.abs(diff), 2)} mm ${diff > 0 ? '높게' : '낮게'}** 맞춰 두면 뜨거울 때 한 줄이 돼요(제조사 냉간 오프셋이 우선).`,
    ],
  };
}

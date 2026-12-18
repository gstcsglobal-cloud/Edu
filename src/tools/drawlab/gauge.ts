// 버니어 캘리퍼스·외측 마이크로미터 읽기 연습(MD24) — 눈금 자리·정답·풀이 문장은 여기 한 곳.
// 버니어: 아들자 n 칸 = 어미자 span mm → 한 칸 span/n, 최소 눈금 = (어미자 한 칸 간격) − (아들자 한 칸).
//   0.05 mm: 20 칸 = 39 mm (어미자 2 mm 와 비교) · 0.02 mm: 50 칸 = 49 mm (1 mm 와 비교) — 레슨 그대로.
// 마이크로미터: 나사 피치 0.5 mm, 심블 50 칸 → 0.01 mm.

export type VernierType = '0.05' | '0.02';
export const VERNIERS: Record<VernierType, { n: number; span: number; lc: number; pitch: number }> = {
  '0.05': { n: 20, span: 39, lc: 0.05, pitch: 2 },
  '0.02': { n: 50, span: 49, lc: 0.02, pitch: 1 },
};

const EPS = 1e-9;
const q = (v: number, step: number) => Math.round(v / step) * step;
export const fmtMm = (v: number, dp: number) => v.toFixed(dp);

/** 버니어 읽음 */
export function vernierReading(main: number, k: number, t: VernierType) {
  return main + k * VERNIERS[t].lc;
}

/** 값 R 일 때 아들자 눈금 i 의 자리(mm) */
export function vernierTick(R: number, i: number, t: VernierType) {
  const v = VERNIERS[t];
  return R + (i * v.span) / v.n;
}

/** 아들자 선 중 어미자 눈금(1 mm 마다)과 가장 잘 맞는 선 번호 — 화면의 «한 줄로 맞는 선» */
export function coincident(R: number, t: VernierType): { i: number; gap: number } {
  const v = VERNIERS[t];
  let best = { i: 0, gap: Infinity };
  for (let i = 0; i <= v.n; i++) {
    const x = vernierTick(R, i, t);
    const gap = Math.abs(x - Math.round(x));
    if (gap < best.gap - EPS) best = { i, gap };
  }
  return best;
}

/** 값 R 을 «어미자 정수 + 맞는 선 번호»로 나눈다 */
export function vernierParts(R: number, t: VernierType) {
  const lc = VERNIERS[t].lc;
  const main = Math.floor(R + EPS);
  const k = Math.round((R - main) / lc);
  return { main, k, lc };
}

export function vernierSteps(R: number, t: VernierType): string[] {
  const { main, k, lc } = vernierParts(R, t);
  const v = VERNIERS[t];
  return [
    `최소 눈금: 아들자 ${v.n} 칸 = 어미자 ${v.span} mm → 한 칸 ${fmtMm(v.span / v.n, 2)} mm, 어미자 ${v.pitch} mm 와의 차 ${lc} mm`,
    `아들자 0 이 어미자 ${main} mm 를 지났어요 → 정수 부분 ${main} mm`,
    `어미자 눈금과 한 줄로 맞는 아들자 선 = ${k}번째 → ${k} × ${lc} = ${fmtMm(k * lc, 2)} mm`,
    `읽음 = ${main} + ${fmtMm(k * lc, 2)} = ${fmtMm(R, 2)} mm`,
  ];
}

/** 마이크로미터: 슬리브(1 mm 위 눈금 + 0.5 mm 아래 눈금) + 심블 × 0.01 */
export function microParts(R: number) {
  const mm = Math.floor(R + EPS);
  const half = R - mm >= 0.5 - EPS;
  const sleeve = mm + (half ? 0.5 : 0);
  const thimble = Math.round((R - sleeve) / 0.01);
  return { mm, half, sleeve, thimble };
}

export function microSteps(R: number): string[] {
  const p = microParts(R);
  return [
    '한 칸 = 피치 0.5 mm ÷ 심블 50 칸 = 0.01 mm',
    `슬리브 위 눈금 ${p.mm} 이 보이고, ${p.half ? '그 뒤 아래쪽 0.5 선도 보여요 → + 0.5' : '아래쪽 0.5 선은 아직 안 보여요 → + 0'} → 슬리브 ${fmtMm(p.sleeve, 1)} mm`,
    `심블 눈금이 기준선에 ${p.thimble} → ${p.thimble} × 0.01 = ${fmtMm(p.thimble * 0.01, 2)} mm`,
    `읽음 = ${fmtMm(p.sleeve, 1)} + ${fmtMm(p.thimble * 0.01, 2)} = ${fmtMm(R, 2)} mm`,
  ];
}

export type Tool = 'v05' | 'v02' | 'mic';
export const TOOL_LC: Record<Tool, number> = { v05: 0.05, v02: 0.02, mic: 0.01 };

/** 무작위 읽음(그 공구의 최소 눈금 배수) — 버니어 0~120 mm, 마이크로미터 0~50 mm(두 자루) */
export function randomReading(tool: Tool, rnd: () => number = Math.random): number {
  const lc = TOOL_LC[tool];
  const max = tool === 'mic' ? 49.99 : 120;
  const steps = Math.floor(max / lc);
  return Number(q(Math.floor(rnd() * (steps + 1)) * lc, lc).toFixed(2));
}

export type Verdict = { ok: true } | { ok: false; hint: string } | null;

/** 채점 — 최소 눈금 자리까지 같아야 맞음. 흔한 실수는 따로 짚는다 */
export function check(tool: Tool, R: number, input: string): Verdict {
  const s = input.replace(/,/g, '').trim();
  if (s === '') return null;
  const v = Number(s);
  if (!Number.isFinite(v)) return null;
  const lc = TOOL_LC[tool];
  if (Math.abs(v - R) < lc / 2 - EPS) return { ok: true };
  if (tool === 'mic' && Math.abs(v - (R - 0.5)) < 0.005) return { ok: false, hint: '0.5 mm 아래 눈금을 놓쳤어요 — 슬리브 아래쪽 반 mm 선이 보이는지 봐요.' };
  if (tool === 'mic' && Math.abs(v - (R + 0.5)) < 0.005) return { ok: false, hint: '아직 안 보이는 0.5 선을 더했어요 — 심블 가장자리 왼쪽에 드러난 선만 읽어요.' };
  if (tool !== 'mic') {
    const { main, k } = vernierParts(R, tool === 'v05' ? '0.05' : '0.02');
    if (Math.abs(v - (main + k * 0.1)) < 0.001 && k > 0) return { ok: false, hint: `선 번호에 0.1 을 곱했어요. 최소 눈금은 ${lc} mm 예요.` };
    if (Math.abs(v - main) < 0.001) return { ok: false, hint: '정수 부분만 읽었어요 — 한 줄로 맞는 아들자 선을 찾아 소수 부분을 더해요.' };
    if (Math.abs(Math.floor(v + EPS) - main) >= 1) return { ok: false, hint: '정수 부분이 달라요 — 아들자의 0 바로 왼쪽 어미자 눈금이 정수 부분이에요.' };
  }
  return { ok: false, hint: '조금 달라요. 확대해서 한 줄로 맞는 선을 다시 찾아봐요.' };
}

/** 레슨 MD24 예제 */
export const LESSON_EXAMPLES: { tool: Tool; R: number; label: string }[] = [
  { tool: 'v05', R: 23.35, label: '예 1 · 23.35' },
  { tool: 'v02', R: 41.36, label: '예 2 · 41.36' },
  { tool: 'mic', R: 12.78, label: '마이크로 · 12.78' },
  { tool: 'v02', R: 39.98, label: '풀이 ① 캘리퍼스 · 39.98' },
  { tool: 'mic', R: 39.98, label: '풀이 ① 마이크로 · 39.98' },
];

/** 마이크로미터 측정 범위 시작(0~25 / 25~50 mm 두 자루) */
export const micBase = (R: number) => (R >= 25 - EPS ? 25 : 0);

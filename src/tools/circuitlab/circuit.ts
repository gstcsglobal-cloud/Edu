// 직류 저항 회로 풀이기(수정 마디 해석, MNA) + 가상 멀티미터 + 고장 주입.
// 화면(TabMeter)은 이 파일만 부른다. 회로 모양(프리셋)은 circuits.ts.
//
// 모형: 저항·전선·접점·퓨즈·램프·코일은 모두 «선형 저항», 전원은 이상적 직류 전압원.
// 모든 마디에 아주 큰 저항(1 GΩ)으로 0 V 에 이어 두어, 끊겨 떠 있는 마디도 식이 풀리게 한다(계기 10 MΩ 에 비해 무시할 만함).

export type ElKind = 'src' | 'r' | 'wire' | 'sw' | 'fuse' | 'lamp' | 'coil' | 'contact';
export type Fault = 'open' | 'short';

export interface El {
  id: string;
  kind: ElKind;
  a: string; // 노드 id (전원은 a = +)
  b: string;
  /** src: 전압 V · r/lamp/coil: 저항 Ω · fuse: 정격 A */
  value?: number;
  label?: string;
  /** lamp/coil: 정격 전류(켜짐 판정) */
  rated?: number;
  /** 그림 이름표를 놓을 쪽(세로 요소) */
  side?: 'left' | 'right';
}
export interface Node { id: string; x: number; y: number; label?: string }
export interface Circuit {
  id: string;
  name: string;
  sub: string;
  ground: string;
  nodes: Node[];
  els: El[];
  /** 전원 회로(220 V 등)는 전원을 끄고 Ω 만 — 화면에서도 전압 측정을 막는다 */
  ohmOnly?: boolean;
  /** 고장 찾기 놀이에 쓰는 고장 목록 */
  faults: FaultCase[];
  /** 처음 검은 리드 자리 */
  black: string;
  /** 처음 빨간 리드 자리 */
  red: string;
  note: string;
}
export interface FaultCase { id: string; el: string; kind: Fault; label: string; why: string }

export interface State {
  faults: Record<string, Fault>;
  /** 조작 스위치가 닫혔나(누름) */
  closed: Record<string, boolean>;
  /** 끊어진 퓨즈(과전류로 끊긴 것까지) */
  blown: string[];
  /** 저항값 덮어쓰기(브리지 Rx 등) */
  values?: Record<string, number>;
}

export const R_WIRE = 1e-3;     // 전선·닫힌 접점
export const R_FUSE = 0.01;     // 성한 퓨즈
export const R_SHORT = 0.01;    // 단락 고장
export const G_MIN = 1e-9;      // 1 GΩ — 떠 있는 마디 받침
export const R_METER = 10e6;    // 전압계 입력 저항(흔한 디지털 멀티미터)
export const I_OHM = 1e-3;      // 저항계가 흘리는 시험 전류
export const OL_LIMIT = 40e6;   // 이보다 크면 OL

/** 요소의 저항(Ω). 끊김이면 Infinity. 전원은 따로. */
export function resistance(el: El, st: State): number {
  const fault = st.faults[el.id];
  if (fault === 'open') return Infinity;
  if (fault === 'short') return R_SHORT;
  const v = st.values?.[el.id] ?? el.value;
  switch (el.kind) {
    case 'wire': case 'contact': return R_WIRE;
    case 'sw': return st.closed[el.id] ? R_WIRE : Infinity;
    case 'fuse': return st.blown.includes(el.id) ? Infinity : R_FUSE;
    case 'r': case 'lamp': case 'coil': return v ?? Infinity;
    default: return Infinity;
  }
}

export interface Solution {
  ok: boolean;
  V: Record<string, number>;
  /** 요소 전류(a → b 방향 +). 전원은 + 단자에서 회로로 나가는 쪽이 + */
  I: Record<string, number>;
}

/** 가우스 소거(부분 피벗). 특이하면 null */
export function gauss(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-300) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const k = M[r][c] / M[c][c];
      if (k === 0) continue;
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let j = r + 1; j < n; j++) s -= M[r][j] * x[j];
    x[r] = s / M[r][r];
  }
  return x;
}

export interface Extra { a: string; b: string; R?: number; I?: number }

/**
 * 한 번 풀기. sourcesOn=false 면 전원을 «열린 것»(차단기를 내림)으로 본다.
 * extra: 계기(전압계 = 저항 10 MΩ, 저항계 = 전류원 a → 회로 → b).
 */
export function solve(c: Circuit, st: State, sourcesOn: boolean, extra?: Extra): Solution {
  const ids = c.nodes.map((n) => n.id).filter((id) => id !== c.ground);
  const idx = new Map(ids.map((id, i) => [id, i]));
  const srcs = sourcesOn ? c.els.filter((e) => e.kind === 'src' && st.faults[e.id] !== 'open') : [];
  // 전선·닫힌 접점은 «0 V 전원»으로 넣는다 — 저항을 아주 작게 두는 것보다 정확하고(전압 강하 0) 전류도 바로 나온다
  const ties = c.els.filter((e) => e.kind !== 'src' && resistance(e, st) === R_WIRE);
  const vs = [...srcs, ...ties];
  const N = ids.length, M = vs.length;
  const A = Array.from({ length: N + M }, () => new Array<number>(N + M).fill(0));
  const z = new Array<number>(N + M).fill(0);
  const stampG = (a: string, b: string, g: number) => {
    const i = idx.get(a), j = idx.get(b);
    if (i !== undefined) A[i][i] += g;
    if (j !== undefined) A[j][j] += g;
    if (i !== undefined && j !== undefined) { A[i][j] -= g; A[j][i] -= g; }
  };
  for (let i = 0; i < N; i++) A[i][i] += G_MIN;
  for (const el of c.els) {
    if (el.kind === 'src' || ties.includes(el)) continue;
    const R = resistance(el, st);
    if (Number.isFinite(R)) stampG(el.a, el.b, 1 / R);
  }
  vs.forEach((s, k) => {
    const row = N + k;
    const i = idx.get(s.a), j = idx.get(s.b);
    // 전원 전류 변수 = a 단자에서 회로로 나가는 전류(0 V 전원인 전선은 b → a 로 흐르는 전류 = a → b 의 반대)
    if (i !== undefined) { A[i][row] -= 1; A[row][i] += 1; }
    if (j !== undefined) { A[j][row] += 1; A[row][j] -= 1; }
    z[row] = s.kind !== 'src' ? 0 : st.faults[s.id] === 'short' ? 0 : (s.value ?? 0);
  });
  if (extra) {
    if (extra.R !== undefined) stampG(extra.a, extra.b, 1 / extra.R);
    if (extra.I !== undefined) {
      const i = idx.get(extra.a), j = idx.get(extra.b);
      if (i !== undefined) z[i] += extra.I;
      if (j !== undefined) z[j] -= extra.I;
    }
  }
  const x = gauss(A, z);
  const V: Record<string, number> = { [c.ground]: 0 };
  if (!x) return { ok: false, V, I: {} };
  ids.forEach((id, i) => { V[id] = x[i]; });
  const I: Record<string, number> = {};
  for (const el of c.els) {
    if (el.kind === 'src' || ties.includes(el)) continue;
    const R = resistance(el, st);
    I[el.id] = Number.isFinite(R) ? (V[el.a] - V[el.b]) / R : 0;
  }
  srcs.forEach((s, k) => { I[s.id] = x[N + k]; });
  ties.forEach((t, k) => { I[t.id] = -x[N + srcs.length + k]; });
  return { ok: true, V, I };
}

/** 전원을 켠 상태로 풀되, 정격을 넘는 퓨즈는 끊고 다시 푼다(끊긴 퓨즈 목록을 돌려준다) */
export function energize(c: Circuit, st: State): { sol: Solution; blown: string[] } {
  let blown = [...st.blown];
  for (let k = 0; k < 8; k++) {
    const sol = solve(c, { ...st, blown }, true);
    const over = c.els.filter((e) => e.kind === 'fuse' && !blown.includes(e.id) && Math.abs(sol.I[e.id] ?? 0) > (e.value ?? Infinity));
    if (!over.length) return { sol, blown };
    blown = [...blown, ...over.map((e) => e.id)];
  }
  return { sol: solve(c, { ...st, blown }, true), blown };
}

export type MeterMode = 'V' | 'R' | 'A';
export interface Reading { text: string; value: number; unit: string; ol?: boolean; beep?: boolean; note?: string }

/** 전압계: 빨강 − 검정, 계기 입력 저항까지 넣어 푼다(떠 있는 마디가 정직하게 보인다) */
export function readVolt(c: Circuit, st: State, red: string, black: string): Reading {
  if (red === black) return { text: '0.00 V', value: 0, unit: 'V' };
  const sol = solve(c, st, true, { a: red, b: black, R: R_METER });
  const v = sol.V[red] - sol.V[black];
  const d = Math.abs(v) >= 100 ? 1 : 2;
  return { text: `${fixed(v, d)} V`, value: v, unit: 'V' };
}

/** 저항계: 전원을 끈 회로에 시험 전류를 흘려 잰다 */
export function readOhm(c: Circuit, st: State, red: string, black: string): Reading {
  if (red === black) return { text: '0.0 Ω', value: 0, unit: 'Ω', beep: true };
  const sol = solve(c, st, false, { a: red, b: black, I: I_OHM });
  const R = (sol.V[red] - sol.V[black]) / I_OHM;
  if (!sol.ok || !(R < OL_LIMIT)) return { text: 'OL', value: Infinity, unit: 'Ω', ol: true, note: '끊김(측정 범위 밖)' };
  const beep = R < 30;
  const text = R >= 1e6 ? `${fixed(R / 1e6, 2)} MΩ` : R >= 1e3 ? `${fixed(R / 1e3, 2)} kΩ` : `${fixed(R, 1)} Ω`;
  return { text, value: R, unit: 'Ω', beep };
}

/** 클램프: 요소 하나의 전류 */
export function readAmp(sol: Solution, el: string): Reading {
  const i = Math.abs(sol.I[el] ?? 0);
  if (i < 1e-4) return { text: '0.000 A', value: 0, unit: 'A' };
  return { text: i >= 100 ? `${fixed(i, 1)} A` : `${fixed(i, 3)} A`, value: i, unit: 'A' };
}

function fixed(v: number, d: number): string {
  const r = Number(v.toFixed(d));
  const s = Math.abs(r).toFixed(d);
  return r < 0 ? `−${s}` : s;
}

/** 램프·코일이 켜졌나(정격 전류의 절반 이상) */
export function isOn(c: Circuit, sol: Solution, elId: string): boolean {
  const el = c.els.find((e) => e.id === elId);
  if (!el || !el.rated) return false;
  return Math.abs(sol.I[elId] ?? 0) >= 0.5 * el.rated;
}

export function emptyState(c: Circuit): State {
  const closed: Record<string, boolean> = {};
  for (const e of c.els) if (e.kind === 'sw') closed[e.id] = true;
  return { faults: {}, closed, blown: [] };
}

export function withFault(c: Circuit, st: State, fc: FaultCase | null): State {
  const base = { ...st, faults: {} as Record<string, Fault>, blown: [] as string[] };
  if (!fc) return base;
  if (fc.kind === 'open' && c.els.find((e) => e.id === fc.el)?.kind === 'fuse') return { ...base, blown: [fc.el] };
  return { ...base, faults: { [fc.el]: fc.kind } };
}

/** 반분법: n 개 직렬 접점에서 끊긴 하나를 찾는 최대 확인 횟수 = ⌈log₂ n⌉ */
export const halvingSteps = (n: number) => Math.ceil(Math.log2(n));

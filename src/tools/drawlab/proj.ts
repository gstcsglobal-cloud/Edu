// 투상 퍼즐 — 블록(복셀) 모형에서 정면도·평면도·우측면도를 «계산»으로 만든다(DR01).
// 보기는 손으로 그리지 않는다: 정답 보기도, 함정 보기(제1각법 자리의 그림)도 모두 이 모듈이 모형에서 낸다.
// 좌표: x = 가로(오른쪽 +), y = 깊이(앞 0 → 뒤 +), z = 높이(아래 0 → 위 +). 정육면체 한 칸 = 1.

export type Vox = readonly [number, number, number];
export interface Model { id: string; name: string; vox: Vox[]; W: number; D: number; H: number }

/** 층(z 아래→위)마다 줄(뒤→앞) 글자로 적은 모형을 복셀로. '#' = 블록 */
export function model(id: string, name: string, layers: string[][]): Model {
  const H = layers.length;
  const D = Math.max(...layers.map((l) => l.length));
  const W = Math.max(...layers.flatMap((l) => l.map((r) => r.length)));
  const vox: Vox[] = [];
  layers.forEach((rows, z) => rows.forEach((row, r) => [...row].forEach((ch, x) => {
    if (ch === '#') vox.push([x, D - 1 - r, z]);
  })));
  return { id, name, vox, W, D, H };
}

/** 그림 한 장 — 칸 단위, 그림 좌표는 위가 0(아래로 +). kind: 외형선(보이는 모서리) · 숨은선 */
export type LineKind = 'visible' | 'hidden';
export interface Seg { x1: number; y1: number; x2: number; y2: number; kind: LineKind }
export interface View { w: number; h: number; segs: Seg[] }

/** 보는 방향. bottom·left 는 제1각법 배치에서 평면도·우측면도 자리에 오는 그림(함정용) */
export type Dir = 'front' | 'top' | 'right' | 'bottom' | 'left';

interface Frame { w: number; h: number; depthN: number; at: (u: number, v: number, d: number) => boolean }

/** 방향마다 «그림의 가로 u(왼→오), 세로 v(아래→위), 깊이 d(보는 사람 쪽 0)» 를 모형 좌표로 잇는다 */
function frame(m: Model, dir: Dir): Frame {
  const set = new Set(m.vox.map(([x, y, z]) => `${x},${y},${z}`));
  const has = (x: number, y: number, z: number) => set.has(`${x},${y},${z}`);
  const { W, D, H } = m;
  switch (dir) {
    // 앞(−y)에서: 오른쪽 = +x, 위 = +z
    case 'front': return { w: W, h: H, depthN: D, at: (u, v, d) => has(u, d, v) };
    // 위(+z)에서 내려다봄(제3각법 평면도): 오른쪽 = +x, 그림 위쪽 = 뒤(+y) → 정면도와 닿는 아래 가장자리가 «앞»
    case 'top': return { w: W, h: D, depthN: H, at: (u, v, d) => has(u, v, H - 1 - d) };
    // 오른쪽(+x)에서: 그림 오른쪽 = 뒤(+y) → 정면도와 닿는 왼쪽 가장자리가 «앞»
    case 'right': return { w: D, h: H, depthN: W, at: (u, v, d) => has(W - 1 - d, u, v) };
    // 아래(−z)에서 올려다본 그림을 제1각법 자리(정면도 위)에 놓은 것: 오른쪽 = +x, 그림 위쪽 = 앞 → 정면도와 닿는 쪽이 «뒤»
    case 'bottom': return { w: W, h: D, depthN: H, at: (u, v, d) => has(u, D - 1 - v, d) };
    // 왼쪽(−x)에서 본 그림을 제1각법 자리(정면도 오른쪽)에 놓은 것: 그림 오른쪽 = 앞 → 정면도와 닿는 왼쪽이 «뒤»
    case 'left': return { w: D, h: H, depthN: W, at: (u, v, d) => has(d, D - 1 - u, v) };
  }
}

/**
 * 투상: 그림의 칸 경계 한 마디(길이 1)마다
 *  - 그 마디 위 깊이 t 에 모형의 «모서리»가 있나(마디 양옆 두 기둥 × 깊이 t 앞뒤 두 층, 2×2 칸이 평평하지 않으면 모서리)
 *  - 그 모서리가 앞의 살에 가려지나(양옆 두 기둥 모두 t 보다 앞에 살이 있으면 가려짐)
 * 를 따져, 보이는 모서리가 하나라도 있으면 외형선, 가려진 것만 있으면 숨은선(겹치면 외형선이 이긴다 — DR01).
 */
export function project(m: Model, dir: Dir): View {
  const f = frame(m, dir);
  const occ = (u: number, v: number, d: number) =>
    u >= 0 && v >= 0 && u < f.w && v < f.h && d >= 0 && d < f.depthN && f.at(u, v, d);
  const first = (u: number, v: number) => {
    for (let d = 0; d < f.depthN; d++) if (occ(u, v, d)) return d;
    return Infinity;
  };
  const unit: Seg[] = [];
  // 마디 하나: 기둥 c1(u1,v1) 과 c2(u2,v2) 사이
  const judge = (u1: number, v1: number, u2: number, v2: number): LineKind | null => {
    let any = false;
    const f1 = first(u1, v1), f2 = first(u2, v2);
    for (let t = 0; t <= f.depthN; t++) {
      const a = occ(u1, v1, t - 1), b = occ(u2, v2, t - 1), c = occ(u1, v1, t), d = occ(u2, v2, t);
      const flat = (a === b && c === d) || (a === c && b === d);
      if (flat) continue;
      any = true;
      const hidden = f1 < t && f2 < t;
      if (!hidden) return 'visible';
    }
    return any ? 'hidden' : null;
  };
  // 그림 좌표는 위가 0 이라 v 를 뒤집는다: 그림 y = h − v
  for (let v = 0; v < f.h; v++) {
    for (let u = 0; u <= f.w; u++) { // 세로 마디: 기둥 (u−1,v) | (u,v)
      const k = judge(u - 1, v, u, v);
      if (k) unit.push({ x1: u, y1: f.h - v - 1, x2: u, y2: f.h - v, kind: k });
    }
  }
  for (let v = 0; v <= f.h; v++) {
    for (let u = 0; u < f.w; u++) { // 가로 마디: 기둥 (u,v−1) / (u,v)
      const k = judge(u, v - 1, u, v);
      if (k) unit.push({ x1: u, y1: f.h - v, x2: u + 1, y2: f.h - v, kind: k });
    }
  }
  return { w: f.w, h: f.h, segs: merge(unit) };
}

/** 한 줄로 이어지는 같은 종류 마디를 하나로(파선 무늬가 끊기지 않게, 비교도 쉽게) */
function merge(unit: Seg[]): Seg[] {
  const key = (s: Seg) => `${s.kind}|${s.x1 === s.x2 ? 'v' + s.x1 : 'h' + s.y1}`;
  const groups = new Map<string, Seg[]>();
  for (const s of unit) { const k = key(s); (groups.get(k) ?? groups.set(k, []).get(k)!).push(s); }
  const out: Seg[] = [];
  for (const g of groups.values()) {
    const vert = g[0].x1 === g[0].x2;
    g.sort((a, b) => (vert ? a.y1 - b.y1 : a.x1 - b.x1));
    let cur = { ...g[0] };
    for (const s of g.slice(1)) {
      if (vert ? s.y1 === cur.y2 : s.x1 === cur.x2) { if (vert) cur.y2 = s.y2; else cur.x2 = s.x2; }
      else { out.push(cur); cur = { ...s }; }
    }
    out.push(cur);
  }
  return out.sort((a, b) => a.kind.localeCompare(b.kind) || a.x1 - b.x1 || a.y1 - b.y1 || a.x2 - b.x2 || a.y2 - b.y2);
}

/** 그림이 같은지 비교하는 열쇠 */
export const viewKey = (v: View) =>
  `${v.w}x${v.h}:` + v.segs.map((s) => `${s.kind[0]}${s.x1},${s.y1},${s.x2},${s.y2}`).join(';');

/** 좌우 뒤집은 그림 */
export function mirrorView(v: View): View {
  return { w: v.w, h: v.h, segs: merge(v.segs.map((s) => ({ ...s, x1: v.w - s.x2, x2: v.w - s.x1 }))) };
}
/** 숨은선을 지운 그림(«숨은선을 빼먹은» 오답) */
export function dropHidden(v: View): View {
  return { w: v.w, h: v.h, segs: v.segs.filter((s) => s.kind === 'visible') };
}
/** 숨은선을 실선으로 그린 그림(«선 종류를 틀린» 오답) */
export function hiddenAsVisible(v: View): View {
  const vis = v.segs.map((s) => ({ ...s, kind: 'visible' as const }));
  return { w: v.w, h: v.h, segs: merge(splitUnits(vis)) };
}
function splitUnits(segs: Seg[]): Seg[] {
  const out: Seg[] = []; const seen = new Set<string>();
  for (const s of segs) {
    const vert = s.x1 === s.x2;
    const n = vert ? s.y2 - s.y1 : s.x2 - s.x1;
    for (let i = 0; i < n; i++) {
      const u = vert ? { ...s, y1: s.y1 + i, y2: s.y1 + i + 1 } : { ...s, x1: s.x1 + i, x2: s.x1 + i + 1 };
      const k = `${u.x1},${u.y1},${u.x2},${u.y2}`;
      if (!seen.has(k)) { seen.add(k); out.push(u); }
    }
  }
  return out;
}

/** 모형을 세로축(z)으로 90° × k 돌린 것 — 등각도 돌려 보기용(투상 계산에는 쓰지 않는다) */
export function rotateZ(m: Model, k: number): Model {
  const q = ((k % 4) + 4) % 4;
  let { W, D } = m;
  let vox = m.vox.map((v) => [...v] as [number, number, number]);
  for (let i = 0; i < q; i++) {
    // 위에서 보아 시계 반대 방향 90°: (x, y) → (D−1−y, x)
    vox = vox.map(([x, y, z]) => [D - 1 - y, x, z]);
    [W, D] = [D, W];
  }
  return { ...m, vox, W, D };
}

// ── 퍼즐 ───────────────────────────────────────────────

export type Ask = 'top' | 'right';
export interface Option { view: View; tag: 'correct' | 'firstAngle' | 'mirror' | 'lines' | 'other' }
export interface Puzzle { model: Model; ask: Ask; options: Option[]; answer: number }

/** 손으로 만든 모형 열 개 — 모두 비대칭이 하나 이상 있어 제1각법 함정이 정답과 다르게 나온다 */
export const MODELS: Model[] = [
  model('step', '계단 블록', [
    ['###', '###'],
    ['##.', '##.'],
    ['#..', '#..'],
  ]),
  model('lbrk', 'L 브래킷', [
    ['###', '###', '###'],
    ['#..', '#..', '#..'],
    ['#..', '#..', '#..'],
  ]),
  model('notch', '앞 홈 블록', [
    ['###', '###'],
    ['###', '#.#'],
  ]),
  model('rearstep', '뒤가 높은 블록', [
    ['###', '###', '###'],
    ['###', '...', '...'],
  ]),
  model('corner', '모서리 기둥', [
    ['###', '###', '###'],
    ['..#', '...', '...'],
    ['..#', '...', '...'],
  ]),
  model('tslot', '옆 막힌 구멍 블록', [
    ['###', '###', '###'],
    ['###', '#..', '###'],
    ['###', '###', '###'],
  ]),
  model('pocket', '뒤 구석 홈', [
    ['####', '####'],
    ['.###', '####'],
  ]),
  model('wedge', '세 단 계단(깊이)', [
    ['##', '##', '##'],
    ['##', '##', '..'],
    ['##', '..', '..'],
  ]),
  model('bridge', '아래 터널 블록', [
    ['#.#', '#.#'],
    ['###', '###'],
  ]),
  model('tower', '앞 왼쪽 탑', [
    ['###', '###', '###'],
    ['...', '...', '#..'],
    ['...', '...', '#..'],
  ]),
];

const PUZZLE_ASK: Ask[] = ['top', 'right', 'right', 'top', 'top', 'right', 'top', 'right', 'top', 'right'];

/** 작은 결정적 난수(퍼즐마다 같은 보기 순서) */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

/** 정답 그림을 다르게 만든 «한 칸 다른 모형»들 */
function variants(m: Model): Model[] {
  const out: Model[] = [];
  const has = new Set(m.vox.map((v) => v.join(',')));
  for (let i = 0; i < m.vox.length; i++) {
    if (m.vox.length < 3) break;
    out.push({ ...m, vox: m.vox.filter((_, j) => j !== i) });
  }
  for (let z = 0; z < m.H; z++) for (let y = 0; y < m.D; y++) for (let x = 0; x < m.W; x++) {
    if (!has.has(`${x},${y},${z}`)) out.push({ ...m, vox: [...m.vox, [x, y, z]] });
  }
  return out;
}

export function makePuzzle(i: number): Puzzle {
  const m = MODELS[i % MODELS.length];
  const ask = PUZZLE_ASK[i % PUZZLE_ASK.length];
  const correct = project(m, ask);
  const trap = project(m, ask === 'top' ? 'bottom' : 'left');
  const opts: Option[] = [{ view: correct, tag: 'correct' }];
  const keys = new Set([viewKey(correct)]);
  const add = (v: View, tag: Option['tag']) => {
    const k = viewKey(v);
    if (keys.has(k) || opts.length >= 4) return;
    keys.add(k); opts.push({ view: v, tag });
  };
  add(trap, 'firstAngle');
  if (correct.segs.some((s) => s.kind === 'hidden')) add(hiddenAsVisible(correct), 'lines');
  add(mirrorView(correct), 'mirror');
  const r0 = rng(i * 97 + 13);
  const vs = variants(m);
  for (let n = 0; n < vs.length * 2 && opts.length < 4; n++) add(project(vs[Math.floor(r0() * vs.length)], ask), 'other');
  for (const v of vs) add(project(v, ask), 'other');
  // 섞기
  const r = rng(i * 31 + 7);
  for (let k = opts.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [opts[k], opts[j]] = [opts[j], opts[k]]; }
  return { model: m, ask, options: opts, answer: opts.findIndex((o) => o.tag === 'correct') };
}

export const PUZZLE_COUNT = MODELS.length;

/** 보기별 풀이 한 줄 */
export function optionWhy(tag: Option['tag'], ask: Ask): string {
  const name = ask === 'top' ? '평면도' : '우측면도';
  switch (tag) {
    case 'correct': return `맞아요. 제3각법은 «본 쪽에 그린다» — ${ask === 'top' ? '위에서 본 그림이 정면도 위에, 정면도와 닿는 아래 가장자리가 물체의 앞' : '오른쪽에서 본 그림이 정면도 오른쪽에, 정면도와 닿는 왼쪽 가장자리가 물체의 앞'}이에요.`;
    case 'firstAngle': return `제1각법 함정이에요. 이 그림은 제1각법 도면에서 그 자리에 오는 ${ask === 'top' ? '저면도(아래에서 본 그림)' : '좌측면도(왼쪽에서 본 그림)'}예요. 투상 기호를 안 보고 읽으면 거울상 부품이 나와요.`;
    case 'mirror': return `${name}를 좌우로 뒤집은 그림이에요. 정면도와 닿는 쪽이 물체의 ${ask === 'top' ? '앞(아래 가장자리)' : '앞(왼쪽 가장자리)'}인지 다시 맞춰 봐요.`;
    case 'lines': return '모양은 맞지만 안 보이는 모서리까지 굵은 실선으로 그렸어요. 가려진 모서리는 파선(숨은선)이에요.';
    case 'other': return '한 칸이 다른 물체의 그림이에요. 정면도와 폭·높이 줄을 맞춰 칸 수를 세어 봐요.';
  }
}

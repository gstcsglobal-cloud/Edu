// 단면 자르기 — 절단면(앞뒤 위치 y = c)으로 부품을 잘랐을 때 잘린 면(해칭)이 어디에 생기나(DR02).
// 부품 = 상자·세운 원기둥의 합 − 세운 원기둥 구멍. 단면은 «높이 띠 × 가로 구간» 직사각형 묶음으로 낸다.
// 좌표(mm): x = 가로, y = 깊이(앞 0), z = 높이(아래 0). 정면 단면도 = 앞에서 본 잘린 면.

export interface Box { kind: 'box'; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
export interface Cyl { kind: 'cyl'; cx: number; cy: number; r: number; z0: number; z1: number }
export type Solid = Box | Cyl;
/** 볼트·축처럼 «길이 방향으로 잘라도 해칭하지 않는» 부품(KS 기계 제도 — DR02 심화) */
export interface Part {
  id: string; name: string; W: number; D: number; H: number;
  solids: Solid[]; holes: Cyl[]; noCut?: (Cyl & { label: string })[];
  /** 레슨에 맞춘 기본 절단 위치 */
  c0: number;
}

export interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface Section { cut: Rect[]; noCut: (Rect & { label: string })[] }

type Iv = [number, number];

/** 원기둥을 y = c 평면으로 자르면 가로 구간 하나(안 닿으면 없음) */
function chord(c: Cyl, y: number): Iv | null {
  const d = y - c.cy;
  if (Math.abs(d) >= c.r) return null;
  const h = Math.sqrt(c.r * c.r - d * d);
  return [c.cx - h, c.cx + h];
}
function solidIv(s: Solid, y: number): Iv | null {
  if (s.kind === 'cyl') return chord(s, y);
  return y > s.y0 && y < s.y1 ? [s.x0, s.x1] : null;
}
function union(iv: Iv[]): Iv[] {
  const s = [...iv].sort((a, b) => a[0] - b[0]);
  const out: Iv[] = [];
  for (const [a, b] of s) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 1e-9) last[1] = Math.max(last[1], b); else out.push([a, b]);
  }
  return out;
}
function subtract(base: Iv[], cut: Iv[]): Iv[] {
  let cur = base;
  for (const [a, b] of union(cut)) {
    const next: Iv[] = [];
    for (const [p, q] of cur) {
      if (b <= p || a >= q) { next.push([p, q]); continue; }
      if (a > p) next.push([p, a]);
      if (b < q) next.push([b, q]);
    }
    cur = next;
  }
  return cur.filter(([p, q]) => q - p > 1e-9);
}

/** y = c 에서 자른 단면 — 높이 경계마다 띠를 나눠, 띠마다 «살 − 구멍» 구간 */
export function sectionAt(p: Part, c: number): Section {
  const zs = new Set<number>([0, p.H]);
  for (const s of [...p.solids, ...p.holes, ...(p.noCut ?? [])]) { zs.add(s.z0); zs.add(s.z1); }
  const zl = [...zs].sort((a, b) => a - b);
  const cut: Rect[] = [];
  const noCut: Section['noCut'] = [];
  for (let i = 0; i + 1 < zl.length; i++) {
    const z0 = zl[i], z1 = zl[i + 1], zm = (z0 + z1) / 2;
    const inBand = <T extends { z0: number; z1: number }>(s: T) => s.z0 < zm && s.z1 > zm;
    const mat = union(p.solids.filter(inBand).map((s) => solidIv(s, c)).filter((v): v is Iv => !!v));
    const holes = p.holes.filter(inBand).map((h) => chord(h, c)).filter((v): v is Iv => !!v);
    for (const [x0, x1] of subtract(mat, holes)) cut.push({ x0, x1, z0, z1 });
    for (const b of (p.noCut ?? []).filter(inBand)) {
      const iv = chord(b, c);
      if (iv) noCut.push({ x0: iv[0], x1: iv[1], z0, z1, label: b.label });
    }
  }
  return { cut: mergeRects(cut), noCut: mergeRects(noCut) };
}

/** 위아래로 같은 가로 구간인 띠를 하나로 */
function mergeRects<T extends Rect>(rs: T[]): T[] {
  const out: T[] = [];
  for (const r of [...rs].sort((a, b) => a.x0 - b.x0 || a.z0 - b.z0)) {
    const m = out.find((o) => Math.abs(o.x0 - r.x0) < 1e-9 && Math.abs(o.x1 - r.x1) < 1e-9 && Math.abs(o.z1 - r.z0) < 1e-9);
    if (m) m.z1 = r.z1; else out.push({ ...r });
  }
  return out;
}

/** 직사각형 묶음의 바깥 테두리 — 맞닿은 변(같은 살 안의 띠 경계)은 빼고 남은 선분만(외형선) */
export interface Edge { x1: number; z1: number; x2: number; z2: number }
export function outline(rs: Rect[]): Edge[] {
  const out: Edge[] = [];
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  for (const r of rs) {
    // 윗변·아랫변: 같은 높이에서 맞닿는 다른 직사각형의 아랫변·윗변 구간을 뺀다
    for (const [z, other] of [[r.z1, (o: Rect) => o.z0], [r.z0, (o: Rect) => o.z1]] as const) {
      const cover = rs.filter((o) => o !== r && near(other(o), z)).map((o): Iv => [o.x0, o.x1]);
      for (const [a, b] of subtract([[r.x0, r.x1]], cover)) out.push({ x1: a, z1: z, x2: b, z2: z });
    }
    for (const [x, other] of [[r.x0, (o: Rect) => o.x1], [r.x1, (o: Rect) => o.x0]] as const) {
      const cover = rs.filter((o) => o !== r && near(other(o), x)).map((o): Iv => [o.z0, o.z1]);
      for (const [a, b] of subtract([[r.z0, r.z1]], cover)) out.push({ x1: x, z1: a, x2: x, z2: b });
    }
  }
  return out;
}

/** 높이 z 에서 잘린 살의 두께들(가로 방향, mm) — 벽 두께 읽기 */
export function wallsAt(s: Section, z: number): number[] {
  return s.cut.filter((r) => r.z0 < z && r.z1 > z).sort((a, b) => a.x0 - b.x0).map((r) => r.x1 - r.x0);
}

/** 기울어진 면이 투상면에서 줄어 보이는 길이: L × cos θ (DR02 보조 투상) */
export const foreshorten = (L: number, deg: number) => L * Math.cos((deg * Math.PI) / 180);

export const PARTS: Part[] = [
  {
    id: 'pipe', name: '관 토막 φ60 / φ50', W: 60, D: 60, H: 40, c0: 30,
    solids: [{ kind: 'cyl', cx: 30, cy: 30, r: 30, z0: 0, z1: 40 }],
    holes: [{ kind: 'cyl', cx: 30, cy: 30, r: 25, z0: 0, z1: 40 }],
  },
  {
    id: 'boss', name: '보스 달린 받침판(볼트 1개 체결)', W: 100, D: 50, H: 40, c0: 25,
    solids: [
      { kind: 'box', x0: 0, x1: 100, y0: 0, y1: 50, z0: 0, z1: 12 },
      { kind: 'cyl', cx: 50, cy: 25, r: 20, z0: 12, z1: 40 },
    ],
    holes: [
      { kind: 'cyl', cx: 50, cy: 25, r: 8, z0: 0, z1: 40 },   // 가운데 관통 φ16
      { kind: 'cyl', cx: 50, cy: 25, r: 13, z0: 30, z1: 40 }, // 자리파기 φ26 깊이 10
      { kind: 'cyl', cx: 15, cy: 25, r: 5, z0: 0, z1: 12 },   // 볼트 구멍 φ10
      { kind: 'cyl', cx: 85, cy: 25, r: 5, z0: 0, z1: 12 },
    ],
    noCut: [
      { kind: 'cyl', cx: 85, cy: 25, r: 4, z0: -5, z1: 12, label: '볼트' },  // 몸통 φ8 (구멍 φ10 과 틈 1 mm)
      { kind: 'cyl', cx: 85, cy: 25, r: 7, z0: 12, z1: 18, label: '볼트' }, // 머리
    ],
  },
];

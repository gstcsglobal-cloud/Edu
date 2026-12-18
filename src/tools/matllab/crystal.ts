// 결정 구조 3D(MT01) — BCC·FCC·HCP 한 칸의 원자 자리, 몫 세기, 이웃 수, 채움 비율, 입방정 밀도.
// 숫자는 모두 «같은 크기 단단한 공» 모형에서 기하로 계산한다(외워 둔 값을 적지 않는다).
// 이웃 수는 격자를 넓게 깔아 가장 가까운 거리의 점을 실제로 센다.
import { f, g, type Fail } from './fmt';

export type CrystalId = 'bcc' | 'fcc' | 'hcp';
export type Vec = readonly [number, number, number];
/** 한 칸에 걸친 원자 하나 — 자리(칸 길이 a = 1 기준)와 그 칸이 갖는 몫 */
export interface Site { p: Vec; share: number; role: 'corner' | 'face' | 'body' | 'inside' }

/** HCP 이상적 c/a = √(8/3) ≈ 1.633 — 공이 빈틈없이 맞닿을 때. 실제 금속은 조금씩 달라요. */
export const HCP_CA = Math.sqrt(8 / 3);
export const NA = 6.02214076e23; // SI 2019 정의값

export interface CrystalInfo {
  id: CrystalId; abbr: string; name: string; shape: string;
  /** MT01 카드 «원자가 줄 서는 법»·«동소 변태»가 든 예(상온·1기압, 철은 온도 범위를 붙여서) */
  metals: string[];
  /** 가장 가까이 맞닿는 방향 — 원자 반지름 r 과 칸 길이 a 의 관계 */
  touch: string;
  aOfR: string;
}

export const CRYSTALS: Record<CrystalId, CrystalInfo> = {
  bcc: {
    id: 'bcc', abbr: 'BCC', name: '체심입방', shape: '정육면체 꼭짓점 8곳 + 한가운데 1개',
    metals: ['철 α(페라이트, 상온 ~ 912 °C)', '철 δ(1,394 ~ 1,538 °C)', '크롬', '몰리브덴', '텅스텐'],
    touch: '몸통 대각선(꼭짓점–가운데–꼭짓점)을 따라 맞닿아요',
    aOfR: 'a = 4r ÷ √3',
  },
  fcc: {
    id: 'fcc', abbr: 'FCC', name: '면심입방', shape: '정육면체 꼭짓점 8곳 + 여섯 면의 가운데',
    metals: ['철 γ(오스테나이트, 912 ~ 1,394 °C)', '오스테나이트계 스테인리스 304·316(상온, Ni 약 8 % 덕분)', '니켈', '구리', '알루미늄'],
    touch: '면 대각선(꼭짓점–면 가운데–꼭짓점)을 따라 맞닿아요',
    aOfR: 'a = 2√2 × r',
  },
  hcp: {
    id: 'hcp', abbr: 'HCP', name: '조밀육방', shape: '육각형 판을 엇갈려 쌓은 육각기둥',
    metals: ['티타늄(상온)', '마그네슘', '아연'],
    touch: '같은 판 안의 이웃, 그리고 위·아래 판의 오목한 자리 원자와 맞닿아요',
    aOfR: 'a = 2r, c = √(8/3) × a ≈ 1.633a (이상적)',
  },
};

const corners: Vec[] = [];
for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) corners.push([x, y, z]);
const faces: Vec[] = [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]];

/** 그림용 자리 — 입방정은 칸 가운데가 (0.5, 0.5, 0.5), 육각기둥은 바닥 가운데가 원점(a = 1, 높이 c/a) */
export function sites(id: CrystalId): Site[] {
  if (id === 'bcc') return [...corners.map((p) => ({ p, share: 1 / 8, role: 'corner' as const })), { p: [0.5, 0.5, 0.5], share: 1, role: 'body' }];
  if (id === 'fcc') return [...corners.map((p) => ({ p, share: 1 / 8, role: 'corner' as const })), ...faces.map((p) => ({ p, share: 1 / 2, role: 'face' as const }))];
  const out: Site[] = [];
  for (const z of [0, HCP_CA]) {
    for (let k = 0; k < 6; k++) out.push({ p: [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3), z], share: 1 / 6, role: 'corner' });
    out.push({ p: [0, 0, z], share: 1 / 2, role: 'face' });
  }
  // 가운데 판: 바닥 삼각형 여섯 개 중 하나 건너 하나의 무게중심 위(반지름 a/√3)
  for (const k of [0, 2, 4]) {
    const t = Math.PI / 6 + (k * Math.PI) / 3;
    out.push({ p: [Math.cos(t) / Math.sqrt(3), Math.sin(t) / Math.sqrt(3), HCP_CA / 2], share: 1, role: 'inside' });
  }
  return out;
}

/** 칸 테두리 선(두 점 쌍) */
export function edges(id: CrystalId): [Vec, Vec][] {
  if (id !== 'hcp') {
    const e: [Vec, Vec][] = [];
    corners.forEach((a, i) => corners.forEach((b, j) => {
      const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
      if (d === 1 && i < j) e.push([a, b]);
    }));
    return e;
  }
  const hex = (z: number) => Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3), z] as Vec);
  const lo = hex(0), hi = hex(HCP_CA);
  return lo.flatMap((p, k) => [[p, lo[(k + 1) % 6]], [hi[k], hi[(k + 1) % 6]], [p, hi[k]]] as [Vec, Vec][]);
}

/** 칸 속 원자 수 = 몫의 합 */
export function countAtoms(id: CrystalId): { n: number; parts: { role: Site['role']; k: number; share: number }[] } {
  const parts: { role: Site['role']; k: number; share: number }[] = [];
  for (const s of sites(id)) {
    const p = parts.find((x) => x.role === s.role);
    if (p) p.k++; else parts.push({ role: s.role, k: 1, share: s.share });
  }
  return { n: parts.reduce((t, p) => t + p.k * p.share, 0), parts };
}

/** 원자 반지름 r = 1 일 때 칸 길이·칸 부피(HCP 는 육각기둥) */
export function cellGeom(id: CrystalId): { a: number; V: number } {
  if (id === 'bcc') { const a = 4 / Math.sqrt(3); return { a, V: a ** 3 }; }
  if (id === 'fcc') { const a = 2 * Math.SQRT2; return { a, V: a ** 3 }; }
  const a = 2, c = HCP_CA * a;
  return { a, V: ((3 * Math.sqrt(3)) / 2) * a * a * c };
}

/** 채움 비율 = 칸 속 원자 수 × (4/3)πr³ ÷ 칸 부피 */
export function packing(id: CrystalId): number {
  return (countAtoms(id).n * (4 / 3) * Math.PI) / cellGeom(id).V;
}

/** 격자를 넓게 깔고 한 원자에서 가장 가까운 거리에 있는 이웃을 센다(칸 길이 a = 1) */
export function coordination(id: CrystalId): { n: number; d: number } {
  const basis: Vec[] = id === 'bcc' ? [[0, 0, 0], [0.5, 0.5, 0.5]]
    : id === 'fcc' ? [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]
    : [[0, 0, 0], [1 / 3, 1 / 3, 0.5]]; // a₁·a₂ 사이 60° 기준 — 삼각형 무게중심 (a₁+a₂)/3
  const A: [Vec, Vec, Vec] = id === 'hcp' ? [[1, 0, 0], [0.5, Math.sqrt(3) / 2, 0], [0, 0, HCP_CA]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const pts: Vec[] = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
    for (const b of basis) {
      const u = i + b[0], v = j + b[1], w = k + b[2];
      pts.push([u * A[0][0] + v * A[1][0] + w * A[2][0], u * A[0][1] + v * A[1][1] + w * A[2][1], u * A[0][2] + v * A[1][2] + w * A[2][2]]);
    }
  }
  const ds = pts.map((p) => Math.hypot(p[0], p[1], p[2])).filter((d) => d > 1e-9);
  const d = Math.min(...ds);
  return { n: ds.filter((x) => Math.abs(x - d) < 1e-6).length, d };
}

/** 돌린 뒤 화면 좌표 — 왼손잡이 없이: 먼저 z 축으로 yaw, 다음 x 축으로 pitch. 깊이 z 가 클수록 앞. */
export function rotate(p: Vec, yawDeg: number, pitchDeg: number): Vec {
  const y = (yawDeg * Math.PI) / 180, t = (pitchDeg * Math.PI) / 180;
  const x1 = p[0] * Math.cos(y) - p[1] * Math.sin(y);
  const y1 = p[0] * Math.sin(y) + p[1] * Math.cos(y);
  const z1 = p[2];
  // 화면: 가로 = x1, 세로(위) = z 를 pitch 만큼 앞으로 기울인 값, 깊이 = y1 쪽
  const up = z1 * Math.cos(t) - y1 * Math.sin(t);
  const depth = z1 * Math.sin(t) + y1 * Math.cos(t);
  return [x1, up, -depth];
}

/** 입방정 밀도 ρ = n·M ÷ (N_A·a³) — MT01 풀이 ① */
export function cubicDensity(id: CrystalId, aNm: number, M: number): { ok: true; rho: number; mass: number; V: number; n: number; steps: string[] } | Fail {
  if (id === 'hcp') return { ok: false, errors: ['육각기둥은 a 와 c 가 따로 필요해서 이 칸은 입방정(BCC·FCC)만 계산해요.'] };
  if (!(aNm > 0) || !(M > 0) || !Number.isFinite(aNm) || !Number.isFinite(M)) return { ok: false, errors: ['칸 길이 a 와 원자량은 0 보다 커야 해요.'] };
  const n = countAtoms(id).n;
  const aCm = aNm * 1e-7, V = aCm ** 3, mass = (n * M) / NA, rho = mass / V;
  const cnt = id === 'bcc' ? '8 × 1/8 + 1 = 2개' : '8 × 1/8 + 6 × 1/2 = 4개';
  return {
    ok: true, rho, mass, V, n, steps: [
      `${CRYSTALS[id].abbr} 한 칸 속 원자 수: ${cnt}`,
      `한 칸의 질량 = ${n} × ${f(M, 3)} g/mol ÷ 6.02214076 × 10²³ /mol = ${g(mass, 4)} g`,
      `단위 맞추기: 1 nm = 10⁻⁷ cm → a = ${f(aNm, 4)} × 10⁻⁷ cm`,
      `칸 부피 = a³ = ${g(V, 4)} cm³`,
      `밀도 = 질량 ÷ 부피 = ${g(mass, 4)} ÷ ${g(V, 4)} ≈ ${f(rho, 2)} g/cm³`,
    ],
  };
}

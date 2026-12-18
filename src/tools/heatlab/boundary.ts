// 계 경계 그리기(TH01) — 스크러버 모식도의 블록 중 무엇을 «계» 안에 넣었는지로
// 경계를 넘는 흐름(물질·열·일)과 들어옴/나감, 계의 종류(개방·밀폐·고립)를 정한다.
// 숫자는 없다: «무엇이 넘나드나» 목록만 낸다(에너지 장부는 TH04).

export type BlockId = 'burner' | 'tower' | 'fan' | 'pump' | 'tank' | 'cyl';
export type Kind = 'mass' | 'heat' | 'work';
/** 'env' = 주위(경계 밖 나머지 전부) */
export type End = BlockId | 'env';

export interface Block { id: BlockId; name: string; short: string; x: number; y: number; w: number; h: number }
export interface Stream { id: string; kind: Kind; from: End; to: End; name: string; pts: [number, number][] }

/** 그림 좌표(viewBox 360 × 420) — 블록은 사각형 */
export const BLOCKS: readonly Block[] = [
  { id: 'burner', name: '버너 반응실', short: '버너\n반응실', x: 30, y: 120, w: 90, h: 90 },
  { id: 'tower', name: '습식 세정탑', short: '습식\n세정탑', x: 170, y: 90, w: 70, h: 160 },
  { id: 'fan', name: '배기 팬', short: '배기 팬', x: 262, y: 20, w: 62, h: 44 },
  { id: 'pump', name: '순환 펌프', short: '순환\n펌프', x: 286, y: 170, w: 54, h: 50 },
  { id: 'tank', name: '세정수 탱크', short: '세정수 탱크', x: 170, y: 290, w: 140, h: 56 },
  { id: 'cyl', name: 'N2 실린더(밸브 잠금)', short: 'N2 실린더\n밸브 잠금', x: 30, y: 290, w: 70, h: 80 },
];

export const STREAMS: readonly Stream[] = [
  // 물질 — 버너로 들어오는 것(TH01 «버너 반응실을 개방계로 보기» 카드 목록)
  { id: 'proc', kind: 'mass', from: 'env', to: 'burner', name: '처리할 공정 배기(PFC 등)', pts: [[42, 30], [42, 120]] },
  { id: 'fuel', kind: 'mass', from: 'env', to: 'burner', name: '연료(LNG·메탄)', pts: [[64, 30], [64, 120]] },
  { id: 'air', kind: 'mass', from: 'env', to: 'burner', name: 'CDA·O2(연소용)', pts: [[86, 30], [86, 120]] },
  { id: 'n2', kind: 'mass', from: 'env', to: 'burner', name: 'N2 퍼지(공장 배관)', pts: [[108, 30], [108, 120]] },
  // 물질 — 기계 사이
  { id: 'hot', kind: 'mass', from: 'burner', to: 'tower', name: '뜨거운 배기(CO2·H2O·N2·남은 O2·분해 생성물)', pts: [[120, 165], [170, 165]] },
  { id: 'wet', kind: 'mass', from: 'tower', to: 'fan', name: '씻긴 배기', pts: [[205, 90], [205, 42], [262, 42]] },
  { id: 'stack', kind: 'mass', from: 'fan', to: 'env', name: '배기(배기 덕트로)', pts: [[324, 42], [356, 42]] },
  { id: 'spray', kind: 'mass', from: 'pump', to: 'tower', name: '세정수(스프레이)', pts: [[312, 170], [312, 112], [240, 112]] },
  { id: 'drop', kind: 'mass', from: 'tower', to: 'tank', name: '떨어진 세정수(탱크로)', pts: [[205, 250], [205, 290]] },
  { id: 'suct', kind: 'mass', from: 'tank', to: 'pump', name: '펌프 흡입', pts: [[310, 318], [326, 318], [326, 220]] },
  { id: 'makeup', kind: 'mass', from: 'env', to: 'tank', name: '보충수', pts: [[230, 412], [230, 346]] },
  { id: 'drain', kind: 'mass', from: 'tank', to: 'env', name: '배수(폐수 처리로)', pts: [[280, 346], [280, 412]] },
  // 일(전기·축)
  { id: 'ign', kind: 'work', from: 'env', to: 'burner', name: '전기(점화기·히터)', pts: [[2, 140], [30, 140]] },
  { id: 'pmot', kind: 'work', from: 'env', to: 'pump', name: '전기(펌프 모터 → 축일)', pts: [[358, 195], [340, 195]] },
  { id: 'fmot', kind: 'work', from: 'env', to: 'fan', name: '전기(팬 모터 → 축일)', pts: [[293, 2], [293, 20]] },
  // 열
  { id: 'wall', kind: 'heat', from: 'burner', to: 'env', name: '벽으로 새는 열(복사·대류)', pts: [[30, 190], [2, 190]] },
  { id: 'jacket', kind: 'heat', from: 'burner', to: 'env', name: '냉각 재킷(냉각수)으로 가는 열', pts: [[75, 210], [75, 262]] },
  { id: 'twall', kind: 'heat', from: 'tower', to: 'env', name: '탑 벽으로 새는 열', pts: [[240, 210], [278, 210]] },
  { id: 'sun', kind: 'heat', from: 'env', to: 'cyl', name: '햇볕·주위 공기에서 오는 열', pts: [[2, 330], [30, 330]] },
];

export const KIND_NAME: Record<Kind, string> = { mass: '물질', heat: '열', work: '일' };

/** 단열 이상화로 지우는 흐름 — 실린더에 닿는 열만 */
export const isCylHeat = (s: Stream) => s.kind === 'heat' && (s.from === 'cyl' || s.to === 'cyl');

export type SysType = 'open' | 'closed' | 'isolated' | 'none';
export const SYS_NAME: Record<SysType, string> = { open: '개방계', closed: '밀폐계', isolated: '고립계', none: '경계 없음' };

export interface Crossing { s: Stream; dir: 'in' | 'out' }
export interface Verdict {
  type: SysType; inside: BlockId[]; crossings: Crossing[]; internal: Stream[]; why: string;
}

/**
 * @param inside 계 안에 넣은 블록
 * @param noHeat true 면 실린더를 «단열재로 감싸고 짧은 시간만 본다» — 실린더에 닿는 열 흐름을 0 으로(TH01 «좋은 보온병» 예)
 */
export function analyze(inside: Iterable<BlockId>, noHeat = false): Verdict {
  const set = new Set(inside);
  const ins = (e: End) => e !== 'env' && set.has(e);
  const live = STREAMS.filter((s) => !(noHeat && isCylHeat(s)));
  const crossings: Crossing[] = [];
  const internal: Stream[] = [];
  for (const s of live) {
    const a = ins(s.from), b = ins(s.to);
    if (a && b) internal.push(s);
    else if (a !== b) crossings.push({ s, dir: b ? 'in' : 'out' });
  }
  const order = BLOCKS.map((b) => b.id).filter((id) => set.has(id));
  if (set.size === 0) return { type: 'none', inside: [], crossings, internal, why: '아직 경계를 긋지 않았어요. 블록을 눌러 계 안에 넣어 보세요.' };
  const mass = crossings.some((c) => c.s.kind === 'mass');
  const energy = crossings.some((c) => c.s.kind !== 'mass');
  const type: SysType = mass ? 'open' : energy ? 'closed' : 'isolated';
  const why = type === 'open' ? '물질이 경계를 넘어요 → 개방계(검사 체적).'
    : type === 'closed' ? '물질은 못 넘고 에너지(열·일)만 넘어요 → 밀폐계. «밀폐»는 열까지 막는다는 뜻이 아니에요.'
    : '물질도 에너지도 넘지 않아요 → 고립계. 실제로는 «아주 잘 막고 짧은 시간만 볼 때»의 이상화예요.';
  return { type, inside: order, crossings, internal, why };
}

/** 끌어 그린 사각형 안에 가운데가 든 블록 */
export function inRect(x0: number, y0: number, x1: number, y1: number): BlockId[] {
  const [l, r] = x0 < x1 ? [x0, x1] : [x1, x0];
  const [t, b] = y0 < y1 ? [y0, y1] : [y1, y0];
  return BLOCKS.filter((k) => { const cx = k.x + k.w / 2, cy = k.y + k.h / 2; return cx >= l && cx <= r && cy >= t && cy <= b; }).map((k) => k.id);
}

/** 레슨 예를 바로 넣는 경계 */
export const PRESETS: readonly { id: string; label: string; sub: string; inside: BlockId[]; noHeat?: boolean }[] = [
  { id: 'burner', label: '버너 반응실만', sub: 'TH01 현장 카드 — 개방계', inside: ['burner'] },
  { id: 'all', label: '스크러버 전체', sub: '안에서 오가는 흐름은 사라져요', inside: ['burner', 'tower', 'fan', 'pump', 'tank'] },
  { id: 'loop', label: '세정수 순환(탑·펌프·탱크)', sub: '물 루프만', inside: ['tower', 'pump', 'tank'] },
  { id: 'pump', label: '펌프만', sub: '물 + 축일이 넘어요', inside: ['pump'] },
  { id: 'cyl', label: '밸브 잠근 N2 실린더', sub: 'TH01 q1 — 밀폐계', inside: ['cyl'] },
  { id: 'cylIso', label: '실린더 + 단열·짧은 시간', sub: '보온병처럼 — 고립계(이상화)', inside: ['cyl'], noHeat: true },
];

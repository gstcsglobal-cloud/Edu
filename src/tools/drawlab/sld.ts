// 단선도 탐색기 — 가상 단선 결선도(DR11)에서 차단기를 내리면 어떤 부하가 꺼지고 무엇이 살아 있나.
// 위 = 수전, 아래 = 부하. 한 줄 = 3상. UPS 는 배터리가 있어 윗단이 끊겨도 출력이 살고, 바이패스로도 이어진다.
// 정격·용량은 레슨 DR11 의 가상 단선도 값 그대로(실제 설비 값이 아니다).

export type NodeKind = 'source' | 'breaker' | 'transformer' | 'bus' | 'panel' | 'ups' | 'bypass' | 'load';
export interface SldNode {
  id: string; kind: NodeKind; label: string; desc: string;
  /** 위쪽(전기가 오는 쪽) 노드들 */
  from: string[];
  kva?: number; volt?: number; rating?: string; at?: number;
}

export const NODES: SldNode[] = [
  { id: 'UTIL', kind: 'source', label: '수전 22.9 kV', desc: '전력 회사 선이 들어오는 곳(3상 60 Hz)', from: [] },
  { id: 'VCB-1', kind: 'breaker', label: 'VCB-1', desc: '수전 차단기(고압)', from: ['UTIL'] },
  { id: 'T-1', kind: 'transformer', label: 'T-1', desc: '변압기 1,000 kVA, 22.9 kV / 380-220 V', from: ['VCB-1'], kva: 1000 },
  { id: 'ACB-1', kind: 'breaker', label: 'ACB-1', desc: '저압 주 차단기', from: ['T-1'] },
  { id: 'LV-A', kind: 'bus', label: '모선 LV-A 380 V', desc: '저압 모선 — 피더가 매달리는 본선', from: ['ACB-1'] },
  { id: 'F-1', kind: 'breaker', label: 'F-1', desc: '피더 차단기 → 분전반 DP-1', from: ['LV-A'] },
  { id: 'F-2', kind: 'breaker', label: 'F-2', desc: '피더 차단기 → 분전반 DP-2', from: ['LV-A'] },
  { id: 'F-3', kind: 'breaker', label: 'F-3', desc: '피더 차단기 → 분전반 DP-3', from: ['LV-A'] },
  { id: 'F-4', kind: 'breaker', label: 'F-4', desc: '피더 차단기 → UPS-1 입력·바이패스', from: ['LV-A'] },
  { id: 'DP-1', kind: 'panel', label: 'DP-1', desc: '분전반 1', from: ['F-1'] },
  { id: 'DP-2', kind: 'panel', label: 'DP-2', desc: '분전반 2', from: ['F-2'] },
  { id: 'DP-3', kind: 'panel', label: 'DP-3', desc: '분전반 3 — 스크러버 동력', from: ['F-3'] },
  { id: 'UPS-1', kind: 'ups', label: 'UPS-1', desc: '무정전 전원 장치(정류기 → 배터리 → 인버터). 운전 중이면 윗단이 끊겨도 배터리로 출력', from: ['F-4'] },
  { id: 'BYP-1', kind: 'bypass', label: '바이패스', desc: 'UPS 를 건너뛰는 직결 경로(UPS 를 멈추면 이쪽으로 넘어감)', from: ['F-4'] },
  { id: 'UPS-OUT', kind: 'panel', label: 'UPS 출력반', desc: 'UPS 출력 분전반', from: ['UPS-1', 'BYP-1'] },
  { id: 'CB-1-1', kind: 'breaker', label: 'CB-1-1', desc: '조명·콘센트 차단기', from: ['DP-1'] },
  { id: 'CB-2-1', kind: 'breaker', label: 'CB-2-1', desc: '배기 팬 차단기', from: ['DP-2'] },
  { id: 'CB-3-1', kind: 'breaker', label: 'CB-3-1', desc: '스크러버 #1 주 차단기', rating: '3P 100AF/75AT', at: 75, from: ['DP-3'] },
  { id: 'CB-3-2', kind: 'breaker', label: 'CB-3-2', desc: '스크러버 #2 주 차단기', rating: '3P 100AF/75AT', at: 75, from: ['DP-3'] },
  { id: 'CB-U-1', kind: 'breaker', label: 'CB-U-1', desc: '스크러버 #1 제어·감시 전원 차단기', from: ['UPS-OUT'] },
  { id: 'CB-U-2', kind: 'breaker', label: 'CB-U-2', desc: '스크러버 #2 제어·감시 전원 차단기', from: ['UPS-OUT'] },
  { id: 'L-LT', kind: 'load', label: '조명', desc: '조명·콘센트', from: ['CB-1-1'], kva: 10, volt: 380 },
  { id: 'L-EF', kind: 'load', label: '배기 팬', desc: '배기 팬 EF-1(배기 처리 — 끄면 안 되는 쪽)', from: ['CB-2-1'], kva: 30, volt: 380 },
  { id: 'L-S1P', kind: 'load', label: 'SC1 동력', desc: '스크러버 #1 동력(펌프·히터·버너 등)', from: ['CB-3-1'], kva: 40, volt: 380 },
  { id: 'L-S2P', kind: 'load', label: 'SC2 동력', desc: '스크러버 #2 동력', from: ['CB-3-2'], kva: 40, volt: 380 },
  { id: 'L-S1C', kind: 'load', label: 'SC1 제어', desc: '스크러버 #1 제어반·감시 장치', from: ['CB-U-1'], kva: 2, volt: 380 },
  { id: 'L-S2C', kind: 'load', label: 'SC2 제어', desc: '스크러버 #2 제어반·감시 장치', from: ['CB-U-2'], kva: 2, volt: 380 },
];

export const node = (id: string) => NODES.find((n) => n.id === id)!;
/** 누를 수 있는(열고 닫는) 것 */
export const SWITCHABLE: NodeKind[] = ['breaker', 'ups', 'bypass'];
export const isSwitchable = (n: SldNode) => SWITCHABLE.includes(n.kind);
export const LOADS = NODES.filter((n) => n.kind === 'load');

const KIDS = (() => {
  const kids = new Map<string, string[]>();
  for (const n of NODES) for (const f of n.from) (kids.get(f) ?? kids.set(f, []).get(f)!).push(n.id);
  return kids;
})();

/** 시작점들에서 닫힌 길로 닿는 노드 */
function flood(starts: string[], open: ReadonlySet<string>): Set<string> {
  const live = new Set<string>();
  const stack = starts.filter((id) => !open.has(id));
  while (stack.length) {
    const id = stack.pop()!;
    if (live.has(id)) continue;
    live.add(id);
    for (const k of KIDS.get(id) ?? []) if (!open.has(k) && !live.has(k)) stack.push(k);
  }
  return live;
}

/**
 * 살아 있는 노드: 전원(수전, 그리고 «운전 중» UPS 의 배터리)에서 닫힌 길로 닿는 것.
 * open = 열린(내린·정지한) 장치 id. UPS 를 정지하면 그 노드는 통과도, 배터리 공급도 없다.
 */
export const energized = (open: ReadonlySet<string>) => flood(['UTIL', 'UPS-1'], open);

export interface Impact { off: SldNode[]; on: SldNode[]; viaBattery: SldNode[] }

/** 열린 장치들의 영향: 꺼진 부하 · 살아 있는 부하 · (그중 배터리로만 사는 부하) */
export function impact(open: ReadonlySet<string>): Impact {
  const live = energized(open);
  const grid = flood(['UTIL'], open);
  return {
    off: LOADS.filter((l) => !live.has(l.id)),
    on: LOADS.filter((l) => live.has(l.id)),
    viaBattery: LOADS.filter((l) => live.has(l.id) && !grid.has(l.id)),
  };
}

/** 장치 하나만 내렸을 때 꺼지는 부하(영향 범위) */
export const reach = (id: string) => impact(new Set([id])).off;

/** 3상 전류 I = S ÷ (√3 × V) */
export const threePhaseCurrent = (kva: number, volt: number) => (kva * 1000) / (Math.sqrt(3) * volt);

/** 정비 과제: «스크러버 #1 만» 완전히 죽이고 나머지는 운전 */
export const TASK_TARGET = ['L-S1P', 'L-S1C'];
export function taskResult(open: ReadonlySet<string>) {
  const imp = impact(open);
  const offIds = new Set(imp.off.map((l) => l.id));
  const targetDead = TASK_TARGET.every((id) => offIds.has(id));
  const collateral = imp.off.filter((l) => !TASK_TARGET.includes(l.id));
  const stillLive = TASK_TARGET.filter((id) => !offIds.has(id)).map(node);
  return { ok: targetDead && collateral.length === 0, targetDead, collateral, stillLive };
}

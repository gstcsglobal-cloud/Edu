// 가상 조립도 탐색기(DR07) — 풍선 숫자 = 부품표 품번, 수량은 «그 조립품 하나당», 표제란은 도번 + 개정부터.
// 조립품은 일반적인 수동 볼 밸브를 단순하게 그린 가상 모형이에요(특정 제품 아님). 그림 좌표는 TabAssy 가 갖고, 여기는 표와 판정만.

/** 받침 있으면 «이에요», 없으면 «예요» */
const eyo = (w: string) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? `${w}이에요` : `${w}예요`; };

export type Part = {
  no: number;
  name: string;
  material: string;
  qty: number;
  note: string;
  /** 규격품(부품도 없이 부품표 규격 칸에만 적는 것 — DR07) */
  std?: boolean;
  /** 이 품번 옆에 붙은 개정 표시(△ 안 글자) */
  rev?: string;
};

/** 부품표(BOM). 품번 = 풍선 숫자. 표제란 위 부품표라 화면에는 아래에서 위로(1 이 맨 아래) 쌓는다. */
export const PARTS: readonly Part[] = [
  { no: 1, name: '몸체', material: '스테인리스강', qty: 1, note: '부품도 DWG-0001' },
  { no: 2, name: '엔드 캡', material: '스테인리스강', qty: 1, note: '부품도 DWG-0002' },
  { no: 3, name: '볼', material: '스테인리스강', qty: 1, note: '관통 구멍 φ20' },
  { no: 4, name: '시트', material: 'PTFE', qty: 2, note: '볼 양쪽' },
  { no: 5, name: '스템', material: '스테인리스강', qty: 1, note: '부품도 DWG-0005' },
  { no: 6, name: 'O링', material: 'FKM', qty: 2, note: '규격품 · 분해하면 새것', std: true },
  { no: 7, name: '그랜드 너트', material: '스테인리스강', qty: 1, note: '스템 누름' },
  { no: 8, name: '핸들', material: '탄소강(도장)', qty: 1, note: '길이 150', rev: 'B' },
  { no: 9, name: '육각 너트', material: '스테인리스강', qty: 1, note: '규격품 M8', std: true },
  { no: 10, name: '육각 볼트', material: '스테인리스강', qty: 4, note: '규격품 M6 × 16', std: true, rev: 'C' },
];

export const TITLE = {
  dwgNo: 'DWG-0000',
  rev: 'C',
  title: '수동 볼 밸브 조립품(가상)',
  scale: '1 : 2',
  projection: '제3각법',
  unit: 'mm',
} as const;

/** 개정 이력 표 — 마지막 줄이 지금 판. 내용은 «무엇을 어떻게» 구체적으로(DR07). */
export const REVISIONS: readonly { rev: string; what: string }[] = [
  { rev: 'A', what: '최초 발행' },
  { rev: 'B', what: '핸들(품번 8) 길이 120 → 150' },
  { rev: 'C', what: '볼트(품번 10) 4곳 M6 × 12 → M6 × 16' },
];

export const partByNo = (no: number): Part | undefined => PARTS.find((p) => p.no === no);

/** 화면에 그릴 부품표 줄 순서 — 표제란 바로 위라 아래에서 위로: 위 줄이 큰 번호 */
export const bomRowsTopDown = (): Part[] => [...PARTS].sort((a, b) => b.no - a.no);

/** 풍선(또는 부품표 줄)을 눌렀을 때 짝 — 풍선 숫자 = 품번. 모르는 번호면 null */
export function pairOf(balloon: number): { part: Part; row: number } | null {
  const rows = bomRowsTopDown();
  const row = rows.findIndex((p) => p.no === balloon);
  return row < 0 ? null : { part: rows[row], row };
}

/** 퀴즈 «이 부품 번호는?» — 판정과 한 줄 설명 */
export function checkPartNo(target: number, pick: number): { ok: boolean; msg: string } {
  const t = partByNo(target), p = partByNo(pick);
  if (!t) throw new Error(`no part ${target}`);
  if (pick === target) return { ok: true, msg: `${t.no}번 = ${t.name}(${t.material}, 수량 ${t.qty}). 지시선 끝을 따라 풍선 숫자를 읽고, 부품표 같은 품번 줄에서 확인했어요.` };
  return { ok: false, msg: `${pick}번은 ${eyo(p ? p.name : '없는 번호')}. 칠해진 부품에서 지시선을 따라가 풍선을 찾아요 — 정답 ${t.no}번(${t.name}).` };
}

/** 문제 순서 — 같은 씨앗이면 같은 순서(테스트·되풀이용) */
export function quizOrder(seed: number): number[] {
  const a = PARTS.map((p) => p.no);
  let s = (seed >>> 0) || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** 계층형 부품표 총수량 — 층마다 «바로 위 하나당» 수량을 곱한다(DR07 풀이). 더하면 틀린다. */
export function totalQty(levels: readonly { label: string; qty: number }[]): { total: number; steps: string[] } {
  if (!levels.length) return { total: 0, steps: [] };
  for (const l of levels) if (!Number.isFinite(l.qty) || l.qty < 0 || !Number.isInteger(l.qty)) throw new Error(`bad qty ${l.qty}`);
  let acc = levels[0].qty;
  const steps = [`${levels[0].label}: ${acc}`];
  for (const l of levels.slice(1)) {
    const next = acc * l.qty;
    steps.push(`× ${l.label} ${l.qty} → ${acc} × ${l.qty} = ${next}`);
    acc = next;
  }
  steps.push(`부품표 수량은 «그 조립품 하나당»이라 층마다 곱해요 — 더하면(${levels.map((l) => l.qty).join(' + ')} = ${levels.reduce((s, l) => s + l.qty, 0)}) 크게 모자라요.`);
  return { total: acc, steps };
}

// 신호 경로 퍼즐(DR10) — 신호 하나 = 장치 단자 → 케이블 → 단자대 → PLC 채널.
// 가상 도면: PT-101 은 레슨 그대로(W-101 → X2:5·X2:6 → 아날로그 입력 3번 채널), 퀜치 쪽 전송기 4대는 레슨 풀이 ②처럼
// 중계 상자 JB-3 와 다심 케이블 W-300(12심 차폐)을 지나 단자대 X3 로. 전선 번호는 «전기적으로 같은 점이면 같은 번호»(전위 번호) 방식 —
// 그래서 같은 번호를 정거장마다 찾아가면 길이 된다.

export type StationId = 'JB-3' | 'X2' | 'X3' | 'AI-1';
export type Pol = '+' | '-';

export type Device = { tag: string; desc: string; cable: string; wires: Record<Pol, string> };
export const DEVICES: readonly Device[] = [
  { tag: 'PT-101', desc: '압력 전송기(2선식 4–20 mA)', cable: 'W-101', wires: { '+': '101', '-': '102' } },
  { tag: 'PT-301', desc: '압력 전송기(2선식)', cable: 'W-301', wires: { '+': '311', '-': '312' } },
  { tag: 'LT-301', desc: '수위 전송기(2선식)', cable: 'W-302', wires: { '+': '321', '-': '322' } },
  { tag: 'TT-301', desc: '온도 전송기(2선식)', cable: 'W-303', wires: { '+': '331', '-': '332' } },
  { tag: 'FT-301', desc: '유량 전송기(2선식)', cable: 'W-304', wires: { '+': '341', '-': '342' } },
];

/** 단자대 — 단자 번호(1 부터) → 그 단자에 꽂힌 전선 번호(빈 단자 = null, 예비). 바깥(현장)·안쪽(반 내부) 같은 번호. */
export type Strip = { id: StationId; name: string; where: string; terms: (string | null)[] };
export const STRIPS: readonly Strip[] = [
  { id: 'JB-3', name: '중계 상자 JB-3', where: '퀜치 탱크 옆(현장)', terms: ['321', '322', '311', '312', '341', '342', '331', '332', null, null, null, null] },
  { id: 'X3', name: '단자대 X3', where: '제어반', terms: ['321', '322', '311', '312', '341', '342', '331', '332', null, null, null, null] },
  { id: 'X2', name: '단자대 X2', where: '제어반', terms: ['111', '112', '121', '122', '101', '102', null, null] },
];

/** 아날로그 입력 카드 AI-1 — 채널 0–7, 채널마다 + / − 단자 */
export const AI_CHANNELS: readonly { ch: number; wires: Record<Pol, string> | null }[] = [
  { ch: 0, wires: { '+': '111', '-': '112' } },
  { ch: 1, wires: { '+': '121', '-': '122' } },
  { ch: 2, wires: null },
  { ch: 3, wires: { '+': '101', '-': '102' } },
  { ch: 4, wires: { '+': '311', '-': '312' } },
  { ch: 5, wires: { '+': '321', '-': '322' } },
  { ch: 6, wires: { '+': '341', '-': '342' } },
  { ch: 7, wires: { '+': '331', '-': '332' } },
];

/** I/O 할당표(채널마다 한 줄). PT-101 줄은 레슨 그대로, 나머지 범위는 연습용 가상값. */
export const IO_TABLE: readonly { ch: number; tag: string; signal: string; range: string }[] = [
  { ch: 0, tag: 'TT-101', signal: '4–20 mA', range: '0–100 °C' },
  { ch: 1, tag: 'LT-101', signal: '4–20 mA', range: '0–100 %' },
  { ch: 2, tag: '예비', signal: '—', range: '—' },
  { ch: 3, tag: 'PT-101', signal: '4–20 mA', range: '0–10 kPa' },
  { ch: 4, tag: 'PT-301', signal: '4–20 mA', range: '0–10 kPa' },
  { ch: 5, tag: 'LT-301', signal: '4–20 mA', range: '0–100 %' },
  { ch: 6, tag: 'FT-301', signal: '4–20 mA', range: '0–50 L/min' },
  { ch: 7, tag: 'TT-301', signal: '4–20 mA', range: '0–100 °C' },
];

/** 케이블 목록(케이블마다 한 줄). 2선식 1대 = 2심. */
export type CableRow = { no: string; from: string; to: string; kind: string; cores: number; used: number };
export const CABLES: readonly CableRow[] = [
  { no: 'W-101', from: 'PT-101', to: '제어반 단자대 X2', kind: '2심 차폐', cores: 2, used: 2 },
  { no: 'W-301', from: 'PT-301', to: '중계 상자 JB-3', kind: '2심 차폐', cores: 2, used: 2 },
  { no: 'W-302', from: 'LT-301', to: '중계 상자 JB-3', kind: '2심 차폐', cores: 2, used: 2 },
  { no: 'W-303', from: 'TT-301', to: '중계 상자 JB-3', kind: '2심 차폐', cores: 2, used: 2 },
  { no: 'W-304', from: 'FT-301', to: '중계 상자 JB-3', kind: '2심 차폐', cores: 2, used: 2 },
  { no: 'W-300', from: '중계 상자 JB-3', to: '단자대 X3', kind: '12심 차폐', cores: 12, used: 8 },
];

export const strip = (id: StationId) => STRIPS.find((s) => s.id === id);
export const device = (tag: string) => DEVICES.find((d) => d.tag === tag);

/** 케이블 목록 한 줄을 레슨 표기 그대로 — «W-300 · 12심 차폐 · 중계 상자 JB-3 → 단자대 X3 · 사용 8 · 예비 4» */
export const cableLine = (c: CableRow) => `${c.no} · ${c.kind} · ${c.from} → ${c.to} · 사용 ${c.used} · 예비 ${c.cores - c.used}`;

/** 단자 주소 «X2:5» = X2 단자대의 5번 단자 */
export const addr = (s: StationId, n: number) => (s === 'AI-1' ? `AI-1 ${n}번 채널` : `${s}:${n}`);

export type Hop = { station: StationId; n: number; pol?: Pol; via: string };

/** 정답 길 — 장치 단자에서 시작해 같은 전선 번호를 정거장마다 찾아간다. 케이블 목록으로 다음 정거장을 정한다. */
export function tracePath(tag: string, pol: Pol): { wire: string; hops: Hop[] } {
  const d = device(tag);
  if (!d) throw new Error(`no device ${tag}`);
  const wire = d.wires[pol];
  const hops: Hop[] = [];
  const find = (sid: StationId) => {
    const i = strip(sid)!.terms.indexOf(wire);
    if (i < 0) throw new Error(`${wire} not on ${sid}`);
    return i + 1;
  };
  const first = CABLES.find((c) => c.from === tag)!;
  if (first.to.includes('JB-3')) {
    const j = find('JB-3');
    hops.push({ station: 'JB-3', n: j, via: `${first.no}(장치 → 중계 상자)` });
    hops.push({ station: 'X3', n: find('X3'), via: `W-300 ${j}번 심선(중계 상자 → 제어반)` });
  } else {
    hops.push({ station: 'X2', n: find('X2'), via: `${first.no}(장치 → 제어반)` });
  }
  const ch = AI_CHANNELS.find((c) => c.wires && c.wires[pol] === wire);
  if (!ch) throw new Error(`${wire} not on AI-1`);
  hops.push({ station: 'AI-1', n: ch.ch, pol, via: '반 내부 배선(단자대 안쪽 → 카드)' });
  return { wire, hops };
}

/** 한 걸음 판정 — 고른 정거장·단자가 다음 정거장과 같은가. 틀리면 무엇이 틀렸는지 한 줄. */
export function checkHop(tag: string, pol: Pol, step: number, pick: { station: StationId; n: number }): { ok: boolean; msg: string } {
  const { wire, hops } = tracePath(tag, pol);
  const want = hops[step];
  if (!want) throw new Error(`step ${step} out of range`);
  if (pick.station !== want.station) {
    const prev = step === 0 ? `${tag} 장치 단자` : addr(hops[step - 1].station, hops[step - 1].n);
    return { ok: false, msg: `${prev} 다음 정거장은 ${pick.station} 가 아니에요. 케이블 목록에서 «${want.via.split('(')[0]}» 이 어디로 가는지 봐요.` };
  }
  if (pick.station === 'AI-1') {
    const c = AI_CHANNELS.find((x) => x.ch === pick.n);
    const got = c?.wires ? c.wires[pol] : null;
    if (pick.n === want.n) return { ok: true, msg: `AI-1 ${want.n}번 채널(${pol === '+' ? '+' : '−'}) 단자의 전선 번호가 ${wire} — 길 끝이에요.` };
    return { ok: false, msg: `AI-1 ${pick.n}번 채널 ${pol === '+' ? '+' : '−'} 단자의 전선 번호는 ${got ?? '없음(예비)'} 이에요. 찾는 번호는 ${wire}.` };
  }
  const got = strip(pick.station)!.terms[pick.n - 1] ?? null;
  if (pick.n === want.n) return { ok: true, msg: `${addr(pick.station, pick.n)} 에 전선 번호 ${wire} — 맞아요.` };
  return { ok: false, msg: `${addr(pick.station, pick.n)} 의 전선 번호는 ${got ?? '없음(예비 단자)'} 이에요. 찾는 번호는 ${wire}.` };
}

/** 다심 케이블 심선 세기 — 2선식 = 2심, 3선식 = 3심. 예비 = 전체 − 사용 */
export function coreCount(cores: number, devices: readonly { n: number; wires: number }[]): { used: number; spare: number; steps: string[] } {
  const used = devices.reduce((s, d) => s + d.n * d.wires, 0);
  const steps = devices.map((d) => `${d.wires}선식 ${d.n}대 × ${d.wires}심 = ${d.n * d.wires}심`);
  steps.push(`사용 = ${used}심 · 예비 = ${cores} − ${used} = ${cores - used}심`);
  return { used, spare: cores - used, steps };
}

/** 퍼즐 목록 — 레슨 PT-101 부터 */
export const PUZZLES: readonly { tag: string; pol: Pol }[] = [
  { tag: 'PT-101', pol: '+' },
  { tag: 'PT-301', pol: '+' },
  { tag: 'LT-301', pol: '-' },
  { tag: 'TT-301', pol: '+' },
  { tag: 'FT-301', pol: '-' },
  { tag: 'PT-101', pol: '-' },
];

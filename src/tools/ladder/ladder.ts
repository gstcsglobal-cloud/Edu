// 래더 시뮬레이터 엔진 — 순수 함수(화면 없음). EL21–EL24 · DR08–DR09 의 말과 회로를 그대로 쓴다.
//
// 스캔 한 바퀴(EL23): ① 입력 읽기(실제 단자 → 입력 이미지) ② 줄 실행(위 → 아래, 이미지만 보고) ③ 출력 쓰기(출력 이미지 → 실제 단자).
// 줄을 위에서 아래로 «하나씩» 풀고 그 자리에서 메모리를 바꾸기 때문에, EL24 의 두 현상이 저절로 나온다:
//   - 이중 코일: 같은 출력을 두 줄에서 OUT 하면 스캔 끝에 남는 건 아래 줄 결과.
//   - 위 줄이 아래 줄에서 켜는 칸을 읽으면 «지난 스캔 값» → 한 스캔 늦게 본다.

/** 칸 주소: X 입력 · Y 출력 · M 내부 릴레이 · T 타이머 · C 카운터 (예: 'X0', 'M1', 'T0') */
export type Addr = string;
export type Area = 'X' | 'Y' | 'M' | 'T' | 'C';
export const areaOf = (a: Addr): Area => a[0] as Area;

/** 접점 하나. nc = b 접점 명령(NOT), edge = 상승 엣지(꺼짐→켜짐 그 스캔만 참). */
export interface Contact {
  t: 'c';
  addr: Addr;
  nc?: boolean;
  edge?: boolean;
  /** 모의 실험용 «빠진 접점»(늘 닫힘) — 인터록이 왜 있는지 보이려고만 쓴다 */
  bypass?: boolean;
}
export interface Series { t: 's'; items: Node[] }
export interface Parallel { t: 'p'; branches: Node[] }
export type Node = Contact | Series | Parallel;

/** 줄 끝 출력 명령 */
export type Coil =
  | { op: 'OUT'; addr: Addr }
  | { op: 'SET'; addr: Addr }
  | { op: 'RST'; addr: Addr }
  /** 켜짐 지연(한시 동작) 타이머 — 설정 시간 ms */
  | { op: 'TON'; addr: Addr; presetMs: number }
  /** 업 카운터 — 조건이 꺼짐→켜짐으로 바뀔 때마다 +1, 설정값에 닿으면 접점 동작 */
  | { op: 'CTU'; addr: Addr; preset: number }
  /** 엣지 없는 «+1 계산 명령» — 조건이 참인 스캔마다 +1 (EL24 풀이 ①의 함정) */
  | { op: 'INC'; addr: Addr; preset: number };

export interface Rung { cond: Node; coil: Coil; note?: string }
export interface Program { rungs: Rung[] }

// ── 만들기 도우미(연습 회로를 짧게 쓰려고) ──
export const a = (addr: Addr): Contact => ({ t: 'c', addr });
export const b = (addr: Addr): Contact => ({ t: 'c', addr, nc: true });
export const up = (addr: Addr): Contact => ({ t: 'c', addr, edge: true });
export const ser = (...items: Node[]): Series => ({ t: 's', items });
export const par = (...branches: Node[]): Parallel => ({ t: 'p', branches });

// ── 상태 ──
export interface TimerMem { acc: number; en: boolean }
export interface CounterMem { acc: number; last: boolean }
export interface ContactTrace { in: boolean; closed: boolean; out: boolean }
export interface RungTrace { power: boolean; contacts: Record<string, ContactTrace> }

export interface PlcState {
  /** 지금까지 돈 스캔 수 */
  scan: number;
  /** 시뮬레이션 시간(ms) */
  timeMs: number;
  /** 메모리(입력 이미지 X · 출력 이미지 Y · M · T 완료 · C 완료) */
  bits: Record<Addr, boolean>;
  /** 실제 출력 단자 — 스캔 끝에만 바뀐다 */
  outputs: Record<Addr, boolean>;
  timers: Record<Addr, TimerMem>;
  counters: Record<Addr, CounterMem>;
  /** 엣지 접점마다 «지난번 실행 때 본 값» */
  edgeMem: Record<string, boolean>;
  /** 마지막 스캔의 줄별 흐름(모니터 화면용) — 아직 안 돌았으면 빈 배열 */
  trace: RungTrace[];
}

export function createState(): PlcState {
  return { scan: 0, timeMs: 0, bits: {}, outputs: {}, timers: {}, counters: {}, edgeMem: {}, trace: [] };
}

/** 정전 → 복전. 유지되지 않는 칸(M·Y·T·C)은 모두 꺼진 채로 다시 시작(EL24 — 재기동 방지). */
export function powerCycle(): PlcState {
  return createState();
}

/** 줄 ri 의 접점 경로 id (화면에서 접점을 가리키는 열쇠). */
export const contactId = (ri: number, path: readonly number[]) => `r${ri}` + path.map((p) => `.${p}`).join('');

/** 프로그램 안의 모든 접점 id 와 접점(그리는 순서대로). */
export function listContacts(p: Program): { id: string; ri: number; c: Contact }[] {
  const out: { id: string; ri: number; c: Contact }[] = [];
  const walk = (n: Node, ri: number, path: number[]) => {
    if (n.t === 'c') out.push({ id: contactId(ri, path), ri, c: n });
    else if (n.t === 's') n.items.forEach((x, i) => walk(x, ri, [...path, i]));
    else n.branches.forEach((x, i) => walk(x, ri, [...path, i]));
  };
  p.rungs.forEach((r, ri) => walk(r.cond, ri, []));
  return out;
}

/** 접점들을 고친 사본 — a↔b 바꾸기(flip) · 모의 빼기(bypass). 원본은 그대로. */
export function patchContacts(p: Program, flip: ReadonlySet<string>, bypass: ReadonlySet<string> = new Set()): Program {
  const walk = (n: Node, ri: number, path: number[]): Node => {
    if (n.t === 'c') {
      const id = contactId(ri, path);
      let c: Contact = n;
      if (flip.has(id)) c = { ...c, nc: !c.nc };
      if (bypass.has(id)) c = { ...c, bypass: true };
      return c;
    }
    if (n.t === 's') return { t: 's', items: n.items.map((x, i) => walk(x, ri, [...path, i])) };
    return { t: 'p', branches: n.branches.map((x, i) => walk(x, ri, [...path, i])) };
  };
  return { rungs: p.rungs.map((r, ri) => ({ ...r, cond: walk(r.cond, ri, []) })) };
}

/** 같은 칸을 두 줄 이상에서 OUT 으로 쓰는 «이중 코일»(EL24). SET·RST 짝은 해당 없음. */
export function doubleCoils(p: Program): Addr[] {
  const seen = new Map<Addr, number>();
  for (const r of p.rungs) if (r.coil.op === 'OUT') seen.set(r.coil.addr, (seen.get(r.coil.addr) ?? 0) + 1);
  return [...seen].filter(([, n]) => n > 1).map(([k]) => k);
}

/** 접점이 읽는 메모리 값 */
function readBit(s: PlcState, addr: Addr): boolean {
  return s.bits[addr] === true;
}

/**
 * 스캔 한 바퀴. physical = 실제 입력 단자 상태(X…). dtMs = 이번 스캔이 지난 스캔에서 걸린 시간.
 * 새 상태를 돌려준다(원본은 바꾸지 않는다).
 */
export function scan(p: Program, prev: PlcState, physical: Record<Addr, boolean>, dtMs: number): PlcState {
  const s: PlcState = {
    scan: prev.scan + 1,
    timeMs: prev.timeMs + (prev.scan === 0 ? 0 : dtMs),
    bits: { ...prev.bits },
    outputs: { ...prev.outputs },
    timers: Object.fromEntries(Object.entries(prev.timers).map(([k, v]) => [k, { ...v }])),
    counters: Object.fromEntries(Object.entries(prev.counters).map(([k, v]) => [k, { ...v }])),
    edgeMem: { ...prev.edgeMem },
    trace: [],
  };
  // ① 입력 읽기 — 이번 바퀴 동안은 이 사진만 본다
  for (const k of Object.keys(s.bits)) if (areaOf(k) === 'X') delete s.bits[k];
  for (const [k, v] of Object.entries(physical)) if (areaOf(k) === 'X') s.bits[k] = v;

  // ② 위에서 아래로 한 줄씩
  p.rungs.forEach((r, ri) => {
    const contacts: Record<string, ContactTrace> = {};
    const ev = (n: Node, pin: boolean, path: number[]): boolean => {
      if (n.t === 'c') {
        const id = contactId(ri, path);
        const v = readBit(s, n.addr);
        let closed: boolean;
        if (n.bypass) closed = true;
        else if (n.edge) {
          const last = s.edgeMem[id] === true;
          s.edgeMem[id] = v;
          closed = v && !last;
        } else closed = n.nc ? !v : v;
        const out = pin && closed;
        contacts[id] = { in: pin, closed, out };
        return out;
      }
      if (n.t === 's') {
        let cur = pin;
        n.items.forEach((x, i) => { cur = ev(x, cur, [...path, i]); });
        return cur;
      }
      let any = false;
      n.branches.forEach((x, i) => { if (ev(x, pin, [...path, i])) any = true; });
      return any;
    };
    const power = ev(r.cond, true, []);
    exec(s, r.coil, power, dtMs);
    s.trace.push({ power, contacts });
  });

  // ③ 출력 쓰기 — 스캔 끝에 한꺼번에
  for (const [k, v] of Object.entries(s.bits)) if (areaOf(k) === 'Y') s.outputs[k] = v;
  return s;
}

function exec(s: PlcState, c: Coil, power: boolean, dtMs: number) {
  switch (c.op) {
    case 'OUT': s.bits[c.addr] = power; break;
    case 'SET': if (power) s.bits[c.addr] = true; break;
    case 'RST':
      if (!power) break;
      s.bits[c.addr] = false;
      if (areaOf(c.addr) === 'T') s.timers[c.addr] = { acc: 0, en: false };
      if (areaOf(c.addr) === 'C') s.counters[c.addr] = { acc: 0, last: s.counters[c.addr]?.last ?? false };
      break;
    case 'TON': {
      // 켜짐 지연: 조건이 켜진 순간부터 잰 시간. 조건이 끊기면 바로 0 으로(EL22 — 처음부터 다시 셈).
      const t = s.timers[c.addr] ?? { acc: 0, en: false };
      if (!power) { t.acc = 0; t.en = false; }
      else {
        t.acc = t.en ? Math.min(c.presetMs, t.acc + dtMs) : 0;
        t.en = true;
      }
      s.timers[c.addr] = t;
      s.bits[c.addr] = power && t.acc >= c.presetMs;
      break;
    }
    case 'CTU': {
      // 바뀌는 순간만 센다(EL22). 설정값에서 멈춘다.
      const k = s.counters[c.addr] ?? { acc: 0, last: false };
      if (power && !k.last) k.acc = Math.min(c.preset, k.acc + 1);
      k.last = power;
      s.counters[c.addr] = k;
      s.bits[c.addr] = k.acc >= c.preset;
      break;
    }
    case 'INC': {
      // 엣지 없이: 켜져 있는 스캔마다 +1 (EL24 풀이 ①)
      const k = s.counters[c.addr] ?? { acc: 0, last: false };
      if (power) k.acc = Math.min(9999, k.acc + 1);
      k.last = power;
      s.counters[c.addr] = k;
      s.bits[c.addr] = k.acc >= c.preset;
      break;
    }
  }
}

/** 설정값을 찾는다(타이머 막대·카운터 표시용). */
export function presetOf(p: Program, addr: Addr): number | undefined {
  for (const r of p.rungs) {
    const c = r.coil;
    if (c.addr !== addr) continue;
    if (c.op === 'TON') return c.presetMs;
    if (c.op === 'CTU' || c.op === 'INC') return c.preset;
  }
  return undefined;
}

/** 프로그램에 나오는 타이머·카운터 주소(나온 순서) */
export function timersAndCounters(p: Program): { addr: Addr; kind: 'T' | 'C' }[] {
  const out: { addr: Addr; kind: 'T' | 'C' }[] = [];
  for (const r of p.rungs) {
    const c = r.coil;
    if ((c.op === 'TON' || c.op === 'CTU' || c.op === 'INC') && !out.some((x) => x.addr === c.addr)) {
      out.push({ addr: c.addr, kind: c.op === 'TON' ? 'T' : 'C' });
    }
  }
  return out;
}

/** 실제 입력 단자 값 — 실물 접점 배선(a·b)과 «누름/동작» 여부로. 정지 버튼은 b 로 배선되어 평소 켜짐(EL24). */
export function terminal(wiring: 'NO' | 'NC', actuated: boolean): boolean {
  return wiring === 'NO' ? actuated : !actuated;
}

/** 여러 스캔을 한 번에(시험·빨리 감기용). inputsAt(t) 가 그 순간의 실제 입력. */
export function run(p: Program, s0: PlcState, n: number, dtMs: number, inputsAt: (timeMs: number, scanNo: number) => Record<Addr, boolean>): PlcState {
  let s = s0;
  for (let i = 0; i < n; i++) {
    const t = s.scan === 0 ? s.timeMs : s.timeMs + dtMs;
    s = scan(p, s, inputsAt(t, s.scan + 1), dtMs);
  }
  return s;
}

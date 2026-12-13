import { describe, expect, it } from 'vitest';
import {
  a, b, createState, doubleCoils, listContacts, patchContacts, powerCycle, run, scan, terminal, up,
  par, ser, type Addr, type PlcState, type Program,
} from './ladder';
import { EXERCISES, exerciseById } from './exercises';

/** 이름 붙은 장치 상태 → 실제 단자 값(배선 반영) */
function phys(exId: string, act: Record<Addr, boolean>): Record<Addr, boolean> {
  const ex = exerciseById(exId)!;
  return Object.fromEntries(ex.inputs.map((d) => [d.addr, terminal(d.wiring, act[d.addr] === true)]));
}
const step = (p: Program, s: PlcState, inp: Record<Addr, boolean>, dt = 100) => scan(p, s, inp, dt);

describe('스캔 — 입력 읽기 · 위→아래 · 출력 쓰기', () => {
  it('출력 단자는 스캔 끝에만 바뀐다(줄 중간 값이 아니라 마지막 값)', () => {
    const p: Program = { rungs: [{ cond: a('X0'), coil: { op: 'OUT', addr: 'Y0' } }] };
    let s = createState();
    expect(s.outputs.Y0).toBeUndefined();
    s = step(p, s, { X0: true });
    expect(s.outputs.Y0).toBe(true);
    s = step(p, s, { X0: false });
    expect(s.outputs.Y0).toBe(false);
  });

  it('스캔 사이에 눌렀다 뗀 입력은 못 본다(EL23 — 한 바퀴보다 짧은 신호)', () => {
    const p: Program = { rungs: [{ cond: up('X0'), coil: { op: 'CTU', addr: 'C0', preset: 5 } }] };
    let s = step(p, createState(), { X0: false });
    // 이 사이 사람이 눌렀다 뗐지만 다음 입력 읽기 때는 이미 꺼짐
    s = step(p, s, { X0: false });
    expect(s.counters.C0.acc).toBe(0);
  });

  it('이중 코일: 같은 Y0 를 두 줄에서 OUT 하면 아래 줄 결과만 남는다(EL24)', () => {
    const ex = exerciseById('scanorder')!;
    expect(doubleCoils(ex.program)).toEqual(['Y0']);
    const s = step(ex.program, createState(), { X0: true, X1: false, X2: false });
    expect(s.trace[0].power).toBe(true); // 모니터엔 1 번 줄 코일이 켜진 것처럼
    expect(s.outputs.Y0).toBe(false); // 실제 출력은 2 번 줄 결과
    const s2 = step(ex.program, createState(), { X0: false, X1: true, X2: false });
    expect(s2.outputs.Y0).toBe(true);
  });

  it('위 줄이 아래 줄에서 켜는 칸을 읽으면 한 스캔 늦게 본다', () => {
    const ex = exerciseById('scanorder')!;
    let s = step(ex.program, createState(), { X0: false, X1: false, X2: true });
    expect(s.bits.M1).toBe(true);
    expect(s.outputs.Y1).toBe(false); // 같은 스캔엔 아직
    s = step(ex.program, s, { X0: false, X1: false, X2: true });
    expect(s.outputs.Y1).toBe(true); // 다음 스캔에야
    // 고친 프로그램(만드는 줄이 위)은 같은 스캔에 반영
    const fixed = ex.variants![0].program;
    expect(doubleCoils(fixed)).toEqual([]);
    const f = step(fixed, createState(), { X0: true, X1: false, X2: true });
    expect(f.outputs.Y1).toBe(true);
    expect(f.outputs.Y0).toBe(true);
  });

  it('엣지 펄스는 한 스캔만 참이고, 위 줄에서 읽으면 다음 스캔에 보인다', () => {
    const p: Program = {
      rungs: [
        { cond: a('M0'), coil: { op: 'OUT', addr: 'Y0' } }, // 펄스를 위에서 읽음
        { cond: up('X0'), coil: { op: 'OUT', addr: 'M0' } },
        { cond: a('M0'), coil: { op: 'OUT', addr: 'Y1' } }, // 아래에서 읽음
      ],
    };
    let s = step(p, createState(), { X0: true });
    expect([s.bits.M0, s.outputs.Y0, s.outputs.Y1]).toEqual([true, false, true]);
    s = step(p, s, { X0: true });
    expect([s.bits.M0, s.outputs.Y0, s.outputs.Y1]).toEqual([false, true, false]);
    s = step(p, s, { X0: true });
    expect([s.outputs.Y0, s.outputs.Y1]).toEqual([false, false]);
  });

  it('SET 과 RESET 이 같은 스캔에 참이면 아래 줄이 이긴다', () => {
    const p: Program = {
      rungs: [
        { cond: a('X0'), coil: { op: 'SET', addr: 'M0' } },
        { cond: a('X1'), coil: { op: 'RST', addr: 'M0' } },
      ],
    };
    expect(step(p, createState(), { X0: true, X1: true }).bits.M0).toBe(false);
    const rev: Program = { rungs: [p.rungs[1], p.rungs[0]] };
    expect(step(rev, createState(), { X0: true, X1: true }).bits.M0).toBe(true);
  });

  it('흐름 표시: 열린 접점 뒤로는 전기가 안 간다', () => {
    const p: Program = { rungs: [{ cond: ser(a('X0'), par(a('X1'), b('X2'))), coil: { op: 'OUT', addr: 'Y0' } }] };
    const s = step(p, createState(), { X0: false, X1: true, X2: false });
    const t = s.trace[0].contacts;
    expect(t['r0.0']).toEqual({ in: true, closed: false, out: false });
    expect(t['r0.1.0']).toEqual({ in: false, closed: true, out: false }); // 닫혔지만 전기가 안 옴
    expect(t['r0.1.1']).toEqual({ in: false, closed: true, out: false }); // b 접점, X2 꺼짐 → 닫힘
    expect(s.trace[0].power).toBe(false);
  });
});

describe('연습 1 — 자기유지(EL21·EL24)', () => {
  const ex = exerciseById('selfhold')!;
  it('정지 버튼은 b 배선 → 안 누르면 입력 켜짐', () => {
    expect(phys('selfhold', {})).toEqual({ X0: false, X1: true });
    expect(phys('selfhold', { X1: true })).toEqual({ X0: false, X1: false });
  });
  it('기동 → 떼도 유지 → 정지로 해제', () => {
    let s = step(ex.program, createState(), phys('selfhold', { X0: true }));
    expect(s.outputs.Y0).toBe(true);
    s = step(ex.program, s, phys('selfhold', {}));
    expect(s.outputs.Y0).toBe(true);
    s = step(ex.program, s, phys('selfhold', { X1: true }));
    expect(s.outputs.Y0).toBe(false);
    s = step(ex.program, s, phys('selfhold', {}));
    expect(s.outputs.Y0).toBe(false);
  });
  it('기동을 누른 채 정지 → 멈춤(정지 우선)', () => {
    const s = step(ex.program, createState(), phys('selfhold', { X0: true, X1: true }));
    expect(s.outputs.Y0).toBe(false);
  });
  it('정전 → 복전 뒤엔 다시 기동해야 켜진다', () => {
    let s = step(ex.program, createState(), phys('selfhold', { X0: true }));
    expect(s.outputs.Y0).toBe(true);
    s = powerCycle();
    s = run(ex.program, s, 5, 100, () => phys('selfhold', {}));
    expect(s.outputs.Y0).toBe(false);
  });
  it('정지 입력을 b 명령으로 짜면 기동이 안 된다(EL24 함정)', () => {
    const id = listContacts(ex.program).find((c) => c.c.addr === 'X1')!.id;
    const wrong = patchContacts(ex.program, new Set([id]));
    const s = run(wrong, createState(), 3, 100, () => phys('selfhold', { X0: true }));
    expect(s.outputs.Y0).toBe(false);
  });
});

describe('연습 2 — 정역 인터록(EL21)', () => {
  const ex = exerciseById('interlock')!;
  it('정회전 중엔 역회전 기동이 안 먹는다', () => {
    let s = step(ex.program, createState(), phys('interlock', { X0: true }));
    s = step(ex.program, s, phys('interlock', {}));
    s = step(ex.program, s, phys('interlock', { X1: true }));
    expect([s.outputs.Y0, s.outputs.Y1]).toEqual([true, false]);
    // 정지 → 역회전
    s = step(ex.program, s, phys('interlock', { X2: true }));
    s = step(ex.program, s, phys('interlock', { X1: true }));
    expect([s.outputs.Y0, s.outputs.Y1]).toEqual([false, true]);
  });
  it('같은 스캔에 둘 다 눌리면 위 줄이 이긴다', () => {
    const s = step(ex.program, createState(), phys('interlock', { X0: true, X1: true }));
    expect([s.outputs.Y0, s.outputs.Y1]).toEqual([true, false]);
  });
  it('인터록 접점 id 가 실제로 서로의 b 접점이다', () => {
    const all = listContacts(ex.program);
    for (const id of ex.interlockIds!) {
      const c = all.find((x) => x.id === id)!.c;
      expect(c.nc).toBe(true);
      expect(['Y0', 'Y1']).toContain(c.addr);
    }
  });
  it('인터록을 빼면(모의) 둘이 함께 켜진다 — 금지 쌍', () => {
    const bypassed = patchContacts(ex.program, new Set(), new Set(ex.interlockIds));
    let s = step(bypassed, createState(), phys('interlock', { X0: true }));
    s = step(bypassed, s, phys('interlock', { X1: true }));
    const [p, q] = ex.forbidden![0];
    expect(s.outputs[p] && s.outputs[q]).toBe(true);
  });
});

describe('연습 3 — 퍼지 타이머(DR09 풀이 ① · EL22 풀이 ②)', () => {
  const ex = exerciseById('purge')!;
  /** DR09: 0 s 기동 1 s, 5 s 부터 흐름, 50–52 s 끊김. */
  const dr09 = (t: number) => phys('purge', { X0: t < 1000, X2: t >= 5000 && !(t >= 50_000 && t < 52_000) });
  const onTimes = (p: Program, inputsAt: (t: number) => Record<Addr, boolean>, until: number, dt = 100) => {
    let s = createState();
    let last = false;
    const edges: number[] = [];
    while (s.timeMs < until) {
      const t = s.scan === 0 ? 0 : s.timeMs + dt;
      s = scan(p, s, inputsAt(t), dt);
      const y = s.outputs.Y0 === true;
      if (y !== last) edges.push(s.timeMs);
      last = y;
    }
    return edges;
  };
  it('SV-1 켜짐 35 s, 50 s 꺼짐, 82 s 다시 켜짐(2 s 끊김 → 32 s 차단)', () => {
    expect(onTimes(ex.program, dr09, 100_000)).toEqual([35_000, 50_000, 82_000]);
  });
  it('스캔 10 ms 에서도 같은 시각', () => {
    expect(onTimes(ex.program, dr09, 100_000, 10)).toEqual([35_000, 50_000, 82_000]);
  });
  it('EL22: 퍼지 144 s, 3 s 확인 → 147 s · 100–110 s 끊김 → 254 s', () => {
    const p144: Program = {
      rungs: ex.program.rungs.map((r) => (r.coil.op === 'TON' ? { ...r, coil: { ...r.coil, presetMs: 144_000 } } : r)),
    };
    expect(onTimes(p144, (t) => phys('purge', { X0: t < 1000, X2: t >= 3000 }), 200_000)).toEqual([147_000]);
    expect(onTimes(p144, (t) => phys('purge', { X0: t < 1000, X2: t >= 3000 && !(t >= 100_000 && t < 110_000) }), 300_000))
      .toEqual([110_000 + 144_000]);
  });
  it('과열이면 바로 차단', () => {
    let s = run(ex.program, createState(), 400, 100, () => phys('purge', { X2: true }));
    s = run(ex.program, s, 1, 100, () => phys('purge', { X0: true, X2: true }));
    s = run(ex.program, s, 310, 100, () => phys('purge', { X2: true }));
    expect(s.outputs.Y0).toBe(true);
    s = run(ex.program, s, 1, 100, () => phys('purge', { X2: true, X3: true }));
    expect(s.outputs.Y0).toBe(false);
    expect(s.timers.T0.acc).toBe(0);
  });
});

describe('연습 4 — 카운터(EL22 · EL24 풀이 ①)', () => {
  const ex = exerciseById('counter')!;
  const press = (p: Program, s: PlcState, scansOn: number, dt: number) => {
    s = run(p, s, scansOn, dt, () => phys('counter', { X0: true }));
    return run(p, s, 2, dt, () => phys('counter', {}));
  };
  it('0.5 s 꾹 눌러도 +1, 다섯 번이면 도달, 리셋 → 0', () => {
    let s = createState();
    s = press(ex.program, s, 50, 10);
    expect(s.counters.C0.acc).toBe(1);
    for (let i = 0; i < 4; i++) s = press(ex.program, s, 3, 10);
    expect(s.counters.C0.acc).toBe(5);
    expect(s.outputs.Y0).toBe(true);
    s = press(ex.program, s, 3, 10); // 설정값에서 멈춘다
    expect(s.counters.C0.acc).toBe(5);
    s = run(ex.program, s, 1, 10, () => phys('counter', { X1: true }));
    expect([s.counters.C0.acc, s.outputs.Y0]).toEqual([0, false]);
  });
  it('엣지 없이: 스캔 10 ms · 0.5 s → +50, 10 에 닿는 데 0.1 s', () => {
    const v = ex.variants![0].program;
    const big: Program = { rungs: v.rungs.map((r) => (r.coil.op === 'INC' ? { ...r, coil: { ...r.coil, preset: 10 } } : r)) };
    const s = run(big, createState(), 50, 10, () => phys('counter', { X0: true }));
    expect(s.counters.C0.acc).toBe(50);
    let t = createState();
    let n = 0;
    while (!t.outputs.Y0) { t = run(big, t, 1, 10, () => phys('counter', { X0: true })); n++; }
    expect(n).toBe(10);
    expect(n * 10).toBe(100);
  });
});

describe('연습 5 — 알람 래치(EL24)', () => {
  const ex = exerciseById('latch')!;
  it('떴다 사라져도 남고, 원인이 남아 있으면 확인 거부, 사라진 뒤 확인 → 꺼짐', () => {
    let s = step(ex.program, createState(), phys('latch', {}));
    expect(s.outputs.Y0).toBe(false);
    s = step(ex.program, s, phys('latch', { X0: true }));
    expect(s.outputs.Y0).toBe(true);
    s = step(ex.program, s, phys('latch', {}));
    expect(s.outputs.Y0).toBe(true); // 래치
    s = step(ex.program, s, phys('latch', { X0: true, X1: true }));
    expect(s.outputs.Y0).toBe(true); // 리셋 거부
    s = step(ex.program, s, phys('latch', { X1: true }));
    expect(s.outputs.Y0).toBe(false);
  });
  it('OUT 만 쓰면 조건이 사라질 때 알람도 사라진다', () => {
    const v = ex.variants![0].program;
    let s = step(v, createState(), phys('latch', { X0: true }));
    expect(s.outputs.Y0).toBe(true);
    s = step(v, s, phys('latch', {}));
    expect(s.outputs.Y0).toBe(false);
  });
  it('리셋 줄의 X0 를 a 로 바꾸면 고온인데 확인 누르는 동안 램프가 꺼진다(아래 줄이 이김)', () => {
    const id = listContacts(ex.program).find((c) => c.ri === 1 && c.c.addr === 'X0')!.id;
    const bad = patchContacts(ex.program, new Set([id]));
    let s = step(bad, createState(), phys('latch', { X0: true }));
    s = step(bad, s, phys('latch', { X0: true, X1: true }));
    expect(s.outputs.Y0).toBe(false);
  });
});

describe('연습 6 — 펌프 교대', () => {
  const ex = exerciseById('alternate')!;
  const cycle = (s: PlcState, act: Record<Addr, boolean>) => {
    s = run(ex.program, s, 3, 100, () => phys('alternate', { ...act, X0: true }));
    const r = { y0: s.outputs.Y0, y1: s.outputs.Y1 };
    s = run(ex.program, s, 3, 100, () => phys('alternate', { ...act, X0: false }));
    return { s, r };
  };
  it('요구가 들어올 때마다 1호 → 2호 → 1호', () => {
    let s = createState();
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      const c = cycle(s, {});
      s = c.s;
      seen.push(c.r.y0 && !c.r.y1 ? '1' : !c.r.y0 && c.r.y1 ? '2' : '?');
    }
    expect(seen).toEqual(['1', '2', '1']);
  });
  it('차례인 펌프가 고장이면 다른 펌프, 둘 다 고장이면 정지', () => {
    expect(cycle(createState(), { X1: true }).r).toEqual({ y0: false, y1: true });
    expect(cycle(createState(), { X1: true, X2: true }).r).toEqual({ y0: false, y1: false });
  });
  it('펄스 M0 는 한 스캔만', () => {
    let s = run(ex.program, createState(), 1, 100, () => phys('alternate', { X0: true }));
    expect(s.bits.M0).toBe(true);
    s = run(ex.program, s, 1, 100, () => phys('alternate', { X0: true }));
    expect(s.bits.M0).toBe(false);
  });
});

describe('연습 표', () => {
  it('일곱 개, 번호·id 가 겹치지 않고, 레슨 링크가 있다', () => {
    expect(EXERCISES.map((e) => e.no)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    for (const e of EXERCISES) {
      expect(e.lessons.length).toBeGreaterThan(0);
      for (const l of e.lessons) expect(l.id).toMatch(/^(EL2[1-4]|DR0[89])$/);
    }
  });
  it('회로에 나오는 입력 접점은 모두 장치가 있다', () => {
    for (const e of EXERCISES) {
      const addrs = new Set(e.inputs.map((d) => d.addr));
      for (const p of [e.program, ...(e.variants ?? []).map((v) => v.program)]) {
        for (const { c } of listContacts(p)) if (c.addr.startsWith('X')) expect(addrs.has(c.addr)).toBe(true);
        for (const r of p.rungs) if (r.coil.addr.startsWith('Y')) expect(e.outputs.some((o) => o.addr === r.coil.addr)).toBe(true);
      }
    }
  });
});

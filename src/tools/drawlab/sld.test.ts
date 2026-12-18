import { describe, expect, it } from 'vitest';
import { LOADS, NODES, impact, isSwitchable, reach, taskResult, threePhaseCurrent } from './sld';

const ids = (xs: { id: string }[]) => xs.map((x) => x.id).sort();

describe('단선도 탐색기', () => {
  it('노드 id 는 하나씩, 위쪽 노드는 모두 있다', () => {
    const all = new Set(NODES.map((n) => n.id));
    expect(all.size).toBe(NODES.length);
    for (const n of NODES) for (const f of n.from) expect(all.has(f), `${n.id} ← ${f}`).toBe(true);
  });
  it('아무것도 안 내리면 부하 전부 살아 있음', () => {
    expect(impact(new Set()).off).toEqual([]);
  });
  it('DR11 현장 — CB-3-1 만 내리면 스크러버 #1 동력만 꺼지고, 제어·감시(UPS 경로)는 살아 있다', () => {
    expect(ids(reach('CB-3-1'))).toEqual(['L-S1P']);
    const r = taskResult(new Set(['CB-3-1']));
    expect(r.ok).toBe(false);
    expect(r.stillLive.map((n) => n.id)).toEqual(['L-S1C']);
  });
  it('정답 잠금 — CB-3-1 + CB-U-1: 스크러버 #1 만 완전히 죽고 다른 설비는 운전', () => {
    const r = taskResult(new Set(['CB-3-1', 'CB-U-1']));
    expect(r.ok).toBe(true);
  });
  it('F-3 을 내리면 DP-3 전체(이웃 스크러버까지) 꺼짐 — 과한 차단', () => {
    expect(ids(reach('F-3'))).toEqual(['L-S1P', 'L-S2P']);
    expect(taskResult(new Set(['F-3', 'CB-U-1'])).collateral.map((l) => l.id)).toEqual(['L-S2P']);
  });
  it('DR11 전문 — F-4 를 내려도 UPS 배터리로 제어 전원이 산다 / UPS 를 멈춰도 바이패스로 산다 / 둘 다 끊어야 꺼진다', () => {
    const a = impact(new Set(['F-4']));
    expect(a.off).toEqual([]);
    expect(ids(a.viaBattery)).toEqual(['L-S1C', 'L-S2C']);
    const b = impact(new Set(['UPS-1']));
    expect(b.off).toEqual([]);
    expect(b.viaBattery).toEqual([]);
    expect(ids(impact(new Set(['UPS-1', 'BYP-1'])).off)).toEqual(['L-S1C', 'L-S2C']);
  });
  it('수전 차단기를 내려도 UPS 쪽은 배터리로 산다', () => {
    const r = impact(new Set(['VCB-1']));
    expect(ids(r.on)).toEqual(['L-S1C', 'L-S2C']);
    expect(r.off.length).toBe(LOADS.length - 2);
  });
  it('DR11 풀이 — 1,000 kVA: 380 V 쪽 약 1,519 A, 22.9 kV 쪽 약 25.2 A · 40 kVA 380 V 약 60.8 A, 75 AT 는 약 1.23 배', () => {
    expect(threePhaseCurrent(1000, 380)).toBeCloseTo(1519.3, 1);
    expect(threePhaseCurrent(1000, 22900)).toBeCloseTo(25.2, 1);
    const i = threePhaseCurrent(40, 380);
    expect(i).toBeCloseTo(60.8, 1);
    expect(75 / i).toBeCloseTo(1.23, 2);
    expect(threePhaseCurrent(30, 400)).toBeCloseTo(43.3, 1); // DR11 문항 3상 400 V 30 kVA
  });
  it('누를 수 있는 것은 차단기·UPS·바이패스', () => {
    expect(NODES.filter(isSwitchable).every((n) => ['breaker', 'ups', 'bypass'].includes(n.kind))).toBe(true);
  });
});

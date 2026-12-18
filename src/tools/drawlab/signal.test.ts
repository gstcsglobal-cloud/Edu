import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { AI_CHANNELS, CABLES, DEVICES, IO_TABLE, PUZZLES, STRIPS, addr, cableLine, checkHop, coreCount, tracePath } from './signal';

const DR10 = readFileSync(new URL('../../content/subjects/draw/lessons/DR10.json', import.meta.url), 'utf8');

describe('신호 경로 퍼즐(DR10)', () => {
  it('이 탭이 기대는 레슨 글귀가 DR10 에 그대로 있다', () => {
    for (const q of [
      '장치 단자 → 케이블 → 단자대 → PLC 채널',
      '**«X2:5» = X2 단자대의 5번 단자.**',
      '전기적으로 같은 점이면 같은 번호(전위 번호)',
      '**단자대**: X2:5(+) · X2:6(−)',
      '아날로그 입력 카드의 3번 채널(I/O 할당표: «PT-101 · 4–20 mA · 0–10 kPa»)',
      '**케이블**: W-101(2심 차폐), 출발 PT-101 → 도착 제어반',
      '퀜치 탱크 근처의 2선식 전송기 4대(PT-301, LT-301, TT-301, FT-301)',
      '케이블 목록 한 줄: W-300 · 12심 차폐 · 중계 상자 JB-3 → 단자대 X3 · 사용 8 · 예비 4',
      '사용 = 4대 × 2심 = 8심',
      '예비 = 12 − 8 = 4심',
    ]) expect(DR10.includes(q), q).toBe(true);
  });

  it('레슨 PT-101 의 길 그대로 — W-101 → X2:5(+)·X2:6(−) → AI-1 3번 채널', () => {
    const p = tracePath('PT-101', '+');
    expect(p.hops.map((h) => addr(h.station, h.n))).toEqual(['X2:5', 'AI-1 3번 채널']);
    expect(p.hops[0].via).toContain('W-101');
    expect(tracePath('PT-101', '-').hops.map((h) => addr(h.station, h.n))).toEqual(['X2:6', 'AI-1 3번 채널']);
    const io = IO_TABLE.find((r) => r.ch === 3)!;
    expect(`${io.tag} · ${io.signal} · ${io.range}`).toBe('PT-101 · 4–20 mA · 0–10 kPa');
  });

  it('레슨 풀이 ② — W-300 케이블 목록 한 줄이 레슨과 글자 그대로, 심선 계산 8 · 4', () => {
    const w300 = CABLES.find((c) => c.no === 'W-300')!;
    expect(DR10.includes(cableLine(w300))).toBe(true);
    const r = coreCount(12, [{ n: 4, wires: 2 }]);
    expect([r.used, r.spare]).toEqual([8, 4]);
    // 그림과도 맞는다 — JB-3 에 꽂힌 단자 8개, 빈 단자 4개
    const jb = STRIPS.find((s) => s.id === 'JB-3')!;
    expect(jb.terms.filter(Boolean).length).toBe(8);
    expect(jb.terms.length).toBe(12);
  });

  it('레슨 문항 — 16심에 2선식 5대 + 3선식 1대: 예비 3심', () => {
    const r = coreCount(16, [{ n: 5, wires: 2 }, { n: 1, wires: 3 }]);
    expect(r.used).toBe(13);
    expect(r.spare).toBe(3);
  });

  it('전위 번호 — 한 전선 번호는 각 단자대·카드에 많아야 한 번, 장치 번호는 모두 길 끝까지 이어진다', () => {
    for (const s of STRIPS) {
      const ws = s.terms.filter(Boolean);
      expect(new Set(ws).size, s.id).toBe(ws.length);
    }
    for (const d of DEVICES) for (const pol of ['+', '-'] as const) {
      const p = tracePath(d.tag, pol);
      expect(p.hops.at(-1)!.station).toBe('AI-1');
      // I/O 할당표의 그 채널이 같은 태그(배선도 + I/O 할당표가 서로 맞는다)
      expect(IO_TABLE.find((r) => r.ch === p.hops.at(-1)!.n)!.tag).toBe(d.tag);
    }
    expect(AI_CHANNELS.length).toBe(8);
  });

  it('JB-3 를 지나는 길은 JB-3 → X3 → 카드, 순서를 일부러 섞어 두었다(번호를 읽어야 풀린다)', () => {
    const p = tracePath('PT-301', '+');
    expect(p.hops.map((h) => addr(h.station, h.n))).toEqual(['JB-3:3', 'X3:3', 'AI-1 4번 채널']);
    expect(p.hops[1].via).toContain('W-300 3번 심선');
    expect(tracePath('TT-301', '+').hops.map((h) => h.n)).toEqual([7, 7, 7]);
    expect(tracePath('FT-301', '-').hops.map((h) => addr(h.station, h.n))).toEqual(['JB-3:6', 'X3:6', 'AI-1 6번 채널']);
  });

  it('걸음 판정 — 맞는 단자 / 다른 단자(그 번호를 알려 줌) / 다른 정거장', () => {
    expect(checkHop('PT-101', '+', 0, { station: 'X2', n: 5 }).ok).toBe(true);
    const w = checkHop('PT-101', '+', 0, { station: 'X2', n: 7 });
    expect(w.ok).toBe(false);
    expect(w.msg).toContain('예비');
    const s = checkHop('PT-301', '+', 0, { station: 'X3', n: 3 });
    expect(s.ok).toBe(false);
    expect(s.msg).toContain('W-301');
    expect(checkHop('LT-301', '-', 2, { station: 'AI-1', n: 5 }).ok).toBe(true);
    expect(checkHop('LT-301', '-', 2, { station: 'AI-1', n: 4 }).msg).toContain('312');
  });

  it('퍼즐은 모두 풀 수 있고 케이블 목록의 출발 장치는 모두 그림에 있다', () => {
    for (const p of PUZZLES) expect(tracePath(p.tag, p.pol).hops.length).toBeGreaterThanOrEqual(2);
    for (const c of CABLES) expect(c.used).toBeLessThanOrEqual(c.cores);
  });
});

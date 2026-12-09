// DR09 래더 도면 — 가상 래더(자기유지·한시 동작 30 s·진리표)를 논리로 다시 돌려 JSON 의 시각·줄 수와 대조
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR09');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR09 에 «${s}» 없음`).toBe(true);

// 가상 래더를 1 s 간격으로 돌린다: 1번 줄 자기유지, 2번 줄 유량 → CR-2, 3번 줄 AND → TR-1(한시 동작), 4번 줄 TR-1 → SV-1
function simulate(flow: (t: number) => boolean, start: (t: number) => boolean, tEnd: number, delay = 30, overheat = (_t: number) => false) {
  let cr1 = false;
  let t0: number | null = null; // TR-1 코일이 켜진 시각(꺼지면 리셋)
  const sv: boolean[] = [];
  for (let t = 0; t <= tEnd; t++) {
    cr1 = start(t) || cr1; // 정지 버튼(b)은 누르지 않음 → 자기유지
    const rung3 = cr1 && flow(t) && !overheat(t); // CR-1 AND CR-2 AND NOT 과열
    t0 = rung3 ? (t0 ?? t) : null;
    sv.push(t0 !== null && t - t0 >= delay); // 한시 동작: 켜진 뒤 delay 초 지나 닫힘
  }
  return sv;
}
const firstOn = (sv: boolean[], from = 0) => sv.findIndex((v, i) => i >= from && v);
const firstOff = (sv: boolean[], from: number) => sv.findIndex((v, i) => i >= from && !v);

describe('DR09 풀이 ① 타임차트', () => {
  // 물: 5 s 부터, 50–51 s 끊김, 52 s 부터 다시
  const flow = (t: number) => t >= 5 && !(t >= 50 && t < 52);
  const sv = simulate(flow, (t) => t < 1, 120);
  it('SV-1 켜짐 35 s, 꺼짐 50 s, 다시 82 s, 꺼진 시간 32 s', () => {
    const on1 = firstOn(sv), off = firstOff(sv, on1), on2 = firstOn(sv, off);
    expect([on1, off, on2, on2 - off]).toEqual([35, 50, 82, 32]);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['SV-1 켜짐 = 5 s + 30 s = 35 s', 'SV-1 다시 켜짐 = 52 s + 30 s = 82 s', '꺼져 있던 시간 = 82 s − 50 s = 32 s', 'SV-1 켜짐: 35 s ~ 50 s, 그리고 82 s 부터']) expect(c).toContain(s);
  });
  it('자기유지: 1 s 에 손을 떼도 CR-1 유지 — 기동을 안 누르면 SV-1 은 영영 꺼짐', () => {
    expect(simulate(flow, () => false, 120).some(Boolean)).toBe(false);
  });
  it('q5: 물이 8 s 부터 → 38 s (오답 30·8·22 는 다른 값)', () => {
    const t = firstOn(simulate((t) => t >= 8, () => true, 100));
    expect(t).toBe(38);
    expect(correct(quiz(L, 'DR09-q5'))).toBe(`${t} s`);
    expect([30, 8, 30 - 8]).not.toContain(t);
  });
});

describe('DR09 진리표', () => {
  const rows = (n: number) => Array.from({ length: 2 ** n }, (_, i) => Array.from({ length: n }, (_, b) => ((i >> b) & 1) === 1));
  it('입력 3개(운전·유량·과열) → 8 줄 중 1 줄', () => {
    const r = rows(3);
    const on = r.filter(([run, flow, hot]) => run && flow && !hot).length;
    expect([r.length, on, r.length - on]).toEqual([8, 1, 7]);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['2 × 2 × 2 = 8 줄', '8 − 1 = 7 줄', '8 줄 중 1 줄만 점화 허가']) expect(c).toContain(s);
  });
  it('q6: 입력 4개 직렬 → 16 줄 중 1 줄', () => {
    const r = rows(4);
    const on = r.filter(([a, b, hot, lvl]) => a && b && !hot && lvl).length;
    expect(correct(quiz(L, 'DR09-q6'))).toBe(`${r.length} 줄 중 ${on} 줄`);
  });
  it('입력 10개 → 2¹⁰ = 1,024 줄', () => {
    expect(2 ** 10).toBe(1024);
    has('2¹⁰ = 1,024 줄');
  });
});

describe('DR09 자기유지 식', () => {
  it('CR-1 = (PB-2 OR CR-1) AND (NOT PB-1) — 정지 우선', () => {
    const next = (start: boolean, stop: boolean, cr: boolean) => (start || cr) && !stop;
    expect(next(true, true, false)).toBe(false); // 동시에 누르면 꺼짐 = 정지 우선
    expect(next(false, false, true)).toBe(true); // 손을 떼도 유지
    expect(next(false, false, false)).toBe(false); // 정전 뒤 복전: 꺼진 채
    expect(card(L, '자기유지').formula).toBe('CR-1 = (PB-2 OR CR-1) AND (NOT PB-1)');
    expect(correct(quiz(L, 'DR09-q4'))).toBe('꺼진 채로 있다 — 기동 버튼을 다시 눌러야 켜진다');
  });
});

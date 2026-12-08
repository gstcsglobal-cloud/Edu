// DR08 전기 기호 — 단자 번호 규칙(뒷자리 1–2 = NC, 3–4 = NO, 5–6 · 7–8 특수)과 JSON 대조
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR08');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR08 에 «${s}» 없음`).toBe(true);

// EN 50005 기능 숫자: 뒷자리 1·2 = NC, 3·4 = NO, 5·6 = NC 특수, 7·8 = NO 특수
const kind = (pair: string): { seq: number; nc: boolean } => {
  const [a, b] = pair.split('–').map(Number);
  const fa = a % 10, fb = b % 10;
  expect(Math.floor(a / 10)).toBe(Math.floor(b / 10));
  expect(fb - fa).toBe(1);
  return { seq: Math.floor(a / 10), nc: fa === 1 || fa === 5 || fa === 9 };
};

describe('DR08 단자 번호 검산', () => {
  it('13–14 = 첫째 a, 21–22 = 둘째 b, 95–96 = b, 97–98 = a', () => {
    expect(kind('13–14')).toEqual({ seq: 1, nc: false });
    expect(kind('21–22')).toEqual({ seq: 2, nc: true });
    expect(kind('95–96').nc).toBe(true); expect(kind('97–98').nc).toBe(false);
    const c = text(card(L, '단자 번호'));
    for (const s of ['**13–14** = 첫째 접점, a 접점', '**21–22** = 둘째 접점, b 접점', '**95–96**(b) · **97–98**(a)', '11–12–14']) expect(c).toContain(s);
  });

  it('q5: 21–22 → 둘째 접점, b 접점', () => {
    const k = kind('21–22');
    expect(correct(quiz(L, 'DR08-q5'))).toBe(`${k.seq === 2 ? '둘째' : '?'} 접점, ${k.nc ? 'b 접점(NC)' : 'a 접점(NO)'}`);
  });

  it('직렬 래더: NC 정지 · NO 기동 · NO 유량 → 셋 다 닫혀야 코일', () => {
    // 접점이 닫혀 있나: NC 는 누르지 않을 때, NO 는 동작할 때
    const on = (stop: boolean, start: boolean, flow: boolean) => !stop && start && flow;
    const cases = [[false, true, true], [true, true, true], [false, false, true], [false, true, false]] as const;
    expect(cases.map(([a, b, c]) => on(a, b, c))).toEqual([true, false, false, false]);
    expect(correct(quiz(L, 'DR08-q7'))).toBe('정지 버튼 안 누름 AND 기동 버튼 누름 AND 유량 있음');
    has('정지 버튼을 안 누름 AND 기동 버튼을 누름 AND 물이 흐름');
  });

  it('ANSI 기호 짝: -| |- = a(NO), -|/|- = b(NC)', () => {
    has('a = -| |-, b = -|/|- (사선 = 평소 닫힘)');
    expect(correct(quiz(L, 'DR08-q2'))).toBe('b 접점(NC) — 평소 닫힘');
  });
});

// DR01 투상법과 선의 종류 — 본문·풀이·퀴즈·«왜?»의 숫자를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR01');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR01 에 «${s}» 없음`).toBe(true);
const f = (v: number, d: number) => v.toFixed(d);

describe('DR01 숫자 검산', () => {
  it('선 굵기 계열: 이웃 값 비 ≈ √2, 굵은 : 가는 = 2 : 1 (0.7 → 0.35, 0.5 → 0.25)', () => {
    const series = [0.13, 0.18, 0.25, 0.35, 0.5, 0.7, 1, 1.4, 2];
    for (let i = 1; i < series.length; i++) {
      const r = series[i] / series[i - 1];
      expect(Math.abs(r - Math.SQRT2), `${series[i - 1]}→${series[i]}`).toBeLessThan(0.07);
    }
    has('0.13 · 0.18 · 0.25 · 0.35 · 0.5 · 0.7 · 1 · 1.4 · 2 mm');
    expect(0.7 / 2).toBe(0.35); expect(0.5 / 2).toBe(0.25);
    has('0.7 mm 면 가는 선은 0.35 mm'); has('0.5 mm 면 0.25 mm');
    // q6: 정답 0.35, 오답 0.5(÷√2) · 1.4(×2) · 0.25
    const q = quiz(L, 'DR01-q6');
    expect(correct(q)).toBe(`${f(0.7 / 2, 2)} mm`);
    expect(f(0.7 / Math.SQRT2, 1)).toBe('0.5');
    expect(q.options.map((o) => o.text)).toEqual(['0.5 mm', `${0.7 * 2} mm`, '0.35 mm', '0.25 mm']);
  });

  it('A 용지 1 : √2 — r²/2 = 1, A4 297 ÷ 210 ≈ 1.414', () => {
    expect(f(297 / 210, 3)).toBe('1.414');
    has('297 ÷ 210 ≈ 1.414');
    expect(f(Math.SQRT2, 2)).toBe('1.41');
    has('√2 ≈ 1.41배');
  });

  it('cos: 0° → 1, 60° → 0.5, 90° → 0', () => {
    const c = (deg: number) => Math.cos((deg * Math.PI) / 180);
    expect(c(0)).toBe(1); expect(f(c(60), 3)).toBe('0.500'); expect(Math.abs(c(90))).toBeLessThan(1e-12);
    has('0°(나란함)면 1배, 60°면 0.5배, 90°(꼿꼿이 세움)면 0배');
  });

  it('등각 투상 축소율 √(2/3) ≈ 0.816, 세 축 120°', () => {
    expect(f(Math.sqrt(2 / 3), 3)).toBe('0.816');
    has('약 **0.816배**(√(2/3))');
    expect(360 / 3).toBe(120); expect(90 - 120 / 2).toBe(30);
    has('**서로 120°**'); has('수평에서 **30°**');
  });

  it('풀이·q7: 60 × 30 × 40 블록, φ20 관통 구멍 → 살 두께 깊이 5 · 가로 20 (오답 10·20·15)', () => {
    const ex = text(card(L, '두 장을 보고'));
    expect((30 - 20) / 2).toBe(5); expect((60 - 20) / 2).toBe(20);
    expect(ex).toContain('(30 − 20) ÷ 2 = 5 mm'); expect(ex).toContain('(60 − 20) ÷ 2 = 20 mm');
    expect(ex).toContain('30 × 40 직사각형');
    const q = quiz(L, 'DR01-q7');
    expect(correct(q)).toBe(`${(30 - 20) / 2} mm`);
    expect(q.options.map((o) => o.text)).toEqual(['5 mm', `${30 - 20} mm`, `${(60 - 20) / 2} mm`, `${30 / 2} mm`]);
  });

  it('투상법 정답 자리: q1 위 · q4 왼쪽(제1각법) · q5 외형선 · q3 1점 쇄선', () => {
    expect(correct(quiz(L, 'DR01-q1'))).toBe('정면도의 위');
    expect(correct(quiz(L, 'DR01-q4'))).toBe('정면도의 왼쪽');
    expect(correct(quiz(L, 'DR01-q5'))).toBe('외형선');
    expect(correct(quiz(L, 'DR01-q3'))).toBe('가는 1점 쇄선');
    has('외형선 → 숨은선 → 절단선 → 중심선 → 무게 중심선 → 치수 보조선');
  });
});

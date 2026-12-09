// DR10 배선도 — 4–20 mA 환산과 케이블 심선 계산을 다시 해 JSON 의 계산 줄·정답과 대조
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR10');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR10 에 «${s}» 없음`).toBe(true);
const r1 = (v: number) => Math.round(v * 10) / 10;
const pv = (mA: number, span: number) => ((mA - 4) / 16) * span; // 4–20 mA → 공학 단위

describe('DR10 4–20 mA 환산', () => {
  it('풀이 ①: 7.2 mA, 0–10 kPa → 0.20 → 2.0 kPa', () => {
    expect(r1(pv(7.2, 10))).toBe(2.0);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['20 − 4 = 16 mA', '7.2 − 4 = 3.2 mA', '3.2 ÷ 16 = 0.20 → 20 %', '0.20 × 10 kPa = 2.0 kPa']) expect(c).toContain(s);
  });
  it('q5: 13.6 mA → 6.0 kPa, 오답 6.8 · 4.8 · 8.5 는 각 실수의 값', () => {
    expect(correct(quiz(L, 'DR10-q5'))).toBe(`${pv(13.6, 10).toFixed(1)} kPa`);
    expect((13.6 / 20) * 10).toBeCloseTo(6.8, 9); // 4 mA 빼먹음
    expect(((13.6 - 4) / 20) * 10).toBeCloseTo(4.8, 9); // 폭 20
    expect((13.6 / 16) * 10).toBeCloseTo(8.5, 9); // 4 mA 안 뺌
    has('(13.6 − 4) ÷ 16 = 0.60 → 0.60 × 10 kPa = 6.0 kPa');
  });
  it('0 kPa = 4 mA, NE43 고장 하한 3.6 mA', () => {
    expect(pv(4, 10)).toBe(0);
    has('3.6 mA 이하');
  });
  it('반으로 가르기: 16곳 → 네 번', () => {
    expect(Math.log2(16)).toBe(4);
    has('정거장이 16곳이어도 네 번이면 한 곳으로 좁혀져요(2 × 2 × 2 × 2 = 16)');
  });
});

describe('DR10 케이블 심선', () => {
  it('풀이 ②: 2선식 4대, 12심 → 사용 8 · 예비 4', () => {
    const used = 4 * 2;
    expect([used, 12 - used]).toEqual([8, 4]);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['4대 × 2심 = 8심', '12 − 8 = 4심', '사용 8 · 예비 4']) expect(c).toContain(s);
  });
  it('q6: 16심, 2선식 5대 + 3선식 1대 → 예비 3 (오답 6 · 2 · 10)', () => {
    const spare = 16 - (5 * 2 + 3);
    expect(correct(quiz(L, 'DR10-q6'))).toBe(`${spare}심`);
    expect([16 - 5 * 2, 16 - (5 * 2 + 4), 16 - 6]).toEqual([6, 2, 10]);
    has('사용 = 5 × 2 + 3 = 13심 → 예비 = 16 − 13 = 3심');
  });
});

describe('DR10 전선 색(KEC 121.2)', () => {
  it('L1 갈색 · L2 검정 · L3 회색 · N 파랑 · PE 녹색-노랑', () => {
    has('L1 갈색 · L2 검정 · L3 회색 · N(중성선) 파랑 · 보호도체(PE) **녹색-노랑**');
    expect(correct(quiz(L, 'DR10-q3'))).toBe('녹색-노랑');
  });
});

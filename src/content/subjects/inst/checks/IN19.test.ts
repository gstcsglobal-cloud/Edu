import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN19');
const why = whyText(l);
const sum = l.cards.find((c) => c.kind === 'summary')!.body;
const opt = (id: string, i: number) => quiz(l, id).options[i].text;

// MooN: 독립 채널, 채널 하나의 확률 p 일 때 «M 개 이상» 이 일어날 확률
const atLeast = (m: number, n: number, p: number) => {
  let s = 0;
  const C = (a: number, b: number) => { let r = 1; for (let i = 0; i < b; i++) r = (r * (a - i)) / (i + 1); return r; };
  for (let k = m; k <= n; k++) s += C(n, k) * p ** k * (1 - p) ** (n - k);
  return s;
};

describe('IN19 인터록·알람·SIS — 숫자 검산', () => {
  it('알람 데드밴드: 80 − 2 = 78 °C', () => {
    expect(80 - 2).toBe(78);
    has(text(card(l, '좋은 알람의 세 조건')), 'H 알람 80 °C, 데드밴드 2 °C → 80 °C 에서 켜지고 **78 °C 아래**에서 꺼진다');
    expect(correct(quiz(l, 'IN19-q3'))).toBe('78 °C 아래');
  });

  it('풀이 ①: 못 지킴(위험 고장 q) 과 헛멈춤(s) — 1oo1·1oo2·2oo2·2oo3', () => {
    const q = 0.01, s = 0.1;
    // 못 지킴: MooN 은 (N − M + 1) 개 이상 위험 고장이면 못 지킨다
    expect(f(atLeast(2, 2, q), 4)).toBe('0.0001');            // 1oo2
    expect(f(atLeast(1, 2, q), 4)).toBe('0.0199');            // 2oo2
    expect(f(atLeast(2, 3, q), 6)).toBe('0.000298');          // 2oo3
    expect(f(3 * q * q - 2 * q ** 3, 6)).toBe('0.000298');
    // 헛멈춤: M 개 이상 헛신호면 선다
    expect(f(atLeast(1, 2, s), 2)).toBe('0.19');
    expect(f(atLeast(2, 2, s), 2)).toBe('0.01');
    expect(f(atLeast(2, 3, s), 3)).toBe('0.028');
    expect(f(0.01 / 0.000298, 0)).toBe('34');
    expect(f(0.1 / 0.028, 1)).toBe('3.6');
    const c = text(card(l, '풀이 ①'));
    for (const s2 of ['q² = 0.0001 · 헛멈춤(하나라도) = 1 − (1 − 0.1)² = 0.19', '1 − (1 − 0.01)² = 0.0199 · 헛멈춤(둘 다) = 0.1² = 0.01',
      '3q² − 2q³ = 0.000298 · 헛멈춤(둘 이상) = 3s² − 2s³ = 0.028', '0.000298 ÷ 0.01 ≈ 1/34 · 헛멈춤 0.1 ÷ 0.028 ≈ 1/3.6']) has(c, s2);
    has(sum, '2oo3 못 지킴 0.000298, 헛멈춤 0.028');
  });

  it('풀이 ②: 1 + 5 + 0.5 + 2 = 8.5 s ≤ 15 s · 지연 20 s → 23.5 s', () => {
    expect(1 + 5 + 0.5 + 2).toBe(8.5);
    expect(30 / 2).toBe(15);
    expect(1 + 20 + 0.5 + 2).toBe(23.5);
    const c = text(card(l, '풀이 ②'));
    for (const s of ['(1) 1 + 5 + 0.5 + 2 = 8.5 s', '기준 = 30 ÷ 2 = 15 s → 8.5 s ≤ 15 s → 만족', '(2) 1 + 20 + 0.5 + 2 = 23.5 s > 15 s']) has(c, s);
    expect(correct(quiz(l, 'IN19-q5'))).toBe('23.5 s 로 15 s 를 넘어 불만족');
    expect(1 + 0.5 + 2).toBe(3.5);
    expect(opt('IN19-q5', 0)).toBe('3.5 s 로 만족');
  });

  it('알람 성능: 180 ÷ 12 = 15 개/h, 15 ÷ 6 = 2.5배 (오답 180 ÷ 24 = 7.5, 180 ÷ 6 = 30)', () => {
    expect(180 / 12).toBe(15);
    expect(15 / 6).toBe(2.5);
    expect(180 / 24).toBe(7.5);
    expect(180 / 6).toBe(30);
    has(text(card(l, '알람 관리 — 수명 주기')), '180 ÷ 12 = **시간당 15 개** → 목표 6 개의 15 ÷ 6 = **2.5배**');
    expect(correct(quiz(l, 'IN19-q7'))).toBe('시간당 15 개 — 목표의 2.5배, 잦은 알람부터 합리화한다');
  });

  it('시험 범위율: C 1 → 0.005, C 0.8 → 0.004 + 0.010 = 0.014 (2.8배)', () => {
    const lam = 0.01, T = 1, life = 10;
    expect((lam * T) / 2).toBe(0.005);
    expect(f((0.8 * lam * T) / 2, 3)).toBe('0.004');
    expect(f((0.2 * lam * life) / 2, 3)).toBe('0.010');
    expect(f((0.8 * lam * T) / 2 + (0.2 * lam * life) / 2, 3)).toBe('0.014');
    expect(f(0.014 / 0.005, 1)).toBe('2.8');
    const c = text(card(l, 'SIL 을 계측 쪽에서'));
    for (const s of ['0.01 × 1 ÷ 2 = **0.005**', '0.8 × 0.01 × 1 ÷ 2 + 0.2 × 0.01 × 10 ÷ 2 = 0.004 + 0.010 = **0.014**', '**2.8배**']) has(c, s);
  });

  it('퀴즈 q4: 2oo3 ≈ 0.0003 (오답 3q = 0.03, q³ = 0.000001)', () => {
    expect(correct(quiz(l, 'IN19-q4'))).toBe('0.0003');
    expect(f(3 * 0.01, 2)).toBe('0.03');
    expect(f(0.01 ** 3, 6)).toBe('0.000001');
    expect([2, 3].map((i) => opt('IN19-q4', i))).toEqual(['0.03', '0.000001']);
    has(why, '3q² − 3q³');
  });
});

// SE10 숫자 검산 — 남은 운전 시간(기울기), 압력 지도 구간 차압, 넓이 ½ → 차압 4배, 처리량 정규화
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE10');

describe('SE10 파우더와 막힘 관리', () => {
  it('식 카드: (−50 − (−250)) ÷ 10 = 20일 · 오답 25·5·30', () => {
    expect((-50 - -250) / 10).toBe(20);
    const b = card(L, '남은 운전 시간').body;
    expect(b).toContain('남은 여유 = −50 − (−250) = 200 Pa');
    expect(b).toContain('200 ÷ 10 = **20일**');
    expect(correct(quiz(L, 'SE10-q3'))).toBe('20일');
    expect(-250 / -10).toBe(25);
    expect(-50 / -10).toBe(5);
    expect((250 + 50) / 10).toBe(30);
  });
  it('풀이 ①: 기울기 6 Pa/일, 180 Pa ÷ 6 = 30일, 40일차 경보, 33일차 정비 · 오답 40·43.3·13.3', () => {
    const slope = (-260 - -320) / 10;
    expect(slope).toBe(6);
    expect((-80 - -260) / slope).toBe(30);
    expect(10 + 30 - 7).toBe(33);
    const t = text(card(L, '풀이 ①'));
    for (const s of ['(−260 − (−320)) ÷ (10 − 0) = 60 ÷ 10 = 6 Pa/일', '−80 − (−260) = 180 Pa', '180 ÷ 6 = 30일 → 경보 예상 40일차', '40 − 7 = 33일차'])
      expect(t).toContain(s);
    expect(correct(quiz(L, 'SE10-q4'))).toBe('30일');
    expect((-80 - -320) / slope).toBe(40);
    expect((260 / 6).toFixed(1)).toBe('43.3');
    expect((80 / 6).toFixed(1)).toBe('13.3');
  });
  it('풀이 ②: 구간 차압 200·300·200 → 180·650·150 Pa, P2→P3 막힘', () => {
    const before = [-400, -600, -900, -1100];
    const now = [-170, -350, -1000, -1150];
    const d = (p: number[]) => [p[0] - p[1], p[1] - p[2], p[2] - p[3]];
    expect(d(before)).toEqual([200, 300, 200]);
    expect(d(now)).toEqual([180, 650, 150]);
    const grew = d(now).map((x, i) => x - d(before)[i]);
    expect(grew.indexOf(Math.max(...grew))).toBe(1); // P2→P3
    expect(now[0] > before[0] && now[1] > before[1]).toBe(true); // 앞쪽은 0 쪽으로
    expect(now[2] < before[2] && now[3] < before[3]).toBe(true); // 뒤쪽은 더 음으로
    const t = text(card(L, '풀이 ②'));
    for (const s of ['P1→P2 = 200, P2→P3 = 300, P3→P4 = 200 Pa', 'P1→P2 = −170 − (−350) = 180', 'P2→P3 = −350 − (−1,000) = 650', 'P3→P4 = −1,000 − (−1,150) = 150 Pa'])
      expect(t).toContain(s);
    expect(correct(quiz(L, 'SE10-q5')).startsWith('P2→P3')).toBe(true);
  });
  it('넓이 ½ → 속도 2배 → 차압 약 4배 (ΔP ∝ v², FL08)', () => {
    const v = 1 / 0.5;
    expect(v).toBe(2);
    expect(v ** 2).toBe(4);
    expect(card(L, '좁아질수록').body).toContain('약 **4배**');
    expect(correct(quiz(L, 'SE10-q7')).startsWith('약 4배')).toBe(true);
  });
  it('정규화: 6 Pa/일 ÷ 2천 장 = 9 ÷ 3천 장 = 3.0 Pa/1,000 장 · 하루 기울기 1.5배', () => {
    expect((6 / 2).toFixed(1)).toBe('3.0');
    expect((9 / 3).toFixed(1)).toBe('3.0');
    expect(9 / 6).toBe(1.5);
    const b = card(L, '부하로 나눠').body;
    expect(b).toContain('6 ÷ 2 = **3.0 Pa / 1,000 장**');
    expect(b).toContain('9 ÷ 3 = **3.0 Pa / 1,000 장**');
    expect(b).toContain('1.5배');
  });
  it('1 mmH2O = 9.80665 Pa ≈ 9.81 Pa', () => {
    expect((1e-3 * 1000 * 9.80665).toFixed(2)).toBe('9.81');
    expect(JSON.stringify(L)).toContain('1 mmH2O 는 약 9.81 Pa');
  });
});

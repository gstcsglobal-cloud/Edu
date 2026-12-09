import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN20');
const why = whyText(l);
const sum = l.cards.find((c) => c.kind === 'summary')!.body;
const opt = (id: string, i: number) => quiz(l, id).options[i].text;

describe('IN20 데이터 읽기 — 숫자 검산', () => {
  it('나이퀴스트: 4 s → 0.25 Hz → f_s > 0.5 Hz → 2 s 미만 · 5~10점이면 0.4~0.8 s', () => {
    expect(1 / 4).toBe(0.25);
    expect(2 * 0.25).toBe(0.5);
    expect(1 / 0.5).toBe(2);
    expect(4 / 10).toBe(0.4); expect(4 / 5).toBe(0.8);
    has(text(card(l, '샘플링 — 점으로')), '4 s 마다 한 번 출렁이는 압력(f = 0.25 Hz) → f_s > 0.5 Hz → **2 s 보다 짧은** 간격');
    expect(correct(quiz(l, 'IN20-q2'))).toBe('2 s 보다 짧게');
  });

  it('풀이 ①: 0.25 − 0.2 = 0.05 Hz → 20 s, 5 s 마다 위상 2.5π → 0.5π, 4점 = 20 s', () => {
    expect(f(Math.abs(0.25 - 0.2), 2)).toBe('0.05');
    expect(f(1 / Math.abs(0.25 - 0.2), 0)).toBe('20');
    expect(2 * 0.25 * 5).toBe(2.5);
    // 5 s 마다 찍은 4 s 사인파가 실제로 4점(20 s) 주기를 그린다
    const pts = [0, 1, 2, 3, 4].map((k) => Math.sin(2 * Math.PI * 0.25 * 5 * k).toFixed(3));
    expect(pts.map((v) => (v === '-0.000' ? '0.000' : v))).toEqual(['0.000', '1.000', '0.000', '-1.000', '0.000']);
    const c = text(card(l, '풀이 ①'));
    for (const s of ['f = 1 ÷ 4 = 0.25 Hz · f_s = 1 ÷ 5 = 0.2 Hz · 필요 f_s > 2 × 0.25 = 0.5 Hz', '|0.25 − 0.2| = 0.05 Hz → 1 ÷ 0.05 = 20 s', '2π × 0.25 × 5 = 2.5π']) has(c, s);
    expect(correct(quiz(l, 'IN20-q4'))).toBe('20 s');
  });

  it('풀이 ②: e^(−t/10) = 0.2 → t = 10 ln 5 = 16.1 s · 이동평균 (10 − 1) ÷ 2 = 4.5 s · 8.5 + 16.1 = 24.6 s', () => {
    expect(10 / 50).toBe(0.2);
    expect(f(10 * Math.log(5), 1)).toBe('16.1');
    expect(f(50 + 50 * (1 - Math.exp(-16.094379 / 10)), 1)).toBe('90.0');
    expect((10 - 1) / 2).toBe(4.5);
    expect(f(8.5 + 10 * Math.log(5), 1)).toBe('24.6');
    expect(f(50 + 50 * (1 - Math.exp(-1)), 1)).toBe('81.6');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['e^(−t/10) = 10 ÷ 50 = 0.2', 't = 10 × ln 5 = 16.1 s', '(10 − 1) ÷ 2 = 4.5 s']) has(c, s);
    has(why, '8.5 s 에 필터 16 s 가 더해지면 24.6 s');
    expect(correct(quiz(l, 'IN20-q5'))).toBe('16 s');
    has(quiz(l, 'IN20-q5').options[0].why, '81.6 %');
    has(sum, '10 × ln 5 = 16.1 s');
  });

  it('필터 α = 1 ÷ 11 ≈ 0.09', () => {
    expect(f(1 / (10 + 1), 2)).toBe('0.09');
    has(why, 'α = 1 ÷ 11 ≈ 0.09');
  });

  it('평균 저장: 20 × 5 ÷ 60 = 1.67 %', () => {
    expect(f((20 * 5) / 60, 2)).toBe('1.67');
    has(text(card(l, '기록이 숨기는 것')), '20 × 5 ÷ 60 = **1.67 %**');
    expect(correct(quiz(l, 'IN20-q6'))).toBe('약 1.7 %');
  });

  it('시간 동기: 10:02:10 − 1:40 = 10:00:30, 가스 차단 10:00:40 보다 10 s 먼저 · 보정 전 1분 30초', () => {
    const sec = (h: number, m: number, s: number) => h * 3600 + m * 60 + s;
    const fault = sec(10, 2, 10) - 100;
    expect(fault).toBe(sec(10, 0, 30));
    expect(sec(10, 0, 40) - fault).toBe(10);
    expect(sec(10, 2, 10) - sec(10, 0, 40)).toBe(90);
    has(text(card(l, '여러 신호의 선후')), '10:02:10 − 1:40 = **10:00:30**');
    expect(correct(quiz(l, 'IN20-q7'))).toBe('Fault 가 10:00:30 으로 가스 차단보다 10 s 먼저');
    expect(sec(10, 2, 10) + 100).toBe(sec(10, 3, 50));
    expect(opt('IN20-q7', 2).includes('10:03:50')).toBe(true);
  });

  it('이상 탐지: 50.0 ± 3 × 0.5 = 48.5~51.5 · 86,400 × 0.0027 ≈ 233', () => {
    expect(50.0 - 3 * 0.5).toBe(48.5);
    expect(50.0 + 3 * 0.5).toBe(51.5);
    expect(f(86400 * 0.0027, 0)).toBe('233');
    expect(f(1 - 0.9973, 4)).toBe('0.0027');
    const c = text(card(l, '이상 탐지 기초'));
    for (const s of ['**48.5~51.5 %**', '86,400 점 × 0.0027 ≈ **233 번**']) has(c, s);
  });
});

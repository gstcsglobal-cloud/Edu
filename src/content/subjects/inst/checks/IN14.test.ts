import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { has, f } from './_inst';

const l = load('IN14');
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
/** 탱크 ON/OFF 주기(min): 바닥 A m², 간격 dh m, 소비 qo·보충 qi L/min */
const period = (A: number, dh: number, qo: number, qi: number) => {
  const V = A * dh * 1000; // L
  return { V, down: V / qo, up: V / (qi - qo), T: V / qo + V / (qi - qo) };
};

describe('IN14 ON/OFF 제어 — 숫자 검산', () => {
  it('대칭형 두 점: 60 ∓ 4 ÷ 2 = 58 · 62 (q2 오답 56/64)', () => {
    expect(60 - 4 / 2).toBe(58);
    expect(60 + 4 / 2).toBe(62);
    const c = text(card(l, '두 점 정하기'));
    has(c, '60 − 4 ÷ 2 = **58 °C**'); has(c, '60 + 4 ÷ 2 = **62 °C**');
    expect(correct(quiz(l, 'IN14-q2'))).toBe('58 °C 켬, 62 °C 끔');
    expect(opt('IN14-q2', 0)).toBe('56 °C 켬, 64 °C 끔');
  });

  it('풀이 ①: 20 mm → 10 L, 1.0 + 0.5 = 1.5 min, 40 회/h, 960 회/일 · 100 mm → 50 L, 7.5 min, 8 회/h, 192 회/일', () => {
    const a = period(0.5, 0.02, 10, 30);
    expect(f(a.V, 0)).toBe('10');
    expect([a.down, a.up, a.T]).toEqual([1, 0.5, 1.5]);
    expect(60 / a.T).toBe(40);
    expect((60 / a.T) * 24).toBe(960);
    const b = period(0.5, 0.1, 10, 30);
    expect(f(b.V, 0)).toBe('50');
    expect([b.down, b.up, b.T]).toEqual([5, 2.5, 7.5]);
    expect(60 / b.T).toBe(8);
    expect((60 / b.T) * 24).toBe(192);
    const c = text(card(l, '풀이 ①'));
    for (const s of ['0.5 m² × 0.020 m = 0.010 m³ = 10 L', '10 ÷ 10 = 1.0 min · 올라가는 시간 = 10 ÷ (30 − 10) = 0.5 min', '1.0 + 0.5 = 1.5 min → 60 ÷ 1.5 = 40 회/h → 40 × 24 = 960 회/일', '0.5 × 0.100 = 0.050 m³ = 50 L', '50 ÷ 10 = 5.0 min · 50 ÷ 20 = 2.5 min → 주기 7.5 min → 60 ÷ 7.5 = 8 회/h → 192 회/일']) has(c, s);
  });

  it('q4: 40 mm → 20 L, 2.0 + 1.0 = 3.0 min (오답 0.67 = 20/30, 2.0, 1.0)', () => {
    const q = period(0.5, 0.04, 10, 30);
    expect(f(q.V, 0)).toBe('20');
    expect(q.T).toBe(3);
    expect(f(20 / 30, 2)).toBe('0.67');
    expect(correct(quiz(l, 'IN14-q4'))).toBe('3.0 min');
    has(quiz(l, 'IN14-q4').options[2].why, '20 ÷ 10 + 20 ÷ 20 = 2.0 + 1.0 = 3.0 min');
  });

  it('풀이 ②: 오름 40 mm/min, 내림 20 mm/min, 6 s → 4 mm·2 mm, 폭 26 mm · q6: 40 × 0.25 = 10 mm', () => {
    const up = ((30 - 10) / 1000 / 0.5) * 1000; // mm/min
    const dn = (10 / 1000 / 0.5) * 1000;
    expect(f(up, 0)).toBe('40'); expect(f(dn, 0)).toBe('20');
    expect(f(up * (6 / 60), 0)).toBe('4'); expect(f(dn * (6 / 60), 0)).toBe('2');
    expect(20 + 4 + 2).toBe(26);
    const c = text(card(l, '풀이 ②'));
    for (const s of ['0.020 m³/min ÷ 0.5 m² = 0.040 m/min = 40 mm/min', '0.010 m³/min ÷ 0.5 m² = 0.020 m/min = 20 mm/min', '40 × 0.1 = 4 mm · 아래쪽 = 20 × 0.1 = 2 mm', '20 + 4 + 2 = 26 mm']) has(c, s);
    expect(40 * (15 / 60)).toBe(10);
    expect(40 * 15).toBe(600);
    expect(f(40 / 15, 1)).toBe('2.7');
    expect(correct(quiz(l, 'IN14-q6'))).toBe('10 mm');
  });

  it('개폐 수명: 1,000,000 ÷ 960 = 1,041.7 일 ≈ 2.9 년 · ÷ 192 = 5,208.3 일 ≈ 14.3 년 · 시간 비례 8,640 회/일 → 116 일 (q7 오답 0.6 년)', () => {
    expect(f(1e6 / 960, 1)).toBe('1041.7');
    expect(f(1e6 / 960 / 365, 1)).toBe('2.9');
    expect(f(1e6 / 192, 1)).toBe('5208.3');
    expect(f(1e6 / 192 / 365, 1)).toBe('14.3');
    expect(f(1e6 / (192 * 24) / 365, 1)).toBe('0.6');
    expect((3600 / 10) * 24).toBe(8640);
    expect(f(1e6 / 8640, 0)).toBe('116');
    const c = text(card(l, '수명을 깎는다'));
    has(c, '1,000,000 ÷ 960 = 1,041.7 일 ≈ **2.9 년**');
    has(c, '1,000,000 ÷ 192 = 5,208.3 일 ≈ **14.3 년**');
    has(text(card(l, '시간 비례 제어와 PID')), '1,000,000 ÷ 8,640 = **약 116 일**');
    has(text(card(l, '시간 비례 제어와 PID')), '주기 10 s, 출력 40 % → 4 s 켬 + 6 s 끔');
    expect(correct(quiz(l, 'IN14-q7'))).toBe('약 14.3 년');
  });
});

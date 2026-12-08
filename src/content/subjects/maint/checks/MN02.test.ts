import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN02');
const all = allText(l);
const T = 20 * 8760;
const mtbf = T / 30;

describe('MN02 MTBF·MTTR·가용도 — 숫자 검산', () => {
  it('20대·1년·BM 30건: 175,200 대·h, MTBF 5,840 h(운전 기준 5,836), MTTR 4 h, A 99.93 %', () => {
    expect(T).toBe(175200);
    expect(mtbf).toBe(5840);
    expect((T - 120) / 30).toBe(5836);
    expect(120 / 30).toBe(4);
    const A = mtbf / (mtbf + 4);
    expect(fmt(A, 5)).toBe('0.99932');
    expect(fmt(A * 100, 2)).toBe('99.93');
    expect(30 / 20).toBe(1.5);
    expect(fmt(mtbf / 730, 1)).toBe('8.0'); // 약 8개월
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['175,200 대·h', '**5,840 h**', '**5,836 h**', '**4 h**', '**0.99932**', '1.5 회/대·년', '**0.884**', '292 h']) has(ex, s);
    has(text(card(l, '현장')), '**99.93 %**');
  });

  it('운전 기준과 달력 기준 차이 약 0.07 %', () => {
    expect(fmt((5840 - 5836) / 5840 * 100, 2)).toBe('0.07');
  });

  it('λ = 1/5,840 ≈ 0.000171 /h → × 8,760 = 1.5 /년', () => {
    expect(fmt(1 / mtbf, 6)).toBe('0.000171');
    expect(fmt((1 / mtbf) * 8760, 1)).toBe('1.5');
    has(all, '0.000171회/h × 8,760 h/년 = **1.5회/년**');
  });

  it('MTTR 24 h → A 99.59 %, 못 쓰는 몫 0.07 % → 0.41 %(약 6배), 대당 6 h → 36 h', () => {
    const A24 = mtbf / (mtbf + 24);
    expect(fmt(A24 * 100, 2)).toBe('99.59');
    const u4 = 1 - mtbf / (mtbf + 4), u24 = 1 - A24;
    expect(fmt(u4 * 100, 2)).toBe('0.07');
    expect(fmt(u24 * 100, 2)).toBe('0.41');
    expect(Math.round(u24 / u4)).toBe(6);
    expect(1.5 * 4).toBe(6); expect(1.5 * 24).toBe(36);
    has(all, '5,840 ÷ 5,864 ≈ **99.59 %**'); has(all, '약 6배'); has(all, '6시간에서 36시간');
  });

  it('R(720 h) = e^(−0.123) ≈ 0.884 · R(MTBF) = e^(−1) ≈ 0.368 · q6 오답 87.7 / 12.3 / 11.6', () => {
    expect(fmt(720 / mtbf, 3)).toBe('0.123');
    expect(fmt(Math.exp(-720 / mtbf), 3)).toBe('0.884');
    expect(fmt(Math.exp(-1) * 100, 1)).toBe('36.8');
    has(all, '**약 36.8 %**'); has(all, '≈ **0.368**');
    const q = quiz(l, 'MN02-q6');
    expect(correct(q)).toBe('약 88.4 %');
    expect(fmt((1 - 720 / mtbf) * 100, 1)).toBe('87.7');
    expect(fmt((1 - Math.exp(-720 / mtbf)) * 100, 1)).toBe('11.6');
    has(q.options[1].text, '87.7'); has(q.options[3].text, '12.3'); has(q.options[3].why, '11.6');
  });

  it('한 달 복구 → 1년의 약 8 %', () => {
    expect(Math.round(720 / 8760 * 100)).toBe(8);
  });

  it('q2: 996/(996+4) = 99.6 % · 오답 99.2 / 0.4 / 249', () => {
    expect(fmt(996 / 1000 * 100, 1)).toBe('99.6');
    expect(fmt(992 / 1000 * 100, 1)).toBe('99.2');
    expect(996 / 4).toBe(249);
    const q = quiz(l, 'MN02-q2');
    expect(correct(q)).toBe('99.6 %');
    has(q.options[1].text, '99.2 %'); has(q.options[1].why, '0.992'); has(q.options[2].text, '0.4 %');
    has(q.options[3].text, '249');
  });

  it('q3: 5,840 h · 오답 292 / 1.5 / 13,140', () => {
    expect(Math.round(8760 / 30)).toBe(292);
    expect(8760 * 30 / 20).toBe(13140);
    expect(correct(quiz(l, 'MN02-q3'))).toBe('5,840 h');
  });

  it('직렬 0.95·0.98·0.99 → 0.922 · 평균 0.973 · 병렬식 0.99999 · 병렬 0.9 두 대 0.99', () => {
    expect(fmt(0.95 * 0.98 * 0.99, 3)).toBe('0.922');
    expect(fmt((0.95 + 0.98 + 0.99) / 3, 3)).toBe('0.973');
    expect(fmt(1 - 0.05 * 0.02 * 0.01, 5)).toBe('0.99999');
    expect(fmt(1 - 0.1 * 0.1, 2)).toBe('0.99');
    expect(correct(quiz(l, 'MN02-q4'))).toBe('약 0.922');
    has(all, '≈ **0.922**'); has(all, '= **0.99**');
  });

  it('풀이 ②: 직렬 λ 합 → MTBF 5,000 h · 오답 50,000 / 16,667 / 10,000', () => {
    const lam = 1 / 10000 + 1 / 20000 + 1 / 20000;
    expect(fmt(lam, 4)).toBe('0.0002');
    expect(Math.round(1 / lam)).toBe(5000);
    expect(10000 + 20000 + 20000).toBe(50000);
    expect(Math.round(50000 / 3)).toBe(16667);
    has(text(card(l, '풀이 ②')), '**5,000 h**');
    expect(correct(quiz(l, 'MN02-q5'))).toBe('5,000 h');
  });

  it('공통 원인 β = 0.1: 0.000081 + 0.001 = 0.001081, 독립 0.0001 의 약 11배, 단일 0.01 대비 약 9배', () => {
    const q = 0.01, b = 0.1;
    const indep = q * q;
    const sys = ((1 - b) * q) ** 2 + b * q;
    expect(fmt(((1 - b) * q) ** 2, 6)).toBe('0.000081');
    expect(fmt(sys, 6)).toBe('0.001081');
    expect(fmt(indep, 4)).toBe('0.0001');
    expect(Math.round(sys / indep)).toBe(11);
    expect(Math.round(q / sys)).toBe(9);
    has(all, '**0.001081**'); has(all, '약 **11배**'); has(all, '약 9배');
  });

  it('적은 건수: 1만 시간에 1건 → 10,000 h, 2건 → 5,000 h (한 건 차이로 두 배)', () => {
    expect(10000 / 1).toBe(10000); expect(10000 / 2).toBe(5000);
    has(all, '고장 1건이면 MTBF 10,000 h, 2건이면 5,000 h');
  });
});

import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA21');
const PI = Math.PI;

describe('MA21 진동과 파동 — 숫자 검산', () => {
  it('주기·주파수: 60 Hz → 16.7 ms · 50 Hz → 20 ms · 2,400 rpm → 40 Hz · 25 ms · 오답 50·2·144,000·251', () => {
    expect(fx(1000 / 60, 1)).toBe('16.7'); expect(1000 / 50).toBe(20); expect(2400 / 60).toBe(40); expect(1000 / 40).toBe(25);
    expect(2400 * 60).toBe(144000); expect(fx(2 * PI * 40, 0)).toBe('251'); expect(0.02 * 1000).toBe(20);
    has('T = 1 ÷ 60 = 0.0167 s = **16.7 ms**'); has('2,400 ÷ 60 = **40 Hz**, 주기 1 ÷ 40 = **25 ms**');
    ans('MA21-q1', '20 ms'); opt('MA21-q1', '50 ms'); opt('MA21-q1', '16.7 ms'); opt('MA21-q1', '2 ms');
    ans('MA21-q2', '40 Hz'); opt('MA21-q2', '2,400 Hz'); opt('MA21-q2', '144,000 Hz'); opt('MA21-q2', '251 Hz');
    has('2π × 40 = 251');
  });
  it('시계추 1 m: 2π√(1/9.80665) ≈ 2.0 s', () => {
    expect(fx(2 * PI * Math.sqrt(1 / 9.80665), 1)).toBe('2.0');
    inWhy('2π√(1 ÷ 9.80665) ≈ **2.0 s**');
  });
  it('파장: 343 m/s → 1 kHz 0.343 m · 100 Hz 3.43 m · 20 Hz 17 m · 20 kHz 17 mm · 500 Hz 0.686 · 오답 1.46 · 171,500', () => {
    expect(343 / 1000).toBe(0.343); expect(343 / 100).toBe(3.43); expect(fx(343 / 20, 0)).toBe('17'); expect(fx(343 / 20000 * 1000, 0)).toBe('17');
    expect(343 / 500).toBe(0.686); expect(fx(500 / 343, 2)).toBe('1.46'); expect(343 * 500).toBe(171500);
    has('343 ÷ 1,000 = **0.343 m**'); has('343 ÷ 100 = **3.43 m**'); has('343 ÷ 20 ≈ 17 m ~ 343 ÷ 20,000 ≈ 0.017 m(17 mm)');
    ans('MA21-q5', '0.686 m'); opt('MA21-q5', '1.46 m'); opt('MA21-q5', '0.343 m'); opt('MA21-q5', '171,500 m');
    expect(1480 / 343).toBeGreaterThan(4); inWhy('**1,480 m/s**(20 °C)로 공기의 4배가 넘고');
  });
  it('실효값: 6.36 × 0.707 = 4.50 · 4.5 rms → 6.36 peak → 12.7 pk-pk · 2.83 · 7.07 → 5.00 · 오답 10.0·3.54·14.1', () => {
    expect(fx(6.36 * 0.707, 2)).toBe('4.50'); expect(fx(4.5 * Math.SQRT2, 2)).toBe('6.36'); expect(fx(2 * 6.36, 1)).toBe('12.7'); expect(fx(2 * Math.SQRT2, 2)).toBe('2.83');
    expect(fx(7.07 / Math.SQRT2, 2)).toBe('5.00'); expect(fx(7.07 * Math.SQRT2, 1)).toBe('10.0'); expect(fx(7.07 / 2, 2)).toBe('3.54'); expect(fx(7.07 * 2, 1)).toBe('14.1');
    has('6.36 × 0.707 = **4.50 mm/s rms**'); has('4.5 × 1.414 = **6.36 mm/s** → pk-pk **12.7 mm/s**'); has('≈ **2.83 × 실효값**');
    ans('MA21-q3', '5.00 mm/s'); opt('MA21-q3', '10.0 mm/s'); opt('MA21-q3', '3.54 mm/s'); opt('MA21-q3', '14.1 mm/s');
  });
  it('파고율: 사인 1.414 · 삼각 0.577·1.732 · 반주기 평균 0.637', () => {
    expect(fx(Math.SQRT2, 3)).toBe('1.414'); expect(fx(Math.sqrt(1 / 3), 3)).toBe('0.577'); expect(fx(Math.sqrt(3), 3)).toBe('1.732'); expect(fx(2 / PI, 3)).toBe('0.637');
    has('사인파 **1.414** · 네모파 **1.0** · 삼각파 **1.732**'); inWhy('최댓값 × √(1 ÷ 3) = 0.577 × 최댓값, 파고율 = √3 = 1.732');
  });
  it('풀이 ①: 320 Hz · 343 ÷ 320 = 1.07 m · 1.07 × 320 ≈ 343', () => {
    expect(8 * 40).toBe(320); expect(fx(343 / 320, 2)).toBe('1.07'); expect(Math.abs(1.07 * 320 - 343)).toBeLessThan(1);
    has('(나) 날개 통과 = 8 × 40 = 320 Hz'); has('(다) λ = 343 ÷ 320 = 1.07 m'); has('(라) 최댓값 = 4.5 × 1.414 = 6.36 mm/s, pk-pk = 2 × 6.36 = 12.7 mm/s');
  });
  it('공진: √(10⁶/250) = 63.2 rad/s → 10.1 Hz · 604 rpm · √2배 14.2 Hz · 40 Hz ≈ 4배', () => {
    const w = Math.sqrt(1e6 / 250), f = w / (2 * PI);
    expect(fx(w, 1)).toBe('63.2'); expect(fx(f, 1)).toBe('10.1'); expect(fx(f * 60, 0)).toBe('604'); expect(fx(Math.SQRT2 * f, 1)).toBe('14.2'); expect(fx(40 / f, 0)).toBe('4');
    has('√(1.0×10⁶ ÷ 250) = √4,000 = 63.2 rad/s → fₙ = 63.2 ÷ 2π = **10.1 Hz**(약 604 rpm)'); has('(여기선 14.2 Hz)');
  });
  it('맥놀이: 40.0 − 39.5 = 0.5 Hz → 2 s · 1.0 ~ 5.0 · 퀴즈 0.4 Hz → 2.5 s · 오답 59.6 → 0.017 · 29.8 → 0.034', () => {
    expect(2370 / 60).toBe(39.5); expect(40 - 39.5).toBe(0.5); expect(1 / 0.5).toBe(2); expect(3 + 2).toBe(5); expect(3 - 2).toBe(1);
    expect(fx(30.0 - 29.6, 1)).toBe('0.4'); expect(fx(1 / 0.4, 1)).toBe('2.5'); expect(fx(1 / 59.6, 3)).toBe('0.017'); expect(fx(1 / 29.8, 3)).toBe('0.034');
    has('f₁ = 2,400 ÷ 60 = 40.0 Hz, f₂ = 2,370 ÷ 60 = 39.5 Hz'); has('|f₁ − f₂| = 40.0 − 39.5 = 0.5 Hz'); has('맥놀이 주기 = 1 ÷ 0.5 = 2 s');
    has('3.0 + 2.0 = 5.0 mm/s'); has('3.0 − 2.0 = 1.0 mm/s');
    ans('MA21-q6', '2.5 s'); opt('MA21-q6', '0.4 s'); opt('MA21-q6', '59.6 Hz'); opt('MA21-q6', '29.8 Hz');
  });
  it('dB: +3 dB(10 log 2) · −6 dB(20 log 2) · 20 log √2 = 3', () => {
    expect(fx(10 * Math.log10(2), 0)).toBe('3'); expect(fx(20 * Math.log10(2), 0)).toBe('6'); expect(fx(20 * Math.log10(Math.SQRT2), 0)).toBe('3');
    has('10 log 2 = **+3 dB**(85 → 88 dB'); has('20 log 2 = **−6 dB**');
  });
  it('푸리에: 4/π = 1.27 · 0.42 · 0.25 · Δf 0.5 Hz → 2 s', () => {
    expect(fx(4 / PI, 2)).toBe('1.27'); expect(fx(4 / PI / 3, 2)).toBe('0.42'); expect(fx(4 / PI / 5, 2)).toBe('0.25'); expect(1 / 0.5).toBe(2);
    has('성분 크기 **1.27 · 0.42 · 0.25**'); has('1 ÷ 0.5 = **2 s**');
  });
  it('개념 문항 정답', () => {
    ans('MA21-q4', '떨림(에너지)'); ans('MA21-q7', '기동·정지 때 10 Hz'); ans('MA21-q8', '베어링 초기 결함');
  });
});

import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA15');
const { PI, exp, log: ln } = Math;
const leak = (VL: number, dPa: number, ts: number) => (VL / 1000) * dPa / ts; // Pa·m³/s

describe('MA15 미분 직관 — 숫자 검산', () => {
  it('120 km ÷ 2 h = 60 km/h · 106 − 100 = 6 → 0.2 kPa/min · 오답 6 · 5 · 3.53', () => {
    expect(120 / 2).toBe(60); expect(fx((106 - 100) / 30, 1)).toBe('0.2'); expect(30 / 6).toBe(5); expect(fx(106 / 30, 2)).toBe('3.53');
    has('120 ÷ 2 = **60 km/h**'); has('(106 − 100) ÷ 30 = 6 ÷ 30 = **0.2 kPa/min**');
    ans('MA15-q1', '0.2 kPa/min'); opt('MA15-q1', '6 kPa/min'); opt('MA15-q1', '5 kPa/min'); opt('MA15-q1', '3.53 kPa/min');
    ans('MA15-q2', '0'); ans('MA15-q4', '줄어드는 중');
  });
  it('x² 기울기: 6.1 → 6.01 → 6 · x³ at 2 = 12 · 오답 8 · 6 · 24 · 2ˣ → 0.693', () => {
    const d = (h: number) => ((3 + h) ** 2 - 9) / h;
    expect(fx(d(0.1), 2)).toBe('6.10'); expect(fx(d(0.01), 3)).toBe('6.010'); expect(fx(3.1 ** 2, 2)).toBe('9.61'); expect(fx(3.01 ** 2, 4)).toBe('9.0601');
    has('(3.1² − 3²) ÷ 0.1 = (9.61 − 9) ÷ 0.1 = **6.1**'); has('(3.01² − 3²) ÷ 0.01 = 0.0601 ÷ 0.01 = **6.01**');
    expect(3 * 2 ** 2).toBe(12); expect(2 ** 3).toBe(8); expect(3 * 2).toBe(6); expect(3 * 2 ** 3).toBe(24); expect(fx(ln(2), 3)).toBe('0.693');
    inWhy('0.693 × 2ˣ');
    ans('MA15-q5', '12'); opt('MA15-q5', '8'); opt('MA15-q5', '6'); opt('MA15-q5', '24');
  });
  it('리크: 10 L·2 kPa·10 min → 3.33 Pa/s, 0.0333 Pa·m³/s, 0.333 mbar·L/s · 오답 33.3 · 20 · 2.0', () => {
    expect(fx(2000 / 600, 2)).toBe('3.33'); expect(fx(leak(10, 2000, 600), 4)).toBe('0.0333'); expect(fx(leak(10, 2000, 600) * 10, 3)).toBe('0.333');
    expect(0.01 * 1000).toBe(10); // 1 Pa·m³ = 0.01 mbar × 1,000 L
    expect(fx(10 * 2000 / 600, 1)).toBe('33.3'); expect(0.010 * 2000).toBe(20); expect(fx(0.010 * 2000 / 10, 1)).toBe('2.0');
    has('ΔP/Δt = 2,000 ÷ 600 = **3.33 Pa/s**'); has('Q = 0.010 × 3.33 = **0.0333 Pa·m³/s**'); has('1 Pa·m³/s = **10 mbar·L/s** → **0.333 mbar·L/s**');
    inWhy('1 Pa·m³ = 0.01 × 1,000 = 10 mbar·L');
    ans('MA15-q3', '0.0333 Pa·m³/s'); opt('MA15-q3', '33.3 Pa·m³/s'); opt('MA15-q3', '20 Pa·m³/s'); opt('MA15-q3', '2.0 Pa·m³/s');
  });
  it('온도: 1/293 = 0.34 % · 500 kPa → 1.7 kPa', () => {
    expect(fx(100 / 293.15, 2)).toBe('0.34'); expect(fx(500 / 293.15, 1)).toBe('1.7');
    inWhy('압력이 약 0.34 % 올라요'); inWhy('1 °C에 약 1.7 kPa');
  });
  it('e^(−t/τ) 시작 기울기 −1/τ, 접선이 t = τ에서 0 · 1차계 해 검산 · τ ≈ 60 ÷ 2 = 30 s', () => {
    const tau = 7, h = 1e-6; const y = (t: number) => exp(-t / tau);
    expect((y(h) - y(0)) / h).toBeCloseTo(-1 / tau, 5); expect(1 + (-1 / tau) * tau).toBe(0);
    const K = 2, u = 3, Y = (t: number) => K * u * (1 - exp(-t / tau));
    for (const t of [0.5, 3, 10]) { const dy = (Y(t + h) - Y(t - h)) / (2 * h); expect(tau * dy + Y(t)).toBeCloseTo(K * u, 5); }
    expect(60 / 2).toBe(30);
    has('시작점(t = 0) 기울기 = **−1/τ**'); has('**정확히 t = τ에서 0**'); has('τ ≈ 60 ÷ 2 = **30 s**');
    has('τ·dy/dt + y = K·u·e^(−t/τ) + K·u − K·u·e^(−t/τ) = **K·u** ✓');
  });
  it('풀이 ①: 50 L · 60 Pa / 300 s = 0.20 Pa/s → 0.010 Pa·m³/s = 0.10 mbar·L/s · q6: 0.002 · 오답 2 · 0.12 · 0.6', () => {
    expect(70 - 10).toBe(60); expect(fx(60 / 300, 2)).toBe('0.20'); expect(fx(leak(50, 60, 300), 3)).toBe('0.010'); expect(fx(leak(50, 60, 300) * 10, 2)).toBe('0.10');
    has('ΔP = 70 − 10 = 60 Pa, Δt = 5 min = 300 s'); has('ΔP/Δt = 60 ÷ 300 = 0.20 Pa/s'); has('Q = 0.050 × 0.20 = 0.010 Pa·m³/s'); has('× 10 → 0.10 mbar·L/s');
    expect(fx(leak(20, 30, 300), 3)).toBe('0.002'); expect(fx(20 * 30 / 300, 0)).toBe('2'); expect(fx(0.02 * 30 / 5, 2)).toBe('0.12'); expect(fx(0.02 * 30, 1)).toBe('0.6');
    ans('MA15-q6', '0.002 Pa·m³/s'); opt('MA15-q6', '2 Pa·m³/s'); opt('MA15-q6', '0.12 Pa·m³/s'); opt('MA15-q6', '0.6 Pa·m³/s');
  });
  it('풀이 ②: η = 0.016Q − 0.0001Q² → Q 80, η 0.64 · Q 40·120 → 0.48 · Q 160 → 0 · q7 기울기 0.008', () => {
    const eta = (q: number) => 0.016 * q - 0.0001 * q * q, deta = (q: number) => 0.016 - 0.0002 * q;
    expect(0.016 / 0.0002).toBeCloseTo(80, 9); expect(eta(80)).toBeCloseTo(0.64, 12); expect(fx(0.016 * 80, 2)).toBe('1.28');
    expect(eta(40)).toBeCloseTo(0.48, 12); expect(eta(120)).toBeCloseTo(0.48, 12); expect(eta(160)).toBeCloseTo(0, 12); expect(deta(40)).toBeCloseTo(0.008, 12);
    has('꼭대기: 0.016 − 0.0002Q = 0 → Q = 0.016 ÷ 0.0002 = 80 L/min'); has('η = 0.016 × 80 − 0.0001 × 80² = 1.28 − 0.64 = 0.64 → 64 %');
    has('Q = 40 → 0.64 − 0.16 = 0.48, Q = 120 → 1.92 − 1.44 = 0.48');
    ans('MA15-q7', '80'); opt('MA15-q7', '160'); opt('MA15-q7', '40'); opt('MA15-q7', '0.016');
  });
  it('잡음: 0.2 kPa/s ÷ 0.00333 = 60배 · 0.2 ÷ 600 = 0.00033 → 10 % · 2π·10·0.1 = 6.28, 2π·0.01·10 = 0.628 → 10배', () => {
    const trueSlope = 2 / 600; // kPa/s
    expect(fx(trueSlope, 5)).toBe('0.00333'); expect(fx(0.2 / trueSlope, 0)).toBe('60'); expect(fx(0.2 / 600, 5)).toBe('0.00033');
    expect(fx((0.2 / 600) / trueSlope * 100, 0)).toBe('10');
    expect(fx(2 * PI * 10 * 0.1, 2)).toBe('6.28'); expect(fx(2 * PI * 0.01 * 10, 3)).toBe('0.628'); expect(fx((2 * PI * 10 * 0.1) / (2 * PI * 0.01 * 10), 0)).toBe('10');
    expect(0.1 / 10).toBe(0.01);
    has('기울기 오차 최대 **0.2 kPa/s** — 참 기울기의 **60배**'); has('0.2 ÷ 600 = 0.00033 kPa/s — 참값의 약 **10 %**');
    has('2π × 10 × 0.1 = **6.28/s**'); has('2π × 0.01 × 10 = **0.628/s**');
    ans('MA15-q8', '직선 맞춤·필터'); opt('MA15-q8', '바로 앞 값과의 차');
  });
});

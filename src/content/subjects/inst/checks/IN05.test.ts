import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN05');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i];

/** K형 기준 함수(ITS-90, 0~1,372 °C, 냉접점 0 °C) — NIST Monograph 175. E 는 mV */
const C = [-0.176004136860e-1, 0.389212049750e-1, 0.185587700320e-4, -0.994575928740e-7, 0.318409457190e-9,
  -0.560728448890e-12, 0.560750590590e-15, -0.320207200030e-18, 0.971511471520e-22, -0.121047212750e-25];
const EK = (t: number) => C.reduce((s, c, i) => s + c * t ** i, 0) + 0.1185976 * Math.exp(-0.1183432e-3 * (t - 126.9686) ** 2);
/** 기전력 → 온도(이분법) */
const TK = (e: number) => { let lo = 0, hi = 1372; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (EK(m) < e) lo = m; else hi = m; } return lo; };

describe('IN05 열전대 — 숫자 검산', () => {
  it('K형 표: 25 °C 1.000 · 30 °C 1.203 · 35 °C 1.407 · 60 °C 2.436 · 100 °C 4.096 · 500 °C 20.644 · 600 °C 24.905 · 800 °C 33.275 mV', () => {
    const tbl: [number, string][] = [[25, '1.000'], [30, '1.203'], [35, '1.407'], [60, '2.436'], [100, '4.096'], [500, '20.644'], [600, '24.905'], [800, '33.275']];
    for (const [t, e] of tbl) expect(f(EK(t), 3), `${t} °C`).toBe(e);
    const c = text(card(l, 'K형 기전력'));
    for (const s of ['25 °C → **1.000 mV**', '100 °C → **4.096 mV**', '800 °C → **33.275 mV**', '33.275 − 1.000 = **32.275 mV**']) has(c, s);
  });

  it('감도: 0~100 °C 평균 40.96, 25 °C 근처 40.5, 800 °C 근처 41.0 μV/°C · 1.5 V ÷ 41 μV ≈ 3만 7천', () => {
    expect(f(EK(100) / 100 * 1000, 2)).toBe('40.96');
    expect(f((EK(26) - EK(24)) / 2 * 1000, 1)).toBe('40.5');
    expect(f((EK(801) - EK(799)) / 2 * 1000, 1)).toBe('41.0');
    has(text(card(l, 'K형 기전력')), '약 40.96 μV/°C');
    has(why, '약 40.5, 800 °C 근처 약 41.0 μV/°C');
    expect(Math.round(1.5 / 41e-6 / 1000)).toBe(37);
    has(why, '약 3만 7천분의 1');
  });

  it('풀이 ①: 32.275 mV → 무보상 775.7 °C · 단자 35 °C 를 25 °C 로 보상 → 32.868 mV → 790.1 °C', () => {
    const e = EK(800) - EK(25);
    expect(f(e, 3)).toBe('32.275');
    expect(f(TK(e), 1)).toBe('775.7');
    const e3 = EK(800) - EK(35);
    expect(f(e3, 3)).toBe('31.868');
    expect(f(e3 + EK(25), 3)).toBe('32.868');
    expect(f(TK(e3 + EK(25)), 1)).toBe('790.1');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['E(800) − E(25) = 33.275 − 1.000 = 32.275 mV', '약 775.7 °C', '33.275 − 1.407 = 31.868 mV', '31.868 + 1.000 = 32.868 mV', '약 790.1 °C']) has(c, s);
  });

  it('풀이 ②·q5: 극성 반대 30.403 mV → 730.5 °C, 오차 −2.872 mV ≈ −70 °C · 구리선 31.839 mV → 765.1 °C', () => {
    const rev = EK(800) - EK(60) - (EK(60) - EK(25)) + EK(25);
    expect(f(rev, 3)).toBe('30.403');
    expect(f(TK(rev), 1)).toBe('730.5');
    expect(f(-2 * (EK(60) - EK(25)), 3)).toBe('-2.872');
    expect(Math.round(2.872 / 0.041)).toBe(70);
    const cu = EK(800) - EK(60) + EK(25);
    expect(f(cu, 3)).toBe('31.839');
    expect(f(TK(cu), 1)).toBe('765.1');
    expect(Math.round(800 - TK(cu))).toBe(35);
    const c = text(card(l, '풀이 ②'));
    for (const s of ['33.275 − 2.436 − (2.436 − 1.000) + 1.000 = 30.403 mV', '−2 × (2.436 − 1.000) = −2.872 mV', '≈ −70 °C', '약 730.5 °C', '33.275 − 2.436 + 1.000 = 31.839 mV', '약 765.1 °C']) has(c, s);
    expect(correct(quiz(l, 'IN05-q5'))).toBe('약 70 °C 낮게 읽는다');
    has(opt('IN05-q5', 2).why, '−2 × (2.436 − 1.000) = −2.872 mV');
    expect(opt('IN05-q5', 1).text).toBe('약 35 °C 낮게 읽는다');
  });

  it('q2: 41 μV × 500 = 20.5 mV (표 20.644) · 오답 2.05 · 205 · 0.0205', () => {
    expect(f(41 * 500 / 1000, 1)).toBe('20.5');
    expect(correct(quiz(l, 'IN05-q2'))).toBe('약 20.5 mV');
    has(opt('IN05-q2', 1).why, '20.644 mV');
    expect(f(41 * 500 / 10000, 2)).toBe('2.05');
    expect(f(41 * 500 / 100, 0)).toBe('205');
    expect(f(41 * 500 / 1e6, 4)).toBe('0.0205');
    expect([0, 2, 3].map((i) => opt('IN05-q2', i).text)).toEqual(['약 2.05 mV', '약 205 mV', '약 0.0205 mV']);
  });

  it('q4: 24.905 − 1.203 = 23.702 mV · 오답 24.905 · 26.108 · 1.203', () => {
    expect(f(EK(600) - EK(30), 3)).toBe('23.702');
    expect(f(24.905 + 1.203, 3)).toBe('26.108'); expect(f(24.905 - 1.203, 3)).toBe('23.702'); // 문제에 준 표 값으로
    expect(correct(quiz(l, 'IN05-q4'))).toBe('23.702 mV');
    expect([0, 1, 2].map((i) => opt('IN05-q4', i).text)).toEqual(['24.905 mV', '26.108 mV', '1.203 mV']);
  });

  it('q7: 2급 800 °C → max(2.5, 0.0075×800 = 6.0) · 1급 3.2 · 오답 60', () => {
    expect(f(Math.max(2.5, 0.0075 * 800), 1)).toBe('6.0');
    expect(f(0.004 * 800, 1)).toBe('3.2');
    expect(f(0.075 * 800, 0)).toBe('60');
    expect(correct(quiz(l, 'IN05-q7'))).toBe('±6.0 °C');
    has(opt('IN05-q7', 3).why, '0.0075 × 800 = 6.0 °C');
  });

  it('1차 지연 63.2 · 95.0 · 99.3 %, e⁻¹ ≈ 0.368 · 경사 10 °C/min × 30 s = 5 °C', () => {
    expect(f((1 - Math.exp(-1)) * 100, 1)).toBe('63.2');
    expect(f((1 - Math.exp(-3)) * 100, 1)).toBe('95.0');
    expect(f((1 - Math.exp(-5)) * 100, 1)).toBe('99.3');
    expect(f(Math.exp(-1), 3)).toBe('0.368');
    expect((10 / 60) * 30).toBe(5);
    const c = text(card(l, '응답 시간'));
    for (const s of ['**63.2 %**', '**95.0 %**', '**99.3 %**', 'τ = 30 s → 약 **5 °C**']) has(c, s);
    has(why, 'e⁻¹ ≈ 0.368');
  });

  it('복사 오차: 800 °C 접점, 600 °C 벽, h 250, ε 0.8 → 약 135 K, 가스 약 935 °C', () => {
    const s = 5.670374419e-8;
    const Tj = 800 + 273.15, Tw = 600 + 273.15;
    const d = (0.8 * s * (Tj ** 4 - Tw ** 4)) / 250;
    expect(Math.round(d)).toBe(135);
    expect(Math.round(800 + d)).toBe(935);
    const c = text(card(l, '복사 오차'));
    for (const s2 of ['T가스 − T접점 ≈ **135 K**', '약 935 °C', '1,073.15 K', '873.15 K']) has(c, s2);
  });
});

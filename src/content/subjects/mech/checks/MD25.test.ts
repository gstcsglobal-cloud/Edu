// MD25 진동 기초 — 정적 처짐 fₙ, 진동 증폭률·전달률, 불평형 힘, 방진 고무 선정, 로그 감쇠·반치폭 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD25');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const G_MM = 9806.65; // mm/s² (표준 중력 가속도)
const C = Math.sqrt(G_MM) / (2 * Math.PI); // ≈ 15.76 — fₙ(Hz) = C ÷ √δ(mm)
const fnD = (d: number) => 15.76 / Math.sqrt(d);
const M = (r: number, z: number) => 1 / Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2);
const TR = (r: number, z: number) => Math.sqrt(1 + (2 * z * r) ** 2) * M(r, z);
const w = (rpm: number) => (2 * Math.PI * rpm) / 60;

describe('MD25 숫자 검산', () => {
  it('정적 처짐 상수 15.76 · 3 mm → 9.10 Hz · 4 mm → 7.88 Hz · MD17 946/60', () => {
    expect(n(C, 2)).toBe('15.76');
    const t = text(card(L, '눌린 길이로 바로'));
    expect(t).toContain(`15.76 ÷ √3 = **${n(fnD(3), 2)} Hz**`);
    expect(t).toContain(`15.76 ÷ √4 = **${n(fnD(4), 2)} Hz**`);
    expect(t).toContain(`946 ÷ 60 ≈ ${n(946 / 60, 1)}`);
    const why = card(L, '눌린 길이로 바로').whys![0].a;
    expect(why).toContain(`√(9,806.65) ÷ (2π) = ${n(Math.sqrt(G_MM), 2)} ÷ ${n(2 * Math.PI, 3)} ≈ ${n(C, 2)}`);
  });

  it('현장: 50 Hz → 1,458 rpm → 24.3 Hz · 60 Hz r 1.22 · 보강 후 r 0.61 · √2 아래 10.3 Hz·무게 5.4배', () => {
    const t = text(card(L, '새 프레임'));
    const N = (1750 * 50) / 60;
    expect(t).toContain(`1,750 × 50 ÷ 60 ≈ **${n(N, 0)} rpm**`);
    expect(t).toContain(`${n(N, 0)} ÷ 60 ≈ **${n(N / 60, 1)} Hz**`);
    expect(t).toContain(`r = 29.17 ÷ 24 ≈ ${n(29.17 / 24, 2)}`);
    expect(t).toContain(`fₙ 약 ${24 * 2} Hz → 운전 범위 전체가 r < ${n(1750 / 60 / 48, 2)}`);
    // 인버터 30 Hz 의 회전 박자(14.6 Hz)가 가장 느린 미는 박자 — fₙ 은 그 √2배 아래, 무게는 (24/10.3)²배
    const fLow = (1750 * 30) / 60 / 60;
    const why = card(L, '새 프레임').whys![2].a;
    expect(why).toContain(`약 ${n(fLow, 1)}~${n(1750 / 60, 1)} Hz`);
    expect(why).toContain(`가장 느린 ${n(fLow, 1)} Hz 의 √2배 아래(약 ${n(fLow / Math.SQRT2, 1)} Hz 이하)`);
    expect(why).toContain(`(24 ÷ ${n(fLow / Math.SQRT2, 1)})² ≈ ${n((24 / 10.3) ** 2, 1)}배`);
  });

  it('증폭률: 공진 1/(2ζ) 10·25배 · r 0.5 → 1.33 · r 3 → 0.125', () => {
    const t = text(card(L, '증폭률'));
    expect(1 / (2 * 0.05)).toBeCloseTo(10, 9);
    expect(1 / (2 * 0.02)).toBeCloseTo(25, 9);
    expect(t).toContain('ζ 0.05 → 10배, ζ 0.02 → 25배');
    expect(t).toContain(`1 ÷ √(${(1 - 0.25) ** 2} + ${n((2 * 0.05 * 0.5) ** 2, 4)}) = **${n(M(0.5, 0.05), 2)}**`);
    expect(t).toContain(`약 **${n(M(3, 0.05), 3)}**`);
    // 로그 감쇠: 10 → 7.3
    const lw = card(L, '증폭률').whys![0].a;
    const ld = Math.log(10 / 7.3);
    expect(lw).toContain(`ln(10 ÷ 7.3) = ${n(ld, 3)} → ζ ≈ ${n(ld, 3)} ÷ 6.283 ≈ **${n(ld / (2 * Math.PI), 3)}**`);
  });

  it('풀이 ①: ω 183.3 · F 100.8 N · 403 N · 25.2 → 252 µm · 6.30 × 1.33 = 8.38 µm · 약 30배', () => {
    const t = text(card(L, '풀이 ①'));
    const om = w(1750);
    const F = 0.003 * om * om;
    expect(t).toContain(`ω = 2π × 1,750 ÷ 60 = ${n(om, 1)} rad/s, ω² = ${n(om * om, 0)} /s²`);
    expect(t).toContain(`0.003 × ${n(om * om, 0)} = ${n(F, 1)} N (약 ${n(F, 0)} N)`);
    expect(t).toContain(`약 ${n(4 * F, 0)} N`);
    const Fr = 100.8;
    expect(t).toContain(`${Fr} ÷ (4.0 × 10⁶) = ${n((Fr / 4e6) * 1e6, 1)} µm`);
    expect(t).toContain(`× 10 → ${n((Fr / 4e6) * 1e6 * 10, 0)} µm`);
    expect(t).toContain(`${Fr} ÷ (1.6 × 10⁷) = ${n((Fr / 1.6e7) * 1e6, 2)} µm`);
    expect(t).toContain(`= ${n(M(0.5, 0.05), 2)} → 6.30 × 1.33 = ${n(6.3 * 1.33, 2)} µm`);
    expect(n(((F / 4e6) * 10) / ((F / 1.6e7) * M(0.5, 0.05)), 0)).toBe('30');
    expect(t).toContain('252 ÷ 8.38 ≈ 30배');
    // 왜?: 구심 가속도 약 500 g, 20 g → 약 10 kg
    const a = 0.15 * om * om / 9.80665;
    expect(a).toBeGreaterThan(480); expect(a).toBeLessThan(530);
    expect(Math.round(0.02 * a)).toBe(10);
  });

  it('전달률: √2 → 1(감쇠 무관) · r 2/3/4 → 1/3·1/8·1/15 · MA21 r 3.96 → 0.068 · 감쇠 함정 0.125 → 0.193', () => {
    for (const z of [0, 0.05, 0.2, 0.5]) expect(TR(Math.SQRT2, z)).toBeCloseTo(1, 9);
    const t = text(card(L, '전달률과 방진'));
    expect(t).toContain(`r = 2 → 1/3 = ${n(1 / 3, 3)} → **${n((1 - 1 / 3) * 100, 0)} %** 차단`);
    expect(t).toContain(`r = 3 → 1/8 = ${n(1 / 8, 3)} → **${n((1 - 1 / 8) * 100, 1)} %**`);
    expect(t).toContain(`r = 4 → 1/15 = ${n(1 / 15, 3)} → **${n((1 - 1 / 15) * 100, 0)} %**`);
    const r21 = 40 / 10.1;
    expect(t).toContain(`r ≈ ${n(r21, 2)} → TR ≈ ${n(1 / (r21 * r21 - 1), 3)}`);
    expect(t).toContain(`ζ 0 → ${n(TR(3, 0), 3)}, ζ 0.2 → **${n(TR(3, 0.2), 3)}**`);
  });

  it('풀이 ②: 29.17 Hz · r ≥ 3.32 · fₙ ≤ 8.79 · δ ≥ 3.21 · 981 N · 306 N/mm · 4 mm → 7.88 Hz, r 3.70, TR 0.079(ζ 0.05 → 0.084) · 473 rpm', () => {
    const t = text(card(L, '풀이 ②'));
    const f = 1750 / 60;
    expect(t).toContain(`1,750 ÷ 60 = ${n(f, 2)} Hz`);
    expect(t).toContain(`r ≥ ${n(Math.sqrt(11), 2)}`);
    expect(t).toContain(`29.17 ÷ 3.32 = ${n(29.17 / 3.32, 2)} Hz`);
    expect(t).toContain(`(15.76 ÷ 8.79)² = ${n((15.76 / 8.79) ** 2, 2)} mm`);
    expect(t).toContain(`400 × 9.81 ÷ 4 = ${n((400 * 9.81) / 4, 0)} N → k ≤ 981 ÷ 3.21 = ${n(981 / 3.21, 0)} N/mm`);
    expect(t).toContain(`15.76 ÷ √4 = ${n(fnD(4), 2)} Hz, r = 29.17 ÷ 7.88 = ${n(29.17 / 7.88, 2)}`);
    expect(t).toContain(`1 ÷ (3.70² − 1) = 1 ÷ ${n(3.7 ** 2 - 1, 2)} = ${n(1 / (3.7 ** 2 - 1), 3)} → 약 ${n((1 - 1 / (3.7 ** 2 - 1)) * 100, 0)} % 차단`);
    expect(t).toContain(`TR ≈ ${n(TR(3.7, 0.05), 3)}`);
    expect(t).toContain(`7.88 Hz × 60 = ${n(7.88 * 60, 0)} rpm`);
    // 정밀값으로 다시 풀어도 같은 결론
    expect(n(G_MM / (2 * Math.PI * (f / Math.sqrt(11))) ** 2, 2)).toBe('3.21');
  });

  it('반치폭법: 24.0 Hz · Δf 2.4 Hz → ζ 0.05', () => {
    const t = text(card(L, '햄머링 시험'));
    expect(t).toContain(`ζ ≈ 2.4 ÷ (2 × 24.0) = **${n(2.4 / 48, 2)}**`);
  });

  it('문항 계산', () => {
    const q1 = quiz(L, 'MD25-q1');
    expect(correct(q1)).toBe(`약 ${n(fnD(4), 2)} Hz`);
    expect(q1.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(15.76 / 4, 2)} Hz`, `약 ${n(15.76 * 2, 1)} Hz`, `약 ${n(Math.sqrt(G_MM / 4), 1)} Hz`]));
    const q3 = quiz(L, 'MD25-q3');
    expect(q3.options[q3.answer].why).toContain(`r = 30 ÷ 25 = ${n(30 / 25, 1)}`);
    const q4 = quiz(L, 'MD25-q4');
    const om = w(3000);
    expect(correct(q4)).toBe(`약 ${n(0.002 * om * om, 0)} N`);
    expect(q4.options[q4.answer].why).toContain(`${n(om, 1)} rad/s, F = 0.002 × ${n(om, 1)}² = 0.002 × ${n(om * om, 0)} = ${n(0.002 * om * om, 0)} N`);
    expect(q4.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(0.002 * 50 ** 2, 1)} N`, `약 ${n(0.002 * om, 2)} N`, `약 ${n(0.002 * 3000 ** 2, 0)} N`]));
    const q5 = quiz(L, 'MD25-q5');
    expect(correct(q5)).toBe(`${n((1 - TR(3, 0)) * 100, 1)} %`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n(TR(3, 0) * 100, 1)} %`, `${n((1 - 1 / 9) * 100, 1)} %`, `${n((1 - TR(2, 0)) * 100, 1)} %`]));
    const q6 = quiz(L, 'MD25-q6');
    expect(q6.options[0].why).toContain(`r 3: ${n(TR(3, 0.05), 3)} → ${n(TR(3, 0.2), 3)}`);
    expect(q6.options[2].why).toContain(`(${1 / (2 * 0.05)}배 → ${1 / (2 * 0.2)}배)`);
  });
});

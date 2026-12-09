// TH15 전도 — 푸리에 법칙·평판/원통 열저항·직렬 회로 겉면 온도·접촉/스케일 저항·임계 단열 반경 검산
// 열전도율은 Incropera 부록 표(300 K) 값을 그대로 쓴다 — 여기서는 그 값으로 산술을 다시 한다.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH15');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const kCu = 401, kSS = 14.9, kW = 0.613, kAir = 0.0263, kIns = 0.04;
const cyl = (r1: number, r2: number, k: number, len = 1) => Math.log(r2 / r1) / (2 * Math.PI * k * len);
const conv = (h: number, r: number) => 1 / (h * 2 * Math.PI * r);

describe('TH15 숫자 검산', () => {
  it('열전도율 표와 비: 구리/공기 약 15,000배 · 구리/SUS304 약 27배 · 물/공기 약 23배', () => {
    const t = text(card(L, '열전도율 k — 재료마다'));
    for (const s of ['순수 구리 **401**', '탄소강 60.5', '**14.9** (약 127 °C에서 16.6)', '물(액체) **0.613**', '공기 **0.0263**']) expect(t).toContain(s);
    expect(Math.round(kCu / kAir / 1000) * 1000).toBe(15000);
    expect(Math.round(kCu / kSS)).toBe(27);
    expect(all).toContain('401 ÷ 14.9 ≈ 27배');
    expect(Math.round(kW / kAir)).toBe(23);
    expect((400 - 273.15).toFixed(0)).toBe('127');
  });

  it('푸리에: SUS304 3 mm 49,667 W · 보온 50 mm 8 W · 약 6,200배', () => {
    const a = kSS * 1 * 10 / 0.003, b = kIns * 1 * 10 / 0.05;
    expect(Math.round(a)).toBe(49667);
    expect(b.toFixed(0)).toBe('8');
    expect(Math.round(a / b / 100) * 100).toBe(6200);
    const f = text(card(L, '푸리에 법칙 — 열 흐름'));
    expect(f).toContain('14.9 × 1 × 10 ÷ 0.003 ≈ **49,667 W(약 49.7 kW)**');
    expect(f).toContain('0.04 × 1 × 10 ÷ 0.05 = **8 W**');
    expect(f).toContain('약 **6,200배**');
  });

  it('열저항 직렬: 0.000201 + 1.25 = 1.2502 K/W · 철판 몫 0.02 % 미만 · 약 6,200분의 1', () => {
    const rs = 0.003 / kSS, ri = 0.05 / kIns;
    expect(rs.toFixed(6)).toBe('0.000201');
    expect(ri).toBe(1.25);
    expect((rs + ri).toFixed(4)).toBe('1.2502');
    expect(rs / (rs + ri) * 100).toBeLessThan(0.02);
    expect(Math.round(ri / rs / 100) * 100).toBe(6200);
    const t = text(card(L, '열저항 — 전기의'));
    expect(t).toContain('0.003 ÷ 14.9 ≈ 0.000201 K/W');
    expect(t).toContain('0.05 ÷ 0.04 = 1.25 K/W');
    expect(t).toContain('합 ≈ 1.2502 K/W');
  });

  it('현장: 0.04 × 260 ÷ 0.05 = 208 W/m² · 2 m² 416 W', () => {
    expect(kIns * 260 / 0.05).toBeCloseTo(208, 9);
    expect(2 * 208).toBe(416);
    const t = text(card(L, '반응실 외벽 보온'));
    expect(t).toContain('0.04 × 260 ÷ 0.05 = **208 W/m²**');
    expect(t).toContain('약 416 W');
  });

  it('풀이 ①: 1.3502 K/W → 203.7 W · 45.4 °C · 맨 벽 2,744 W · 299.4 °C · 13.5배', () => {
    const rs = 0.003 / kSS, R = rs + 1.25 + 0.1;
    expect(R.toFixed(4)).toBe('1.3502');
    const q = 275 / R;
    expect(q.toFixed(1)).toBe('203.7');
    expect((25 + q * 0.1).toFixed(1)).toBe('45.4');
    const q0 = 275 / (rs + 0.1);
    expect(Math.round(q0)).toBe(2744);
    expect((25 + q0 * 0.1).toFixed(1)).toBe('299.4');
    expect((2744 / 203.7).toFixed(1)).toBe('13.5');
    expect((275 / 1.35).toFixed(1)).toBe('203.7'); // 퀴즈 q4 의 «철판 무시» 계산
    expect((300 + 25) / 2).toBe(162.5);
    const ex = text(card(L, '풀이 ① — 직렬 열저항'));
    for (const s of ['R_철판 = 0.003 ÷ (14.9 × 1) ≈ 0.000201 K/W', 'R_보온 = 0.05 ÷ (0.04 × 1) = 1.25 K/W', 'R_공기 = 1 ÷ (10 × 1) = 0.1 K/W',
      '합 R ≈ 0.000201 + 1.25 + 0.1 ≈ 1.3502 K/W', 'q = (300 − 25) ÷ 1.3502 ≈ 203.7 W', '겉면 = 25 + 203.7 × 0.1 ≈ 45.4 °C',
      'q = 275 ÷ (0.000201 + 0.1) ≈ 2,744 W, 겉면 ≈ 25 + 2,744 × 0.1 ≈ 299.4 °C', '2,744 ÷ 203.7 ≈ 13.5']) expect(ex).toContain(s);
  });

  it('풀이 ②: 원통 2.758 K/W → 39.9 W · 평판 27.6 / 55.3 W · 로그 평균 넓이 0.2719 · ln(31/30)', () => {
    expect((2 * Math.PI * 0.04).toFixed(4)).toBe('0.2513');
    expect(Math.log(2).toFixed(4)).toBe('0.6931');
    const R = cyl(0.03, 0.06, kIns);
    expect(R.toFixed(3)).toBe('2.758');
    expect((110 / R).toFixed(1)).toBe('39.9');
    const Ai = 2 * Math.PI * 0.03, Ao = 2 * Math.PI * 0.06;
    expect(Ai.toFixed(4)).toBe('0.1885');
    expect(Ao.toFixed(4)).toBe('0.3770');
    expect((kIns * Ai * 110 / 0.03).toFixed(1)).toBe('27.6');
    expect((kIns * Ao * 110 / 0.03).toFixed(1)).toBe('55.3');
    const Alm = (Ao - Ai) / Math.log(Ao / Ai);
    expect(Alm.toFixed(4)).toBe('0.2719');
    expect((kIns * Alm * 110 / 0.03).toFixed(1)).toBe('39.9'); // 로그 평균 넓이면 원통 식과 같다
    expect(Math.log(31 / 30).toFixed(5)).toBe('0.03279');
    expect((1 / 30).toFixed(5)).toBe('0.03333');
    const ex = text(card(L, '풀이 ② — 배관 보온'));
    for (const s of ['R = ln(60/30) ÷ (2π × 0.04 × 1) = 0.6931 ÷ 0.2513 ≈ 2.758 K/W', 'q = (150 − 40) ÷ 2.758 ≈ 39.9 W',
      '0.04 × 0.1885 × 110 ÷ 0.03 ≈ 27.6 W', '(0.3770 m²)를 넣으면: ≈ 55.3 W']) expect(ex).toContain(s);
    expect(all).toContain('2π × 0.03 ÷ ln 2 ≈ 0.2719 m²');
  });

  it('스케일: 판 3.36e-5 · 스케일 5.0e-4 → 약 15배', () => {
    expect((0.0005 / kSS * 1e5).toFixed(2)).toBe('3.36');
    expect(0.0005 / 1.0).toBe(5e-4);
    expect(Math.round((0.0005 / 1.0) / (0.0005 / kSS))).toBe(15);
    const t = text(card(L, '접촉 열저항과 스케일'));
    expect(t).toContain('0.0005 ÷ 14.9 ≈ 3.36×10⁻⁵ m²·K/W');
    expect(t).toContain('0.0005 ÷ 1.0 = 5.0×10⁻⁴ m²·K/W — 판의 **약 15배**');
  });

  it('임계 단열 반경: 4 mm · 7.96 → 6.74 K/W(약 18 % ↑) · 20 mm 9.96 K/W', () => {
    expect(kIns / 10).toBeCloseTo(0.004, 12);
    const bare = conv(10, 0.002), r4 = cyl(0.002, 0.004, kIns) + conv(10, 0.004), r20 = cyl(0.002, 0.02, kIns) + conv(10, 0.02);
    expect(bare.toFixed(2)).toBe('7.96');
    expect(r4.toFixed(2)).toBe('6.74');
    expect(r20.toFixed(2)).toBe('9.96');
    expect((7.96 / 6.74).toFixed(2)).toBe('1.18');
    expect(r4).toBeLessThan(bare);
    expect(r20).toBeGreaterThan(bare);
    // r_cr 에서 전체 저항이 최소
    expect(cyl(0.002, 0.0039, kIns) + conv(10, 0.0039)).toBeGreaterThan(r4);
    expect(cyl(0.002, 0.0041, kIns) + conv(10, 0.0041)).toBeGreaterThan(r4);
    const t = text(card(L, '임계 단열 반경과 젖은'));
    expect(t).toContain('**r_cr = 0.04 ÷ 10 = 0.004 m = 4 mm**');
    expect(t).toContain('R = 1 ÷ (10 × 2π × 0.002) ≈ 7.96 K/W');
    expect(t).toContain('R ≈ 6.74 K/W → 열손실이 **약 18 % 늘어요**(7.96 ÷ 6.74 ≈ 1.18)');
    expect(t).toContain('R ≈ 9.96 K/W');
  });

  it('퀴즈 계산(정답·오답 보기)', () => {
    expect(correct(quiz(L, 'TH15-q2'))).toBe('약 208 W/m²');
    expect((kIns * 260 / 50).toFixed(3)).toBe('0.208');
    expect((kIns * 260).toFixed(1)).toBe('10.4');
    expect(correct(quiz(L, 'TH15-q4'))).toBe('약 45.4 °C');
    expect(correct(quiz(L, 'TH15-q5'))).toBe('약 39.9 W');
    expect((2 * Math.PI * 0.04 * 1 * 110 / Math.log(2)).toFixed(1)).toBe('39.9');
    expect(why('TH15-q5', 1)).toContain('2π × 0.04 × 1 × 110 ÷ ln 2 ≈ 39.9 W');
    expect(correct(quiz(L, 'TH15-q7'))).toBe('보온 전보다 늘어난다');
    expect(why('TH15-q7', 0)).toContain('7.96 → 6.74 K/W');
    expect(correct(quiz(L, 'TH15-q1'))).toBe('순수 구리');
  });
});

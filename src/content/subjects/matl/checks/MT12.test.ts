// MT12 부식의 전기화학 — 전지 전압·부식 속도·패러데이 환산·면적비·네른스트 기울기를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc, NA } from './_mt';

const { L, all, has } = lessonText('MT12');
const E0 = { Cu: 0.34, Fe: -0.44, Zn: -0.76 } as const; // V vs SHE, 25 °C (CRC)
const e = 1.602176634e-19; // C, SI 2019 정의값
const F = e * NA;
const R = 8.314462618;
const Fe = 55.845, rho = 7.87;
const YEAR_S = 365 * 24 * 3600;
const rate = (dm: number, A: number, t: number, r = rho) => (8.76e4 * dm) / (r * A * t);

describe('MT12 숫자 검산', () => {
  it('전지 전압: 구리–철 0.78 · 철–아연 0.32 · 구리–아연 1.10', () => {
    expect((E0.Cu - E0.Fe).toFixed(2)).toBe('0.78');
    expect((E0.Fe - E0.Zn).toFixed(2)).toBe('0.32');
    expect((E0.Cu - E0.Zn).toFixed(2)).toBe('1.10');
    for (const s of ['0.34 − (−0.44) = **0.78 V**', '−0.44 − (−0.76) = **0.32 V**', '0.34 − (−0.76) = **1.10 V**']) has(s);
  });

  it('q4: 철 애노드 0.78 V · 오답 합 −0.10', () => {
    expect((E0.Cu + E0.Fe).toFixed(2)).toBe('-0.10');
    const q = quiz(L, 'MT12-q4');
    expect(correct(q)).toBe('철이 애노드, 0.78 V');
    expect(q.options[2].why).toContain('0.34 + (−0.44) = −0.10');
  });

  it('8.76 × 10⁴ = 10 × 8,760 h', () => {
    expect(10 * 365 * 24).toBe(87600);
    has('10 × 8,760 = 87,600 = 8.76 × 10⁴');
  });

  it('풀이 ①: 13,140 ÷ 113,328 = 0.116 mm/y · 3.0 ÷ 0.116 = 25.9 · 함정 116', () => {
    expect(fc(8.76e4 * 0.15)).toBe('13,140');
    expect(fc(rho * 20 * 720)).toBe('113,328');
    expect(rate(0.15, 20, 720).toFixed(3)).toBe('0.116');
    expect((3.0 / 0.116).toFixed(1)).toBe('25.9');
    expect(rate(150, 20, 720).toFixed(0)).toBe('116');
    const tx = text(card(L, '쿠폰 무게로'));
    for (const s of ['8.76 × 10⁴ × 0.150 = 13,140', '7.87 × 20.0 × 720 = 113,328', '13,140 ÷ 113,328 = 0.116 mm/y', '3.0 ÷ 0.116 = 25.9 → 약 26년', '116 mm/y']) expect(tx).toContain(s);
  });

  it('q5: 35,040 ÷ 196,750 = 0.178 · 오답 1.40 / 0.018 / 4.3', () => {
    expect(fc(8.76e4 * 0.4)).toBe('35,040');
    expect(fc(rho * 25 * 1000)).toBe('196,750');
    expect(rate(0.4, 25, 1000).toFixed(3)).toBe('0.178');
    expect((35040 / (25 * 1000)).toFixed(2)).toBe('1.40');
    expect(((8.76e3 * 0.4) / (rho * 25 * 1000)).toFixed(3)).toBe('0.018');
    expect((1000 / 24).toFixed(2)).toBe('41.67');
    expect(rate(0.4, 25, 1000 / 24).toFixed(1)).toBe('4.3');
    const q = quiz(L, 'MT12-q5');
    expect(correct(q)).toBe('약 0.18 mm/y');
    expect(q.options[2].why).toContain('35,040 ÷ 196,750 = 0.178 mm/y');
  });

  it('패러데이: F 96,485 · 1 mA·1년 = 31,536 C → 철 9.13 g · 1 µA/cm² → 0.0116 mm/y', () => {
    expect(fc(F, 0)).toBe('96,485');
    expect(YEAR_S).toBe(31536000);
    const Q = 0.001 * YEAR_S;
    expect(fc(Q)).toBe('31,536');
    const m = (Q * Fe) / (2 * F);
    expect(m.toFixed(2)).toBe('9.13');
    expect(((Q * Fe) / (2 * 96485)).toFixed(2)).toBe('9.13');
    const mm = (m / 1000 / rho) * 10; // 1 µA/cm² → g/cm² → cm → mm
    expect(mm.toFixed(4)).toBe('0.0116');
    expect((0.00913 / rho).toFixed(5)).toBe('0.00116');
    const tx = text(card(L, '면적비가 만드는'));
    for (const s of ['0.001 A × 31,536,000 s = 31,536 C', '31,536 C × 55.845 ÷ (2 × 96,485) = 9.13 g', '0.00913 g → ÷ 7.87 = 0.00116 cm = 0.0116 mm']) expect(tx).toContain(s);
  });

  it('면적비: A 0.2 µA/cm² → 0.0023 · B 500 µA/cm² → 5.8 mm/y · 약 2,500배', () => {
    const k = 0.0116;
    expect((10 * 10) / 500).toBe(0.2);
    expect((0.2 * k).toFixed(4)).toBe('0.0023');
    expect((10 * 500) / 10).toBe(500);
    expect((500 * k).toFixed(1)).toBe('5.8');
    expect(Math.round(500 / 0.2)).toBe(2500);
    const tx = text(card(L, '면적비가 만드는'));
    for (const s of ['10 × 10 = 100 µA → 100 ÷ 500 = 0.2 µA/cm² → 0.2 × 0.0116 = 0.0023 mm/y', '10 × 500 = 5,000 µA → 5,000 ÷ 10 = 500 µA/cm² → 500 × 0.0116 = 5.8 mm/y', '2,500배']) expect(tx).toContain(s);
  });

  it('네른스트 기울기 0.0592 V · pH 7 경계 0.82 / −0.41 V', () => {
    const s = (R * 298.15 * Math.LN10) / F;
    expect(s.toFixed(4)).toBe('0.0592');
    expect((s * 1000).toFixed(2)).toBe('59.16');
    expect((8.314 * 298.15 * 2.3026 / 96485).toFixed(4)).toBe('0.0592');
    expect((1.23 - 0.0592 * 7).toFixed(2)).toBe('0.82');
    expect((-0.0592 * 7).toFixed(2)).toBe('-0.41');
    for (const t of ['8.314 × 298.15 × 2.3026 ÷ 96,485 = 0.0592 V(59.16 mV)', '1.23 − 0.0592 × 7 = 0.82 V', '−0.0592 × 7 = −0.41 V']) has(t);
  });

  it('전자 전하 × 아보가드로 수 표기 · 표준 전위표', () => {
    expect(all).toContain('1.602176634 × 10⁻¹⁹ C');
    expect(all).toContain('6.02214076 × 10²³');
    for (const s of ['**구리 +0.34**', '**철 −0.44**', '**아연 −0.76**', '알루미늄 −1.66', '마그네슘 −2.37']) has(s);
  });
});

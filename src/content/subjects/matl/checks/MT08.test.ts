// MT08 고분자 기초 — 몰질량·염소 분율·PN·선팽창을 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc, AW } from './_mt';

const { L, has } = lessonText('MT08');
const H = 1.008, Cl = 35.45; // IUPAC 2021 약식값
const PN = (mrs: number, C: number, sdr: number) => (20 * (mrs / C)) / (sdr - 1);

describe('MT08 숫자 검산', () => {
  it('C2H4 28.054 g/mol × 10,000 = 280,540 g/mol', () => {
    const m = 2 * AW.C + 4 * H;
    expect(m.toFixed(3)).toBe('28.054');
    expect(fc(m * 10000)).toBe('280,540');
    has('2 × 12.011 + 4 × 1.008 = 28.054 g/mol');
    has('28.054 × 10,000 = **280,540 g/mol**');
  });

  it('풀이 ② PVC: 62.496 g/mol · Cl 56.7 % · 16.00 mol · HCl 583 g', () => {
    const m = 2 * AW.C + 3 * H + Cl;
    expect(m.toFixed(3)).toBe('62.496');
    expect(((Cl / m) * 100).toFixed(1)).toBe('56.7');
    expect((1000 / m).toFixed(2)).toBe('16.00');
    expect((H + Cl).toFixed(3)).toBe('36.458');
    expect(((1000 / m) * (H + Cl)).toFixed(0)).toBe('583');
    const tx = text(card(L, 'PVC 무게의 절반'));
    for (const s of ['24.022 + 3.024 + 35.45 = 62.496 g/mol', '35.45 ÷ 62.496 = 0.567 → 56.7 %', '1,000 g ÷ 62.496 g/mol = 16.00 mol', '16.00 mol × 36.458 = 583 g']) expect(tx).toContain(s);
  });

  it('풀이 ① PE100 SDR11: σₛ 8.0 · PN 16 · 40 °C × 0.74 = 11.84 · 함정 20 / 14.5', () => {
    expect(10 / 1.25).toBe(8);
    expect(PN(10, 1.25, 11)).toBe(16);
    expect((16 * 0.74).toFixed(2)).toBe('11.84');
    expect((20 * 10) / 10).toBe(20);
    expect((160 / 11).toFixed(1)).toBe('14.5');
    const tx = text(card(L, 'PE100 SDR11'));
    for (const s of ['10 ÷ 1.25 = 8.0 MPa', '20 × 8.0 ÷ (11 − 1) = 160 ÷ 10 = 16 bar', '16 bar × 0.74 = 11.84 bar ≈ 11.8 bar', '20 × 10 ÷ 10 = 20 bar', '160 ÷ 11 = 14.5 bar']) expect(tx).toContain(s);
  });

  it('q4 SDR17 → 10 bar · 오답 12.5 / 9.41 / 16', () => {
    expect(PN(10, 1.25, 17)).toBe(10);
    expect((20 * 10) / 16).toBe(12.5);
    expect((160 / 17).toFixed(2)).toBe('9.41');
    const q = quiz(L, 'MT08-q4');
    expect(correct(q)).toBe('10 bar');
    expect(q.options.map((o) => o.text)).toEqual(['10 bar', '12.5 bar', '약 9.4 bar', '16 bar']);
  });

  it('PN 10 × 0.7 = 7 bar (기초 카드)', () => {
    expect(10 * 0.7).toBe(7);
    has('10 bar × 0.7 = **7 bar**');
  });

  it('선팽창: 10 m·40 K → PP 60 mm, 강 4.8 mm, 비 12.5 · q5 6 m·50 K → 45 mm (오답 강 3.6 mm)', () => {
    expect((10000 * 1.5e-4 * 40).toFixed(1)).toBe('60.0');
    expect((10000 * 1.2e-5 * 40).toFixed(1)).toBe('4.8');
    expect((1.5e-4 / 1.2e-5).toFixed(1)).toBe('12.5');
    has('10,000 mm × 1.5 × 10⁻⁴ × 40 = **60 mm**');
    has('10,000 × 1.2 × 10⁻⁵ × 40 = **4.8 mm**');
    expect((6000 * 1.5e-4 * 50).toFixed(1)).toBe('45.0');
    expect((6000 * 1.2e-5 * 50).toFixed(1)).toBe('3.6');
    const q = quiz(L, 'MT08-q5');
    expect(correct(q)).toBe('약 45 mm');
    expect(q.options[q.answer].why).toContain('6,000 mm × 1.5 × 10⁻⁴ × 50 = 45 mm');
  });

  it('규격·물성 표기', () => {
    for (const s of ['PE100 = **10 MPa**', 'PE80 = 8 MPa', '**PN(bar) = 20 × σₛ(MPa) ÷ (SDR − 1)**', 'Tg(약 80 °C)', '**약 60 °C**', '녹는점(약 160 °C)']) has(s);
  });
});

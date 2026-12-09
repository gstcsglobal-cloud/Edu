import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN17');
const why = whyText(l);
const sum = l.cards.find((c) => c.kind === 'summary')!.body;
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const os = (z: number) => Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z));

describe('IN17 전달 함수·라플라스·안정도 — 숫자 검산', () => {
  it('FOPDT K 0.8 · τ 60 · θ 20 · +10 % → 8 %, 80 s 5.06 %, 200 s 7.60 %', () => {
    expect(0.8 * 10).toBe(8);
    expect(f(8 * (1 - Math.exp(-1)), 2)).toBe('5.06');
    expect(f(8 * (1 - Math.exp(-3)), 2)).toBe('7.60');
    expect(f(1 - Math.exp(-3), 3)).toBe('0.950');
    const c = text(card(l, '1차 지연과 데드타임'));
    for (const s of ['끝값 = 0.8 × 10 = **8 %**', '8 × 0.632 = **5.06 %**', '8 × 0.950 = **7.60 %**']) has(c, s);
  });

  it('오버슈트 표: ζ 0.2 → 52.7 %, 0.5 → 16.3 %, 0.7 → 4.6 %', () => {
    expect(f(os(0.2) * 100, 1)).toBe('52.7');
    expect(f(os(0.5) * 100, 1)).toBe('16.3');
    expect(f(os(0.7) * 100, 1)).toBe('4.6');
    const c = text(card(l, '2차계와 오버슈트'));
    for (const s of ['ζ 0.2 → 약 **52.7 %**', 'ζ 0.5 → 약 **16.3 %**', 'ζ 0.7 → 약 **4.6 %**']) has(c, s);
  });

  it('현장: (30.8 − 30) ÷ (30 − 25) × 100 = 16 % → ζ ≈ 0.50 · 감쇠 비율 0.16² ≈ 0.026', () => {
    expect(f(((30.8 - 30) / (30 - 25)) * 100, 0)).toBe('16');
    const L = Math.log(0.16);
    expect(f(L, 3)).toBe('-1.833');
    expect(f(Math.sqrt(Math.PI ** 2 + 1.833 ** 2), 3)).toBe('3.637');
    expect(f(-L / Math.sqrt(Math.PI ** 2 + L * L), 2)).toBe('0.50');
    expect(f(0.16 ** 2, 3)).toBe('0.026');
    const c = text(card(l, '현장: 온도 루프'));
    for (const s of ['(30.8 − 30) ÷ (30 − 25) × 100 = **16 %**', 'ln(0.16) = −1.833', '1.833 ÷ √(π² + 1.833²) = 1.833 ÷ 3.637 ≈ **0.50**']) has(c, s);
    has(why, '0.16² ≈ 0.026');
  });

  it('풀이 ①: 8 %, 5.06 %, 7.60 % · P 제어 2.0 ÷ 3 = 0.667 → 6.67 %, 편차 3.33 % · 닫힌 고리 τ 20 s', () => {
    const KcK = 2.5 * 0.8;
    expect(KcK).toBe(2);
    expect(f(KcK / (1 + KcK), 3)).toBe('0.667');
    expect(f((KcK / (1 + KcK)) * 10, 2)).toBe('6.67');
    expect(f(10 - (KcK / (1 + KcK)) * 10, 2)).toBe('3.33');
    expect(60 / (1 + KcK)).toBe(20);
    const c = text(card(l, '풀이 ①'));
    for (const s of ['0.8 × 10 = 8 %', '8 × 0.632 = 5.06 %', '8 × 0.950 = 7.60 %', '2.0 ÷ (1 + 2.0) = 0.667 (Kc K = 2.5 × 0.8 = 2.0)',
      'PV 끝값 = 0.667 × 10 = 6.67 % · 남는 편차 = 10 − 6.67 = 3.33 %', '닫힌 고리 τ = 60 ÷ 3 = 20 s']) has(c, s);
  });

  it('풀이 ②: ωτ = √3 → ω 0.173, Pu 36.3 s, |G| = 1/8 → Ku 8 · GM 8 ÷ 4 = 2 = 6.0 dB · ZN 4.8 → 1.67', () => {
    expect(f(Math.tan(Math.PI / 3), 4)).toBe(f(Math.sqrt(3), 4));
    const w = Math.sqrt(3) / 10;
    expect(f(w, 3)).toBe('0.173');
    expect(f((2 * Math.PI) / w, 1)).toBe('36.3');
    expect(1 / (1 + 3) ** 1.5).toBe(0.125);
    expect(f(-3 * (Math.atan(w * 10) * 180) / Math.PI, 6)).toBe('-180.000000');
    expect(8 / 4).toBe(2);
    expect(f(20 * Math.log10(2), 1)).toBe('6.0');
    expect(f(0.6 * 8, 1)).toBe('4.8');
    expect(f(8 / 4.8, 2)).toBe('1.67');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['ω = √3 ÷ 10 = 0.173 rad/s → Pu = 2π ÷ 0.173 = 36.3 s', '|G| = 1 ÷ (1 + 3)^(3/2) = 1 ÷ 8 → Ku × (1/8) = 1 → Ku = 8',
      '이득 여유 = Ku ÷ Kc = 8 ÷ 4 = 2배 = 20 log 2 = 6.0 dB', 'Kc = 0.6 × 8 = 4.8 → 이득 여유 8 ÷ 4.8 = 1.67배']) has(c, s);
  });

  it('데드타임 5 s: (√3 ÷ 10) × 5 = 0.87 rad ≈ 50°', () => {
    expect(f((Math.sqrt(3) / 10) * 5, 2)).toBe('0.87');
    expect(f(((Math.sqrt(3) / 10) * 5 * 180) / Math.PI, 0)).toBe('50');
    has(text(card(l, '보드 선도')), '(√3 ÷ 10) × 5 = 0.87 rad ≈ **50°**');
  });

  it('퀴즈: q2 6.3(오답 10·3.2) · q4 7.5 %(오답 30·3.3·편차 2.5) · q5 16 % · q8 2배', () => {
    expect(f(2 * 5 * (1 - Math.exp(-1)), 1)).toBe('6.3');
    expect(f(0.632 * 5, 1)).toBe('3.2');
    expect(correct(quiz(l, 'IN17-q2'))).toBe('6.3');
    expect([0, 3].map((i) => opt('IN17-q2', i))).toEqual(['10', '3.2']);
    expect((3 / 4) * 10).toBe(7.5);
    expect(10 / (1 + 3)).toBe(2.5);
    expect(f(10 / 3, 1)).toBe('3.3');
    expect(correct(quiz(l, 'IN17-q4'))).toBe('7.5 %');
    expect(f(Math.PI * 0.5 / Math.sqrt(0.75), 2)).toBe('1.81');
    expect(f(os(0.5), 3)).toBe('0.163');
    expect(correct(quiz(l, 'IN17-q5'))).toBe('16 %');
    expect(correct(quiz(l, 'IN17-q8'))).toBe('2배(약 6 dB)');
    expect(f(20 * Math.log10(4), 0)).toBe('12');
    expect(correct(quiz(l, 'IN17-q6'))).toBe('s = −0.2, +0.05');
  });

  it('1 − e⁻¹ = 0.632 / 1/50 등 why 글자', () => {
    has(sum, '닫힌 고리 τ 60 → 20 s');
    has(sum, 'Ku = 8, Pu ≈ 36.3 s, Kc 4 → [[이득 여유]] 2배(6.0 dB)');
  });
});

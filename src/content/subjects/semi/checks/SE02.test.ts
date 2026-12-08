// SE02 숫자 검산 — IDLH 배수·ppm 환산·가수분해 계수
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const L = load('SE02');
const AW = { As: 74.922, H: 1.008 };
const VM25 = 24.465;

describe('SE02 공정 가스의 위험 분류', () => {
  it('CO IDLH 1,200 ÷ AsH3 IDLH 3 = 400', () => {
    expect(1200 / 3).toBe(400);
    const b = card(L, '기준과 비교').body;
    expect(b).toContain('1,200 ÷ 3 = **400**');
  });
  it('노출 기준 표(NIOSH) 값이 그대로 적혀 있다', () => {
    const b = card(L, '노출 기준 표').body;
    for (const s of ['IDLH **3 ppm**', 'B2H6: REL 0.1 ppm · IDLH 15 ppm', 'PH3: REL 0.3 ppm(단시간 1 ppm) · IDLH 50 ppm', 'F2: REL 0.1 ppm · IDLH 25 ppm',
      'Cl2: REL 상한 0.5 ppm(15분) · IDLH 10 ppm', 'HF: REL 3 ppm(상한 6 ppm, 15분) · IDLH 30 ppm', 'HCl: REL 상한 5 ppm · IDLH 50 ppm',
      'SiH4: REL 5 ppm', 'NF3: REL 10 ppm · IDLH 1,000 ppm', 'NH3: REL 25 ppm(단시간 35 ppm) · IDLH 300 ppm', 'CO: IDLH 1,200 ppm']) expect(b).toContain(s);
  });
  it('AsH3 0.002 mg/m³ ≈ 0.0006 ppm (25 °C)', () => {
    const M = AW.As + 3 * AW.H;
    expect(M).toBeCloseTo(77.946, 3);
    const p = (0.002 * VM25) / M;
    expect(p).toBeGreaterThan(0.00055);
    expect(p).toBeLessThan(0.00065);
    const w = card(L, '노출 기준 표').whys![0].a;
    expect(w).toContain('77.946');
    expect(w).toContain('0.0006 ppm');
  });
  it('풀이 ①: NH3 0.5 vol% = 5,000 ppm = IDLH 의 16.7배 · LFL 15 % 의 약 3 %', () => {
    const ppm = 0.5 * 1e4;
    expect(ppm).toBe(5000);
    const x = ppm / 300;
    const t = text(card(L, '풀이 ①'));
    expect(shows(t, x, 1)).toBe(true);
    expect(t).toContain('5,000 ppm');
    expect(Math.round((0.5 / 15) * 100)).toBe(3);
    expect(correct(quiz(L, 'SE02-q4'))).toContain(x.toFixed(1));
    // 오답 산수
    expect((500 / 300).toFixed(1)).toBe('1.7');
    expect((0.5 / 15).toFixed(2)).toBe('0.03');
    expect(Math.round(50000 / 300)).toBe(167);
  });
  it('풀이 ②: BCl3 → 3 HCl, WF6 → 6 HF (원자 수 보존)', () => {
    // BCl3 + 3 H2O → B(OH)3 + 3 HCl : B1 Cl3 H6 O3 = B1 O3 H3 + H3 Cl3
    expect({ B: 1, Cl: 3, H: 6, O: 3 }).toEqual({ B: 1, Cl: 3, H: 3 + 3, O: 3 });
    // WF6 + 3 H2O → WO3 + 6 HF : W1 F6 H6 O3
    expect({ W: 1, F: 6, H: 6, O: 3 }).toEqual({ W: 1, F: 6, H: 6, O: 3 });
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`HCl = 0.1 × 3 = ${(0.1 * 3).toFixed(1)} SLM`);
    expect(t).toContain(`HF = 0.1 × 6 = ${(0.1 * 6).toFixed(1)} SLM`);
    expect(correct(quiz(L, 'SE02-q5'))).toBe('0.6 SLM');
  });
  it('GWP 는 chem L28 과 같은 글자(AR6)', () => {
    const q = quiz(L, 'SE02-q2').options[0].why;
    expect(q).toContain('17,400');
    const c28 = JSON.stringify(load('L28'));
    expect(c28).toContain('17,400');
    expect(c28).toContain('7,380');
    expect(correct(quiz(L, 'SE02-q6'))).toBe(quiz(L, 'SE02-q6').options[0].text);
    expect(quiz(L, 'SE02-q6').options[0].why).toContain('7,380');
  });
});

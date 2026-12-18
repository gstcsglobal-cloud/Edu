// SE09 숫자 검산 — 통과율, 추적자 가스 DRE, 1차 반응 지수 법칙(L18), 음수 DRE, 출구 불확도, GWP(AR6 = chem L28)
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE09');
const dre = (out: number, inn: number) => (1 - out / inn) * 100;

describe('SE09 PFC 분해와 DRE — 장치 쪽', () => {
  it('통과율: 99 % vs 99.9 % → 새는 양 10배', () => {
    expect((100 - 99) / (100 - 99.9)).toBeCloseTo(10, 9);
    const b = card(L, '통과율').body;
    for (const s of ['DRE 99 % → 통과율 1 %', 'DRE 99.9 % → 통과율 0.1 %', '**빠져나가는 양은 10배**']) expect(b).toContain(s);
    expect(correct(quiz(L, 'SE09-q3'))).toBe('10분의 1로 줄어든다');
  });
  it('식 카드: 1.0 SLM → 0.050 SLM = 95.0 %', () => {
    expect(dre(0.05, 1.0).toFixed(1)).toBe('95.0');
    expect(card(L, '«양»으로').body).toContain('DRE = (1 − 0.050 ÷ 1.0) × 100 % = **95.0 %**');
  });
  it('풀이 ①: 추적자 0.20 SLM ÷ 200 ppm = 1,000 SLM → CF4 0.050 SLM → 95.0 % (농도만 99.0 %)', () => {
    const q = 0.2 / 200e-6;
    expect(q).toBeCloseTo(1000, 6);
    const out = q * 50e-6;
    expect(out.toFixed(3)).toBe('0.050');
    expect(dre(out, 1.0).toFixed(1)).toBe('95.0');
    expect((1.0 / 200) * 1e6).toBeCloseTo(5000, 6);
    expect(dre(50, 5000).toFixed(1)).toBe('99.0');
    const t = text(card(L, '풀이 ①'));
    for (const s of ['0.20 ÷ (200 × 10⁻⁶) = 1,000 SLM', '1,000 × 50 × 10⁻⁶ = 0.050 SLM', '(1 − 0.050 ÷ 1.0) × 100 % = 95.0 %', '1.0 ÷ 200 = 5,000 ppm', '(1 − 50 ÷ 5,000) × 100 % = 99.0 %'])
      expect(t).toContain(s);
    expect(1000 / 200).toBe(5); // «출구가 5배로 묽혀진»
  });
  it('q4: 0.30 ÷ 250 ppm = 1,200 SLM → 0.024 SLM → 97.0 % (농도만 99.5 %, 통과율 3.0 %)', () => {
    const q = 0.3 / 250e-6;
    expect(q).toBeCloseTo(1200, 6);
    const out = q * 20e-6;
    expect(out.toFixed(3)).toBe('0.024');
    expect(dre(out, 0.8).toFixed(1)).toBe('97.0');
    expect(((out / 0.8) * 100).toFixed(1)).toBe('3.0');
    expect((0.8 / 200) * 1e6).toBeCloseTo(4000, 6);
    expect(dre(20, 4000).toFixed(1)).toBe('99.5');
    expect(1200 / 200).toBe(6);
    const q4 = quiz(L, 'SE09-q4');
    expect(correct(q4)).toBe('약 97.0 %');
    expect(q4.options[q4.answer].why).toContain('(1 − 0.024 ÷ 0.80) × 100 % = 97.0 %');
  });
  it('풀이 ②: k = −ln 0.10 ÷ 0.5 ≈ 4.61 → τ 0.25 s 통과율 0.316 → 68.4 % · τ 1.0 s → 99 %', () => {
    const k = -Math.log(0.1) / 0.5;
    expect(k.toFixed(2)).toBe('4.61');
    const p = Math.exp(-k * 0.25);
    expect(p.toFixed(3)).toBe('0.316');
    expect(Math.sqrt(0.1).toFixed(3)).toBe('0.316');
    expect(((1 - p) * 100).toFixed(1)).toBe('68.4');
    expect(((1 - Math.exp(-k * 1.0)) * 100).toFixed(1)).toBe('99.0');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['k = −ln(0.10) ÷ 0.5 ≈ 4.61 s⁻¹', 'e^(−4.61 × 0.25) ≈ 0.316', '(1 − 0.316) × 100 % ≈ 68.4 %', '0.10² = 0.01 → DRE 99 %']) expect(t).toContain(s);
    expect(card(L, '지수 법칙').body).toContain('10 % → 약 31.6 %');
    // L18 과 같은 kτ 값
    expect(Math.log(100).toFixed(2)).toBe('4.61');
    expect(JSON.stringify(load('L18'))).toContain('4.61');
  });
  it('q5: τ 2배 → 통과율 제곱(0.01) → 99 % · 오답 95 %·99.9 %·180 %', () => {
    expect(((1 - 0.1 ** 2) * 100).toFixed(0)).toBe('99');
    expect(((1 - 0.1 ** 3) * 100).toFixed(1)).toBe('99.9');
    expect((1 - 0.1 / 2) * 100).toBeCloseTo(95, 9);
    expect(90 * 2).toBe(180);
    expect(correct(quiz(L, 'SE09-q5'))).toBe('약 99 %');
  });
  it('음수 DRE: 0.10 → 0.12 SLM = −20 % · 뒤집은 오답 16.7 %', () => {
    expect(dre(0.12, 0.1).toFixed(0)).toBe('-20');
    expect(dre(0.1, 0.12).toFixed(1)).toBe('16.7');
    expect(card(L, '음수').body).toContain('DRE = (1 − 0.12 ÷ 0.10) × 100 % = **−20 %**');
    expect(correct(quiz(L, 'SE09-q6')).startsWith('−20 %')).toBe(true);
  });
  it('불확도: 통과율 1.0 % × (1 ± 0.2) → DRE 98.8 ~ 99.2 % · 오답 79.2', () => {
    expect((100 - 1.0 * 1.2).toFixed(1)).toBe('98.8');
    expect((100 - 1.0 * 0.8).toFixed(1)).toBe('99.2');
    expect((99 * 0.8).toFixed(1)).toBe('79.2');
    const b = card(L, '측정 불확도').body;
    expect(b).toContain('통과율 1.0 % × 0.8 = 0.8 %, 1.0 % × 1.2 = 1.2 %');
    expect(b).toContain('**98.8 ~ 99.2 %**');
    expect(correct(quiz(L, 'SE09-q7'))).toBe('약 98.8 ~ 99.2 %');
  });
  it('chem 과 같은 글자: CF4 GWP 7,380 · 약 492 kJ/mol · 정해진 분해 온도 없음 · 약 1,800 K(약 1,530 °C)', () => {
    const s = JSON.stringify(L);
    const l28 = JSON.stringify(load('L28'));
    for (const v of ['7,380', '492 kJ/mol', '끓는점처럼 정해진 값이 아니에요']) { expect(s).toContain(v); expect(l28).toContain(v); }
    expect(s).toContain('약 1,800 K(약 1,530 °C)');
    expect(JSON.stringify(load('L27'))).toContain('1,800 K(약 1,530 °C)');
    // 열적 NOx 1,800 K 는 «문턱»이 아니라 속도 곡선의 눈금 — 조건(체류 시간·O 농도)과 함께 말한다
    for (const t of [s, JSON.stringify(load('L27'))]) { expect(t).toContain('문턱이 아니에요'); expect(t).not.toMatch(/1,800 K[^—]{0,20}위에서 급격히/); }
    expect((1800 - 273.15).toFixed(0)).toBe('1527'); // «약 1,530 °C»
    expect((88.003 * 7380 / 1000 / 88.003).toFixed(2)).toBe('7.38'); // CF4 1 kg → 약 7.4 t
  });
});

// SE16 숫자 검산 — 물수지 M = E + B + D · N = M/(B + D) · B = E/(N − 1) − D (TH11 과 같은 장부), 산 부하 블로우다운, CaF2 스케일
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE16');
const AW = { H: 1.008, F: 18.998, Ca: 40.078 }; // IUPAC 2021 약식값
const HF = AW.H + AW.F;
const CAF2 = AW.Ca + 2 * AW.F;
const KSP = 3.45e-11; // SE14 와 같은 값
/** 물수지 + 녹은 것 수지 (보충수에서만 녹은 것이 들어올 때) */
const balance = (E: number, N: number, D = 0) => {
  const M = (E * N) / (N - 1);
  const B = E / (N - 1) - D;
  return { M, B, N: M / (B + D), water: E + B + D };
};
const why = (id: string, i: number) => quiz(L, id).options[i].why;

describe('SE16 순환수 관리', () => {
  it('식이 TH11 과 같다: TH11 풀이 ② (E 21, D 1, N 4 → B 6, M 28) 을 같은 함수로 재현', () => {
    const r = balance(21, 4, 1);
    expect(r.M).toBeCloseTo(28, 12);
    expect(r.B).toBeCloseTo(6, 12);
    expect(r.water).toBeCloseTo(r.M, 12);
    expect(r.N).toBeCloseTo(4, 12);
    const th = JSON.stringify(load('TH11'));
    expect(th).toContain('B = 6 L/h, M = 28 L/h');
    expect(th).toContain('M = E × N/(N − 1)');
    // 용어는 TH11·IN11 소유 — SE16 은 다시 정의하지 않고 [[ ]] 로 쓴다
    expect(L.newTerms).not.toContain('블로우다운');
    expect(L.newTerms).not.toContain('농축 배수');
    expect(L.newTerms).not.toContain('전도도');
    const b = card(L, '물수지').body;
    expect(b).toContain('**[[농축 배수]] N = 순환수 농도 ÷ 보충수 농도 = M ÷ (B + D)**');
    expect(b).toContain('**M = E + B + D**');
  });

  it('공식 카드: E 30 → N 3: B 15·M 45 · N 5: B 7.5·M 37.5 · N 10: B 3.33·M 33.33 · 절약 7.5·4.17', () => {
    const n3 = balance(30, 3), n5 = balance(30, 5), n10 = balance(30, 10);
    expect(n3.B).toBe(15); expect(n3.M).toBe(45);
    expect(n5.B).toBe(7.5); expect(n5.M).toBe(37.5);
    expect(n10.B.toFixed(2)).toBe('3.33'); expect(n10.M.toFixed(2)).toBe('33.33');
    expect((n3.M - n5.M).toFixed(1)).toBe('7.5');
    expect((n5.M - n10.M).toFixed(2)).toBe('4.17');
    const b = card(L, '증발이 정하는 블로우다운').body;
    for (const s of ['N = 3 → B = 30 ÷ 2 = 15 L/h, M = 45 L/h', 'N = 5 → B = 30 ÷ 4 = 7.5 L/h, M = 37.5 L/h', 'N = 10 → B = 30 ÷ 9 ≈ 3.33 L/h, M ≈ 33.33 L/h', '3 → 5: 7.5 L/h 절약, 5 → 10: 약 4.17 L/h 절약'])
      expect(b).toContain(s);
  });

  it('풀이 ①: 1,080 L/일 · 900 L/일 · 180 L/일 절약 · M ÷ B = 3, 5', () => {
    expect(45 * 24).toBe(1080);
    expect(37.5 * 24).toBe(900);
    expect(1080 - 900).toBe(180);
    expect(45 / 15).toBe(3);
    expect(37.5 / 7.5).toBe(5);
    const t = text(card(L, '풀이 ①'));
    for (const s of ['B = 30 ÷ (3 − 1) = 15 L/h, M = 30 + 15 = 45 L/h → 45 × 24 = 1,080 L/일', 'B = 30 ÷ (5 − 1) = 7.5 L/h, M = 30 + 7.5 = 37.5 L/h → 37.5 × 24 = 900 L/일', '1,080 − 900 = 180 L/일'])
      expect(t).toContain(s);
  });

  it('풀이 ②: HF 100 g/h → F 94.96 g/h → B ≥ 95 L/h · M 125 · 95 ÷ 7.5 ≈ 13배 · N ≈ 1.3', () => {
    const F = (100 * AW.F) / HF;
    expect(F.toFixed(2)).toBe('94.96');
    const B = F / 1.0;
    expect(B.toFixed(0)).toBe('95');
    expect(30 + 95).toBe(125);
    expect((95 / 7.5).toFixed(0)).toBe('13');
    expect((125 / 95).toFixed(1)).toBe('1.3');
    expect((125 / B).toFixed(1)).toBe('1.3');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['흡수 F = 100 × 18.998 ÷ 20.006 ≈ 94.96 g/h', 'B ≥ 94.96 g/h ÷ 1.0 g/L ≈ 95 L/h', 'M = E + B = 30 + 95 = 125 L/h', '95 ÷ 7.5 ≈ 13배', 'N = M ÷ B = 125 ÷ 95 ≈ 1.3'])
      expect(t).toContain(s);
    expect(JSON.stringify(card(L, '풀이 ②').whys)).toContain('100 g × 18.998 ÷ 20.006 ≈ 94.96 g');
  });

  it('스케일: F 1.0 g/L = 0.053 mol/L → Ca ≤ 1.2×10⁻⁸ mol/L ≈ 0.0005 mg/L · Ca 20 mg/L × 125 L/h = 2.5 g/h → CaF2 4.87 g/h ≈ 117 g/일 · 한 달 3.5 kg', () => {
    const f = 1.0 / AW.F;
    expect(f.toFixed(3)).toBe('0.053');
    const ca = KSP / (f * f);
    expect(ca.toExponential(1)).toBe('1.2e-8');
    expect((ca * AW.Ca * 1000).toFixed(4)).toBe('0.0005');
    expect((20 * 125) / 1000).toBe(2.5);
    const caf2 = (2.5 * CAF2) / AW.Ca;
    expect(caf2.toFixed(2)).toBe('4.87');
    expect((caf2 * 24).toFixed(0)).toBe('117');
    expect(((117 * 30) / 1000).toFixed(1)).toBe('3.5');
    const b = card(L, '스케일과 슬라임').body;
    for (const s of ['F 1.0 g/L(약 0.053 mol/L)', 'Ksp ÷ [F⁻]² ≈ 1.2×10⁻⁸ mol/L ≈ 0.0005 mg/L', 'Ca 20 mg/L × 125 L/h = 2.5 g/h → CaF2 2.5 × 78.074 ÷ 40.078 ≈ 4.87 g/h ≈ 117 g/일'])
      expect(b).toContain(s);
    expect(JSON.stringify(load('SE14'))).toContain('3.45×10⁻¹¹');
  });

  it('정상 상태까지: 500 ÷ 7.5 ≈ 67 h · 3~5 시상수 = 95~99 %', () => {
    expect((500 / 7.5).toFixed(0)).toBe('67');
    expect((1 - Math.exp(-3)) * 100).toBeGreaterThan(95);
    expect((1 - Math.exp(-5)) * 100).toBeGreaterThan(99);
    expect(JSON.stringify(card(L, '블로우다운 최적화').whys)).toContain('500 ÷ 7.5 ≈ 67 h');
  });

  it('q2: E 30·N 4 → B 10 (오답 7.5·120·40) · q4: N 3 → M 45 (오답 90·15·20) · q6: 50 ÷ 0.5 = 100 (오답 25·0.01)', () => {
    const q2 = balance(30, 4);
    expect(q2.B).toBe(10); expect(q2.M).toBe(40);
    expect(30 / 4).toBe(7.5); expect(30 * 4).toBe(120);
    expect(correct(quiz(L, 'SE16-q2'))).toBe('10 L/h');
    expect(why('SE16-q2', 1)).toContain('B = 30 ÷ (4 − 1) = 10 L/h');
    expect(balance(30, 3).M).toBe(45);
    expect(30 * 3).toBe(90);
    expect((30 * 2) / 3).toBe(20);
    expect(correct(quiz(L, 'SE16-q4'))).toBe('45 L/h');
    expect(why('SE16-q4', 3)).toContain('M = 30 × 3 ÷ (3 − 1) = 45 L/h');
    expect(50 / 0.5).toBe(100);
    expect(50 * 0.5).toBe(25);
    expect(0.5 / 50).toBe(0.01);
    expect(correct(quiz(L, 'SE16-q6'))).toBe('100 L/h');
  });

  it('농축 배수는 «순환수 ÷ 보충수» — 거꾸로 쓴 보기는 오답이고 그 이유를 밝힌다', () => {
    const q = quiz(L, 'SE16-q5');
    expect(correct(q)).toBe('순환수 농도 ÷ 보충수 농도 = M ÷ (B + D)');
    expect(q.options[0].text).toBe('보충수 농도 ÷ 순환수 농도');
    expect(q.options[0].why).toContain('거꾸로');
  });
});

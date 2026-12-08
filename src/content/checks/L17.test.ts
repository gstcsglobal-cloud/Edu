import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { R } from '../../engine';

const { lesson, text } = load('L17');
const AW = { H: 1.008, O: 15.999, Na: 22.990, F: 18.998 }; // IUPAC 2021
const M_NaOH = AW.Na + AW.O + AW.H;
const M_HF = AW.H + AW.F;
const F = 96485.33212; // C/mol (CODATA/SI 2019)
const pH = (h: number) => -Math.log10(h);

describe('L17 산과 염기 — 숫자 검산', () => {
  it('pH 정의: 10⁻³ → 3, 10⁻² → 2, 10⁻⁷ → 7; pH 3 vs 5 = 100배; NaOH 10⁻³ → 11', () => {
    expect(pH(1e-3)).toBeCloseTo(3, 12);
    expect(pH(1e-2)).toBeCloseTo(2, 12);
    expect(pH(1e-7)).toBeCloseTo(7, 12);
    expect(10 ** (5 - 3)).toBe(100);
    expect(14 - -Math.log10(1e-3)).toBeCloseTo(11, 12);
    answerHas(lesson, 'L17-q1', '100');
    answerHas(lesson, 'L17-q3', '3');
    answerHas(lesson, 'L17-q5', '11');
  });

  it('몰질량: NaOH 39.997, HF 20.006', () => {
    expect(fmt(M_NaOH, 3)).toBe('39.997');
    expect(fmt(M_HF, 3)).toBe('20.006');
    shows(text, '22.990 + 15.999 + 1.008 = 39.997');
    shows(text, '1.008 + 18.998 = 20.006');
  });

  it('예제 ①·q4: HCl 0.01 M × 1,000 L = 10 mol → NaOH 400.0 g, 25 wt% 1.6 kg (오답 40·800·4,000)', () => {
    const n = 0.01 * 1000;
    expect(n).toBe(10);
    expect(fmt(n * M_NaOH, 1)).toBe('400.0');
    expect(fmt(n * M_NaOH / 0.25 / 1000, 1)).toBe('1.6');
    exampleHas(lesson, 'NaOH', '400.0 g');
    exampleHas(lesson, 'NaOH', '1.6 kg');
    answerHas(lesson, 'L17-q4', '400');
    optionHas(lesson, 'L17-q4', 0, String(Math.round(1 * M_NaOH)));
    optionHas(lesson, 'L17-q4', 1, String(Math.round(2 * n * M_NaOH)));
    optionHas(lesson, 'L17-q4', 2, fmt(100 * M_NaOH, 0, true));
  });

  it('예제 ②·q6: HF 100 g → 4.999 mol → NaOH 199.9 g ≈ 200 g', () => {
    const n = 100 / M_HF;
    expect(fmt(n, 3)).toBe('4.999');
    expect(fmt(n * M_NaOH, 1)).toBe('199.9');
    exampleHas(lesson, 'HF 100 g', '4.999 mol');
    exampleHas(lesson, 'HF 100 g', '199.9 g');
    answerHas(lesson, 'L17-q6', '200');
    optionHas(lesson, 'L17-q6', 1, String(Math.round(100 * M_HF / M_NaOH))); // 50 g
  });

  it('HF 0.01 M (Ka 6.8×10⁻⁴) → [H⁺] 2.29×10⁻³, pH 2.64; pKa 3.17', () => {
    const Ka = 6.8e-4, C = 0.01;
    const x = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * C)) / 2;
    expect(fmt(x * 1e3, 2)).toBe('2.29');
    expect(fmt(pH(x), 2)).toBe('2.64');
    expect(fmt(-Math.log10(Ka), 2)).toBe('3.17');
    shows(text, '2.29×10⁻³'); shows(text, '2.64');
  });

  it('네른스트 기울기 59.16 / 64.12 mV, 보정 없는 50 °C 표시 10.25 (오답 9.77·10.84), 50 °C 중성 6.63', () => {
    const slope = (tc: number) => (Math.LN10 * R * (tc + 273.15)) / F * 1000;
    expect(fmt(slope(25), 2)).toBe('59.16');
    expect(fmt(slope(50), 2)).toBe('64.12');
    shows(text, '59.16 mV/pH'); shows(text, '64.12 mV/pH');
    const shown = 7 + 3 * (64.12 / 59.16);
    expect(fmt(shown, 2)).toBe('10.25');
    answerHas(lesson, 'L17-q8', '10.25');
    optionHas(lesson, 'L17-q8', 0, fmt(7 + 3 * (59.16 / 64.12), 2));
    optionHas(lesson, 'L17-q8', 3, fmt(10 * (64.12 / 59.16), 2));
    expect(fmt(13.26 / 2, 2)).toBe('6.63');
    shows(text, '6.63');
  });
});

// «왜?» 꼬리물기(CONTENT_GUIDE §7)에 새로 쓴 숫자
type WhyNode = { q: string; a: string; more?: WhyNode[] };
const whyAll = (ws: WhyNode[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyAll(w.more)]);
const whysOf = (l: typeof lesson) => l.cards.flatMap((c) => whyAll((c as { whys?: WhyNode[] }).whys)).join('\n');

describe('L17 «왜?» 숫자 검산', () => {
  const W = whysOf(lesson);
  const has = (s: string) => expect(W.includes(s), `whys 에 «${s}» 없음`).toBe(true);
  it('중성 물 1,000 L + NaOH 0.040 g(0.001 mol) → [OH⁻] 10⁻⁶ → pH ≈ 8 (물 자체 이온화 포함해도 8.00)', () => {
    const mol = 0.001;
    has(`**${fmt(mol * M_NaOH, 3)} g**`);
    const c = mol / 1000; // mol/L
    // 전하 균형 [Na⁺] + [H⁺] = [OH⁻], [H⁺][OH⁻] = 1e-14
    const OH = (c + Math.sqrt(c * c + 4e-14)) / 2;
    expect(fmt(14 + Math.log10(OH), 2)).toBe('8.00');
    has('pH ≈ **8**'); has('10⁻⁶ mol/L');
    has(`NaOH ${fmt(10 * M_NaOH, 1)} g`); // 풀이 ① 인용 400.0
  });
  it('본문 값 인용: Ka 6.8×10⁻⁴, 59.16 mV, 6.63, 13.26', () => {
    has('6.8×10⁻⁴'); has('59.16 mV'); has('6.63'); has('13.26');
  });
});

describe('L17 «왜?» 검토 보강', () => {
  const W = whysOf(lesson);
  // HF(aq) ⇌ H⁺(aq) + F⁻(aq) — NBS 표(Wagman 1982) ΔfH°·ΔfG°, kJ/mol (H⁺ = 0)
  const dH = -332.63 - -320.08;
  const dG = -278.79 - -296.82;
  it('물속 HF 이온화: ΔH° < 0(살짝 발열) · ΔG° > 0 → 엔트로피가 승부, Ka ≈ 6.8×10⁻⁴', () => {
    expect(dH).toBeLessThan(0);
    expect(dH).toBeGreaterThan(-20);
    expect(dG).toBeGreaterThan(0);
    const dS = ((dH - dG) * 1000) / 298.15; // J/mol·K
    expect(dS).toBeLessThan(-80);
    const Ka = Math.exp((-dG * 1000) / (R * 298.15));
    expect(Ka).toBeGreaterThan(6e-4);
    expect(Ka).toBeLessThan(8e-4);
    expect(W).toContain('살짝 발열');
    expect(W).toContain('**엔트로피**');
  });
});

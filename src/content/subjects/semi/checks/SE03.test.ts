// SE03 숫자 검산 — SiO2 생성량(0 °C·20 °C 기준), SiH4 산소량, WF6 → HF
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const L = load('SE03');
const AW = { Si: 28.085, O: 15.999, H: 1.008, F: 18.998, C: 12.011 };
const M_SiO2 = AW.Si + 2 * AW.O;
const M_SiH4 = AW.Si + 4 * AW.H;
const M_HF = AW.H + AW.F;
const VM0 = 22.414, VM20 = 24.055;

describe('SE03 증착 배기', () => {
  it('몰질량: SiO2 60.08 · SiH4 32.12 · 질량비 1.87 · TEOS 약 208', () => {
    expect(M_SiO2).toBeCloseTo(60.083, 3);
    expect(M_SiH4.toFixed(2)).toBe('32.12');
    expect((M_SiO2 / M_SiH4).toFixed(2)).toBe('1.87');
    const teos = AW.Si + 4 * (AW.O + 2 * AW.C + 5 * AW.H);
    expect(Math.round(teos)).toBe(208);
    const b = card(L, 'SiH4 가 타면').body;
    for (const s of ['**60.08 g**', '32.12 g', '**1.87배**']) expect(b).toContain(s);
    expect(correct(quiz(L, 'SE03-q1'))).toBe('약 60 g');
  });
  it('현장·풀이 ①: 1 SLM × 24 h → 3,860 g(0 °C) · 3,597 g(20 °C)', () => {
    const n0 = 1440 / VM0, n20 = 1440 / VM20;
    const g0 = n0 * M_SiO2, g20 = n20 * M_SiO2;
    expect(Math.round(g0)).toBe(3860);
    expect(Math.round(g20)).toBe(3597);
    expect(Math.round(g0 - g20)).toBe(263);
    expect(Math.round(((g0 - g20) / g0) * 100)).toBe(7);
    const t = text(card(L, '풀이 ①'));
    for (const s of [n0.toFixed(2), n20.toFixed(2), '3,860 g', '3,597 g', '263 g']) expect(t).toContain(s);
    const f = card(L, '하루 처리하면').body;
    expect(shows(f, n0, 1)).toBe(true);
    expect(f).toContain('**3.86 kg/일**');
    expect(correct(quiz(L, 'SE03-q4'))).toContain((g0 / 1000).toFixed(2));
    expect(correct(quiz(L, 'SE03-q5'))).toContain((g20 / 1000).toFixed(2));
    // 오답 산수
    expect((n0 * M_SiH4 / 1000).toFixed(2)).toBe('2.06');
    expect((1440 * M_SiO2 / 1000).toFixed(1)).toBe('86.5');
    expect((g0 * VM20 / VM0 / 1000).toFixed(2)).toBe('4.14');
    expect((g0 * (VM0 / VM20) ** 2 / 1000).toFixed(2)).toBe('3.35');
  });
  it('SiH4 + 2 O2: 이론 O2 2 SLM, 공기 2 ÷ 0.21 = 9.52', () => {
    expect((2 / 0.21).toFixed(2)).toBe('9.52');
    expect(correct(quiz(L, 'SE03-q3'))).toBe('2 SLM');
  });
  it('풀이 ②: WF6 0.1 SLM × 60 min → HF 1.606 mol ≈ 32.1 g', () => {
    const n = 6 / VM0;
    const hf = n * 6;
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(n.toFixed(4));
    expect(t).toContain(hf.toFixed(3));
    expect(shows(t, hf * M_HF, 1)).toBe(true);
    expect(correct(quiz(L, 'SE03-q8'))).toContain((hf * M_HF).toFixed(1));
    expect((n * M_HF).toFixed(1)).toBe('5.4');
    expect((n * 3 * M_HF).toFixed(1)).toBe('16.1');
    expect((6 * M_HF).toFixed(0)).toBe('120');
  });
  it('반응식 원자 수 보존', () => {
    const cnt = (f: Record<string, number>[]) => f.reduce((a, x) => { for (const k in x) a[k] = (a[k] ?? 0) + x[k]; return a; }, {} as Record<string, number>);
    // 3 SiH4 + 4 NH3 → Si3N4 + 12 H2
    expect(cnt([{ Si: 3, H: 12 }, { N: 4, H: 12 }])).toEqual(cnt([{ Si: 3, N: 4 }, { H: 24 }]));
    // 6 TiCl4 + 8 NH3 → 6 TiN + 24 HCl + N2
    expect(cnt([{ Ti: 6, Cl: 24 }, { N: 8, H: 24 }])).toEqual(cnt([{ Ti: 6, N: 6 }, { H: 24, Cl: 24 }, { N: 2 }]));
    // 2 Al(CH3)3 + 3 H2O → Al2O3 + 6 CH4
    expect(cnt([{ Al: 2, C: 6, H: 18 }, { H: 6, O: 3 }])).toEqual(cnt([{ Al: 2, O: 3 }, { C: 6, H: 24 }]));
    // SiO2 + 4 HF → SiF4 + 2 H2O
    expect(cnt([{ Si: 1, O: 2 }, { H: 4, F: 4 }])).toEqual(cnt([{ Si: 1, F: 4 }, { H: 4, O: 2 }]));
    const b = card(L, '대표 반응과 부산물').body;
    for (const s of ['3 SiH4 + 4 NH3 → Si3N4 + 12 H2', '6 TiCl4 + 8 NH3 → 6 TiN + 24 HCl + N2', '2 Al(CH3)3 + 3 H2O → Al2O3 + 6 CH4', 'SiO2 + 4 HF → SiF4 + 2 H2O']) expect(b).toContain(s);
  });
});

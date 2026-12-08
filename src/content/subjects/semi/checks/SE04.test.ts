// SE04 숫자 검산 — SiF4 가수분해 HF·SiO2, CF4 CO2 환산, GWP(AR6 = chem L28), 반응식 보존
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const L = load('SE04');
const AW = { Si: 28.085, O: 15.999, H: 1.008, F: 18.998, C: 12.011 };
const M_HF = AW.H + AW.F, M_SiO2 = AW.Si + 2 * AW.O, M_CF4 = AW.C + 4 * AW.F;
const VM0 = 22.414;
const GWP = { CF4: 7380, C2F6: 12400, CHF3: 14600, NF3: 17400, SF6: 24300 };

describe('SE04 식각 배기', () => {
  it('풀이 ①: SiF4 0.05 SLM × 1 h → HF 10.7 g · SiO2 8.04 g', () => {
    const n = 3 / VM0;
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(n.toFixed(4));
    expect(t).toContain((n * 4).toFixed(4));
    expect(shows(t, n * 4 * M_HF, 1)).toBe(true);
    expect(shows(t, n * M_SiO2, 2)).toBe(true);
    expect(correct(quiz(L, 'SE04-q4'))).toContain((n * 4 * M_HF).toFixed(1));
    // 오답 산수
    expect((n * M_HF).toFixed(1)).toBe('2.7');
    expect((n * 2 * M_HF).toFixed(1)).toBe('5.4');
    expect((n * M_SiO2).toFixed(1)).toBe('8.0');
  });
  it('풀이 ②: CF4 0.1 SLM × 1 h → 23.56 g × 7,380 ≈ 173.9 kg CO2-eq, DRE 90 % → 17.4', () => {
    const n = 6 / VM0, g = n * M_CF4;
    expect(g.toFixed(2)).toBe('23.56');
    const kg = (g * GWP.CF4) / 1000;
    expect(kg.toFixed(1)).toBe('173.9');
    expect(((g * 0.1 * GWP.CF4) / 1000).toFixed(1)).toBe('17.4');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['0.2677', '23.56 g', '173.9 kg', '2.356 g', '17.4 kg']) expect(t).toContain(s);
    expect(correct(quiz(L, 'SE04-q5'))).toContain('173.9');
    expect((((0.1 / VM0) * M_CF4 * GWP.CF4) / 1000).toFixed(1)).toBe('2.9');
  });
  it('GWP 는 AR6 값이며 chem L28 과 같은 글자', () => {
    const b = card(L, '성분표와 GWP').body;
    for (const [k, v] of Object.entries(GWP)) expect(b).toContain(`${k} **${v.toLocaleString('en-US')}**`);
    const l28 = JSON.stringify(load('L28'));
    for (const v of [GWP.CF4, GWP.C2F6, GWP.NF3, GWP.SF6]) expect(l28).toContain(v.toLocaleString('en-US'));
    const max = Object.entries(GWP).filter(([k]) => k !== 'C2F6').sort((a, b) => b[1] - a[1])[0][0];
    expect(correct(quiz(L, 'SE04-q6'))).toBe(max);
  });
  it('반응식 원자 수 보존', () => {
    const cnt = (f: Record<string, number>[]) => f.reduce((a, x) => { for (const k in x) a[k] = (a[k] ?? 0) + x[k]; return a; }, {} as Record<string, number>);
    // SiF4 + 2 H2O → SiO2 + 4 HF
    expect(cnt([{ Si: 1, F: 4 }, { H: 4, O: 2 }])).toEqual(cnt([{ Si: 1, O: 2 }, { H: 4, F: 4 }]));
    // 3 SiF4 + 2 H2O → SiO2 + 2 H2SiF6
    expect(cnt([{ Si: 3, F: 12 }, { H: 4, O: 2 }])).toEqual(cnt([{ Si: 1, O: 2 }, { H: 4, Si: 2, F: 12 }]));
    // SiO2 + CF4 → SiF4 + CO2
    expect(cnt([{ Si: 1, O: 2 }, { C: 1, F: 4 }])).toEqual(cnt([{ Si: 1, F: 4 }, { C: 1, O: 2 }]));
    // COF2 + H2O → CO2 + 2 HF
    expect(cnt([{ C: 1, O: 1, F: 2 }, { H: 2, O: 1 }])).toEqual(cnt([{ C: 1, O: 2 }, { H: 2, F: 2 }]));
    expect(card(L, 'H2SiF6').body).toContain('3 SiF4 + 2 H2O → SiO2 + 2 H2SiF6');
    expect(card(L, '물을 만난 뒤').formula).toBe('SiF4 + 2 H2O → SiO2 + 4 HF');
  });
});

// SE11 숫자 검산 — F 원자 수 = HF 최대 mol, 한 시간 HF·NaOH, 출구 mg/Nm³·ppm, 오답 산수
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE11');
const AW = { H: 1.008, F: 18.998, Na: 22.99, O: 15.999 };
const M_HF = AW.H + AW.F; // 20.006
const VM0 = 22.414;

describe('SE11 부산물과 2차 오염', () => {
  it('HF 20.006 · NaOH 40.00', () => {
    expect(M_HF.toFixed(3)).toBe('20.006');
    expect((AW.Na + AW.O + AW.H).toFixed(2)).toBe('40.00');
  });
  it('F 원자 수: NF3 3 · CF4 4 · SF6 6 (CF4 + 2 H2O → CO2 + 4 HF 원자 보존)', () => {
    const b = card(L, 'F 하나').body;
    for (const s of ['NF3 1 mol → F 3개 → **HF 최대 3 mol**', 'CF4 1 mol → HF 4 mol', 'SF6 1 mol → HF 6 mol']) expect(b).toContain(s);
    // CF4 + 2 H2O: C1 F4 H4 O2 = CO2 + 4 HF
    expect({ C: 1, F: 4, H: 2 * 2, O: 2 }).toEqual({ C: 1, F: 4, H: 4, O: 2 });
    expect(correct(quiz(L, 'SE11-q2'))).toBe('3 mol');
  });
  it('풀이 ①: NF3 1.0 + CF4 0.20 SLM(DRE 95 %) 1 h → HF 10.065 mol ≈ 201.4 g, NaOH ≈ 402.6 g', () => {
    const nN = 60 / VM0, hfN = nN * 3;
    expect(nN.toFixed(4)).toBe('2.6769');
    expect(hfN.toFixed(4)).toBe('8.0307');
    const nC = 12 / VM0, dC = nC * 0.95, hfC = dC * 4;
    expect(nC.toFixed(5)).toBe('0.53538');
    expect(dC.toFixed(5)).toBe('0.50861');
    expect(hfC.toFixed(4)).toBe('2.0344');
    const tot = hfN + hfC;
    expect(tot.toFixed(3)).toBe('10.065');
    expect((tot * M_HF).toFixed(1)).toBe('201.4');
    expect((tot * 40.0).toFixed(1)).toBe('402.6');
    const t = text(card(L, '풀이 ①'));
    for (const s of ['60 ÷ 22.414 = 2.6769 mol', '2.6769 × 3 = 8.0307 mol', '12 ÷ 22.414 = 0.53538 mol', '0.53538 × 0.95 = 0.50861 mol', '0.50861 × 4 = 2.0344 mol', '8.0307 + 2.0344 = 10.065 mol', '10.065 × 20.006 ≈ 201.4 g', '10.065 mol × 40.00 ≈ 402.6 g'])
      expect(t).toContain(s);
  });
  it('풀이 ②: 201.4 g/h × 0.005 ≈ 1.007 g/h ÷ 60 Nm³/h ≈ 16.8 mg/Nm³ ≈ 18.8 ppm', () => {
    const out = 201.4 * (1 - 0.995);
    expect(out.toFixed(3)).toBe('1.007');
    expect((1000 * 60) / 1000).toBe(60);
    const mg = (out / 60) * 1000;
    expect(mg.toFixed(1)).toBe('16.8');
    expect((out / 60).toFixed(4)).toBe('0.0168');
    expect(((16.8 * VM0) / M_HF).toFixed(1)).toBe('18.8');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['201.4 × (1 − 0.995) ≈ 1.007 g/h', '1,000 L/min × 60 = 60,000 L/h = 60 Nm³/h', '1.007 g/h ÷ 60 Nm³/h ≈ 0.0168 g/Nm³ = 16.8 mg/Nm³', '16.8 × 22.414 ÷ 20.006 ≈ 18.8 ppm'])
      expect(t).toContain(s);
  });
  it('q4: NF3 0.5 SLM 1 h → 1.3384 mol × 3 × 20.006 ≈ 80.3 g · 오답 26.8·160.7', () => {
    const n = 30 / VM0;
    expect(n.toFixed(4)).toBe('1.3384');
    expect((n * 3).toFixed(4)).toBe('4.0153');
    expect((n * 3 * M_HF).toFixed(1)).toBe('80.3');
    expect((n * M_HF).toFixed(1)).toBe('26.8');
    expect((n * 6 * M_HF).toFixed(1)).toBe('160.7');
    const q = quiz(L, 'SE11-q4');
    expect(correct(q)).toBe('약 80.3 g');
    expect(q.options[q.answer].why).toContain('30 L ÷ 22.414 = 1.3384 mol, × 3 = 4.0153 mol, × 20.006 ≈ 80.3 g');
  });
  it('q5: 1.2 g/h ÷ 60 Nm³/h = 20 mg/Nm³ · 오답 0.02·1,200', () => {
    expect(((1.2 / 60) * 1000).toFixed(0)).toBe('20');
    expect((1.2 / 60).toFixed(2)).toBe('0.02');
    expect(1.2 * 1000).toBe(1200);
    expect(correct(quiz(L, 'SE11-q5'))).toBe('약 20 mg/Nm³');
  });
  it('CF4 GWP 1 kg → 약 7.4 t (chem L28 7,380)', () => {
    expect((7380 / 1000).toFixed(1)).toBe('7.4');
    expect(JSON.stringify(load('L28'))).toContain('7,380');
  });
});

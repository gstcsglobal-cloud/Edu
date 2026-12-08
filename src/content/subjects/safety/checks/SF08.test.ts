import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF08');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF08 에 «${s}» 없음`).toBe(true);
const HF = 1.008 + 18.998, Ca = 40.078;
const CaGlu = 12 * 12.011 + 22 * 1.008 + 40.078 + 14 * 15.999; // C12H22CaO14 무수물

describe('SF08 불산 — 숫자 검산', () => {
  it('HF 20.006 · 칼슘 글루코네이트 430.37', () => {
    expect(HF.toFixed(3)).toBe('20.006'); expect(CaGlu.toFixed(2)).toBe('430.37');
  });
  it('수식 카드: HF 0.10 g → 5.00 mmol → Ca 2.50 mmol → 0.100 g · 혈청 2.5 mmol/L', () => {
    const t = text(card(l, 'CaF2'));
    const n = 0.10 / HF; expect(n.toFixed(6)).toBe('0.004999');
    expect((n * 1000).toFixed(2)).toBe('5.00'); expect((n / 2 * 1000).toFixed(2)).toBe('2.50');
    expect((n / 2 * Ca).toFixed(3)).toBe('0.100'); expect((2.5e-3 * Ca).toFixed(3)).toBe('0.100');
    for (const s of ['0.10 ÷ 20.006 = 0.004999 mol = **5.00 mmol**', '5.00 ÷ 2 = **2.50 mmol**', '× 40.078 g/mol = **0.100 g**']) expect(t).toContain(s);
  });
  it('풀이 ①: 4.999 mmol · 0.1002 g Ca · 1.452 mmol · 2.904 mmol · 58 %', () => {
    const t = text(card(l, '풀이 ①'));
    const nF = 2.0 * 0.05 / HF * 1000; expect(nF.toFixed(3)).toBe('4.999');
    expect((nF / 2).toFixed(3)).toBe('2.499'); expect((nF / 2 * Ca / 1000).toFixed(4)).toBe('0.1002');
    const nCa = 25 * 0.025 / CaGlu * 1000; expect(25 * 0.025).toBe(0.625); expect(nCa.toFixed(3)).toBe('1.452');
    expect((2 * nCa).toFixed(3)).toBe('2.904'); expect(Math.round(2 * nCa / nF * 100)).toBe(58);
    for (const s of ['2.0 g × 0.05 = 0.10 g → 0.10 ÷ 20.006 = 4.999 mmol', '4.999 ÷ 2 = 2.499 mmol → × 40.078 = 0.1002 g', '25 g × 0.025 = 0.625 g → 0.625 ÷ 430.37 = 1.452 mmol', '1.452 × 2 = 2.904 mmol → 2.904 ÷ 4.999 = 58 %']) expect(t).toContain(s);
  });
  it('q5: HF 0.2 g → Ca 0.20 g · 오답 0.40(1:1) · 0.80(거꾸로)', () => {
    const q = quiz(l, 'SF08-q5');
    const n = 0.2 / HF * 1000; expect(n.toFixed(3)).toBe('9.997'); expect((n / 2).toFixed(3)).toBe('4.999');
    expect((n / 2 * Ca / 1000).toFixed(2)).toBe('0.20'); expect(correct(q)).toBe('약 0.20 g');
    expect((n * Ca / 1000).toFixed(2)).toBe('0.40'); expect((n * 2 * Ca / 1000).toFixed(2)).toBe('0.80');
    expect(q.options[0].why).toContain('0.2 ÷ 20.006 = 9.997 mmol F⁻ → ÷ 2 = 4.999 mmol Ca');
  });
  it('pH: 0.01 mol/L HF 2.64 · HCl 2.00 (L17, Ka 6.8×10⁻⁴)', () => {
    const Ka = 6.8e-4, C0 = 0.01; const x = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * C0)) / 2;
    expect((-Math.log10(x)).toFixed(2)).toBe('2.64');
    has('염산은 pH 2.00, HF 는 pH 약 2.64');
  });
  it('증상 지연 대략값', () => { has('**20~50 %** — 1~8시간 뒤'); has('최대 24시간'); });
});

// MT11 세라믹·유리·내화물 — 열충격 ΔTc·HF 소모량(몰 계산)을 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc } from './_mt';

const { L, has } = lessonText('MT11');
const Si = 28.085, O = 15.999, H = 1.008, F = 18.998; // IUPAC 2021 약식값
const SIO2 = Si + 2 * O, HF = H + F;
const dTc = (s: number, nu: number, E_MPa: number, a: number) => (s * (1 - nu)) / (E_MPa * a);

describe('MT11 숫자 검산', () => {
  it('몰질량 SiO2 60.083 · HF 20.006 · 1.33 / 2.00 g per g', () => {
    expect(SIO2.toFixed(3)).toBe('60.083');
    expect(HF.toFixed(3)).toBe('20.006');
    expect((4 * HF).toFixed(3)).toBe('80.024');
    expect((6 * HF).toFixed(3)).toBe('120.036');
    expect(((4 * HF) / SIO2).toFixed(2)).toBe('1.33');
    expect(((6 * HF) / SIO2).toFixed(2)).toBe('2.00');
    has('80.024 ÷ 60.083 = 1.33, 120.036 ÷ 60.083 = 2.00');
  });

  it('반응식 원자 수: SiO2 + 4 HF → SiF4 + 2 H2O · SiO2 + 6 HF → H2SiF6 + 2 H2O', () => {
    type A = Record<'Si' | 'O' | 'H' | 'F', number>;
    const add = (...xs: [number, Partial<A>][]): A => xs.reduce<A>((t, [n, f]) => {
      for (const k of Object.keys(f) as (keyof A)[]) t[k] += n * (f[k] ?? 0);
      return t;
    }, { Si: 0, O: 0, H: 0, F: 0 });
    const sio2 = { Si: 1, O: 2 }, hf = { H: 1, F: 1 }, h2o = { H: 2, O: 1 };
    expect(add([1, sio2], [4, hf])).toEqual(add([1, { Si: 1, F: 4 }], [2, h2o]));
    expect(add([1, sio2], [6, hf])).toEqual(add([1, { H: 2, Si: 1, F: 6 }], [2, h2o]));
    has('SiO2 + 4 HF → SiF4 + 2 H2O');
    has('SiO2 + 6 HF → H2SiF6 + 2 H2O');
  });

  it('풀이 ① 알루미나 234 ÷ 2.96 = 79 K · 석영 41.5 ÷ 0.0396 = 1,048 K · 약 13배', () => {
    const al = dTc(300, 0.22, 370000, 8.0e-6);
    const qz = dTc(50, 0.17, 72000, 0.55e-6);
    expect((300 * 0.78).toFixed(0)).toBe('234');
    expect((370000 * 8.0e-6).toFixed(2)).toBe('2.96');
    expect(al.toFixed(0)).toBe('79');
    expect((50 * 0.83).toFixed(1)).toBe('41.5');
    expect((72000 * 0.55e-6).toFixed(4)).toBe('0.0396');
    expect(fc(qz)).toBe('1,048');
    expect((qz / al).toFixed(0)).toBe('13');
    expect(300 / 50).toBe(6);
    expect((8.0 / 0.55).toFixed(1)).toBe('14.5');
    const tx = text(card(L, '급냉에 얼마나'));
    for (const s of ['300 × 0.78 = 234', '370,000 × 8.0 × 10⁻⁶ = 2.96 → ΔTc = 234 ÷ 2.96 = 79 K', '50 × 0.83 = 41.5', '72,000 × 0.55 × 10⁻⁶ = 0.0396 → ΔTc = 41.5 ÷ 0.0396 = 1,048 K ≈ 1,050 K', '1,048 ÷ 79 = 13']) expect(tx).toContain(s);
  });

  it('석영 α 는 탄소강의 약 22분의 1', () => {
    expect((1.2e-5 / 0.55e-6).toFixed(1)).toBe('21.8');
    has('1.2 × 10⁻⁵ ÷ 0.55 × 10⁻⁶ = 21.8');
  });

  it('풀이 ② 0.50 g: 0.008322 mol · HF 0.67 g · SiF4 187 mL · 6 HF 1.00 g', () => {
    const n = 0.5 / SIO2;
    expect(n.toFixed(6)).toBe('0.008322');
    expect((4 * n).toFixed(5)).toBe('0.03329');
    expect((4 * n * HF).toFixed(3)).toBe('0.666');
    expect((n * 22.414 * 1000).toFixed(0)).toBe('187');
    expect((6 * n).toFixed(5)).toBe('0.04993');
    expect((6 * n * HF).toFixed(3)).toBe('0.999');
    const tx = text(card(L, '0.50 g'));
    for (const s of ['28.085 + 2 × 15.999 = 60.083 g/mol', '1.008 + 18.998 = 20.006 g/mol', '0.50 ÷ 60.083 = 0.008322 mol', '4 × 0.008322 = 0.03329 mol → × 20.006 = 0.666 g ≈ 0.67 g', '0.008322 mol × 22.414 L/mol = 0.187 L = 187 mL', '6 × 0.008322 = 0.04993 mol → × 20.006 = 0.999 g ≈ 1.00 g']) expect(tx).toContain(s);
  });

  it('q4 SiC 344 ÷ 1.64 = 210 K · 오답 244 / 21만 / 2.1', () => {
    expect(dTc(400, 0.14, 410000, 4.0e-6).toFixed(0)).toBe('210');
    expect((400 / 1.64).toFixed(0)).toBe('244');
    expect((344 / (410 * 4.0e-6) / 1e4).toFixed(0)).toBe('21');
    expect((344 / (410000 * 4.0e-4)).toFixed(1)).toBe('2.1');
    const q = quiz(L, 'MT11-q4');
    expect(correct(q)).toBe('약 210 K');
    expect(q.options[0].why).toContain('400 × 0.86 = 344, 410,000 × 4.0 × 10⁻⁶ = 1.64 → 344 ÷ 1.64 = 210 K');
  });

  it('q5 3.0 g SiO2 → HF 4.0 g · 오답 1.0 / 2.3 / 6.0', () => {
    const n = 3.0 / SIO2;
    expect(n.toFixed(5)).toBe('0.04993');
    expect((4 * n).toFixed(4)).toBe('0.1997');
    expect((4 * n * HF).toFixed(1)).toBe('4.0');
    expect((n * HF).toFixed(1)).toBe('1.0');
    expect(((3.0 * SIO2) / (4 * HF)).toFixed(1)).toBe('2.3');
    expect((6 * n * HF).toFixed(1)).toBe('6.0');
    const q = quiz(L, 'MT11-q5');
    expect(correct(q)).toBe('약 4.0 g');
    expect(q.options[2].why).toContain('3.0 ÷ 60.083 = 0.04993 mol → × 4 = 0.1997 mol → × 20.006 = 4.0 g');
  });

  it('전기음성도 F 3.98 · Si 1.90', () => {
    has('3.98');
    has('(1.90)');
  });
});

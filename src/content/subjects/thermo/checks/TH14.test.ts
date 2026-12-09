// TH14 공기 압축기와 CDA — 압축 수분(IF97)·응축수·드라이어 노점(IAPWS 2011)·2단 압축·초크 누설 동력 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { psatIF97, psubIce, solve, K, hum } from './_th';

const L = load('TH14');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const ps = (c: number) => psatIF97(K(c));
const PA = 801.325; // 0.7 MPa(게이지) 절대 kPa
const k = 1.4, cp = 1.005, T1 = K(20);

describe('TH14 숫자 검산', () => {
  it('포화 압력: 35 °C 5.629 · 50 °C 12.35 · 3 °C 0.7581 kPa · 얼음 −40 °C 12.84 Pa', () => {
    expect(ps(35).toFixed(3)).toBe('5.629');
    expect(ps(50).toFixed(2)).toBe('12.35');
    expect(ps(3).toFixed(4)).toBe('0.7581');
    expect(psubIce(K(-40)).toFixed(2)).toBe('12.84');
  });

  it('압축 수증기: × 7.91 → 12.53 kPa → 압력 노점 약 50 °C', () => {
    const r = PA / 101.325;
    expect(r.toFixed(2)).toBe('7.91');
    expect((1.585 * r).toFixed(2)).toBe('12.53');
    const pdp = solve((t) => ps(t) - 1.585 * r, 0, 99);
    expect(Math.round(pdp)).toBe(50);
    const c = text(card(L, '압축하면 물이 생긴다'));
    expect(c).toContain('801.325 ÷ 101.325 ≈ 7.91');
    expect(c).toContain('1.585 × 7.91 ≈ **12.53 kPa**');
    expect(c).toContain('50 °C 포화 압력 12.35 kPa');
  });

  it('응축수: 4.40 g/kg′ · 5.48 · 12.92 kg/min · 70.8 g/min · 4.25 kg/h · 102 L/일 · 들어온 물 127.6 g/min·7.66 kg/h', () => {
    const x1 = hum(1.585), x2 = hum(5.629, PA);
    expect((x1 * 1000).toFixed(2)).toBe('9.88');
    expect((x2 * 1000).toFixed(2)).toBe('4.40');
    expect((9.88 - 4.40).toFixed(2)).toBe('5.48');
    expect((10 * 1.292).toFixed(2)).toBe('12.92');
    expect((28.96 / 22.414).toFixed(3)).toBe('1.292');
    const g = 12.92 * 5.48;
    expect(g.toFixed(1)).toBe('70.8');
    expect((g * 60 / 1000).toFixed(2)).toBe('4.25');
    expect(Math.round(g * 60 * 24 / 1000)).toBe(102);
    expect((12.92 * 9.88).toFixed(1)).toBe('127.6');
    expect((12.92 * 9.88 * 60 / 1000).toFixed(2)).toBe('7.66');
    const f = text(card(L, '응축수 = 건조 공기 양'));
    for (const s of ['x₂ = 0.622 × 5.629 ÷ (801.325 − 5.629) ≈ **4.40 g/kg′**', '9.88 − 4.40 = **5.48 g/kg′**',
      '10 × 1.292 = 12.92 kg/min', '12.92 × 5.48 ≈ **70.8 g/min ≈ 4.25 kg/h — 하루 약 102 L**']) expect(f).toContain(s);
    expect(all).toContain('12.92 × 9.88 ≈ 127.6 g/min — 시간당 약 7.66 kg');
  });

  it('드라이어: 3 °C → 0.589 g/kg′ · −40 °C → 0.010 g/kg′', () => {
    expect((hum(0.7581, PA) * 1000).toFixed(3)).toBe('0.589');
    expect((hum(0.01284, PA) * 1000).toFixed(3)).toBe('0.010');
    const d = text(card(L, '드라이어와 공기 품질'));
    expect(d).toContain('x = 0.622 × 0.7581 ÷ (801.325 − 0.7581) ≈ **0.589 g/kg′**');
    expect(d).toContain('x ≈ 0.622 × 0.01284 ÷ 801.3 ≈ **0.010 g/kg′**');
  });

  it('압축: 1단 219.1 kJ/kg·238 °C·47.2 kW · 2단 √7 2.646·188.8·113.9 °C·40.6 kW · 13.8 % · 6.5 kW', () => {
    const e = (k - 1) / k;
    const w1 = cp * T1 * (7 ** e - 1), w2 = 2 * cp * T1 * (Math.sqrt(7) ** e - 1);
    expect(w1.toFixed(1)).toBe('219.1');
    expect(w2.toFixed(1)).toBe('188.8');
    expect((T1 * 7 ** e - 273.15).toFixed(0)).toBe('238');
    expect((T1 * Math.sqrt(7) ** e - 273.15).toFixed(1)).toBe('113.9');
    expect(Math.sqrt(7).toFixed(3)).toBe('2.646');
    const m = 10 * 1.292 / 60;
    expect(m.toFixed(4)).toBe('0.2153');
    expect((0.2153 * 219.1).toFixed(1)).toBe('47.2');
    expect((0.2153 * 188.8).toFixed(1)).toBe('40.6');
    expect(((219.1 - 188.8) / 219.1 * 100).toFixed(1)).toBe('13.8');
    expect((0.2153 * (219.1 - 188.8)).toFixed(1)).toBe('6.5');
    expect(e.toFixed(4)).toBe('0.2857');
    const ex = text(card(L, '풀이 ① — 2단 압축'));
    for (const s of ['ṁ = 10 × 1.292 ÷ 60 ≈ 0.2153 kg/s', '1.005 × 293.15 × (7^0.2857 − 1) ≈ 219.1 kJ/kg', '0.2153 × 219.1 ≈ 47.2 kW, 토출 약 238 °C',
      '√(1 × 7) ≈ 2.646 bar', '2 × 1.005 × 293.15 × (2.646^0.2857 − 1) ≈ 188.8 kJ/kg, 각 단 토출 약 113.9 °C', '0.2153 × 188.8 ≈ 40.6 kW',
      '(219.1 − 188.8) ÷ 219.1 ≈ 13.8 % (약 6.5 kW)']) expect(ex).toContain(s);
    // 산술 평균으로 나누면 4 · 1.75
    expect((1 + 7) / 2).toBe(4);
    expect(7 / 4).toBe(1.75);
  });

  it('누설: A 7.07e-6 · √(RT) 290.06 · 0.00802 kg/s · 약 0.37 Nm³/min · 273.9 kJ/kg · 2.20 kW · 19,272 kWh', () => {
    const A = Math.PI / 4 * 0.003 ** 2;
    expect((A * 1e6).toFixed(2)).toBe('7.07');
    const s = Math.sqrt(287 * 293.15);
    expect(s.toFixed(2)).toBe('290.06');
    const crit = Math.sqrt(k) * (2 / (k + 1)) ** ((k + 1) / (2 * (k - 1)));
    expect(crit.toFixed(4)).toBe('0.6847');
    const m = 0.6 * 0.6847 * A * PA * 1000 / s;
    expect(m.toFixed(5)).toBe('0.00802');
    expect((m * 60 / 1.292).toFixed(2)).toBe('0.37');
    expect((219.1 / 0.8).toFixed(1)).toBe('273.9');
    expect((0.00802 * 273.9).toFixed(2)).toBe('2.20');
    expect(Math.round(2.20 * 8760)).toBe(19272);
    const c = text(card(L, '누설은 돈이 새는'));
    expect(c).toContain('ṁ ≈ 0.6 × 0.6847 × 7.07×10⁻⁶ × 801,325 ÷ 290.06 ≈ **0.00802 kg/s**(약 0.37 Nm³/min)');
    expect(c).toContain('0.00802 × 273.9 ≈ **2.20 kW** → 1년(8,760 h)이면 2.20 × 8,760 ≈ **19,272 kWh**');
  });

  it('퀴즈 계산(정답·오답 보기)', () => {
    expect(correct(quiz(L, 'TH14-q4'))).toBe('3 bar');
    expect(Math.sqrt(9)).toBe(3);
    expect((1 + 9) / 2).toBe(5);
    expect(9 / 5).toBe(1.8);
    expect(correct(quiz(L, 'TH14-q5'))).toBe('약 70.8 g/min');
    expect((12.92 * 4.40).toFixed(1)).toBe('56.8');
    expect(why('TH14-q5', 2)).toContain('12.92 × (9.88 − 4.40) = 12.92 × 5.48 ≈ 70.8 g/min');
    expect(correct(quiz(L, 'TH14-q7'))).toBe('약 19,200 kWh');
    const P = 0.008 * 274;
    expect(P.toFixed(2)).toBe('2.19');
    expect(Math.round(P * 8760)).toBe(19202);
    expect(Math.round(P * 8760 / 60)).toBe(320);
    expect(why('TH14-q7', 1)).toContain('× 8,760 h ≈ 19,202 kWh');
    expect(correct(quiz(L, 'TH14-q6'))).toBe('압력 노점 −40 °C 이하');
  });
});

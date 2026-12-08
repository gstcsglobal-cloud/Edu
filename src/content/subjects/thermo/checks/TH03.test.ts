// TH03 제1법칙(밀폐계) — 정적 가열·부호·용기 압력·ΔU vs ΔH 숫자 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH03');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const R = 8.314462618;
const CV = 0.718, CP = 1.005;

describe('TH03 숫자 검산', () => {
  it('N2: c_v = 29.12 − 8.314 = 20.81 J/mol·K → 0.743 kJ/kg·K · 공기 c_p − c_v = 0.287', () => {
    expect((29.12 - R).toFixed(2)).toBe('20.81');
    expect(((29.12 - R) / 28.014).toFixed(3)).toBe('0.743');
    expect((CP - CV).toFixed(3)).toBe('0.287');
    for (const s of ['20.81', '0.743', '0.287', '0.718', '1.005']) expect(all).toContain(s);
  });

  it('풀이 ①: Q = 2 × 0.718 × 30 = 43.08 kJ · P₂ = 101.3 × 323.15/293.15 = 111.7 kPa · c_p 오답 60.3', () => {
    const ex = text(card(L, '풀이 ①'));
    expect((2 * CV * 30).toFixed(2)).toBe('43.08');
    expect((101.3 * 323.15 / 293.15).toFixed(1)).toBe('111.7');
    expect((2 * CP * 30).toFixed(1)).toBe('60.3');
    for (const s of ['43.08 kJ', '111.7 kPa', '60.3 kJ']) expect(ex).toContain(s);
  });

  it('풀이 ②: Q = −3, W = −10 + 2 = −8 → ΔU = +5 kJ', () => {
    const Q = -3, W = -10 + 2;
    expect(W).toBe(-8);
    expect(Q - W).toBe(5);
    expect(text(card(L, '풀이 ②'))).toContain('+5 kJ');
  });

  it('실린더 150 bar × 323.15/293.15 = 165.4 bar · °C 비례 오답 375 · 게이지 1 bar → 1.206 vs 1.102', () => {
    expect((150 * 323.15 / 293.15).toFixed(1)).toBe('165.4');
    expect(150 * 50 / 20).toBe(375);
    const pa = 1 + 1.01325;
    expect(pa.toFixed(3)).toBe('2.013');
    expect((pa * 323.15 / 293.15).toFixed(3)).toBe('2.219');
    expect((pa * 323.15 / 293.15 - 1.01325).toFixed(3)).toBe('1.206');
    expect((1 * 323.15 / 293.15).toFixed(3)).toBe('1.102');
    for (const s of ['165.4 bar', '375 bar', '1.206 bar', '1.102 bar', '2.219 bar']) expect(all).toContain(s);
  });

  it('선풍기 50 W × 3,600 s = 180 kJ', () => {
    expect(50 * 3600 / 1000).toBe(180);
    expect(all).toContain('180 kJ');
  });

  it('ΔH − ΔU = Δn R T: Δn = −2 → −4.96 kJ/mol, ΔU = −885.3 (HHV 890.3) · 약 0.6 %', () => {
    const d = (-2 * R * 298.15) / 1000;
    expect(d.toFixed(2)).toBe('-4.96');
    expect((-890.3 - d).toFixed(1)).toBe('-885.3');
    expect(((-d / 890.3) * 100).toFixed(1)).toBe('0.6');
    const ex = text(card(L, '봄 열량계'));
    for (const s of ['4.96 kJ/mol', '885.3 kJ/mol', '0.6 %', '802.3']) expect(ex).toContain(s);
    expect(correct(quiz(L, 'TH03-q8'))).toContain('2RT');
  });

  it('줄: 1 cal = 4.184 J', () => {
    expect(all).toContain('4.184 J');
  });

  it('q3: 50 − 20 = 30 · 오답 70 · −30 · 20', () => {
    expect(50 - 20).toBe(30);
    expect(correct(quiz(L, 'TH03-q3'))).toBe('+30 kJ');
    expect(opt('TH03-q3', 0)).toBe(`+${50 + 20} kJ`);
  });

  it('q5: 3 × 0.718 × 50 = 107.7 · 오답 c_p 150.8 · 1 kg 35.9', () => {
    expect((3 * CV * 50).toFixed(1)).toBe('107.7');
    expect(correct(quiz(L, 'TH03-q5'))).toBe('107.7 kJ');
    expect(3 * CP * 50).toBeCloseTo(150.75, 9); // 반올림 150.8 (부동소수 toFixed 는 150.7 로 내림)
    expect(opt('TH03-q5', 1)).toBe('150.8 kJ');
    expect((CV * 50).toFixed(1)).toBe('35.9');
    expect(opt('TH03-q5', 2)).toBe('35.9 kJ');
  });

  it('q6: Q = −5, W = −12 → +7 · 오답 +17 · −7 · −17', () => {
    expect(-5 - -12).toBe(7);
    expect(correct(quiz(L, 'TH03-q6'))).toBe('+7 kJ');
    expect(opt('TH03-q6', 0)).toBe(`+${12 + 5} kJ`);
  });

  it('q7: 약 165 bar · 오답 375', () => {
    expect(Math.round(150 * 323.15 / 293.15)).toBe(165);
    expect(correct(quiz(L, 'TH03-q7'))).toBe('약 165 bar');
    expect(opt('TH03-q7', 1)).toBe('375 bar');
  });
});

// FL23 진공 기초: Torr 환산, 희석 농도, 평균 자유 행로·크누센 수, 직렬 컨덕턴스·유효 펌핑 속도, 1 SLM 스루풋, 배기 시간, 분자류 컨덕턴스를 다시 계산해 대조.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL23');
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');

const ATM = 101_325;
const TORR = ATM / 760;
const LP = 6.7e-3; // λ × P, 상온 공기 어림 (Pa·m)
const series = (...c: number[]) => 1 / c.reduce((s, x) => s + 1 / x, 0);

describe('FL23 숫자 검산', () => {
  it('1 Torr = 133.3 Pa = 1.333 mbar, 75 mTorr ≈ 10 Pa, 물기둥 10.3 m', () => {
    expect(f(TORR, 1)).toBe('133.3');
    expect(f(TORR / 100, 3)).toBe('1.333');
    expect(f(10 / 133.3, 3)).toBe('0.075');
    expect(f(ATM / (1000 * 9.81), 1)).toBe('10.3');
    const c = text(card(L, '진공의 단위와 영역'));
    for (const s of ['101,325 ÷ 760 = **133.3 Pa**', '(10 ÷ 133.3 = 0.075 Torr)']) expect(c).toContain(s);
    expect(all).toContain('h = P ÷ (ρg) = 101,325 ÷ (1,000 × 9.81) ≈ 10.3 m');
  });

  it('희석: 1 ÷ 51 = 0.0196 ≈ 2 % = 19,600 ppm; 4대 펌프 2 ÷ 202 ≈ 0.99 %', () => {
    expect(f(1 / 51, 4)).toBe('0.0196');
    expect(Math.round((1 / 51) * 1e6 / 100) * 100).toBe(19_600);
    expect(f((1 / 50) * 100, 1)).toBe('2.0');
    expect(f((2 / (4 * 50 + 2)) * 100, 2)).toBe('0.99');
    expect(text(card(L, '펌프 배기의 희석'))).toContain('1 ÷ (1 + 50) = 1 ÷ 51 = **0.0196 = 약 2 %**(= 19,600 ppm)');
    expect(text(card(L, '스크러버 입구에서 본 진공'))).toContain('2 ÷ (4 × 50 + 2) = 2 ÷ 202 = **약 0.99 %**');
  });

  it('평균 자유 행로: 1 atm 0.066 µm, 100 Pa 67 µm, 1 Pa 6.7 mm, 0.01 Pa 0.67 m; Kn 0.027·0.27', () => {
    expect(f((LP / ATM) * 1e8, 1)).toBe('6.6');
    expect(f((LP / 100) * 1e6, 0)).toBe('67');
    expect(f((LP / 1) * 1e3, 1)).toBe('6.7');
    expect(f(LP / 0.01, 2)).toBe('0.67');
    expect(f((LP / 10) * 1e3 / 25, 3)).toBe('0.027');
    expect(f((LP / 1) * 1e3 / 25, 2)).toBe('0.27');
    const c = text(card(L, '평균 자유 행로 —'));
    for (const s of ['λ ≈ 6.6 × 10⁻⁸ m ≈ **0.07 µm**', '6.7 × 10⁻³ ÷ 100 = **67 µm**', 'λ ≈ **6.7 mm**', 'λ ≈ **0.67 m**', 'Kn = 0.67 ÷ 25 = **0.027**', 'Kn = **0.27**']) expect(c).toContain(s);
  });

  it('풀이 ①: 33.3 L/s, S_eff 25 L/s, 1 SLM = 1.69 Pa·m³/s, 169 L/s, 균형 약 68 Pa', () => {
    expect(f(series(100, 50), 1)).toBe('33.3');
    expect(f(series(100, 100, 50), 0)).toBe('25');
    const slm = (ATM * 0.001) / 60;
    expect(f(slm, 2)).toBe('1.69');
    expect(f((slm / 10) * 1000, 0)).toBe('169');
    expect(f(1.69 / 0.025, 0)).toBe('68');
    const c = text(card(L, '풀이 ① — 배관이 펌프를'));
    for (const s of ['1/C = 1/100 + 1/50 = 0.03 → C = 33.3 L/s', '1/S_eff = 1/100 + 1/33.3 = 0.01 + 0.03 = 0.04 → S_eff = 25 L/s', '1 SLM = 101,325 Pa × 0.001 m³ ÷ 60 s = 1.69 Pa·m³/s', '필요 S = Q ÷ P = 1.69 ÷ 10 = 0.169 m³/s = 169 L/s', 'P ≈ 1.69 ÷ 0.025 ≈ 68 Pa']) expect(c).toContain(s);
  });

  it('풀이 ②: τ = 5 s, ln(10,132.5) = 9.22, t = 46.1 s', () => {
    expect(50 / 10).toBe(5);
    expect(f(Math.log(ATM / 10), 2)).toBe('9.22');
    expect(f(5 * Math.log(ATM / 10), 1)).toBe('46.1');
    const c = text(card(L, '풀이 ② — 대기압에서 10 Pa'));
    for (const s of ['τ = 50 L ÷ 10 L/s = 5 s', 'ln(10,132.5) = 9.22 → t = 5 × 9.22 = 46.1 s']) expect(c).toContain(s);
  });

  it('분자류 C ≈ 12.1 d³/L: 2.5 cm·1 m → 1.89 L/s, 5 cm → 15.1 L/s(8배)', () => {
    expect(f((12.1 * 2.5 ** 3) / 100, 2)).toBe('1.89');
    expect(f((12.1 * 5 ** 3) / 100, 1)).toBe('15.1');
    expect(5 ** 3 / 2.5 ** 3).toBe(8);
    expect(text(card(L, '스크러버 입구에서 본 진공'))).toContain('12.1 × 2.5³ ÷ 100 = **1.89 L/s**');
  });

  it('문항 q1·q3·q5 보기 산술', () => {
    expect(correct(quiz(L, 'FL23-q1'))).toBe(`${f(TORR, 1)} Pa`);
    expect(correct(quiz(L, 'FL23-q3'))).toBe(`약 ${f((1 / 50) * 100, 1)} %`);
    expect(opt('FL23-q3', 1).text).toBe(`약 ${f((1 / 49) * 100, 2)} %`);
    expect(correct(quiz(L, 'FL23-q5'))).toBe(`${series(60, 30)} L/s`);
    expect(opt('FL23-q5', 0).text).toBe(`${60 + 30} L/s`);
    expect(opt('FL23-q5', 1).text).toBe(`${(60 + 30) / 2} L/s`);
    expect(LP / 1 / (LP / 100)).toBeCloseTo(100, 9);
  });
});

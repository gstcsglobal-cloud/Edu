// TH19 비정상 열전달 — 지수 응답·냉각 대기(ln 15)·비오 수·히터 승온(끝 온도·τ·ln 6)·관 냉각(ln 11)·열확산 깊이 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH19');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const pct = (n: number) => ((1 - Math.exp(-n)) * 100).toFixed(1);

describe('TH19 숫자 검산', () => {
  it('63.2 · 86.5 · 95.0 · 99.3 % · 반감 0.693τ · e⁻¹ 0.368', () => {
    expect([pct(1), pct(2), pct(3), pct(5)]).toEqual(['63.2', '86.5', '95.0', '99.3']);
    expect(Math.LN2.toFixed(3)).toBe('0.693');
    expect(Math.exp(-1).toFixed(3)).toBe('0.368');
    const t = text(card(L, '시정수 τ = mc/(hA)'));
    expect(t).toContain('1τ: 63.2 % 진행 · 2τ: 86.5 % · **3τ: 95.0 %** · 5τ: 99.3 %');
    expect(t).toContain('= 0.693τ');
  });

  it('냉각 대기: 25 ÷ 375 = 1/15 · 40 × ln 15 ≈ 108분 · 3τ 뒤 19 K(약 44 °C)', () => {
    expect(25 / 375).toBeCloseTo(1 / 15, 12);
    expect(Math.log(15).toFixed(3)).toBe('2.708');
    expect(Math.round(40 * Math.log(15))).toBe(108);
    expect(Math.round(375 * 0.05)).toBe(19);
    expect(Math.round(25 + 375 * Math.exp(-3))).toBe(44);
    const t = text(card(L, '정비 전 냉각 대기'));
    expect(t).toContain('(50 − 25) ÷ (400 − 25) = 25 ÷ 375 = 1/15');
    expect(t).toContain('t = τ × ln(15) = 40 × 2.708 ≈ **108분**');
    expect(t).toContain('375 × 0.05 ≈ 19 K — 약 44 °C');
  });

  it('비오 수: L_c 0.0167 · 공기 0.0028 · 물 0.28 · 내화물 0.17', () => {
    const Lc = 0.1 / 6;
    expect(Lc.toFixed(4)).toBe('0.0167');
    expect((10 * Lc / 60.5).toFixed(4)).toBe('0.0028');
    expect((1000 * Lc / 60.5).toFixed(2)).toBe('0.28');
    expect((10 * Lc / 1.0).toFixed(2)).toBe('0.17');
    const t = text(card(L, '비오 수 Bi < 0.1'));
    expect(t).toContain('Bi = 10 × 0.0167 ÷ 60.5 ≈ **0.0028**');
    expect(t).toContain('Bi ≈ **0.28**');
    expect(t).toContain('Bi ≈ **0.17**');
  });

  it('풀이 ①: mc 9,540 · 끝 775 °C · τ 2,385 s(39.75분) · ln 6 → 71.2분 · 손실 없으면 33.1분 · 18.9 K/분 · 650 °C에서 2.5 kW 샘', () => {
    const mc = 20 * 477, Tf = 25 + 3000 / 4, tau = mc / 4;
    expect(mc).toBe(9540);
    expect(Tf).toBe(775);
    expect(tau).toBe(2385);
    expect(tau / 60).toBe(39.75);
    expect((775 - 650) / (775 - 25)).toBeCloseTo(1 / 6, 12);
    expect(Math.log(6).toFixed(3)).toBe('1.792');
    const t = tau * Math.log(6);
    expect(Math.round(t)).toBe(4273);
    expect((t / 60).toFixed(1)).toBe('71.2');
    const t0 = (mc * 625) / 3000;
    expect(t0).toBe(1987.5);
    expect((t0 / 60).toFixed(1)).toBe('33.1');
    expect((3000 / mc).toFixed(3)).toBe('0.314');
    expect(((3000 / mc) * 60).toFixed(1)).toBe('18.9');
    expect(4 * (650 - 25)).toBe(2500);
    const s = text(card(L, '풀이 ① — 히터 승온'));
    for (const x of ['mc = 20 × 477 = 9,540 J/K', 'T_끝 = 25 + 3,000 ÷ 4 = 775 °C', 'τ = mc ÷ hA = 9,540 ÷ 4 = 2,385 s ≈ 39.75분', '(775 − 650) ÷ (775 − 25) = 125 ÷ 750 = 1/6',
      't = τ × ln(6) = 2,385 × 1.792 ≈ 4,273 s ≈ 71.2분', 't = mcΔT ÷ P = 9,540 × 625 ÷ 3,000 ≈ 1,988 s ≈ 33.1분', '3,000 ÷ 9,540 ≈ 0.314 K/s ≈ 18.9 K/분']) expect(s).toContain(x);
    expect(all).toContain('약 2.5 kW가 새고 0.5 kW만');
  });

  it('풀이 ②: V 0.001013 · L_c 0.002025 · Bi 0.0014 · τ 763.2 s(12.72분) · ln 11 → 30.5분 · 팬 4.24분·10.2분', () => {
    const V = 8 / 7900, Lc = V / 0.5, tau = (8 * 477) / (10 * 0.5);
    expect(V.toFixed(6)).toBe('0.001013');
    expect(Lc.toFixed(6)).toBe('0.002025');
    expect((10 * Lc / 14.9).toFixed(4)).toBe('0.0014');
    expect(8 * 477).toBe(3816);
    expect(tau).toBeCloseTo(763.2, 9);
    expect((tau / 60).toFixed(2)).toBe('12.72');
    expect(Math.log(11).toFixed(3)).toBe('2.398');
    expect((12.72 * Math.log(11)).toFixed(1)).toBe('30.5');
    expect((tau / 3 / 60).toFixed(2)).toBe('4.24');
    expect((30.5 / 3).toFixed(1)).toBe('10.2');
    const s = text(card(L, '풀이 ② — 정비 전 반응관'));
    for (const x of ['V = 8 ÷ 7,900 ≈ 0.001013 m³ → L_c = V ÷ A ≈ 0.002025 m', 'Bi = 10 × 0.002025 ÷ 14.9 ≈ 0.0014 < 0.1', '8 × 477 ÷ (10 × 0.5) = 3,816 ÷ 5 = 763.2 s ≈ 12.72분',
      '275 ÷ 25 = 11 → t = τ × ln(11) = 12.72 × 2.398 ≈ 30.5분', 'τ ÷ 3 ≈ 4.24분 → t ≈ 30.5 ÷ 3 ≈ 10.2분']) expect(s).toContain(x);
  });

  it('열확산: 내화물 5×10⁻⁷ → 1시간 0.042 m · SUS304 3.95×10⁻⁶ → 0.12 m', () => {
    const ar = 1.0 / (2000 * 1000), as = 14.9 / (7900 * 477);
    expect(ar).toBeCloseTo(5e-7, 15);
    expect(Math.sqrt(ar * 3600).toFixed(3)).toBe('0.042');
    expect((as * 1e6).toFixed(2)).toBe('3.95');
    expect(Math.sqrt(as * 3600).toFixed(2)).toBe('0.12');
    const t = text(card(L, '두꺼운 벽은 늦게'));
    expect(t).toContain('α = 1.0 ÷ (2,000 × 1,000) = 5×10⁻⁷ m²/s → 1시간: √(5×10⁻⁷ × 3,600) ≈ **0.042 m**');
    expect(t).toContain('α = 14.9 ÷ (7,900 × 477) ≈ 3.95×10⁻⁶ m²/s → 1시간: 약 **0.12 m**');
  });

  it('퀴즈 계산(정답·오답 보기)', () => {
    expect(correct(quiz(L, 'TH19-q2'))).toBe('약 95 %');
    expect(correct(quiz(L, 'TH19-q4'))).toBe('Bi ≈ 0.28 — 속과 겉의 온도 차가 커서 집중 용량법은 맞지 않는다');
    expect((1000 * 0.1 / 60.5).toFixed(2)).toBe('1.65');
    expect(why('TH19-q4', 3)).toContain('1,000 × 0.1 ÷ 60.5 ≈ 1.65');
    expect(correct(quiz(L, 'TH19-q5'))).toBe('약 46.1분');
    expect((20 * Math.log(10)).toFixed(1)).toBe('46.1');
    expect(Math.LN10.toFixed(3)).toBe('2.303');
    expect(Math.round(25 + 200 * Math.exp(-3))).toBe(35);
    expect(why('TH19-q5', 1)).toContain('35 °C 근처');
    expect(correct(quiz(L, 'TH19-q6'))).toBe('775 °C');
    expect(25 + 3000 / 4).toBe(775);
  });
});

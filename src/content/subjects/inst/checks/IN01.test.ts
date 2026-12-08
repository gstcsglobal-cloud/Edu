import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN01');
const all = l.cards.map(text).join('\n');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const sd = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
};

describe('IN01 측정·오차·정확도·불확도 — 숫자 검산', () => {
  it('% FS 와 % 읽음값: 100 SLM ±1 % FS → 100·50·10 SLM 에서 1·2·10 %, ±1 % 읽음값 10 SLM → 0.1 SLM', () => {
    const band = 100 * 0.01;
    expect(band).toBe(1);
    expect([100, 50, 10].map((q) => (band / q) * 100)).toEqual([1, 2, 10]);
    expect(f(10 * 0.01, 1)).toBe('0.1');
    const c = text(card(l, '풀스케일 기준과 읽음값 기준'));
    for (const s of ['**±1 SLM**', '**±0.1 SLM**', '읽음값의 **±1 %**', '읽음값의 **±2 %**', '읽음값의 **±10 %**']) has(c, s);
    // q2: 정답 ±10 %, 오답 ±1 % · ±0.1 % · ±100 %
    expect(correct(quiz(l, 'IN01-q2'))).toBe('±10 %');
    expect((10 / 10) * 100).toBe(100);
  });

  it('현장: 50 SLM ±1 % FS 로 5 SLM → ±0.5 SLM = ±10 %, 10 SLM MFC 면 ±0.1 SLM = ±2 %', () => {
    expect(50 * 0.01).toBe(0.5);
    expect((0.5 / 5) * 100).toBe(10);
    expect(f(10 * 0.01, 1)).toBe('0.1');
    expect(f((0.1 / 5) * 100, 0)).toBe('2');
    const c = text(card(l, '낮은 유량에서 MFC'));
    for (const s of ['**±0.5 SLM**', '**±10 %**', '±0.1 SLM', '**±2 %**', '4.6', '5.4']) has(c, s);
    expect(5 - 0.5).toBe(4.5); // 4.6·5.4 는 ±0.5 폭 안
    expect(4.6).toBeGreaterThan(4.5); expect(5.4).toBeLessThan(5.5);
  });

  it('혼합 사양 ±(0.5 % RD + 0.1 % FS), FS 100: 100→0.6, 20→0.2(1.0 %), 10→0.15(1.5 %), 교차점 20 SLM · q5 오답 0.6/0.12/0.1', () => {
    const band = (q: number) => q * 0.005 + 100 * 0.001;
    expect(f(band(100), 1)).toBe('0.6');
    expect(f(band(20), 1)).toBe('0.2');
    expect(f((band(20) / 20) * 100, 1)).toBe('1.0');
    expect(f(band(10), 2)).toBe('0.15');
    expect(f((band(10) / 10) * 100, 1)).toBe('1.5');
    expect(f(0.1 / 0.005, 0)).toBe('20');
    const c = text(card(l, '혼합 사양'));
    for (const s of ['±0.6 SLM', '±0.2 SLM (1.0 %)', '±0.15 SLM (1.5 %)', '**Q = 20 SLM**', '0.8 % 스팬']) has(c, s);
    expect(f(50.4 - 49.6, 1)).toBe('0.8');
    expect(correct(quiz(l, 'IN01-q5'))).toBe('±0.2 SLM');
    expect(f(100 * 0.005 + 100 * 0.001, 1)).toBe('0.6'); expect(opt('IN01-q5', 0)).toBe('±0.6 SLM');
    expect(f(20 * 0.005 + 20 * 0.001, 2)).toBe('0.12'); expect(opt('IN01-q5', 1)).toBe('±0.12 SLM');
    expect(f(20 * 0.005, 1)).toBe('0.1'); expect(opt('IN01-q5', 3)).toBe('±0.1 SLM');
  });

  it('풀이 ①: FS 200, 40 SLM — A ±2(5 %) · B ±0.4(1 %) · C 0.2+0.4 = ±0.6(1.5 %)', () => {
    const c = text(card(l, '풀이 ①'));
    expect(200 * 0.01).toBe(2); expect((2 / 40) * 100).toBe(5);
    expect(f(40 * 0.01, 1)).toBe('0.4');
    expect(f(40 * 0.005, 1)).toBe('0.2'); expect(f(200 * 0.002, 1)).toBe('0.4');
    expect(f(40 * 0.005 + 200 * 0.002, 1)).toBe('0.6');
    expect(f(((40 * 0.005 + 200 * 0.002) / 40) * 100, 1)).toBe('1.5');
    for (const s of ['±2 SLM(±5 %)', '±0.4 SLM(±1 %)', '±0.6 SLM(±1.5 %)', '5배']) has(c, s);
  });

  it('풀이 ②: 50.6·50.4·50.8·50.5·50.7 → 평균 50.60, 계통 +0.60, s ≈ 0.16(√0.025), s/√5 ≈ 0.071', () => {
    const xs = [50.6, 50.4, 50.8, 50.5, 50.7];
    const m = xs.reduce((a, b) => a + b, 0) / 5;
    expect(f(m, 2)).toBe('50.60');
    expect(f(m - 50.0, 2)).toBe('0.60');
    expect(f(xs.reduce((a, x) => a + (x - m) ** 2, 0), 2)).toBe('0.10');
    expect(f(sd(xs) ** 2, 3)).toBe('0.025');
    expect(f(sd(xs), 2)).toBe('0.16');
    expect(f(sd(xs), 3)).toBe('0.158');
    expect(f(Math.sqrt(5), 3)).toBe('2.236');
    expect(f(sd(xs) / Math.sqrt(5), 3)).toBe('0.071');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['253.0', '50.60 kPa', '+0.60 kPa', '0.10 kPa²', '√0.025 ≈ 0.16 kPa', '0.158 ÷ 2.236 ≈ 0.071 kPa']) has(c, s);
  });

  it('q6: σ 0.4, 4회 평균 → 0.2 (오답 0.1 = ÷4, 1.6 = ×4)', () => {
    expect(f(0.4 / Math.sqrt(4), 1)).toBe('0.2');
    expect(correct(quiz(l, 'IN01-q6'))).toBe('0.2 kPa');
    expect(f(0.4 / 4, 1)).toBe('0.1'); expect(opt('IN01-q6', 0)).toBe('0.1 kPa');
    expect(f(0.4 * 4, 1)).toBe('1.6'); expect(opt('IN01-q6', 3)).toBe('1.6 kPa');
    expect(f(1 / Math.sqrt(100), 1)).toBe('0.1'); // q4: 1/√100 = 1/10
    has(correct(quiz(l, 'IN01-q4')), '1/10(1/√100)');
  });

  it('풀이 ③ 불확도 예산: u₁ √0.005 ≈ 0.0707, u₂ 0.050, u₃ 0.05/√3 ≈ 0.0289 → u_c ≈ 0.091, U ≈ 0.18', () => {
    const u1 = Math.sqrt(0.025 / 5), u2 = 0.1 / 2, u3 = 0.05 / Math.sqrt(3);
    expect(f(u1, 4)).toBe('0.0707');
    expect(f(u2, 3)).toBe('0.050');
    expect(f(u3, 4)).toBe('0.0289');
    expect(f(u3 ** 2, 6)).toBe('0.000833');
    const uc = Math.sqrt(u1 ** 2 + u2 ** 2 + u3 ** 2);
    expect(f(uc ** 2, 6)).toBe('0.008333');
    expect(f(uc, 3)).toBe('0.091');
    expect(f(2 * uc, 2)).toBe('0.18');
    const c = text(card(l, '풀이 ③'));
    for (const s of ['√0.005 ≈ 0.0707 kPa', '0.050 kPa', '0.0289 kPa', '0.005 + 0.0025 + 0.000833 = 0.008333', '≈ 0.091 kPa', '≈ 0.18 kPa', '+0.60 kPa ± 0.18 kPa']) has(c, s);
    has(text(card(l, '측정 불확도 —')), '0.05 ÷ √3 ≈ 0.029');
  });

  it('q7: √(0.03² + 0.04²) = 0.05, U = 0.10 · 오답 0.07(단순 합) · 0.14(2×합)', () => {
    const uc = Math.hypot(0.03, 0.04);
    expect(f(uc, 2)).toBe('0.05');
    expect(f(2 * uc, 2)).toBe('0.10');
    expect(correct(quiz(l, 'IN01-q7'))).toBe('0.10 kPa');
    expect(f(0.03 + 0.04, 2)).toBe('0.07'); expect(opt('IN01-q7', 1)).toBe('0.07 kPa');
    expect(f(2 * (0.03 + 0.04), 2)).toBe('0.14'); expect(opt('IN01-q7', 3)).toBe('0.14 kPa');
  });

  it('판정: 0.8 + 0.5 = 1.3 % > 1.0 %, 보호 띠 ±0.5 %, TUR 1.0/0.5 = 2 : 1 (관례 4 : 1)', () => {
    expect(f(0.8 + 0.5, 1)).toBe('1.3');
    expect(f(1.0 - 0.5, 1)).toBe('0.5');
    expect(1.0 / 0.5).toBe(2);
    const c = text(card(l, '현장 판정 기준'));
    for (const s of ['0.8 + 0.5 = 1.3 %', '±0.5 % 안', '1.0 ÷ 0.5 = 2 : 1', '**4 : 1 이상**']) has(c, s);
    has(correct(quiz(l, 'IN01-q8')), '2 : 1');
  });

  it('«왜?»: 정규 분포 ±2σ ≈ 95.45 %, ±1.96σ = 95 %, 플랑크 상수 6.62607015×10⁻³⁴ (SI 2019 정확값)', () => {
    // 표준 정규 분포 누적: erf(2/√2)
    const erf = (x: number) => { // Abramowitz–Stegun 7.1.26 (오차 < 1.5e-7)
      const t = 1 / (1 + 0.3275911 * x);
      const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return y;
    };
    expect(f(erf(2 / Math.SQRT2) * 100, 2)).toBe('95.45');
    expect(f(erf(1.96 / Math.SQRT2) * 100, 1)).toBe('95.0');
    has(why, '**95.45 %**'); has(why, '±1.96'); has(why, '6.62607015×10⁻³⁴ J·s');
    // 직사각형 분포 표준 편차 = a/√3: −a~a 균등 분포 분산 = a²/3
    const a = 1, n = 200000; let s2 = 0;
    for (let i = 0; i < n; i++) { const x = -a + (2 * a * (i + 0.5)) / n; s2 += x * x; }
    expect(f(Math.sqrt(s2 / n), 4)).toBe(f(a / Math.sqrt(3), 4));
  });
});

import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';
import { quiz } from '../../../checks/_lesson';

const { l, has, inWhy, ans, opt } = ma('MA22');
const CO = [48, 52, 50, 47, 53, 49, 51, 50, 46, 54];
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const mean = (a: number[]) => sum(a) / a.length;
const sd = (a: number[], ddof = 1) => { const m = mean(a); return Math.sqrt(sum(a.map((x) => (x - m) ** 2)) / (a.length - ddof)); };
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

describe('MA22 확률·통계 기초 — 숫자 검산', () => {
  it('평균·중앙값: 50·49·51·50·250 → 450 ÷ 5 = 90, 중앙값 50 · 오답 51(순서 그대로 가운데)', () => {
    const a = [50, 49, 51, 50, 250];
    expect(sum(a)).toBe(450); expect(mean(a)).toBe(90); expect(median(a)).toBe(50); expect(a[2]).toBe(51);
    has('(50 + 49 + 51 + 50 + 250) ÷ 5 = 450 ÷ 5 = **90 ppm**'); has('크기 순 49, 50, 50, 51, 250 → 가운데 **50 ppm**');
    ans('MA22-q1', '평균 90, 중앙값 50'); opt('MA22-q1', '평균 90, 중앙값 51'); opt('MA22-q1', '평균 50, 중앙값 90');
  });
  it('4·6·8: 평균 6 · s = √(8 ÷ 2) = 2 · n 으로 나누면 1.63 · 분산 4', () => {
    const a = [4, 6, 8];
    expect(mean(a)).toBe(6); expect(sd(a)).toBe(2); expect(fx(sd(a, 0), 2)).toBe('1.63');
    has('s = √(8 ÷ (3 − 1)) = √4 = **2**'); has('√(8 ÷ 3) = 1.63');
    ans('MA22-q2', '2.0'); opt('MA22-q2', '1.63'); opt('MA22-q2', '4.0'); opt('MA22-q2', '6.0');
  });
  it('CO 10개: 합 500 · 평균 50.0 · 중앙값 50 · 제곱합 60 · s 2.58 · ÷n 2.45 · ±2s 44.8~55.2 · SE 0.816', () => {
    expect(sum(CO)).toBe(500); expect(mean(CO)).toBe(50); expect(median(CO)).toBe(50); expect(Math.max(...CO) - Math.min(...CO)).toBe(8);
    expect(sum(CO.map((x) => (x - 50) ** 2))).toBe(60); expect(fx(60 / 9, 3)).toBe('6.667');
    expect(fx(sd(CO), 2)).toBe('2.58'); expect(fx(sd(CO, 0), 2)).toBe('2.45');
    expect(fx(2 * 2.58, 2)).toBe('5.16'); expect(fx(50 - 5.16, 1)).toBe('44.8'); expect(fx(50 + 5.16, 1)).toBe('55.2');
    expect(fx(Math.sqrt(10), 3)).toBe('3.162'); expect(fx(2.58 / Math.sqrt(10), 3)).toBe('0.816');
    has('= 500 → x̄ = 500 ÷ 10 = 50.0 ppm'); has('제곱합 = 4 + 4 + 0 + 9 + 9 + 1 + 1 + 0 + 16 + 16 = 60 ppm²');
    has('(나) s = √(60 ÷ 9) = √6.667 = 2.58 ppm'); has('(다) 2s = 5.16 → 50.0 ± 5.16 = 44.8 ~ 55.2 ppm'); has('(라) SE = 2.58 ÷ √10 = 2.58 ÷ 3.162 = 0.816 ppm');
    has('50.0 ± 5.16 → **44.8 ~ 55.2 ppm**'); inWhy('√6 = 2.45 ppm');
    ans('MA22-q4', '44.8 ~ 55.2'); ans('MA22-q5', '0.816 ppm'); opt('MA22-q5', '0.258 ppm'); opt('MA22-q5', '8.16 ppm'); opt('MA22-q5', '2.58 ppm');
    expect(fx(2.58 / 10, 3)).toBe('0.258'); expect(fx(2.58 * Math.sqrt(10), 2)).toBe('8.16');
  });
  it('정말 올랐나: 0.816 × √2 = 1.15 · 3.0 ÷ 1.15 = 2.6 · 6 %', () => {
    expect(fx(0.816 * Math.SQRT2, 2)).toBe('1.15'); expect(fx(3 / 1.15, 1)).toBe('2.6'); expect(3 / 1.15).toBeGreaterThan(2); expect(fx((53 - 50) / 50 * 100, 0)).toBe('6');
    has('0.816 × √2 = **1.15 ppm**'); has('3.0 ÷ 1.15 = **2.6**');
    ans('MA22-q8', '≈ 2.6'); opt('MA22-q8', '6 %');
  });
  it('관리도: 50.0 ± 3 × 2.58 = ± 7.74 → 42.3 ~ 57.7', () => {
    expect(fx(3 * 2.58, 2)).toBe('7.74'); expect(fx(50 - 7.74, 1)).toBe('42.3'); expect(fx(50 + 7.74, 1)).toBe('57.7');
    has('50.0 ± 3 × 2.58 = 50.0 ± 7.74 → **42.3 ~ 57.7 ppm**');
  });
  it('독립 확률: 0.01 × 0.01 = 0.0001 = 0.01 % · 적어도 하나 1 − 0.9801 = 0.0199 · 0.99³ = 0.970', () => {
    expect(fx(0.01 * 0.01, 4)).toBe('0.0001'); expect(fx(0.99 * 0.99, 4)).toBe('0.9801'); expect(fx(1 - 0.99 * 0.99, 4)).toBe('0.0199'); expect(fx(0.99 ** 3, 3)).toBe('0.970');
    has('0.01 × 0.01 = 0.0001 = **0.01 %**'); has('1 − 0.99 × 0.99 = 1 − 0.9801 = 0.0199 ≈ **2 %**'); has('0.99³ = 0.970');
    ans('MA22-q7', '0.01 %'); opt('MA22-q7', '2 %'); expect(quiz(l, 'MA22-q7').options.findIndex((o) => o.text === '1 %')).not.toBe(quiz(l, 'MA22-q7').answer); opt('MA22-q7', '0.5 %');
  });
  it('RSS: √(0.64 + 0.36) = 1.0 · 그냥 합 1.4 · 차 0.2 · 곱 0.48', () => {
    expect(fx(Math.sqrt(0.8 ** 2 + 0.6 ** 2), 1)).toBe('1.0'); expect(fx(0.8 + 0.6, 1)).toBe('1.4'); expect(fx(0.8 - 0.6, 1)).toBe('0.2'); expect(fx(0.8 * 0.6, 2)).toBe('0.48');
    has('√(0.8² + 0.6²) = √(0.64 + 0.36) = **1.0 LPM**');
    ans('MA22-q6', '1.0 LPM'); opt('MA22-q6', '1.4 LPM'); opt('MA22-q6', '0.2 LPM'); opt('MA22-q6', '0.48 LPM');
  });
  it('정규 분포 68·95·99.7 · 3σ 밖 0.27 % × 86,400 ≈ 233 · 1.96σ', () => {
    // 표준 정규 누적: erf 로 다시 계산
    const erf = (x: number) => { // Abramowitz–Stegun 7.1.26 (오차 < 1.5e-7)
      const t = 1 / (1 + 0.3275911 * Math.abs(x));
      const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return x >= 0 ? y : -y;
    };
    const within = (k: number) => erf(k / Math.SQRT2);
    expect(fx(within(1) * 100, 0)).toBe('68'); expect(fx(within(2) * 100, 0)).toBe('95'); expect(fx(within(3) * 100, 1)).toBe('99.7');
    expect(fx((1 - within(3)) * 100, 2)).toBe('0.27'); expect(fx(within(1.96) * 100, 1)).toBe('95.0'); expect(fx(86400 * 0.0027, 0)).toBe('233');
    has('평균 ± 1σ 안: 약 **68 %**'); has('평균 ± 2σ 안: 약 **95 %**(정확히 95 % 는 ± 1.96σ)'); has('약 **99.7 %** → 밖은 약 0.27 %'); has('하루 약 233번');
    ans('MA22-q3', '약 95 %'); opt('MA22-q3', '약 68 %'); opt('MA22-q3', '약 99.7 %');
  });
  it('t 값(양쪽 95 %): 자유도 9 → 2.262(수치 적분), 자유도 2 → 4.303(닫힌 식)', () => {
    // 자유도 2 의 t 분포 누적: F(t) = 1/2 + t / (2√(t² + 2)) — 닫힌 식
    const F2 = (t: number) => 0.5 + t / (2 * Math.sqrt(t * t + 2));
    expect(fx(F2(4.303), 3)).toBe('0.975');
    // 자유도 9: 수치 적분으로 P(T ≤ 2.262) ≈ 0.975
    const nu = 9;
    const lgamma = (z: number): number => { // Lanczos
      const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
      if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
      z -= 1; let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
      const t = z + g + 0.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
    };
    const k = Math.exp(lgamma((nu + 1) / 2) - lgamma(nu / 2)) / Math.sqrt(nu * Math.PI);
    const pdf = (t: number) => k * (1 + t * t / nu) ** (-(nu + 1) / 2);
    let s = 0; const N = 20000, b = 2.262; for (let i = 0; i < N; i++) { const x = (i + 0.5) * b / N; s += pdf(x) * b / N; }
    expect(fx(0.5 + s, 3)).toBe('0.975');
    has('n = 10 → t = **2.262**, n = 3 → t = **4.303**');
  });
  it('pH 2·4 평균: (0.01 + 0.0001) ÷ 2 = 0.00505 → 2.30 · 포아송 m = 1 에서 2건 이상 0.264', () => {
    expect(fx((0.01 + 0.0001) / 2, 5)).toBe('0.00505'); expect(fx(-Math.log10(0.00505), 2)).toBe('2.30');
    expect(fx(1 - Math.exp(-1) * 2, 3)).toBe('0.264');
    has('(0.01 + 0.0001) ÷ 2 = 0.00505 mol/L → pH = −log 0.00505 = **2.30**'); has('1 − e^(−1) × (1 + 1) = 0.264, 약 **26 %**');
  });
  it('√1,000 ≈ 32', () => {
    expect(fx(Math.sqrt(1000), 0)).toBe('32'); inWhy('√1,000 ≈ 32분의 1');
  });
});

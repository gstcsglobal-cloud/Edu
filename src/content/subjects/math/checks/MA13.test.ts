import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA13');
const { PI, sin, cos, tan, sqrt, asin, acos } = Math;
const d2r = (d: number) => (d * PI) / 180;
const r2d = (r: number) => (r * 180) / PI;

describe('MA13 삼각함수와 각도 — 숫자 검산', () => {
  it('사다리 5 m·60°: 높이 4.33 m, 바닥 2.5 m · √0.75 = 0.866', () => {
    expect(fx(5 * sin(d2r(60)), 2)).toBe('4.33'); expect(fx(5 * cos(d2r(60)), 1)).toBe('2.5'); expect(fx(sqrt(0.75), 3)).toBe('0.866');
    has('5 × 0.866 = **4.33 m**'); has('5 × 0.5 = **2.5 m**'); inWhy('√(1 − 0.5²) = √0.75 = 0.866');
  });
  it('표: 30° 0.5/0.866/0.577 · 45° 0.707/1 · 60° 1.732 · 3·4·5 → 0.6/0.8/0.75, 0.64 + 0.36 = 1', () => {
    expect(fx(sin(d2r(30)), 3)).toBe('0.500'); expect(fx(cos(d2r(30)), 3)).toBe('0.866'); expect(fx(tan(d2r(30)), 3)).toBe('0.577');
    expect(fx(sin(d2r(45)), 3)).toBe('0.707'); expect(fx(tan(d2r(45)), 3)).toBe('1.000'); expect(fx(tan(d2r(60)), 3)).toBe('1.732');
    has('30°: sin **0.5**, cos 0.866, tan 0.577'); has('60°: sin 0.866, cos **0.5**, tan 1.732');
    expect(3 / 5).toBe(0.6); expect(4 / 5).toBe(0.8); expect(3 / 4).toBe(0.75); expect(0.8 ** 2 + 0.6 ** 2).toBeCloseTo(1, 12);
    has('sin = 3 ÷ 5 = **0.6**, cos = 4 ÷ 5 = **0.8**, tan = 3 ÷ 4 = **0.75**'); has('0.8² + 0.6² = 0.64 + 0.36 = **1**');
    ans('MA13-q1', '0.6'); opt('MA13-q1', '0.75'); opt('MA13-q1', '0.8'); opt('MA13-q1', '1.67'); expect(fx(5 / 3, 2)).toBe('1.67');
  });
  it('라디안: 1 rad 57.3° · 90° 1.571 · 60° 1.047 · 1° 0.01745 · RAD 모드 sin 30 = −0.988', () => {
    expect(fx(r2d(1), 1)).toBe('57.3'); expect(fx(d2r(90), 3)).toBe('1.571'); expect(fx(d2r(60), 3)).toBe('1.047'); expect(fx(d2r(1), 5)).toBe('0.01745');
    expect(fx(sin(30), 3)).toBe('-0.988');
    has('**1 rad ≈ 57.3°**'); has('90° = **1.571 rad**(π/2), 60° = **1.047 rad**(π/3), 1° = **0.01745 rad**'); has('**−0.988**');
    inWhy('π/180 = 0.01745'); inWhy('1 rad마다의 1/57.3');
    ans('MA13-q2', 'π rad'); opt('MA13-q2', '2π rad'); opt('MA13-q2', 'π/2 rad'); opt('MA13-q2', '57.3 rad');
  });
  it('ω: 60 Hz 377 · 50 Hz 314 · 주기 16.7 / 20 ms · 311 × 0.5 = 155.5 V · 220 × 1.414 = 311 · 오답 60 · 188 · 21,600', () => {
    expect(fx(2 * PI * 60, 0)).toBe('377'); expect(fx(2 * PI * 50, 0)).toBe('314'); expect(fx(1000 / 60, 1)).toBe('16.7'); expect(1000 / 50).toBe(20);
    expect(fx(220 * sqrt(2), 0)).toBe('311'); expect(fx(220 * 1.414, 0)).toBe('311'); expect(311 * 0.5).toBe(155.5);
    expect(fx(PI * 60, 0)).toBe('188'); expect(360 * 60).toBe(21600);
    has('60 Hz → 2π × 60 = **377 rad/s**'); has('50 Hz → 2π × 50 = **314 rad/s**'); has('60 Hz → **16.7 ms**, 50 Hz → **20 ms**');
    has('v = 311 × sin 30° = 311 × 0.5 = **155.5 V**'); inWhy('최댓값 = 220 × 1.414 = **311 V**');
    ans('MA13-q3', '377 rad/s'); opt('MA13-q3', '60 rad/s'); opt('MA13-q3', '188 rad/s'); opt('MA13-q3', '21,600 rad/s');
  });
  it('동기 속도: 4극 1,800 / 1,500 rpm · 0.833 · (5/6)² ≈ 0.69 · 2극 3,600 · 오답 2,160 · 3,000', () => {
    const ns = (f: number, p: number) => (120 * f) / p;
    expect(ns(60, 4)).toBe(1800); expect(ns(50, 4)).toBe(1500); expect(ns(60, 2)).toBe(3600); expect(ns(50, 2)).toBe(3000);
    expect(fx(50 / 60, 3)).toBe('0.833'); expect(fx((5 / 6) ** 2, 3)).toBe('0.694'); expect(1800 * 60 / 50).toBe(2160);
    has('120 × 60 ÷ 4 = **1,800 rpm**'); has('120 × 50 ÷ 4 = **1,500 rpm**'); has('50 ÷ 60 = **0.833배**'); has('(5/6)² ≈ **0.69배**');
    inWhy('1초에 60바퀴(3,600 rpm)'); inWhy('0.833² = 0.694');
    ans('MA13-q4', '1,500 rpm'); opt('MA13-q4', '1,800 rpm'); opt('MA13-q4', '2,160 rpm'); opt('MA13-q4', '3,000 rpm');
  });
  it('위상차: 90° → 4.17 ms · 30° → 1.39 / 1.67 ms · cos 30° = 0.866 · 오답 16.7 · 8.33 · 1.5', () => {
    const T = 1000 / 60;
    expect(fx(T / 4, 2)).toBe('4.17'); expect(fx(T / 2, 2)).toBe('8.33'); expect(fx((30 / 360) * T, 2)).toBe('1.39'); expect(fx((30 / 360) * 20, 2)).toBe('1.67');
    expect(90 / 60).toBe(1.5);
    has('60 Hz에서 90° 차 = 16.7 ms ÷ 4 = **4.17 ms**'); has('60 Hz는 1.39 ms, 50 Hz는 1.67 ms');
    ans('MA13-q6', '4.17 ms'); opt('MA13-q6', '16.7 ms'); opt('MA13-q6', '8.33 ms'); opt('MA13-q6', '1.5 ms');
  });
  it('풀이 ①: 0.6 ÷ 4 = 0.15 → 8.63° · 450 N · √0.9775 = 0.98869 → 2,966 N · q5: 400 / 1,960 N', () => {
    const s = 0.6 / 4, c = sqrt(1 - s * s);
    expect(fx(3000 / 9.80665, 0)).toBe('306'); has('무게 **3,000 N**(약 306 kg)');
    expect(s).toBe(0.15); expect(fx(r2d(asin(s)), 2)).toBe('8.63'); expect(3000 * s).toBeCloseTo(450, 9);
    expect(fx(1 - s * s, 4)).toBe('0.9775'); expect(fx(c, 5)).toBe('0.98869'); expect(fx(3000 * c, 0)).toBe('2966');
    expect(450 ** 2 + 2966 ** 2).toBeCloseTo(3000 ** 2, -4);
    has('sin θ = 높이 ÷ 빗변(경사판) = 0.6 ÷ 4 = 0.15'); has('(가) θ = arcsin 0.15 = 8.63°'); has('3,000 × sin θ = 3,000 × 0.15 = 450 N');
    has('cos θ = √(1 − 0.15²) = √0.9775 = 0.98869 → 3,000 × 0.98869 = 2,966 N');
    expect(2000 * (1 / 5)).toBe(400); expect(fx(2000 * sqrt(1 - 0.04), 0)).toBe('1960'); expect(2000 * 5 / 1).toBe(10000);
    ans('MA13-q5', '400 N'); opt('MA13-q5', '1,960 N'); opt('MA13-q5', '10,000 N'); opt('MA13-q5', '2,000 N');
  });
  it('풀이 ②: arccos 0.8 = 36.87° · 16.67 ms · 1.71 ms · 0.6435 rad ÷ 377 = 0.001707 s', () => {
    const th = r2d(acos(0.8));
    expect(fx(th, 2)).toBe('36.87'); expect(fx(1 / 60, 6)).toBe('0.016667'); expect(fx((36.87 / 360) * (1000 / 60), 2)).toBe('1.71');
    expect(fx(d2r(36.87), 4)).toBe('0.6435'); expect(fx(acos(0.8) / (2 * PI * 60), 6)).toBe('0.001707'); expect(fx(0.6435 / 377, 6)).toBe('0.001707');
    has('cos θ = 0.8 → θ = arccos 0.8 = 36.87°'); has('(나) Δt = (36.87 ÷ 360) × 16.67 ms = 1.71 ms'); has('36.87° = 0.6435 rad → Δt = 0.6435 ÷ 377 = 0.001707 s');
  });
  it('실효값: sin² 평균 ½ → 0.707 Vm · 311 ÷ 1.414 = 220 · q7 오답 156 · 440', () => {
    let s = 0; const N = 100000; for (let i = 0; i < N; i++) s += sin((2 * PI * i) / N) ** 2;
    expect(s / N).toBeCloseTo(0.5, 9); expect(fx(1 / sqrt(2), 3)).toBe('0.707'); expect(fx(311 / 1.414, 0)).toBe('220');
    expect(fx(220 / sqrt(2), 0)).toBe('156');
    has('**Vm ÷ √2 = 0.707 Vm**'); has('311 V ÷ 1.414 = **220 V**');
    ans('MA13-q7', '311 V'); opt('MA13-q7', '156 V'); opt('MA13-q7', '220 V'); opt('MA13-q7', '440 V');
  });
  it('3상 합 0: 1 − 0.5 − 0.5 = 0, 0 − 0.866 + 0.866 = 0 · 작은 각 10°: 0.1745 vs 0.1736 → 0.5 % · 30° 4.7 %', () => {
    const re = [0, -120, 120].reduce((a, d) => a + cos(d2r(d)), 0), im = [0, -120, 120].reduce((a, d) => a + sin(d2r(d)), 0);
    expect(re).toBeCloseTo(0, 12); expect(im).toBeCloseTo(0, 12);
    has('cos 0° + cos(−120°) + cos 120° = 1 − 0.5 − 0.5 = **0**'); has('0 − 0.866 + 0.866 = **0**');
    expect(fx(d2r(10), 4)).toBe('0.1745'); expect(fx(sin(d2r(10)), 4)).toBe('0.1736');
    expect(fx(((d2r(10) - sin(d2r(10))) / sin(d2r(10))) * 100, 1)).toBe('0.5');
    expect(fx(((d2r(30) - 0.5) / 0.5) * 100, 1)).toBe('4.7'); expect(fx(d2r(30), 4)).toBe('0.5236');
    has('10° = 0.1745 rad, sin 10° = 0.1736 → 차이 약 **0.5 %**'); inWhy('30°면 0.5236 대 0.5로 약 4.7 %');
    ans('MA13-q8', '크기·위상만');
  });
});

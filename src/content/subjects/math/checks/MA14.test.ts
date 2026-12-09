import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA14');
const { PI, sin, cos, sqrt, atan, atan2, hypot } = Math;
const d2r = (d: number) => (d * PI) / 180;
const r2d = (r: number) => (r * 180) / PI;

describe('MA14 벡터와 힘의 분해·합성 — 숫자 검산', () => {
  it('배 3·4 → 5 m/s, 53.13° · 걷기 7 m vs 5 m · 오답 1 · 12', () => {
    expect(hypot(3, 4)).toBe(5); expect(fx(r2d(atan(4 / 3)), 2)).toBe('53.13'); expect(fx(4 / 3, 3)).toBe('1.333');
    has('실제 빠르기는 **5 m/s**(3 + 4 = 7이 아님)'); has('약 **53°**'); inWhy('θ = arctan 1.333 = 53.13°'); inWhy('√(3² + 4²) = √25 = 5');
    has('3 + 4 = **7 m**'); has('√(3² + 4²) = **5 m**');
    ans('MA14-q2', '5 m'); opt('MA14-q2', '7 m'); opt('MA14-q2', '1 m'); opt('MA14-q2', '12 m');
    ans('MA14-q1', '힘');
  });
  it('1,000 N ≈ 102 kg (gₙ 9.80665)', () => {
    expect(fx(1000 / 9.80665, 0)).toBe('102'); expect(fx(1000 / 9.807, 0)).toBe('102');
    has('질량 약 **102 kg**(1,000 ÷ 9.807)'); inWhy('1,000 ÷ 9.807 = 약 102 kg');
  });
  it('300 N 두 줄: 0° 600 · 90° 424 · 120° 300 · 180° 0 · 2F cos(α/2)', () => {
    const R = (a: number) => 2 * 300 * cos(d2r(a / 2));
    expect(fx(R(0), 0)).toBe('600'); expect(fx(R(90), 0)).toBe('424'); expect(fx(R(120), 0)).toBe('300'); expect(fx(R(180), 0)).toBe('0');
    expect(fx(hypot(300, 300), 0)).toBe('424');
    has('300 + 300 = **600 N**'); has('√(300² + 300²) = **424 N**'); has('**120°**: **300 N**'); has('**180°**(정반대): **0 N**');
    inWhy('2 × 300 × cos 60° = 2 × 300 × 0.5 = 300 N');
  });
  it('100 N·30°: 86.6 / 50.0 · 7,500 + 2,500 = 10,000 · RAD 함정 15.4 / −98.8 · 오답 115.5 / 200', () => {
    expect(fx(100 * cos(d2r(30)), 1)).toBe('86.6'); expect(fx(100 * sin(d2r(30)), 1)).toBe('50.0');
    expect(fx(86.6 ** 2, 0)).toBe('7500'); expect(50 ** 2).toBe(2500);
    expect(fx(100 * cos(30), 1)).toBe('15.4'); expect(fx(100 * sin(30), 1)).toBe('-98.8'); expect(fx(cos(30), 3)).toBe('0.154');
    expect(fx(100 / cos(d2r(30)), 1)).toBe('115.5'); expect(100 / sin(d2r(30))).toBeCloseTo(200, 9);
    has('Fx = 100 × cos 30° = 100 × 0.866 = **86.6 N**'); has('Fy = 100 × sin 30° = 100 × 0.5 = **50.0 N**');
    has('86.6² + 50.0² = 7,500 + 2,500 = 10,000 = 100² ✓'); inWhy('cos(30 rad) = 0.154, sin(30 rad) = −0.988'); inWhy('15.4 N, −98.8 N');
    ans('MA14-q4', 'Fx 86.6 N, Fy 50.0 N'); opt('MA14-q4', 'Fx 50.0 N, Fy 86.6 N'); opt('MA14-q4', 'Fx 15.4 N, Fy −98.8 N'); opt('MA14-q4', 'Fx 115.5 N, Fy 200 N');
  });
  it('슬링 1,000 N: 0° 500 · 30° 577 · 45° 707 · 60° 1,000 · 500 ÷ 0.866 = 577 · 오답 2,000', () => {
    const T = (t: number) => 1000 / (2 * cos(d2r(t)));
    expect(fx(T(0), 0)).toBe('500'); expect(fx(T(30), 0)).toBe('577'); expect(fx(T(45), 0)).toBe('707'); expect(fx(T(60), 0)).toBe('1000');
    expect(fx(500 / 0.866, 0)).toBe('577'); expect(1000 * 2 * cos(d2r(60))).toBeCloseTo(1000, 9);
    has('1,000 ÷ 2 = **500 N**'); has('1,000 ÷ (2 × 0.866) = **577 N**'); has('1,000 ÷ (2 × 0.707) = **707 N**'); has('1,000 ÷ (2 × 0.5) = **1,000 N**');
    inWhy('500 ÷ 0.866 = 577 N');
    ans('MA14-q3', '1,000 N'); opt('MA14-q3', '500 N'); opt('MA14-q3', '577 N'); opt('MA14-q3', '2,000 N');
  });
  it('엘보: Δv = √(2² + 2²) = 2.83 m/s, 135° · 3 + j4 → 5', () => {
    const dx = 0 - 2, dy = 2 - 0;
    expect(fx(hypot(dx, dy), 2)).toBe('2.83'); expect(fx(r2d(atan2(dy, dx)), 0)).toBe('135'); expect(hypot(3, 4)).toBe(5);
    has('크기 √(2² + 2²) = **2.83 m/s**, 방향은 **북서쪽(135°)**'); has('3 + j4의 크기는 √(3² + 4²) = **5**'); inWhy('북서쪽 2.83');
  });
  it('풀이 ①: 650 / 259.8 → √490,000 = 700 N, 21.8° · 오답 800 · 583 · 436', () => {
    const Rx = 500 + 300 * cos(d2r(60)), Ry = 300 * sin(d2r(60));
    expect(Rx).toBeCloseTo(650, 9); expect(fx(Ry, 1)).toBe('259.8'); expect(fx(Ry ** 2, 0)).toBe('67500'); expect(650 ** 2).toBe(422500);
    expect(fx(hypot(Rx, Ry), 6)).toBe('700.000000'); expect(fx(r2d(atan(Ry / Rx)), 1)).toBe('21.8');
    expect(fx(hypot(500, 300), 0)).toBe('583'); expect(fx(sqrt(500 ** 2 + 300 ** 2 - 2 * 500 * 300 * 0.5), 0)).toBe('436');
    has('F₂: x = 300 × cos 60° = 150 N, y = 300 × sin 60° = 259.8 N'); has('Rx = 500 + 150 = 650 N, Ry = 0 + 259.8 = 259.8 N');
    has('R = √(650² + 259.8²) = √(422,500 + 67,500) = √490,000 = 700 N'); has('방향 θ = arctan(259.8 ÷ 650) = 21.8°');
    has('그냥 더하면 800 N, 직각으로 보면 √(500² + 300²) = 583 N');
    ans('MA14-q6', '700 N'); opt('MA14-q6', '800 N'); opt('MA14-q6', '583 N'); opt('MA14-q6', '436 N');
  });
  it('풀이 ②: 200 × 0.866 = 173.2 N · × 0.3 = 52.0 N·m (51.96) · 직각 60 · 13 % · cos 오답 30 · 667', () => {
    expect(fx(200 * sin(d2r(60)), 1)).toBe('173.2'); expect(fx(173.2 * 0.3, 1)).toBe('52.0'); expect(fx(200 * 0.3 * sin(d2r(60)), 2)).toBe('51.96');
    expect(fx(200 * 0.3, 0)).toBe('60'); expect(fx((1 - sin(d2r(60))) * 100, 0)).toBe('13'); expect(fx(200 * 0.3 * 0.5, 0)).toBe('30'); expect(fx(200 / 0.3, 0)).toBe('667');
    has('200 × sin 60° = 200 × 0.866 = 173.2 N'); has('173.2 × 0.3 = 52.0 N·m (= 200 × 0.3 × sin 60° = 51.96)');
    has('200 × 0.3 = 60 N·m — 각도 때문에 약 13 % 손해'); has('200 × 0.3 × 0.5 = 30 N·m');
    ans('MA14-q5', '52 N·m'); opt('MA14-q5', '30 N·m'); opt('MA14-q5', '667 N·m'); opt('MA14-q5', '60 N·m');
  });
  it('내적 1,732 J · 토크 100 N·m × 2π = 628 J', () => {
    expect(fx(200 * 10 * cos(d2r(30)), 0)).toBe('1732'); expect(fx(100 * 2 * PI, 0)).toBe('628');
    has('W = 200 × 10 × cos 30° = **1,732 J**'); has('100 N·m로 한 바퀴(2π rad) 돌리면 약 628 J');
  });
  it('3상 중성선: 10·10·10 → 0 A, 10·10·4 → 6 A · 3고조파 3 × 120° = 360° · 오답 24 · 14', () => {
    const sum = (a: number[]) => { const deg = [0, -120, 120]; let x = 0, y = 0; a.forEach((m, i) => { x += m * cos(d2r(deg[i])); y += m * sin(d2r(deg[i])); }); return hypot(x, y); };
    expect(sum([10, 10, 10])).toBeCloseTo(0, 12); expect(sum([10, 10, 4])).toBeCloseTo(6, 12);
    expect(10 + 10 + 4).toBe(24); expect(10 + 4).toBe(14); expect(3 * 120).toBe(360);
    has('10∠0° + 10∠−120° + 10∠120° = **0 A**'); has('중성선 전류 크기 = **6 A**(10 + 10 + 4 = 24 A도, 0 A도 아님)'); inWhy('360°(= 0°)');
    ans('MA14-q7', '6 A'); opt('MA14-q7', '24 A'); opt('MA14-q7', '0 A'); opt('MA14-q7', '14 A');
    ans('MA14-q8', '내적·cos'); opt('MA14-q8', '외적(sin)');
  });
});

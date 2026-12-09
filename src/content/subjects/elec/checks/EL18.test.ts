import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL18');

describe('EL18 직류 전원 — 숫자 검산', () => {
  it('정류 평균 0.9·0.45 × Vrms: 24 V → 21.6 V · 10.8 V · 평활 32.5 V (q2)', () => {
    // 브리지 평균 = (2/π) × √2 × Vrms
    expect((2 / Math.PI) * Math.SQRT2).toBeCloseTo(0.9, 2);
    expect(f(0.637 * 1.414, 2)).toBe('0.90');
    expect(f(0.9 * 24, 1)).toBe('21.6'); has(txt, '평활 없음(평균): 0.9 × 24 = **21.6 V**');
    expect(f(0.45 * 24, 1)).toBe('10.8'); has(txt, '반파였다면: 0.45 × 24 = **10.8 V**');
    expect(f(Math.SQRT2 * 24, 1)).toBe('33.9'); expect(f(33.9 - 1.4, 1)).toBe('32.5'); expect(f(Math.SQRT2 * 24 - 1.4, 1)).toBe('32.5');
    has(txt, '33.9 − 1.4 ≈ **32.5 V**');
    expect(2 * 0.7).toBe(1.4);
    right(lesson, 'EL18-q2', '21.6 V'); opt(lesson, 'EL18-q2', '10.8 V'); opt(lesson, 'EL18-q2', '33.9 V');
    expect(Math.round(Math.SQRT2 * 220)).toBe(311); has(txt, '√2 × 220 ≈ **311 V 직류**');
  });

  it('현장: 22 ÷ 24 = 91.7 % · 힘 (22/24)² ≈ 0.84배', () => {
    expect(f((22 / 24) * 100, 1)).toBe('91.7'); has(txt, '24 V의 약 **91.7 %**');
    expect(f((22 / 24) ** 2, 2)).toBe('0.84'); has(txt, '(22 ÷ 24)² ≈ **0.84배**');
  });

  it('풀이 ① 용량: 0.42 · 3.0 · 0.2 → 4.92 A × 1.25 = 6.15 A → 10 A · 118.1 / 131.2 / 13.1 W (q4)', () => {
    expect(f(12 * 0.035, 2)).toBe('0.42'); expect(6 * 0.5).toBe(3); expect(f(8 * 0.025, 1)).toBe('0.2');
    has(txt, '센서: 12 × 35 mA = 420 mA = 0.42 A · 밸브: 6 × 0.5 = 3.0 A · 릴레이: 8 × 25 mA = 0.2 A');
    const sum = 0.8 + 0.42 + 3.0 + 0.2 + 0.5;
    expect(f(sum, 2)).toBe('4.92'); has(txt, '(가) 합: 0.8 + 0.42 + 3.0 + 0.2 + 0.5 = 4.92 A');
    expect(f(4.92 * 1.25, 2)).toBe('6.15'); has(txt, '(나) 4.92 × 1.25 = 6.15 A → 5 A는 모자라고 10 A 정격을 고른다');
    const out = 24 * 4.92, inp = out / 0.9;
    expect(f(out, 2)).toBe('118.08'); expect(f(inp, 1)).toBe('131.2'); expect(f(inp - out, 1)).toBe('13.1');
    has(txt, '(다) 출력 24 × 4.92 = 118.08 W ≈ 118.1 W → 입력 118.08 ÷ 0.9 ≈ 131.2 W → 열 131.2 − 118.1 ≈ 13.1 W');
    right(lesson, 'EL18-q4', '10 A'); right(lesson, 'EL18-q4', '6.15 A');
  });

  it('풀이 ② 리플 I ÷ (2fC): 3.55 V · 1.67 V · 반파 7.09 V · 함정 0.0035 V (q5)', () => {
    expect(f(2 * 60 * 0.0047, 3)).toBe('0.564');
    expect(f(2 / (2 * 60 * 0.0047), 2)).toBe('3.55'); has(txt, '(가) ΔV ≈ 2 ÷ (2 × 60 × 0.0047) = 2 ÷ 0.564 ≈ 3.55 V');
    expect(f(2 / (2 * 60 * 0.01), 2)).toBe('1.67'); has(txt, '(나) ΔV ≈ 2 ÷ (2 × 60 × 0.01) = 2 ÷ 1.2 ≈ 1.67 V');
    expect(f(2 / (60 * 0.0047), 2)).toBe('7.09'); has(txt, '(다) 반파는 1초에 60번만 채운다 → ΔV ≈ 2 ÷ (60 × 0.0047) ≈ 7.09 V');
    expect(f(2 / (2 * 60 * 4.7), 4)).toBe('0.0035');
    right(lesson, 'EL18-q5', '3.55 V'); opt(lesson, 'EL18-q5', '7.09 V'); opt(lesson, 'EL18-q5', '1.67 V'); opt(lesson, 'EL18-q5', '0.0035 V');
    expect(4700 / 1e6).toBe(0.0047); has(txt, '4,700 µF = 4,700 ÷ 1,000,000 F = 0.0047 F');
  });

  it('다이오드 OR: 24 − 0.7 = 23.3 V · 0.7 × 4.92 ≈ 3.44 W (q6)', () => {
    expect(f(24 - 0.7, 1)).toBe('23.3'); has(txt, '24 − 0.7 = **23.3 V**');
    expect(f(0.7 * 4.92, 2)).toBe('3.44'); has(txt, '0.7 × 4.92 ≈ **3.44 W**');
    right(lesson, 'EL18-q6', '이중화가 아니다');
  });

  it('전해 커패시터 «10 °C에 절반»: 65 °C 32,000 h(3.65년) · 75 °C 16,000 h(1.83년) · 45 °C 128,000 h(14.6년) (q7)', () => {
    const life = (T: number) => 2000 * 2 ** ((105 - T) / 10);
    expect(life(65)).toBe(32000); expect(f(32000 / 8760, 2)).toBe('3.65');
    has(txt, '2의 4제곱 = 16배 → 2,000 × 16 = **32,000시간 ≈ 3.65년**');
    expect(life(75)).toBe(16000); expect(f(16000 / 8760, 2)).toBe('1.83'); has(txt, '2,000 × 8 = **16,000시간 ≈ 1.83년**');
    expect(life(45)).toBe(128000); expect(f(128000 / 8760, 1)).toBe('14.6'); has(txt, '2,000 × 64 = 128,000시간 ≈ 14.6년');
    right(lesson, 'EL18-q7', '32,000시간'); opt(lesson, 'EL18-q7', '8,000시간'); opt(lesson, 'EL18-q7', '16,000시간');
    expect(2000 * 4).toBe(8000);
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL18-q1', '한 방향'); right(lesson, 'EL18-q3', '꼭대기에서 충전'); right(lesson, 'EL18-q8', '계측과 구동 전원을 나눈다');
  });
});

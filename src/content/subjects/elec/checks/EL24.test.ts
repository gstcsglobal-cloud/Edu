import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL24');

describe('EL24 래더 프로그래밍 — 숫자 검산', () => {
  it('엣지 없는 카운트 0.5 ÷ 0.01 = 50 · 10 스캔 0.1 s · 20 ms면 25 · 함정 5 / 500 (q4)', () => {
    expect(0.5 / 0.01).toBeCloseTo(50, 9); has(txt, '(가) 눌린 동안 스캔 수 = 0.5 s ÷ 0.01 s = **50회**');
    expect(10 * 10).toBe(100); has(txt, '설정값 10 도달 = 10 스캔 = 10 × 10 ms = **100 ms = 0.1 s**');
    expect(0.5 / 0.02).toBeCloseTo(25, 9); has(txt, '0.5 ÷ 0.02 = 25회');
    expect(0.5 / 0.1).toBeCloseTo(5, 9); expect(0.5 / 0.001).toBeCloseTo(500, 9);
    right(lesson, 'EL24-q4', '50'); opt(lesson, 'EL24-q4', '5'); opt(lesson, 'EL24-q4', '500');
  });

  it('타이머 50 × 0.1 = 5.0 s · 착각 0.5 s · 함정 50 / 500 s (q5)', () => {
    expect(f(50 * 0.1, 1)).toBe('5.0'); has(txt, '(나) 실제 = 50 × 0.1 s = **5.0 s**'); has(txt, '50 × 0.1 = **5.0 s**');
    expect(f(50 * 0.01, 1)).toBe('0.5'); has(txt, '10 ms로 착각하면 50 × 0.01 s = **0.5 s**');
    right(lesson, 'EL24-q5', '5.0 s'); opt(lesson, 'EL24-q5', '0.5 s'); opt(lesson, 'EL24-q5', '50 s'); opt(lesson, 'EL24-q5', '500 s');
  });

  it('알람 경계 3,200 · 3,146.67 → < 3,147 · 3,147 ≈ 118.01 °C · 함정 3,093 (q6)', () => {
    expect((4000 * 120) / 150).toBe(3200); has(txt, '(가) 켜짐: 4,000 × 120 ÷ 150 = **3,200**');
    const off = (4000 * 118) / 150;
    expect(f(off, 2)).toBe('3146.67'); has(txt, '꺼짐 허용: 4,000 × 118 ÷ 150 = 3,146.67 → 정수로 «원시값 < 3,147»(3,146 이하)');
    expect(Math.ceil(off)).toBe(3147);
    expect(f((3147 * 150) / 4000, 2)).toBe('118.01'); has(txt, '3,147(= 약 118.01 °C)');
    expect(f((3147 * 150) / 4000 - 118, 2)).toBe('0.01'); has(txt, '약 0.01 °C(한 칸은 0.0375 °C)');
    expect(f((4000 * 116) / 150, 1)).toBe('3093.3'); has(txt, '4,000 × 116 ÷ 150 ≈ 3,093.3');
    // 스캔 추적: 3,150 꺼짐 → 3,210 켜짐 → 3,180 리셋 거부 → 3,100 리셋
    let alarm = false; const seq: [number, boolean][] = [[3150, false], [3210, false], [3180, true], [3100, true]]; const out: boolean[] = [];
    for (const [raw, rst] of seq) { if (raw >= 3200) alarm = true; if (rst && raw < 3147) alarm = false; out.push(alarm); }
    expect(out).toEqual([false, true, true, false]);
    right(lesson, 'EL24-q6', '3,147'); opt(lesson, 'EL24-q6', '3,200'); opt(lesson, 'EL24-q6', '3,093');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL24-q1', 'AND'); right(lesson, 'EL24-q2', 'a 접점 명령'); right(lesson, 'EL24-q3', '확인 때까지 남기려고');
    right(lesson, 'EL24-q7', '아래 줄 결과'); right(lesson, 'EL24-q8', '안전 릴레이·안전 PLC가 직접');
  });
});

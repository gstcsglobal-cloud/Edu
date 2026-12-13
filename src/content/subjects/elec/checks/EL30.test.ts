import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL30');
const unb = (a: number[]) => { const m = a.reduce((s, x) => s + x, 0) / a.length; return { m, d: Math.max(...a.map((x) => Math.abs(x - m))) }; };

describe('EL30 전기 계측기와 고장 진단 — 숫자 검산', () => {
  it('불평형 31·30·29 → 3.3 % · 함정 6.7 %', () => {
    const { m, d } = unb([31, 30, 29]);
    expect(m).toBe(30); expect(d).toBe(1);
    expect(f((d / m) * 100, 1)).toBe('3.3'); has(txt, '1 ÷ 30 × 100 = **3.3 %**');
    expect(f((2 / 30) * 100, 1)).toBe('6.7'); has(txt, '2 ÷ 30 = 6.7 %');
  });

  it('누설 전류 500 V ÷ 100 MΩ = 5 µA · 1 MΩ → 0.5 mA (100배)', () => {
    expect(500 / 100e6).toBeCloseTo(5e-6, 15); has(txt, '500 ÷ 100,000,000 = 0.000005 A = **5 µA**');
    expect(500 / 1e6).toBeCloseTo(0.0005, 12); has(txt, '같은 500 V 에서 **0.5 mA**');
    expect((500 / 1e6) / (500 / 100e6)).toBeCloseTo(100, 9);
  });

  it('현장 250 → 3 MΩ ≈ 1/83', () => {
    expect(f(250 / 3, 0)).toBe('83'); has(txt, '250 ÷ 3 ≈ 83');
    expect(3 >= 1.0 && 3 < 5).toBe(true);
  });

  it('풀이 ① 0.8 MΩ 부적합·0.625 mA · 12 MΩ 적합·41.7 µA·약 1/15', () => {
    expect(0.8 < 1.0).toBe(true);
    const i1 = 500 / 800000;
    expect(f(i1 * 1000, 3)).toBe('0.625'); has(txt, '(나) 누설 전류 = 500 V ÷ 800,000 Ω = 0.000625 A = **0.625 mA**');
    const i2 = 500 / 12e6;
    expect(f(i2 * 1e6, 1)).toBe('41.7'); has(txt, '(다) 누설 전류 = 500 ÷ 12,000,000 = 0.0000417 A ≈ **41.7 µA**');
    expect(f(i1 / i2, 0)).toBe('15'); has(txt, '0.625 mA 의 약 1/15');
    expect(12 >= 1.0 && 12 >= 5).toBe(true);
  });

  it('풀이 ② 불평형 10.4·10.0·9.0 → 평균 9.8, 가장 먼 차이 0.8 → 8.2 % · 함정 14.3 / 6.1 / 7.7 (q4)', () => {
    const { m, d } = unb([10.4, 10.0, 9.0]);
    expect(f(m, 1)).toBe('9.8'); expect(f(d, 1)).toBe('0.8');
    has(txt, '(가) 평균 = (10.4 + 10.0 + 9.0) ÷ 3 = **9.8 A**');
    has(txt, 'R +0.6 · S +0.2 · T −0.8 → 가장 먼 차이 **0.8 A**');
    expect(f((d / m) * 100, 1)).toBe('8.2'); has(txt, '(가) 불평형 = 0.8 ÷ 9.8 × 100 = **8.2 %**');
    expect(f((1.4 / 9.8) * 100, 1)).toBe('14.3'); has(txt, '(10.4 − 9.0) ÷ 9.8 × 100 = 14.3 %');
    expect(f((0.6 / 9.8) * 100, 1)).toBe('6.1'); expect(f((0.8 / 10.4) * 100, 1)).toBe('7.7');
    right(lesson, 'EL30-q4', '8.2 %'); opt(lesson, 'EL30-q4', '14.3 %'); opt(lesson, 'EL30-q4', '6.1 %'); opt(lesson, 'EL30-q4', '7.7 %');
  });

  it('누전차단기 30 × 0.5 = 15 mA < 18 mA < 30 mA (q6) · 반분법 log₂ 8 = 3', () => {
    expect(30 * 0.5).toBe(15); has(txt, '(나) 동작하지 않는 상한 = 30 × 0.5 = **15 mA**');
    expect(18 > 15 && 18 < 30).toBe(true);
    right(lesson, 'EL30-q6', '15~30 mA 구간');
    expect(Math.log2(8)).toBe(3); has(txt, '(다) 8 → 4 → 2 → 1: log₂ 8 = **3번**');
  });

  it('오실로스코프 4 × 5 ms = 20 ms → 50 Hz · 60 Hz 16.7 ms ≈ 3.3칸 (q7)', () => {
    expect(4 * 5).toBe(20); expect(1 / 0.02).toBeCloseTo(50, 9);
    has(txt, '주기 20 ms → 주파수 = 1 ÷ 0.02 s = **50 Hz**'); has(txt, '4 × 5 ms = 20 ms → 1 ÷ 0.02 s = 50 Hz');
    expect(f(1000 / 60, 1)).toBe('16.7'); expect(f(1000 / 60 / 5, 1)).toBe('3.3'); has(txt, '약 16.7 ms(약 3.3칸)');
    expect(1 / 0.005).toBeCloseTo(200, 9);
    right(lesson, 'EL30-q7', '50 Hz'); opt(lesson, 'EL30-q7', '200 Hz'); opt(lesson, 'EL30-q7', '20 Hz'); opt(lesson, 'EL30-q7', '60 Hz');
  });

  it('절연 성능 표 글자(전기설비기술기준 2021) · q5', () => {
    has(txt, '시험 **DC 250 V**, **0.5 MΩ 이상**'); has(txt, '시험 **DC 500 V**, **1.0 MΩ 이상**'); has(txt, '시험 **DC 1,000 V**, **1.0 MΩ 이상**');
    right(lesson, 'EL30-q5', 'DC 500 V, 1.0 MΩ'); opt(lesson, 'EL30-q5', 'DC 250 V, 0.5 MΩ'); opt(lesson, 'EL30-q5', 'DC 1,000 V, 1.0 MΩ');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL30-q1', '단락'); right(lesson, 'EL30-q2', '거의 0'); right(lesson, 'EL30-q3', 'LOTO·검전 뒤');
    right(lesson, 'EL30-q8', '기록해 조건과 짝짓는다');
  });

  it('과목 정리 카드가 정리(summary) 바로 앞에 있다', () => {
    const i = lesson.cards.findIndex((c) => c.title.startsWith('과목 정리'));
    expect(i).toBe(lesson.cards.length - 2); expect(lesson.cards[lesson.cards.length - 1].kind).toBe('summary');
    for (const p of ['EL01–EL08', 'EL09–EL14', 'EL15–EL20', 'EL21–EL26', 'EL27–EL30']) has(lesson.cards[i].body, p);
  });
});

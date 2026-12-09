// MT13 부식의 형태 — 공식 계수·관통 시간·초음파 두께 남은 수명을 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText } from './_mt';

const { L, has } = lessonText('MT13');
const life = (now: number, min: number, rate: number) => (now - min) / rate;

describe('MT13 숫자 검산', () => {
  it('공식 계수 0.80 ÷ 0.04 = 20 · q3 오답 0.05 / 2.0 / 0.76', () => {
    expect(0.8 / 0.04).toBeCloseTo(20, 10);
    has('0.80 ÷ 0.04 = **20**');
    const q = quiz(L, 'MT13-q3');
    expect(correct(q)).toBe('20');
    expect((0.04 / 0.8).toFixed(2)).toBe('0.05');
    expect((0.8 / 0.4).toFixed(1)).toBe('2.0');
    expect((0.8 - 0.04).toFixed(2)).toBe('0.76');
    expect(q.options.map((o) => o.text)).toEqual(['0.05', '2.0', '20', '0.76']);
  });

  it('풀이 ①: 공식 계수 25 · 평균 150년 vs 구멍 6년 · 25배', () => {
    expect(0.5 / 0.02).toBeCloseTo(25, 10);
    expect(3.0 / 0.02).toBeCloseTo(150, 10);
    expect(3.0 / 0.5).toBeCloseTo(6, 10);
    expect(150 / 6).toBe(25);
    const tx = text(card(L, '6년 만에 뚫린다'));
    for (const s of ['0.02 mm/년 × 1년 = 0.02 mm', '0.50 ÷ 0.02 = 25', '3.0 ÷ 0.02 = 150년', '3.0 ÷ 0.50 = 6년', '150 ÷ 6 = 25배']) expect(tx).toContain(s);
  });

  it('풀이 ②: 0.2 mm/년 · 12년 · 6년 · 함정 15년', () => {
    const r = (6.0 - 5.4) / 3;
    expect(r.toFixed(1)).toBe('0.2');
    expect(life(5.4, 3.0, 0.2)).toBeCloseTo(12, 10);
    expect(life(6.0, 3.0, 0.2)).toBeCloseTo(15, 10);
    const tx = text(card(L, '초음파 두께로 남은 수명'));
    for (const s of ['(6.0 − 5.4) ÷ 3 = 0.6 ÷ 3 = 0.2 mm/년', '(5.4 − 3.0) ÷ 0.2 = 2.4 ÷ 0.2 = 12년', '12 ÷ 2 = 6년 이내', '(6.0 − 3.0) ÷ 0.2 = 15년']) expect(tx).toContain(s);
  });

  it('q6: 속도 0.3 · 정답 8년 · 오답 12 / 4 / 22.7', () => {
    const r = (8.0 - 6.8) / 4;
    expect(r.toFixed(1)).toBe('0.3');
    expect(life(6.8, 4.4, r).toFixed(1)).toBe('8.0');
    expect(life(8.0, 4.4, r).toFixed(1)).toBe('12.0');
    expect((6.8 / r).toFixed(1)).toBe('22.7');
    const q = quiz(L, 'MT13-q6');
    expect(correct(q)).toBe('약 8년');
    expect(q.options[1].why).toContain('(8.0 − 6.8) ÷ 4 = 0.3 mm/년');
    expect(q.options[1].why).toContain('(6.8 − 4.4) ÷ 0.3 = 8년');
    expect(q.options[0].why).toContain('(8.0 − 4.4) ÷ 0.3 = 12');
    expect(q.options[3].why).toContain('6.8 ÷ 0.3 = 22.7');
  });

  it('전위표 값은 MT12 와 같은 글자', () => {
    has('아연 −0.76, 구리 +0.34 V');
  });
});

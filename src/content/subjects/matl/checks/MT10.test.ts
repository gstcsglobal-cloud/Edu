// MT10 엘라스토머 — 찌그러짐률·압축 영구 변형·팽윤(세제곱근)을 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText } from './_mt';

const { L, has } = lessonText('MT10');
const squeeze = (d: number, h: number) => ((d - h) / d) * 100;
const cset = (t0: number, t1: number, ts: number) => ((t0 - t1) / (t0 - ts)) * 100;

describe('MT10 숫자 검산', () => {
  it('찌그러짐률 3.53 / 2.80 → 20.7 %', () => {
    expect((3.53 - 2.8).toFixed(2)).toBe('0.73');
    expect(squeeze(3.53, 2.8).toFixed(1)).toBe('20.7');
    has('(3.53 − 2.80) ÷ 3.53 = 0.73 ÷ 3.53 = 0.207 → **20.7 %**');
  });

  it('풀이 ① 압축 영구 변형 0.58 ÷ 0.88 = 65.9 % · 눌림 24.9 % · 함정 16.4 %', () => {
    expect(squeeze(3.53, 2.65).toFixed(1)).toBe('24.9');
    expect(cset(3.53, 2.95, 2.65).toFixed(1)).toBe('65.9');
    expect(((0.58 / 3.53) * 100).toFixed(1)).toBe('16.4');
    const tx = text(card(L, '압축 영구 변형 계산'));
    for (const s of ['(3.53 − 2.65) ÷ 3.53 = 0.88 ÷ 3.53 = 0.249', '3.53 − 2.95 = 0.58 mm', '3.53 − 2.65 = 0.88 mm', '0.58 ÷ 0.88 = 0.659 → 65.9 %', '0.58 ÷ 3.53 = 16.4 %']) expect(tx).toContain(s);
  });

  it('풀이 ② 부피 1.18 → 지름 1.0567 · 3.73 mm · 24.9 % · 함정 4.17 mm', () => {
    const k = Math.cbrt(1.18);
    expect(k.toFixed(4)).toBe('1.0567');
    expect((3.53 * k).toFixed(2)).toBe('3.73');
    expect(squeeze(3.73, 2.8).toFixed(1)).toBe('24.9');
    expect((3.53 * 1.18).toFixed(2)).toBe('4.17');
    expect((1.0567 ** 3).toFixed(2)).toBe('1.18');
    const tx = text(card(L, '18 % 부풀면'));
    for (const s of ['세제곱근 = 1.0567 → 지름 약 5.7 % 증가', '3.53 × 1.0567 = 3.73 mm', '(3.73 − 2.80) ÷ 3.73 = 0.93 ÷ 3.73 = 24.9 %', '3.53 × 1.18 = 4.17 mm']) expect(tx).toContain(s);
    has('1.0567 × 1.0567 × 1.0567 = 1.18');
  });

  it('q4: (5.33 − 4.30) ÷ 5.33 = 19.3 % · 오답 24.0 / 80.7', () => {
    expect(squeeze(5.33, 4.3).toFixed(1)).toBe('19.3');
    expect(((1.03 / 4.3) * 100).toFixed(1)).toBe('24.0');
    expect(((4.3 / 5.33) * 100).toFixed(1)).toBe('80.7');
    const q = quiz(L, 'MT10-q4');
    expect(correct(q)).toBe('약 19.3 %');
    expect(q.options[0].why).toContain('(5.33 − 4.30) ÷ 5.33 = 1.03 ÷ 5.33 = 0.193 → 19.3 %');
  });

  it('q5: 0.26 ÷ 0.65 = 40 % · 오답 9.9 / 24.8 / 60', () => {
    expect(cset(2.62, 2.36, 1.97).toFixed(0)).toBe('40');
    expect(((0.26 / 2.62) * 100).toFixed(1)).toBe('9.9');
    expect(squeeze(2.62, 1.97).toFixed(1)).toBe('24.8');
    const q = quiz(L, 'MT10-q5');
    expect(correct(q)).toBe('약 40 %');
    expect(q.options[2].why).toContain('(2.62 − 2.36) ÷ (2.62 − 1.97) = 0.26 ÷ 0.65 = 0.40 → 40 %');
  });

  it('표기: 쇼어 70 · 25 % 압축 · 정적 15~30 %', () => {
    for (const s of ['**70**', '**25 %**', '**15~30 %**', '(t₀ − t₁) ÷ (t₀ − tₛ) × 100']) has(s);
  });
});

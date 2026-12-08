// MT06 스테인리스강 — PREN 과 염화물 농축을 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc } from './_mt';

const { L, has } = lessonText('MT06');
const PREN = (Cr: number, Mo: number, N: number) => Cr + 3.3 * Mo + 16 * N;

describe('MT06 숫자 검산', () => {
  it('PREN 304 19.0 · 316L 24.73', () => {
    expect(PREN(18.2, 0, 0.05).toFixed(1)).toBe('19.0');
    expect(PREN(17.0, 2.1, 0.05).toFixed(2)).toBe('24.73');
    has('18.2 + 0 + 16 × 0.05 = **19.0**');
    has('17.0 + 3.3 × 2.1 + 16 × 0.05 = 17.0 + 6.93 + 0.8 = **24.7**');
  });

  it('풀이 ① 316L 24.73 · 2205 35.78 · 2507 42.52', () => {
    expect(PREN(22.5, 3.2, 0.17).toFixed(2)).toBe('35.78');
    expect(PREN(25.0, 4.0, 0.27).toFixed(2)).toBe('42.52');
    const tx = text(card(L, 'PREN 으로 등급 줄 세우기'));
    for (const s of ['17.0 + 6.93 + 0.8 = 24.73 ≈ 24.7', '22.5 + 10.56 + 2.72 = 35.78 ≈ 35.8', '25.0 + 13.2 + 4.32 = 42.52 ≈ 42.5']) expect(tx).toContain(s);
  });

  it('q4 정답 35.8 · 오답 25.9(계수 없음) / 28.4(Mo×1) / 33.1(N 빠짐)', () => {
    const q = quiz(L, 'MT06-q4');
    expect(correct(q)).toBe('약 35.8');
    expect((22.5 + 3.2 + 0.17).toFixed(1)).toBe('25.9');
    expect((22.5 + 3.2 + 16 * 0.17).toFixed(2)).toBe('28.42');
    expect((22.5 + 3.3 * 3.2).toFixed(2)).toBe('33.06');
    expect(q.options.map((o) => o.text)).toEqual(['약 25.9', '약 28.4', '약 33.1', '약 35.8']);
  });

  it('풀이 ② 200 mg/L, 부피 5 % → 4,000 mg/L (20배) · q5 150 × 20 = 3,000', () => {
    expect(fc(200 / 0.05)).toBe('4,000');
    expect(1 / 0.05).toBeCloseTo(20, 10);
    const tx = text(card(L, '마르면서 진해지는'));
    for (const s of ['C₂ = C₁ × V₁ ÷ V₂', 'C₂ = 200 ÷ 0.05 = 4,000 mg/L', '20배']) expect(tx).toContain(s);
    const q = quiz(L, 'MT06-q5');
    expect(correct(q)).toBe(`${fc(150 * 20)} mg/L`);
    expect(q.options.map((o) => o.text)).toEqual([`${150 / 20} mg/L`, `${fc(150 * 20)} mg/L`, `${150 + 20} mg/L`, `${fc(150 * 10)} mg/L`]);
  });

  it('듀플렉스 강도 450 ÷ 170 ≈ 2.6배 · 규격 숫자', () => {
    expect((450 / 170).toFixed(1)).toBe('2.6');
    for (const s of ['**크롬을 10.5 % 이상**', '316L 은 170 MPa, 2205 는 450 MPa', '약 2.6 배', '**약 60 °C 이상**', '**몰리브덴(Mo) 2~3 %**']) has(s);
  });
});

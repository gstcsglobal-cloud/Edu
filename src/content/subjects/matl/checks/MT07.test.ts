// MT07 니켈 합금·티타늄·비철 — 밀도·무게와 1년 비용 지수를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc } from './_mt';

const { L, has } = lessonText('MT07');
const RHO = { Al: 2.7, Ti: 4.51, Fe: 7.87, SS316L: 8.0, C276: 8.89, Ni: 8.9, Cu: 8.96 } as const;
const yearCost = (part: number, lifeMonths: number, stop: number) => { const n = 12 / lifeMonths; return n * part + n * stop; };

describe('MT07 숫자 검산', () => {
  it('Ti/Fe = 4.51 ÷ 7.87 ≈ 57 % · 1,000 cm³ → 4.5 / 8.9 kg', () => {
    expect(Math.round((RHO.Ti / RHO.Fe) * 100)).toBe(57);
    has('**약 57 %**(4.51 ÷ 7.87)');
    has('4.51 × 1,000 = 4,510 g ≈ **4.5 kg**');
    has('8.90 × 1,000 = 8,900 g ≈ **8.9 kg**');
  });

  it('풀이 ① 2,000 cm³ → Ti 9,020 g · 316L 16,000 g · C-276 17,780 g · 함정 90.2 kg', () => {
    const V = 100 * 50 * 0.4;
    expect(V).toBe(2000);
    expect(fc(RHO.Ti * V)).toBe('9,020');
    expect(fc(RHO.SS316L * V)).toBe('16,000');
    expect(fc(RHO.C276 * V)).toBe('17,780');
    expect((RHO.Ti * 100 * 50 * 4 / 1000).toFixed(1)).toBe('90.2');
    const tx = text(card(L, '같은 판, 재질만 바꾸면'));
    for (const s of ['100 × 50 × 0.4 = 2,000 cm³', '4.51 × 2,000 = 9,020 g ≈ 9.0 kg', '8.0 × 2,000 = 16,000 g = 16.0 kg', '8.89 × 2,000 = 17,780 g ≈ 17.8 kg', '90.2 kg']) expect(tx).toContain(s);
  });

  it('q5 1,500 cm³ × 8.89 = 13,335 g · 오답 1.33 / 6.8(Ti 6,765 g) / 133', () => {
    const V = 60 * 50 * 0.5;
    expect(fc(V)).toBe('1,500');
    expect(fc(RHO.C276 * V)).toBe('13,335');
    expect(fc(RHO.Ti * V)).toBe('6,765');
    const q = quiz(L, 'MT07-q5');
    expect(correct(q)).toBe('약 13.3 kg');
    expect(q.options.map((o) => o.text)).toEqual(['약 1.33 kg', '약 6.8 kg', '약 13.3 kg', '약 133 kg']);
    expect(q.options[2].why).toContain('8.89 × 1,500 = 13,335 g');
  });

  it('풀이 ② 316L 5.0 vs C-276 3.25 → 0.65 (35 % 적다)', () => {
    expect(yearCost(1.0, 6, 1.5)).toBe(5.0);
    expect(yearCost(5.0, 24, 1.5)).toBe(3.25);
    expect(3.25 / 5.0).toBe(0.65);
    const tx = text(card(L, '비싼 합금이 오히려'));
    for (const s of ['2 × 1.5 = 3.0 → 합계 5.0', '0.5 × 1.5 = 0.75 → 합계 3.25', '3.25 ÷ 5.0 = 0.65', '약 35 % 적다']) expect(tx).toContain(s);
  });

  it('q7 316L 9.0 vs C-276 4.0 · 오답(정지 비용 빠짐) 둘 다 3.0', () => {
    expect(yearCost(1.0, 4, 2.0)).toBe(9.0);
    expect(yearCost(6.0, 24, 2.0)).toBe(4.0);
    expect(3 * 1.0).toBe(0.5 * 6.0);
    const q = quiz(L, 'MT07-q7');
    expect(correct(q)).toBe('C-276 류, 4.0');
    expect(q.options[q.answer].why).toContain('3 × 1.0 + 3 × 2.0 = 9.0');
    expect(q.options[q.answer].why).toContain('0.5 × 6.0 + 0.5 × 2.0 = 4.0');
  });

  it('반응식·문헌값 표기', () => {
    for (const s of ['2 Al + 2 NaOH + 6 H2O → 2 NaAl(OH)4 + 3 H2', '**pH 4~8.5**', 'MoF6 는 약 34 °C, WF6 는 약 17 °C', '3.98']) has(s);
    // 반응식 원자 수 맞춤: Al 2, Na 2, O 2+6 = 8, H 2+12 = 14
    expect([2, 2, 2 + 6, 2 + 12]).toEqual([2, 2, 2 * 4, 2 * 4 + 3 * 2]);
  });
});

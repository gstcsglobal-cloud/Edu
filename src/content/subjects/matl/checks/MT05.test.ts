// MT05 탄소강·합금강과 재료 기호 — 원자 수 비율·볼트 파단 하중·탄소 당량을 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc, AW } from './_mt';

const { L, has } = lessonText('MT05');
const WJ = '⁠';
const CE = (c: { C: number; Mn: number; Cr?: number; Mo?: number; V?: number; Ni?: number; Cu?: number }) =>
  c.C + c.Mn / 6 + ((c.Cr ?? 0) + (c.Mo ?? 0) + (c.V ?? 0)) / 5 + ((c.Ni ?? 0) + (c.Cu ?? 0)) / 15;

describe('MT05 숫자 검산', () => {
  it('탄소 0.45 질량 % → 원자 수 비율 0.021 · 약 49개 중 1개', () => {
    const x = 0.45 / AW.C, y = 99.55 / AW.Fe;
    expect((x / (x + y)).toFixed(3)).toBe('0.021');
    expect(Math.round((x + y) / x)).toBe(49);
    has('(0.45 ÷ 12.011) ÷ (0.45 ÷ 12.011 + 99.55 ÷ 55.845) ≈ 0.021');
    has('**원자 약 49개 중 1개**');
  });

  it('풀이 ① A4-80 M12: 800 × 84.3 = 67,440 N · A2-70 59,010 N · 바깥 지름 113.1 mm² → 90,478 N (1.34배)', () => {
    const As = 84.3, Anom = (Math.PI * 12 ** 2) / 4;
    expect(fc(800 * As)).toBe('67,440');
    expect(fc(700 * As)).toBe('59,010');
    expect(Anom.toFixed(1)).toBe('113.1');
    expect(fc(800 * Anom)).toBe('90,478');
    expect((113.1 / As).toFixed(2)).toBe('1.34');
    const tx = text(card(L, '최소 파단 하중'));
    for (const s of ['800 N/mm² × 84.3 mm² = 67,440 N ≈ 67.4 kN', '700 × 84.3 = 59,010 N ≈ 59.0 kN', 'π × 12² ÷ 4 = 113.1 mm²', '800 × 113.1 = 90,478 N ≈ 90.5 kN', '113.1 ÷ 84.3 = 1.34']) expect(tx).toContain(s);
  });

  it('q5 A2-70 정답 59.0 kN · 오답 5,901 N / 67,440 N / 79,168 N', () => {
    const q = quiz(L, 'MT05-q5');
    expect(correct(q)).toBe('약 59.0 kN');
    expect(fc(70 * 84.3)).toBe('5,901');
    expect(fc(700 * (Math.PI * 36))).toBe('79,168');
    expect(q.options.map((o) => o.text)).toEqual(['약 5.9 kN', '약 59.0 kN', '약 67.4 kN', '약 79.2 kN']);
    expect(q.options[0].why).toContain('70 × 84.3 = 5,901 N');
    expect(q.options[3].why).toContain('79,168 N');
  });

  it('풀이 ② 탄소 당량: 강판 0.293 · SCM440 0.775', () => {
    expect(CE({ C: 0.16, Mn: 0.8 }).toFixed(3)).toBe('0.293');
    expect(CE({ C: 0.4, Mn: 0.75, Cr: 1.05, Mo: 0.2 }).toFixed(3)).toBe('0.775');
    const tx = text(card(L, '탄소 당량으로 용접성'));
    for (const s of ['0.16 + 0.80/6 = 0.16 + 0.133 = 0.293 ≈ 0.29', '0.75/6 = 0.125', '(1.05 + 0.20)/5 = 0.25', '0.40 + 0.125 + 0.25 = 0.775 ≈ 0.78']) expect(tx).toContain(s);
  });

  it('q6 CE = 0.49 · 오답 0.38(C + Mn/6) / 2.23(그냥 더함)', () => {
    const c = { C: 0.18, Mn: 1.2, Cr: 0.3, Mo: 0.1, Ni: 0.3, Cu: 0.15 };
    expect(CE(c).toFixed(2)).toBe('0.49');
    expect((c.C + c.Mn / 6).toFixed(2)).toBe('0.38');
    expect((0.18 + 1.2 + 0.3 + 0.1 + 0.3 + 0.15).toFixed(2)).toBe('2.23');
    const q = quiz(L, 'MT05-q6');
    expect(correct(q)).toBe('0.49');
    expect(q.options[q.answer].why).toContain('0.18 + 0.20 + 0.08 + 0.03 = 0.49');
  });

  it('기호·규격 값과 아래첨자 막기(U+2060)', () => {
    for (const s of [`SS${WJ}275`, `SS${WJ}400`, `S${WJ}45C`, `B${WJ}7`, `C${WJ}45`, `F${WJ}316L`]) has(s);
    expect(L.cards.map((c) => c.body).join('\n')).not.toMatch(/\bSS275\b|\bS45C\b|\bB7\b/);
    for (const s of ['**275 = 최소 [[항복 강도]] 275 MPa**', 'C ≤ 0.030 %, Mo 2.00~3.00 %', '**약 200~300 °C**', '70 → 700 MPa, 80 → 800 MPa']) has(s);
    expect(correct(quiz(L, 'MT05-q7'))).toContain('독립된');
  });
});

// FL21 배관과 튜빙: 1/4" 튜브·배관 치수, 후프 응력, 스케줄별 응력·유속비, 열팽창·열응력, Class 150 환산을 다시 계산해 본문·풀이·문항과 대조.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL21');
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');

const INCH = 25.4;
const tubeOD = 6.35, wall = 0.035 * INCH;
const tubeID = tubeOD - 2 * wall;
const hoop = (P: number, D: number, t: number) => (P * D) / (2 * t);

describe('FL21 숫자 검산', () => {
  it('1/4" 튜브 6.35 mm, 1/4" 배관 바깥 13.7 mm·Sch 40 안 9.2 mm', () => {
    expect(f(0.25 * INCH, 2)).toBe('6.35');
    expect(f(0.540 * INCH, 1)).toBe('13.7');
    expect(f(0.364 * INCH, 1)).toBe('9.2');
    const c = text(card(L, '수도관과 빨대'));
    for (const s of ['0.25 × 25.4 = **6.35 mm**', '0.540 × 25.4 ≈ **13.7 mm**', '0.364 inch ≈ **9.2 mm**']) expect(c).toContain(s);
  });

  it('후프 응력: 벽 0.889 mm, 안지름 4.572 mm, 1 MPa → 2.57 MPa (바깥지름이면 3.57)', () => {
    expect(f(wall, 3)).toBe('0.889');
    expect(f(tubeID, 3)).toBe('4.572');
    expect(f(hoop(1, tubeID, wall), 2)).toBe('2.57');
    expect(f(hoop(1, tubeOD, wall), 2)).toBe('3.57');
    const c = text(card(L, '관 몸통은 튼튼하다'));
    for (const s of ['6.35 − 2 × 0.889 = **4.572 mm**', 'σ = 1 × 4.572 ÷ (2 × 0.889) = **2.57 MPa**']) expect(c).toContain(s);
    expect(all).toContain('6.35 mm로 계산하면 3.57 MPa');
  });

  it('풀이 ①: Sch 40 26.64 mm·3.94 MPa, Sch 80 24.30 mm·2.67 MPa, 유속비 1.20', () => {
    const id40 = 33.4 - 2 * 3.38, id80 = 33.4 - 2 * 4.55;
    expect(f(id40, 2)).toBe('26.64');
    expect(f(id80, 2)).toBe('24.30');
    expect(f(hoop(1.0, id40, 3.38), 2)).toBe('3.94');
    expect(f(hoop(1.0, id80, 4.55), 2)).toBe('2.67');
    expect(f((id40 / id80) ** 2, 2)).toBe('1.20');
    const c = text(card(L, '풀이 ① — Sch 40'));
    for (const s of ['33.4 − 2 × 3.38 = 26.64 mm', '33.4 − 2 × 4.55 = 24.30 mm', 'σ = 1.0 × 26.64 ÷ (2 × 3.38) = 3.94 MPa', 'σ = 1.0 × 24.30 ÷ (2 × 4.55) = 2.67 MPa', '(26.64 ÷ 24.30)² = 1.20배']) expect(c).toContain(s);
  });

  it('풀이 ②: PVC 12.6 mm, 탄소강 2.16 mm(약 6배), 구속 40 K 96 MPa', () => {
    expect(f(70e-6 * 6000 * 30, 1)).toBe('12.6');
    expect(f(12e-6 * 6000 * 30, 2)).toBe('2.16');
    expect(Math.round(70 / 12)).toBe(6);
    expect(f(200_000 * 12e-6 * 40, 0)).toBe('96');
    const c = text(card(L, '풀이 ② — 세정수 PVC'));
    for (const s of ['70 × 10⁻⁶ × 6,000 mm × 30 = 12.6 mm', '12 × 10⁻⁶ × 6,000 × 30 = 2.16 mm', '200,000 MPa × 12 × 10⁻⁶ × 40 = 96 MPa']) expect(c).toContain(s);
  });

  it('Class 150 상온 285 psig = 19.65 bar(표 bar 값 19.6)', () => {
    expect(f((285 * 6.894757) / 100, 2)).toBe('19.65');
    expect(text(card(L, '스케줄과 압력 등급'))).toContain('약 19.6 bar(psi 단위 표로는 285 psig = 19.65 bar)');
  });

  it('문항 q4·q5 보기 산술', () => {
    expect(correct(quiz(L, 'FL21-q4'))).toBe(`약 ${f(hoop(2, tubeID, wall), 2)} MPa`);
    expect(opt('FL21-q4', 0).text).toBe(`약 ${f((2 * tubeID) / (4 * wall), 2)} MPa`);
    expect(opt('FL21-q4', 1).text).toBe(`약 ${f(hoop(2, tubeOD, wall), 2)} MPa`);
    expect(opt('FL21-q4', 2).text).toBe(`약 ${f((2 * tubeID) / wall, 1)} MPa`);
    expect(correct(quiz(L, 'FL21-q5'))).toBe(`약 ${f(70e-6 * 6000 * 30, 1)} mm`);
    expect(opt('FL21-q5', 1).text).toBe(`약 ${f(12e-6 * 6000 * 30, 2)} mm`);
    expect(opt('FL21-q5', 2).text).toBe(`약 ${f(70e-6 * 6000 * 30 * 10, 0)} mm`);
    expect(opt('FL21-q5', 3).text).toBe(`약 ${f(70e-6 * 6000 * 30 / 10, 2)} mm`);
    expect(f(70e-6 * 6000, 2)).toBe('0.42');
    expect(opt('FL21-q5', 3).why).toContain('70 × 10⁻⁶ × 6,000 = 0.42 mm/K');
    expect(correct(quiz(L, 'FL21-q1'))).toBe('6.35 mm');
  });
});

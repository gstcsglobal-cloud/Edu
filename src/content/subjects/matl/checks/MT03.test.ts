// MT03 상태도와 철–탄소 — 지렛대 원리·Fe3C·셰플러 당량을 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, AW } from './_mt';

const { L, has } = lessonText('MT03');
const A = 0.02, E = 0.77, CM = 6.67; // 이 레슨의 값: 페라이트 최대 · 공석 · 시멘타이트(질량 %C)
const lever = (c0: number, near: number, far: number) => (far - c0) / (far - near); // near 쪽 상의 분율

describe('MT03 숫자 검산', () => {
  it('풀이 ① 0.40 %C: 펄라이트 0.38/0.75 = 0.507 ≈ 51 %, 초석 페라이트 0.493 ≈ 49 %, 탄소 검산 0.40', () => {
    const P = lever(0.40, E, A);
    expect(P.toFixed(3)).toBe('0.507');
    expect((1 - P).toFixed(3)).toBe('0.493');
    expect((P * E + (1 - P) * A).toFixed(2)).toBe('0.40');
    expect((0.507 * 0.77).toFixed(3)).toBe('0.390');
    expect((0.493 * 0.02).toFixed(3)).toBe('0.010');
    const t = text(card(L, '0.40 %C 강의 조직 비율'));
    for (const s of ['0.38 ÷ 0.75 = 0.507', '약 51 %', '0.37 ÷ 0.75 = 0.493', '약 49 %', '0.390 + 0.010 = 0.40']) expect(t).toContain(s);
    has('≈ 0.51 → **약 51 %**');
  });

  it('풀이 ② Fe3C: 179.546 g/mol, 탄소 6.69 % · 펄라이트 속 페라이트 5.90/6.65 = 0.887 ≈ 89 %, 시멘타이트 11 %', () => {
    const M = 3 * AW.Fe + AW.C;
    expect(M.toFixed(3)).toBe('179.546');
    expect(((AW.C / M) * 100).toFixed(2)).toBe('6.69');
    const fa = lever(E, A, CM);
    expect((CM - E).toFixed(2)).toBe('5.90');
    expect((CM - A).toFixed(2)).toBe('6.65');
    expect(fa.toFixed(3)).toBe('0.887');
    expect((1 - fa).toFixed(3)).toBe('0.113');
    const t = text(card(L, 'Fe3C 의 탄소 %'));
    for (const s of ['179.546', '0.0669', '6.69 %', '5.90 ÷ 6.65 = 0.887', '약 89 %', '0.113', '약 11 %']) expect(t).toContain(s);
  });

  it('q4 0.20 %C 펄라이트 24 % · 오답 0.20/6.67 ≈ 3 %, 0.20/0.77 ≈ 26 %, 반대쪽 76 %', () => {
    const q = quiz(L, 'MT03-q4');
    expect((lever(0.20, E, A) * 100).toFixed(0)).toBe('24');
    expect(correct(q)).toBe('약 24 %');
    expect(((0.20 / CM) * 100).toFixed(0)).toBe('3');
    expect(((0.20 / E) * 100).toFixed(0)).toBe('26');
    expect(((1 - lever(0.20, E, A)) * 100).toFixed(0)).toBe('76');
    expect(q.options.map((o) => o.text)).toEqual(['약 3 %', '약 24 %', '약 26 %', '약 76 %']);
  });

  it('q5 1.0 %C 초석 시멘타이트 0.23/5.90 ≈ 3.9 % · 오답 15 / 30 / 96', () => {
    const q = quiz(L, 'MT03-q5');
    const cm = lever(1.0, CM, E);
    expect((cm * 100).toFixed(1)).toBe('3.9');
    expect(correct(q)).toBe('약 3.9 %');
    expect(((1.0 / CM) * 100).toFixed(0)).toBe('15');
    expect((((1.0 - E) / E) * 100).toFixed(0)).toBe('30');
    expect(((1 - cm) * 100).toFixed(0)).toBe('96');
    expect(q.options.map((o) => o.text)).toEqual(['약 3.9 %', '약 15 %', '약 30 %', '약 96 %']);
  });

  it('q6 Fe3C 탄소 6.7 % · 오답 원자 비 25 %, 철 하나로 나눔 21.5 %', () => {
    const q = quiz(L, 'MT03-q6');
    expect(((AW.C / (3 * AW.Fe + AW.C)) * 100).toFixed(1)).toBe('6.7');
    expect(correct(q)).toBe('6.7 %');
    expect((1 / 4) * 100).toBe(25);
    expect(((AW.C / AW.Fe) * 100).toFixed(1)).toBe('21.5');
    expect((AW.Fe / AW.C).toFixed(1)).toBe('4.6');
    has('4.6배');
  });

  it('셰플러 예: 316L Cr 당량 19.95, Ni 당량 13.35', () => {
    const creq = 17 + 2.2 + 1.5 * 0.5;
    const nieq = 12 + 30 * 0.02 + 0.5 * 1.5;
    expect(creq.toFixed(2)).toBe('19.95');
    expect(nieq.toFixed(2)).toBe('13.35');
    has('17 + 2.2 + 0.75 = **19.95**'); has('12 + 0.6 + 0.75 = **13.35**');
  });

  it('상태도 숫자: 0.77 %C · 727 °C · 4.3 % · 1,147 °C · 2.1 % · 0.02 %', () => {
    for (const s of ['**0.77 %C · 727 °C**', '약 4.3 %, 약 1,147 °C', '약 **2.1 %**', '0.76~0.80 %C, 723~727 °C', 'γ(0.77 %C) → α(0.02 %C) + Fe3C(6.67 %C)']) has(s);
  });
});

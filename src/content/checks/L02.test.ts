import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from './_lesson';
import type { Card, Why } from '../schema';

const L = load('L02');

describe('L02 숫자', () => {
  it('염소 평균 원자량 35.45', () => {
    const a = 34.969 * 0.7576, b = 36.966 * 0.2424;
    const t = text(card(L, '염소의 평균 원자량'));
    expect(shows(t, a, 4)).toBe(true);
    expect(shows(t, b, 4)).toBe(true);
    expect(shows(t, a + b, 4)).toBe(true);
    expect((a + b).toFixed(2)).toBe('35.45');
    // 정밀 동위원소 질량(AME2020)으로도 35.45
    expect((34.968853 * 0.7576 + 36.965903 * 0.2424).toFixed(2)).toBe('35.45');
  });

  it('탄소 평균 원자량 12.011', () => {
    const c = 0.9893 * 12 + 0.0107 * 13.00335;
    expect(c.toFixed(3)).toBe('12.011');
  });

  it('q5 ¹⁸O 중성자 = 18 − 8', () => {
    expect(correct(quiz(L, 'L02-q5'))).toBe(`${18 - 8}개`);
  });

  it('q6 붕소 평균 원자량 10.81 과 오답값', () => {
    const q = quiz(L, 'L02-q6');
    expect(correct(q)).toBe((10.013 * 0.199 + 11.009 * 0.801).toFixed(2));
    const texts = q.options.map((o) => o.text);
    expect(texts).toContain(((10.013 + 11.009) / 2).toFixed(2));
    expect(texts).toContain((10.013 * 0.801 + 11.009 * 0.199).toFixed(2));
    expect(texts).toContain((10.013 + 11.009).toFixed(2));
  });

  it('전자 질량 ≈ 양성자의 1/1836', () => {
    expect(Math.round(1.67262e-27 / 9.10938e-31)).toBe(1836);
  });

  it('¹⁶O 질량 결손: 8(p+e) + 8n ≈ 16.13 u', () => {
    expect((8 * 1.007825 + 8 * 1.008665).toFixed(2)).toBe('16.13');
  });
});

// «왜?» 꼬리물기 글자 — 카드 하나의 질문·답 전체(깊이 무관)
const whyAll = (c: Card): string => {
  const walk = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(walk)];
  return (c.whys ?? []).flatMap(walk).join('\n');
};

describe('L02 «왜?» 꼬리물기 숫자', () => {
  const eV_per_kJmol = 96.485; // 1 eV/입자 = 96.485 kJ/mol
  const kB_eV = 8.617333262e-5;
  // ¹⁶O 핵자당 결합 에너지 — 양성자·중성자·전자 질량(u)과 원자 질량 15.994915 u
  const bindPerNucleonMeV = ((8 * 1.007276 + 8 * 1.008665 + 8 * 0.000549 - 15.994915) * 931.494) / 16;
  it('C–H 약 4 eV · ¹⁶O 핵자당 약 8 MeV · 비 약 200만 배 · 화염 2,326 K 평균 운동 에너지 약 0.3 eV', () => {
    const ch = 413 / eV_per_kJmol;
    expect(Math.round(ch)).toBe(4);
    expect(Math.round(bindPerNucleonMeV)).toBe(8);
    expect(Math.round((bindPerNucleonMeV * 1e6) / ch / 1e6)).toBe(2);
    expect((1.5 * kB_eV * 2326).toFixed(1)).toBe('0.3');
    const t = whyAll(card(L, '원자 — 가장 작은 블록'));
    for (const s of ['약 4 eV', '약 8 MeV', '약 0.3 eV', '약 200만 배', '2,326 K']) expect(t).toContain(s);
  });
  it('25 °C 기체 1 L 속 분자 2.46×10²²개', () => {
    expect((6.02214076e23 / 24.465 / 1e22).toFixed(2)).toBe('2.46');
    expect(whyAll(card(L, '배관 속을 분자 눈으로'))).toContain('2.46×10²²');
  });
  it('아르곤이 CO2의 20배 넘게(0.93 ÷ 0.04)', () => {
    expect(0.93 / 0.04).toBeGreaterThan(20);
  });
  it('U-238 중성자 146 · 껍질 정원 2n²', () => {
    expect(238 - 92).toBe(146);
    expect([1, 2].map((n) => 2 * n * n)).toEqual([2, 8]);
  });
  it('N≡N 945 ÷ N–N 약 160 ≈ 약 6배', () => {
    expect(Math.round(945 / 160)).toBe(6);
    expect(whyAll(card(L, '공유 결합 — 전자쌍'))).toContain('약 6배');
  });
  it('O2 가 O3 보다 안정: 원자 3개로 나누는 에너지 1.5 O2 > O3 (NIST 298 K)', () => {
    const O2bond = 498.4, dHfO = 249.17, dHfO3 = 142.67;
    expect(1.5 * O2bond).toBeGreaterThan(3 * dHfO - dHfO3);
  });
});

describe('L02 «왜?» 검토 보강', () => {
  it('셋째 껍질 정원 2n² = 18 이지만 Ar 은 2, 8, 8', () => {
    expect(2 * 3 * 3).toBe(18);
    expect(2 + 8 + 8).toBe(18); // Ar 원자 번호
    const t = whyAll(card(L, '전자껍질과 원자가 전자'));
    expect(t).toContain('정원이 18');
    expect(t).toContain('Ar(2, 8, 8)');
  });
  it('HArF: 7.5 K ≈ −266 °C 에서 만들고 27 K ≈ −246 °C 위에서 분해', () => {
    expect(Math.round(7.5 - 273.15)).toBe(-266);
    expect(Math.round(27 - 273.15)).toBe(-246);
    const t = whyAll(card(L, '분자 — 블록을 끼운'));
    expect(t).toContain('7.5 K, 약 −266 °C');
    expect(t).toContain('약 −246 °C(27 K)');
  });
});

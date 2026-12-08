// SE05 숫자 검산 — H2 25 %LEL 희석 N2, AsH3 ppm·IDLH 배수, 수소화물 반응식 원자 보존, 기준값이 SE02·chem L25 와 같은 글자
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE05');
const LFL_H2 = 4.0; // vol%, chem L25
const IDLH_AsH3 = 3; // ppm, SE02 표

describe('SE05 확산·이온 주입·에피 배기', () => {
  it('기준값은 정본 레슨과 같은 글자: H2 4.0~75 (L25) · AsH3 IDLH 3 ppm (SE02)', () => {
    expect(JSON.stringify(load('L25'))).toContain('4.0 ~ 75');
    expect(card(load('SE02'), '노출 기준 표').body).toContain('IDLH **3 ppm**');
    expect(card(L, '에피 라인').body).toContain('4.0 ~ 75 vol%');
    expect(card(L, '수소화물').body).toContain('AsH3 IDLH 3 ppm');
  });
  it('25 %LEL = 1.0 vol% (H2)', () => {
    const x = (LFL_H2 * 25) / 100;
    expect(x.toFixed(1)).toBe('1.0');
    expect(card(L, '에피 라인').body).toContain('4.0 × 25 ÷ 100 = **1.0 vol%**');
    expect(correct(quiz(L, 'SE05-q2'))).toBe('1.0 vol%');
    expect(((75 * 25) / 100).toFixed(2)).toBe('18.75'); // 오답: 상한 기준
  });
  it('풀이 ①: H2 10 SLM → 전체 1,000 · N2 990 SLM', () => {
    const h2 = 10, x = (LFL_H2 * 0.25) / 100;
    const total = h2 / x, n2 = total - h2;
    expect(Math.round(total)).toBe(1000);
    expect(Math.round(n2)).toBe(990);
    expect(h2 / (h2 + n2)).toBeCloseTo(0.01, 10);
    const t = text(card(L, '풀이 ①'));
    for (const s of ['4.0 vol% × 25 ÷ 100 = 1.0 vol% = 0.01', '전체 유량 = 10 ÷ 0.01 = 1,000 SLM', 'N2 = 전체 − H2 = 1,000 − 10 = 990 SLM', '10 ÷ (10 + 990) = 0.01'])
      expect(t).toContain(s);
    expect(correct(quiz(L, 'SE05-q4'))).toContain('990');
    // 오답 산수
    expect(Math.round(h2 / 0.25 - h2)).toBe(30);
    expect(Math.round(h2 / (LFL_H2 / 100) - h2)).toBe(240);
    const ws = quiz(L, 'SE05-q4').options.map((o) => o.why).join('\n');
    expect(ws).toContain('10 ÷ 0.25 − 10 = 30');
    expect(ws).toContain('10 ÷ 0.04 − 10 = 240');
  });
  it('풀이 ②: AsH3 5 sccm / N2 50 SLM ≈ 100 ppm ≈ IDLH 33배, 99 % 제거 후 1 ppm', () => {
    const slm = 5 / 1000;
    const ppm = (slm / (50 + slm)) * 1e6;
    expect(Math.round(ppm)).toBe(100);
    expect(ppm / 1e4).toBeCloseTo(0.01, 4);
    expect(Math.round(ppm / IDLH_AsH3)).toBe(33);
    expect(Math.round(ppm * 0.01)).toBe(1);
    const t = text(card(L, '풀이 ②'));
    for (const s of ['5 sccm = 5 ÷ 1,000 = 0.005 SLM', '0.005 ÷ (50 + 0.005) × 1,000,000 ≈ 100 ppm', '100 ÷ 3 ≈ 33배', '100 × 0.01 = 1 ppm'])
      expect(t).toContain(s);
    expect(correct(quiz(L, 'SE05-q5'))).toBe('약 33배');
    // 오답: 단위 환산 실수
    expect(Math.round(((0.0005 / 50.0005) * 1e6) / IDLH_AsH3 * 10) / 10).toBe(3.3);
    expect(Math.round(((0.05 / 50.05) * 1e6) / IDLH_AsH3)).toBe(333);
  });
  it('반응식 원자 수 보존', () => {
    type F = Record<string, number>;
    const sum = (xs: [number, F][]) => xs.reduce((a, [k, f]) => { for (const e in f) a[e] = (a[e] ?? 0) + k * f[e]; return a; }, {} as F);
    const eq = (l: [number, F][], r: [number, F][]) => expect(sum(l)).toEqual(sum(r));
    eq([[2, { As: 1, H: 3 }], [3, { O: 2 }]], [[1, { As: 2, O: 3 }], [3, { H: 2, O: 1 }]]);
    eq([[2, { P: 1, H: 3 }], [4, { O: 2 }]], [[1, { P: 2, O: 5 }], [3, { H: 2, O: 1 }]]);
    eq([[1, { B: 2, H: 6 }], [3, { O: 2 }]], [[1, { B: 2, O: 3 }], [3, { H: 2, O: 1 }]]);
    eq([[1, { B: 2, H: 6 }], [6, { H: 2, O: 1 }]], [[2, { B: 1, O: 3, H: 3 }], [6, { H: 2 }]]);
    eq([[1, { P: 2, O: 5 }], [3, { H: 2, O: 1 }]], [[2, { H: 3, P: 1, O: 4 }]]);
    eq([[1, { Si: 1, H: 2, Cl: 2 }], [1, { O: 2 }]], [[1, { Si: 1, O: 2 }], [2, { H: 1, Cl: 1 }]]);
    const b = card(L, '태우면').body;
    for (const s of ['2 AsH3 + 3 O2 → As2O3 + 3 H2O', '2 PH3 + 4 O2 → P2O5 + 3 H2O', 'B2H6 + 3 O2 → B2O3 + 3 H2O']) expect(b).toContain(s);
    expect(card(L, '처리 방식').body).toContain('SiH2Cl2 + O2 → SiO2 + 2 HCl');
    expect(JSON.stringify(L)).toContain('B2H6 + 6 H2O → 2 B(OH)3 + 6 H2');
    expect(JSON.stringify(L)).toContain('P2O5 + 3 H2O → 2 H3PO4');
  });
  it('전문: B2H6 0.1 SLM → H2 0.1 × 6 = 0.6 SLM', () => {
    expect((0.1 * 6).toFixed(1)).toBe('0.6');
    expect(card(L, '처리 경로가').body).toContain('H2 = 0.1 × 6 = 0.6 SLM');
  });
});

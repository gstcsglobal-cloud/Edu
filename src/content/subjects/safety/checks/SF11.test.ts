import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF11');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF11 에 «${s}» 없음`).toBe(true);
/** 1oo1 단순식 PFDavg ≈ λ_DU·T/2 (IEC 61508-6) */
const pfd1 = (lam: number, T: number) => (lam * T) / 2;
const sil = (p: number) => (p >= 1e-2 && p < 1e-1 ? 1 : p >= 1e-3 && p < 1e-2 ? 2 : p >= 1e-4 && p < 1e-3 ? 3 : p >= 1e-5 && p < 1e-4 ? 4 : 0);

describe('SF11 인터록·SIS·바이패스 — 숫자 검산', () => {
  it('수식 카드: 0.01 /년 — 1년 0.005(200배, SIL 2) · 3년 0.015(약 67배, SIL 1)', () => {
    const t = text(card(l, '숨은 고장과 시험 주기'));
    expect(pfd1(0.01, 1)).toBeCloseTo(0.005, 12); expect(1 / pfd1(0.01, 1)).toBeCloseTo(200, 9); expect(sil(pfd1(0.01, 1))).toBe(2);
    expect(pfd1(0.01, 3)).toBeCloseTo(0.015, 12); expect(Math.round(1 / pfd1(0.01, 3))).toBe(67); expect(sil(pfd1(0.01, 3))).toBe(1);
    for (const s of ['0.01 × 1 ÷ 2 = **0.005**', '1 ÷ 0.005 = **200배**', '0.01 × 3 ÷ 2 = **0.015**', '1 ÷ 0.015 = 약 **67배**']) expect(t).toContain(s);
    for (const s of ['SIL 1: 10⁻² 이상 ~ 10⁻¹ 미만(10~100배)', 'SIL 2: 10⁻³ ~ 10⁻²(100~1,000배)', 'SIL 3: 10⁻⁴ ~ 10⁻³(1,000~10,000배)']) expect(t).toContain(s);
  });

  it('풀이 ①: 0.0025 + 0.0005 + 0.009 = 0.012(SIL 1, 83배) → 밸브 6개월 0.0075(SIL 2, 133배) · 밸브 75 %', () => {
    const t = text(card(l, '풀이 ①'));
    const s = pfd1(0.005, 1), lg = pfd1(0.001, 1), v = pfd1(0.018, 1);
    expect(s).toBeCloseTo(0.0025, 12); expect(lg).toBeCloseTo(0.0005, 12); expect(v).toBeCloseTo(0.009, 12);
    const a = s + lg + v;
    expect(a).toBeCloseTo(0.012, 12); expect(sil(a)).toBe(1); expect(Math.round(1 / a)).toBe(83);
    const v6 = pfd1(0.018, 0.5);
    expect(v6).toBeCloseTo(0.0045, 12);
    const b = s + lg + v6;
    expect(b).toBeCloseTo(0.0075, 12); expect(sil(b)).toBe(2); expect(Math.round(1 / b)).toBe(133);
    expect(Math.round((v / a) * 100)).toBe(75);
    for (const x of ['0.005 × 1 ÷ 2 = 0.0025', '0.001 × 1 ÷ 2 = 0.0005', '0.018 × 1 ÷ 2 = 0.009', '0.0025 + 0.0005 + 0.009 = 0.012', '1 ÷ 0.012 = 약 83배', '0.018 × 0.5 ÷ 2 = 0.0045', '0.0025 + 0.0005 + 0.0045 = 0.0075', '1 ÷ 0.0075 = 약 133배', '전체의 75 %']) expect(t).toContain(x);
  });

  it('풀이 ②: 평소 0.001/년 · 14일 0.0077 = 약 7.7년 치 · 보상 0.1 → 0.00077(약 0.77년 치) · 2주 ≈ 4 %', () => {
    const t = text(card(l, '풀이 ②'));
    const base = 0.2 * 0.005;
    expect(base).toBeCloseTo(0.001, 12);
    const p = (0.2 * 14) / 365;
    expect(p.toFixed(4)).toBe('0.0077');
    expect((p / base).toFixed(1)).toBe('7.7');
    expect((p * 0.1).toFixed(5)).toBe('0.00077');
    expect(((p * 0.1) / base).toFixed(2)).toBe('0.77');
    for (const x of ['0.2 × 0.005 = 0.001 /년', '0.2 × 14 ÷ 365 = 0.0077', '0.0077 ÷ 0.001 ≈ 7.7', '0.0077 × 0.1 = 0.00077']) expect(t).toContain(x);
    expect(Math.round((14 / 365) * 100)).toBe(4); has('1년의 약 4 %');
    expect(1 / 0.005).toBe(200); has('요구 200번 중 199번');
  });

  it('공통 원인 카드: (0.01)² ÷ 3 = 3.3 × 10⁻⁵ · 0.1 × 0.01 ÷ 2 = 5.0 × 10⁻⁴ · 합 5.3 × 10⁻⁴ · 약 15배', () => {
    const t = text(card(l, '공통 원인과 책임 경계'));
    const ind = 0.01 ** 2 / 3, ccf = (0.1 * 0.01) / 2;
    expect(ind.toExponential(1)).toBe('3.3e-5');
    expect(ccf.toExponential(1)).toBe('5.0e-4');
    expect((ind + ccf).toExponential(1)).toBe('5.3e-4');
    expect(Math.round(ccf / ind)).toBe(15);
    for (const x of ['(0.01)² ÷ 3 = 3.3 × 10⁻⁵', '0.1 × 0.01 ÷ 2 = 5.0 × 10⁻⁴', '합 ≈ 5.3 × 10⁻⁴', '**약 15배**']) expect(t).toContain(x);
  });

  it('q4: 0.02 × 0.5 ÷ 2 = 0.005 SIL 2 · 오답 SIL 3(표) · 0.01(÷2 빠짐) · 0.02(×2)', () => {
    const q = quiz(l, 'SF11-q4');
    expect(pfd1(0.02, 0.5)).toBeCloseTo(0.005, 12); expect(sil(0.005)).toBe(2);
    expect(correct(q)).toBe('0.005 — SIL 2');
    expect(q.options[1].text).toBe('0.005 — SIL 3');
    expect(0.02 * 0.5).toBeCloseTo(0.01, 12); expect(sil(0.01)).toBe(1); expect(q.options[2].text).toBe('0.01 — SIL 1');
    expect(0.02 * 0.5 * 2).toBeCloseTo(0.02, 12); expect(sil(0.02)).toBe(1); expect(q.options[3].text).toBe('0.02 — SIL 1');
  });

  it('q5: 0.5 × 7 ÷ 365 = 0.0096 · 오답 3.5 · 0.0014 · 0.5', () => {
    const q = quiz(l, 'SF11-q5');
    expect(((0.5 * 7) / 365).toFixed(4)).toBe('0.0096');
    expect(correct(q)).toBe('약 0.0096');
    expect(0.5 * 7).toBe(3.5); expect(q.options[1].text).toBe('3.5');
    expect((0.5 / 365).toFixed(4)).toBe('0.0014'); expect(q.options[2].text).toBe('약 0.0014');
    expect(q.options[3].text).toBe('0.5');
  });

  it('q6: 0.002 → SIL 2, 500배 · 오답 50배(PFD 0.02)', () => {
    const q = quiz(l, 'SF11-q6');
    expect(sil(0.002)).toBe(2); expect(1 / 0.002).toBeCloseTo(500, 9);
    expect(correct(q)).toBe('SIL 2, 500배');
    expect(1 / 0.02).toBeCloseTo(50, 9);
  });

  it('q7: (0.02)² ÷ 3 = 1.3 × 10⁻⁴ < 0.05 × 0.02 ÷ 2 = 5.0 × 10⁻⁴ (약 3.75배) · 오답 0.02 ÷ 4 = 0.005', () => {
    const q = quiz(l, 'SF11-q7');
    const ind = 0.02 ** 2 / 3, ccf = (0.05 * 0.02) / 2;
    expect(ind.toExponential(1)).toBe('1.3e-4'); expect(ccf.toExponential(1)).toBe('5.0e-4');
    expect((ccf / ind).toFixed(2)).toBe('3.75');
    expect(correct(q)).toContain('5.0 × 10⁻⁴'); expect(correct(q)).toContain('약 1.3 × 10⁻⁴');
    expect(q.options[0].why).toContain('약 3.75배');
    expect(0.02 * 1 / 2 / 2).toBeCloseTo(0.005, 12); expect(q.options[2].text).toContain('0.02 × 1 ÷ 2 ÷ 2 = 0.005');
  });
});

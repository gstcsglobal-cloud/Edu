import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF10');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF10 에 «${s}» 없음`).toBe(true);
const OR = (...p: number[]) => 1 - p.reduce((a, x) => a * (1 - x), 1);
/** SIL(저빈도 요구) — IEC 61508/61511: [10⁻ⁿ⁻¹, 10⁻ⁿ) → SIL n */
const sil = (pfd: number) => (pfd >= 1e-2 && pfd < 1e-1 ? 1 : pfd >= 1e-3 && pfd < 1e-2 ? 2 : pfd >= 1e-4 && pfd < 1e-3 ? 3 : pfd >= 1e-5 && pfd < 1e-4 ? 4 : 0);

describe('SF10 공정 위험 분석 — 숫자 검산', () => {
  it('수식 카드: 0.1 × 0.01 = 0.001 · 0.1 OR 0.02 → 1 − 0.9 × 0.98 = 0.118 (합 0.12)', () => {
    const t = text(card(l, 'FTA의 두 문'));
    expect(0.1 * 0.01).toBeCloseTo(0.001, 12);
    expect(OR(0.1, 0.02)).toBeCloseTo(0.118, 12);
    expect(0.1 + 0.02).toBeCloseTo(0.12, 12);
    for (const s of ['0.1 × 0.01 = 0.001', '1 − 0.9 × 0.98 = 0.118 (더하면 0.12)']) expect(t).toContain(s);
    // «왜?»: 겹치는 몫 0.002, 0.12 − 0.002 = 0.118
    expect(0.1 * 0.02).toBeCloseTo(0.002, 12);
    has('0.1 × 0.02 = 0.002'); has('0.12 − 0.002 = 0.118');
  });

  it('ETA: 0.018 + 0.0014 + 0.0006 = 0.02 · 1,667년에 1번', () => {
    const t = text(card(l, '사건 나무'));
    const a = 0.02 * 0.9, b = 0.02 * 0.1 * 0.7, c = 0.02 * 0.1 * 0.3;
    expect(a).toBeCloseTo(0.018, 12); expect(b).toBeCloseTo(0.0014, 12); expect(c).toBeCloseTo(0.0006, 12);
    expect(a + b + c).toBeCloseTo(0.02, 12);
    expect(Math.round(1 / c)).toBe(1667);
    for (const s of ['0.02 × 0.9 = 0.018 /년', '0.02 × 0.1 × 0.7 = 0.0014 /년', '0.02 × 0.1 × 0.3 = **0.0006 /년**(약 1,667년에 1번 꼴)', '0.018 + 0.0014 + 0.0006 = 0.02']) expect(t).toContain(s);
    // «왜?»: 0.02 × 0.1 = 0.002
    expect(0.02 * 0.1).toBeCloseTo(0.002, 12); has('1년에 0.002번');
  });

  it('풀이 ①: OR 0.118 · AND 0.00118 ≈ 1.2 × 10⁻³ · 인터록 100배', () => {
    const t = text(card(l, '풀이 ①'));
    const top = OR(0.1, 0.02) * 0.01;
    expect(top).toBeCloseTo(0.00118, 12);
    expect(top.toExponential(1)).toBe('1.2e-3');
    expect((top * 100).toFixed(2)).toBe('0.12'); // 약 0.12 %
    for (const s of ['1 − 0.9 × 0.98 = 1 − 0.882 = 0.118', '0.1 + 0.02 = 0.12', '0.118 × 0.01 = 0.00118 ≈ 1.2 × 10⁻³', '1 ÷ 0.01 = 100배']) expect(t).toContain(s);
  });

  it('풀이 ②(LOPA): 0.2 × 0.1 = 0.02 · 200배 · PFD ≤ 0.005 → SIL 2', () => {
    const t = text(card(l, '풀이 ②'));
    const f = 0.2 * 0.1;
    expect(f).toBeCloseTo(0.02, 12);
    expect(f / 1e-4).toBeCloseTo(200, 9);
    const pfd = 1e-4 / f;
    expect(pfd).toBeCloseTo(0.005, 12);
    expect(sil(pfd)).toBe(2);
    for (const s of ['0.2 × 0.1 = 0.02 /년', '0.02 ÷ 0.0001 = 200배', '0.0001 ÷ 0.02 = 0.005', '0.005 는 SIL 2']) expect(t).toContain(s);
  });

  it('q4: (0.05 OR 0.03) AND 0.02 → 0.0785 × 0.02 = 0.00157 ≈ 1.6 × 10⁻³ · 오답 7.9 × 10⁻² · 3.0 × 10⁻⁵ · 0.10', () => {
    const q = quiz(l, 'SF10-q4');
    const or = OR(0.05, 0.03);
    expect(or).toBeCloseTo(0.0785, 12);
    expect((or * 0.02)).toBeCloseTo(0.00157, 12);
    expect((or * 0.02).toExponential(1)).toBe('1.6e-3');
    expect(0.08 * 0.02).toBeCloseTo(0.0016, 12);
    expect(correct(q)).toBe('약 1.6 × 10⁻³');
    expect(or.toExponential(1)).toBe('7.9e-2'); expect(q.options[0].text).toBe('약 7.9 × 10⁻²');
    expect(0.05 * 0.03 * 0.02).toBeCloseTo(3e-5, 15); expect(q.options[2].text).toBe('3.0 × 10⁻⁵');
    expect(0.05 + 0.03 + 0.02).toBeCloseTo(0.1, 12); expect(q.options[3].text).toBe('0.10');
  });

  it('q5: 0.05 × 0.2 × 0.1 = 0.001 · 오답 0.35 · 0.01 · 0.004(성공 0.8)', () => {
    const q = quiz(l, 'SF10-q5');
    expect(0.05 * 0.2 * 0.1).toBeCloseTo(0.001, 12);
    expect(correct(q)).toBe('0.001 /년');
    expect(0.05 + 0.2 + 0.1).toBeCloseTo(0.35, 12); expect(q.options[0].text).toBe('0.35 /년');
    expect(0.05 * 0.2).toBeCloseTo(0.01, 12); expect(q.options[1].text).toBe('0.01 /년');
    expect(0.05 * 0.8 * 0.1).toBeCloseTo(0.004, 12); expect(q.options[2].text).toBe('0.004 /년');
  });

  it('q7(LOPA): 0.5 × 0.1 × 0.1 = 0.005 → 10⁻⁵ ÷ 0.005 = 0.002 SIL 2 · 오답 0.0002 SIL 3 · 0.00002 SIL 4 · 0.02 SIL 1', () => {
    const q = quiz(l, 'SF10-q7');
    const now = 0.5 * 0.1 * 0.1;
    expect(now).toBeCloseTo(0.005, 12);
    expect(1e-5 / now).toBeCloseTo(0.002, 12); expect(sil(1e-5 / now)).toBe(2);
    expect(correct(q)).toBe('0.002 이하 — SIL 2');
    expect(1e-5 / (0.5 * 0.1)).toBeCloseTo(0.0002, 12); expect(sil(1e-5 / 0.05)).toBe(3); expect(q.options[1].text).toBe('0.0002 이하 — SIL 3');
    expect(1e-5 / 0.5).toBeCloseTo(0.00002, 12); expect(sil(1e-5 / 0.5)).toBe(4); expect(q.options[2].text).toBe('0.00002 이하 — SIL 4');
    expect(1e-4 / now).toBeCloseTo(0.02, 12); expect(sil(1e-4 / now)).toBe(1); expect(q.options[3].text).toBe('0.02 이하 — SIL 1');
  });

  it('가이드워드 일곱 개(IEC 61882)', () => {
    for (const s of ['**없음**(No)', '**증가**(More)', '**감소**(Less)', '**부가**(As well as)', '**부분**(Part of)', '**반대**(Reverse)', '**기타**(Other than)']) has(s);
  });
});

import { describe, it, expect } from 'vitest';
import { load, shows, answerHas, exampleHas } from './_p2b';
import { HHV_KJ_MOL, CXHY, COMBUSTIBLES, DHF } from '../../engine';

const { lesson, text } = load('L16');

/** 화학식 → 원자 수 (괄호 없는 단순식만). */
function atoms(f: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [, el, n] of f.matchAll(/([A-Z][a-z]?)(\d*)/g)) out[el] = (out[el] ?? 0) + (n ? +n : 1);
  return out;
}
/** 반응식 '2 NF3 + 3 H2 → N2 + 6 HF' 원자 수지. */
function balanced(eq: string): boolean {
  const side = (s: string) => {
    const t: Record<string, number> = {};
    for (const term of s.split('+').map((x) => x.trim())) {
      const m = term.match(/^(\d*)\s*(.+)$/)!;
      const k = m[1] ? +m[1] : 1;
      for (const [el, n] of Object.entries(atoms(m[2]))) t[el] = (t[el] ?? 0) + k * n;
    }
    return t;
  };
  const [l, r] = eq.split('→');
  const L = side(l), Rr = side(r);
  const keys = new Set([...Object.keys(L), ...Object.keys(Rr)]);
  return [...keys].every((k) => L[k] === Rr[k]);
}
/** 중성 분자에서 미지 원소 X 의 산화수 = −(나머지 원소 산화수 합)/X 개수. 고정값: H +1, O −2, F −1. */
const FIXED: Record<string, number> = { H: 1, O: -2, F: -1 };
function ox(formula: string, X: string): number {
  const a = atoms(formula);
  let s = 0;
  for (const [el, n] of Object.entries(a)) if (el !== X) s += FIXED[el] * n;
  return -s / a[X] + 0; // −0 을 0 으로
}

describe('L16 산화·환원 — 검산', () => {
  it('탄소 산화수: CH4 −4, CO +2, CO2 +4, CH3OH −2, HCHO 0, CF4 +4; NF3 N +3', () => {
    expect(ox('CH4', 'C')).toBe(-4);
    expect(ox('CO', 'C')).toBe(2);
    expect(ox('CO2', 'C')).toBe(4);
    expect(ox('CH4O', 'C')).toBe(-2);
    expect(ox('CH2O', 'C') + 0).toBe(0);
    expect(ox('CF4', 'C')).toBe(4);
    expect(ox('NF3', 'N')).toBe(3);
    answerHas(lesson, 'L16-q2', '+4');
    answerHas(lesson, 'L16-q4', 'HCHO');
    shows(text, 'CH4 (−4) → CO (+2) → CO2 (+4)');
  });

  it('반응식 원자 수지', () => {
    for (const eq of ['CH4 + 2 O2 → CO2 + 2 H2O', '2 CO + O2 → 2 CO2', 'CF4 + 2 H2O → CO2 + 4 HF', '2 NF3 + 3 H2 → N2 + 6 HF', 'HF + NaOH → NaF + H2O']) {
      expect(balanced(eq), eq).toBe(true);
      shows(text, eq);
    }
    expect(balanced('Cl2 + 2 NaOH → NaCl + NaClO + H2O')).toBe(true);
    shows(text, 'Cl2 + 2 NaOH → NaCl(−1) + NaClO(+1) + H2O');
  });

  it('전자 장부: CH4 1 mol → 8 mol e⁻ = 2 O2 × 4; CO → CO2 2 mol; q5 0.5 mol → 4 mol; NF3+H2 6 = 6', () => {
    const lost = ox('CO2', 'C') - ox('CH4', 'C');
    expect(lost).toBe(8);
    expect(2 * 2 * 2).toBe(lost); // O2 2 mol × O 2 × 2e⁻
    exampleHas(lesson, '전자 장부', '전자 8 mol');
    expect(ox('CO2', 'C') - ox('CO', 'C')).toBe(2);
    exampleHas(lesson, 'CO가 CO2가', '전자 2 mol');
    answerHas(lesson, 'L16-q5', String(0.5 * lost));
    expect(2 * (ox('NF3', 'N') - 0)).toBe(3 * 2 * 1); // N 2개 × 3e⁻ 받음 = H 6개 × 1e⁻ 잃음
  });

  it('CF4 가수분해는 산화수 변화가 없다 (C +4 → +4, F −1 → −1, H +1 → +1, O −2 → −2)', () => {
    expect(ox('CF4', 'C')).toBe(ox('CO2', 'C'));
  });

  it('CO 산화열 ≈ 283 kJ/mol (JANAF: CO −110.53, CO2 −393.51)', () => {
    expect(Math.round(-393.51 + 110.53)).toBe(-283);
    exampleHas(lesson, 'CO가 CO2가', '283');
  });
});

// «왜?» 꼬리물기(CONTENT_GUIDE §7)에 새로 쓴 숫자
type WhyNode = { q: string; a: string; more?: WhyNode[] };
const whyAll = (ws: WhyNode[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyAll(w.more)]);
const whysOf = (l: typeof lesson) => l.cards.flatMap((c) => whyAll((c as { whys?: WhyNode[] }).whys)).join('\n');

describe('L16 «왜?» 숫자 검산', () => {
  const W = whysOf(lesson);
  const has = (s: string) => expect(W.includes(s), `whys 에 «${s}» 없음`).toBe(true);
  it('메탄 HHV 890.3 ÷ 전자 8 mol ≈ 111 kJ; 탄화수소 O2 1 mol당 HHV 440~450 kJ(메탄 약 445)', () => {
    expect(Math.round(HHV_KJ_MOL.CH4 / 8)).toBe(111);
    has('890.3 kJ ÷ 전자 8 mol ≈ **111 kJ**');
    for (const f of COMBUSTIBLES) {
      const o2 = CXHY[f].c + CXHY[f].h / 4;
      const per = HHV_KJ_MOL[f] / o2;
      expect(per, f).toBeGreaterThanOrEqual(440);
      expect(per, f).toBeLessThanOrEqual(450);
      // 전자 장부: 연료 1 mol이 잃는 전자 = O2 몰수 × 4 (C 는 CO2 의 +4 까지, H 는 그대로 +1)
      expect((4 - ox(f, 'C')) * CXHY[f].c).toBe(o2 * 4);
    }
    expect(Math.round(HHV_KJ_MOL.CH4 / 2)).toBe(445);
    has('약 445 kJ(HHV'); has('약 440~450 kJ');
    // 수소: H2 + ½O2 → H2O(l), O2 1 mol당 = 2 × 285.83
    expect(Math.round(-DHF.H2O_l * 2)).toBe(572);
    has('약 572 kJ(HHV)');
  });
  it('메탄이 잃는 전자 8 = O2 2 mol × 4; 에탄 C −3 → 에틸렌 C −2', () => {
    expect(ox('CO2', 'C') - ox('CH4', 'C')).toBe(8);
    expect(ox('C2H6', 'C')).toBe(-3);
    expect(ox('C2H4', 'C')).toBe(-2);
    has('C2H6의 C는 −3'); has('C2H4의 C는 −2');
  });
});

describe('L16 «왜?» 검토 보강', () => {
  const W = whysOf(lesson);
  it('폴링 척도 Cl 3.16 > N 3.04 — N·Cl 순서는 척도마다 다를 수 있다고 밝힌다', () => {
    expect(3.16).toBeGreaterThan(3.04);
    expect(W).toContain('Cl 3.16 > N 3.04');
    expect(W).toContain('F > O > N·Cl > C > H');
  });
});

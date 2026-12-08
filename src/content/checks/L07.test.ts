import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from './_lesson';
import { o2PerFuelCxHy, DHF, LHV_CH4_KJ_MOL } from '../../engine';
import type { Card, Why } from '../schema';

const L = load('L07');

/** 반응식 문자열 «a X + b Y → c Z + …» 의 원소별 원자 수(왼쪽, 오른쪽). 계수는 정수·소수·분수(7/2). */
function atoms(side: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const term of side.split(' + ')) {
    const m = term.trim().match(/^([\d./]+)?\s*(.+)$/)!;
    const coef = m[1] ? (m[1].includes('/') ? Number(m[1].split('/')[0]) / Number(m[1].split('/')[1]) : Number(m[1])) : 1;
    for (const [, el, n] of m[2].matchAll(/([A-Z][a-z]?)(\d*)/g)) out[el] = (out[el] ?? 0) + coef * (n ? Number(n) : 1);
  }
  return out;
}
function balanced(eq: string): boolean {
  const [l, r] = eq.split('→');
  const a = atoms(l), b = atoms(r);
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => Math.abs((a[k] ?? 0) - (b[k] ?? 0)) < 1e-9);
}

describe('L07 숫자', () => {
  it('반응식 검산 함수의 음성 대조', () => {
    expect(balanced('CH4 + 2 O2 → CO2 + 2 H2O')).toBe(true);
    expect(balanced('CH4 + O2 → CO2 + 2 H2O')).toBe(false);
  });

  it('카드·예제의 모든 반응식이 맞는다', () => {
    const eqs = [
      'CH4 + 2 O2 → CO2 + 2 H2O', '2 CH4 + 3 O2 → 2 CO + 4 H2O',
      'C2H6 + 7/2 O2 → 2 CO2 + 3 H2O', '2 C2H6 + 7 O2 → 4 CO2 + 6 H2O',
      '4 NH3 + 5 O2 → 4 NO + 6 H2O', 'C3H8 + 5 O2 → 3 CO2 + 4 H2O',
      'CH4 + 1.9945 O2 → 0.0110 CO + 0.9890 CO2 + 2 H2O',
      'CH4 + 2 O2 + 7.52 N2 → CO2 + 2 H2O + 7.52 N2',
    ];
    const all = L.cards.map(text).join('\n');
    for (const e of eqs) {
      expect(balanced(e), e).toBe(true);
      if (!e.includes('N2 →')) expect(all, e).toContain(e);
    }
    expect(all).toContain('CH4 + 2(O2 + 3.76 N2) → CO2 + 2 H2O + 7.52 N2');
    expect((2 * 79 / 21).toFixed(2)).toBe('7.52');
  });

  it('일반식 x + y/4: 에탄 3.5, 프로판 5 (엔진)', () => {
    expect(o2PerFuelCxHy(2, 6)).toBe(3.5);
    expect(o2PerFuelCxHy(3, 8)).toBe(5);
    expect(correct(quiz(L, 'L07-q7'))).toBe(String(o2PerFuelCxHy(2, 6) * 2));
  });

  it('계수의 합: 에탄 19, 프로판 13, NH3 19', () => {
    expect(2 + 7 + 4 + 6).toBe(19);
    expect(1 + 5 + 3 + 4).toBe(13);
    expect(4 + 5 + 4 + 6).toBe(19);
    expect(card(L, '프로판 연소식').answer).toContain('13');
  });

  it('산화수: CH4 −4, CO2 +4, CO +2, NH3 −3, NO +2', () => {
    expect(0 - 4 * 1).toBe(-4);
    expect(0 + 2 * 2).toBe(4);
    expect(0 + 2).toBe(2);
    expect(correct(quiz(L, 'L07-q6'))).toBe('−4');
    // 전자 수지: CH4 8개 ↔ O2 4개 × 2 / CO 6개 ↔ O2 1.5 / NH3 5개 × 4 = O2 4개 × 5
    expect(8 / 4).toBe(2);
    expect(6 / 4).toBe(1.5);
    expect(5 * 4).toBe(4 * 5);
  });

  it('CO 1,000 ppm · CO2 9.0 % → x = 0.0110, O2 1.9945', () => {
    const x = 1000 / (1000 + 90000);
    expect(x.toFixed(4)).toBe('0.0110');
    expect((2 - x / 2).toFixed(4)).toBe('1.9945');
    expect((1 - x).toFixed(4)).toBe('0.9890');
    expect((x * 100).toFixed(1)).toBe('1.1');
  });
});

// «왜?» 꼬리물기 글자 — 카드 하나의 질문·답 전체(깊이 무관)
const whyAll = (c: Card): string => {
  const walk = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(walk)];
  return (c.whys ?? []).flatMap(walk).join('\n');
};

describe('L07 «왜?» 꼬리물기 숫자', () => {
  it('CO 로 멈추면: 산소 1.5/2 = 75 %, 열은 메탄 LHV 의 약 2/3', () => {
    expect((1.5 / 2) * 100).toBe(75);
    // CH4 + 1.5 O2 → CO + 2 H2O(g): 생성엔탈피(NIST-JANAF) CO −110.53
    const dH = -110.53 + 2 * DHF.H2O_g - DHF.CH4;
    const frac = -dH / LHV_CH4_KJ_MOL;
    expect(frac).toBeGreaterThan(0.6);
    expect(frac).toBeLessThan(0.7);
    const t = whyAll(card(L, '산소가 모자라면'));
    expect(t).toContain('75%');
    expect(t).toContain('3분의 2');
  });
  it('슬레이터 어림: 같은 껍질 가림 0.35 → 유효 핵전하 +0.65씩', () => {
    expect((1 - 0.35).toFixed(2)).toBe('0.65');
    expect(whyAll(card(L, '산화수법 — 전자'))).toContain('+0.65');
  });
  it('일반식 x + y/4: 메탄 2', () => {
    expect(1 + 4 / 4).toBe(2);
  });
});

describe('L07 «왜?» 검토 보강', () => {
  it('메탄 10 LPM(0 °C) = 초당 약 4×10²¹ 분자 = 수십해(10²¹~10²²) 개', () => {
    const n = (10 / 22.414 / 60) * 6.02214076e23;
    expect(Math.round(n / 1e21)).toBe(4);
    expect(n).toBeGreaterThan(1e21);
    expect(n).toBeLessThan(1e22);
    expect(whyAll(card(L, '계수 vs 아래첨자'))).toContain('약 4×10²¹개');
  });
});

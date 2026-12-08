import { describe, it, expect } from 'vitest';
import { AW, load, card, quiz, correct, text, shows } from './_lesson';
import type { Card, Why } from '../schema';

const L = load('L03');

describe('L03 숫자', () => {
  it('분자량 표', () => {
    const t = card(L, '분자량 —').body + card(L, '분자량 —').formula;
    const v = {
      CH4: AW.C + 4 * AW.H, O2: 2 * AW.O, N2: 2 * AW.N, H2O: 2 * AW.H + AW.O, CO2: AW.C + 2 * AW.O, CO: AW.C + AW.O,
    };
    for (const [k, m] of Object.entries(v)) expect(shows(t, m, 3), k).toBe(true);
    expect(t).toContain(`${((AW.C / v.CH4) * 100).toFixed(1)} wt%`);
  });

  it('원소 분석 C 85.6 / H 14.4 → CH2 → C2H4', () => {
    const nC = 85.6 / AW.C, nH = 14.4 / AW.H;
    const t = text(card(L, '원소 분석에서 분자식'));
    expect(shows(t, nC, 3)).toBe(true);
    expect(shows(t, nH, 3)).toBe(true);
    expect(shows(t, nH / nC, 3)).toBe(true);
    expect(Math.round(nH / nC)).toBe(2);
    const ef = AW.C + 2 * AW.H;
    expect(shows(t, ef, 3)).toBe(true);
    expect(Math.round(28 / ef)).toBe(2);
    expect(shows(t, 2 * AW.C + 4 * AW.H, 3)).toBe(true);
  });

  it('q6 메탄 탄소 질량 % ≈ 75', () => {
    const p = (AW.C / (AW.C + 4 * AW.H)) * 100;
    expect(correct(quiz(L, 'L03-q6'))).toBe(`약 ${Math.round(p)}%`);
  });

  it('평균 화학식 C1.13H4.26', () => {
    const x = 0.9 * 1 + 0.07 * 2 + 0.03 * 3, y = 0.9 * 4 + 0.07 * 6 + 0.03 * 8;
    expect(card(L, '평균 화학식').body).toContain(`C${x.toFixed(2)}H${y.toFixed(2)}`);
  });

  it('부탄 이성질체 끓는점 차 ≈ 11 °C', () => {
    expect(Math.round(-0.5 - -11.7)).toBe(11);
  });

  it('탄화수소 이름 규약: 에탄·프로판·부탄 — IUPAC(에테인·프로페인·뷰테인)은 L03 첫 등장 안내에만', () => {
    const t = text(card(L, '화학식의 네 가지'));
    for (const n of ['«에테인»', '«프로페인»', '«뷰테인»']) expect(t).toContain(n);
    const ids = Array.from({ length: 28 }, (_, i) => `L${String(i + 1).padStart(2, '0')}`);
    for (const id of ids) {
      const raw = JSON.stringify(load(id)).replace(/«(에테인|프로페인|뷰테인)»/g, '');
      expect(raw, id).not.toMatch(/에테인|프로페인|뷰테인/);
    }
  });
});

// «왜?» 꼬리물기 글자 — 카드 하나의 질문·답 전체(깊이 무관)
const whyAll = (c: Card): string => {
  const walk = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(walk)];
  return (c.whys ?? []).flatMap(walk).join('\n');
};

describe('L03 «왜?» 꼬리물기 숫자', () => {
  it('에탄올 78.4 °C vs 다이메틸에터 −24.8 °C → 100 °C 넘게 차이', () => {
    expect(78.4 - -24.8).toBeGreaterThan(100);
    const t = whyAll(card(L, '이성질체'));
    expect(t).toContain('100 °C 넘게');
    expect(t).toContain('78.4 vs −24.8');
  });
});

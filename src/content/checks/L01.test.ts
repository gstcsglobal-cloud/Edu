import { describe, it, expect } from 'vitest';
import { AW, load, card, quiz, correct, text, shows } from './_lesson';
import { AIR_DRY } from '../../engine';
import type { Card, Why } from '../schema';

const L = load('L01');
const N2 = 2 * AW.N, O2 = 2 * AW.O, CO2 = AW.C + 2 * AW.O;

describe('L01 숫자', () => {
  it('건조 공기 평균 분자량 28.966 (엔진 AIR_DRY 조성과 같은 값)', () => {
    const terms = [AIR_DRY.n2 * N2, AIR_DRY.o2 * O2, AIR_DRY.ar * AW.Ar, AIR_DRY.co2 * CO2];
    const M = terms.reduce((a, b) => a + b, 0);
    const t = text(card(L, '평균 분자량'));
    for (const v of terms) expect(shows(t, v, 4), v.toFixed(4)).toBe(true);
    expect(shows(t, M, 3)).toBe(true); // 항별 4자리 반올림 합 28.9660 과 참값 28.96605 — 3자리로 대조
    expect(M).toBeCloseTo(28.966, 3);
    expect(Math.abs(M - 28.96546)).toBeLessThan(0.005); // CIPM-2007 정밀값과 대조
    expect(shows(t, 0.21 * 32 + 0.79 * 28, 2)).toBe(true); // 28.84
    const wO2 = (AIR_DRY.o2 * O2) / M;
    expect(t).toContain(`${(wO2 * 100).toFixed(1)} wt%`); // 23.1
    // 앱 표기 규약: 공기 몰질량 28.96 g/mol(표준대기 28.9644) · O2 질량분율 23.1 %(시험 관례 23.2 %는 «관례»로만)
    expect(Math.abs(M - 28.96)).toBeLessThan(0.01);
    expect(t).toContain('**28.96**');
    expect(t).toContain('약 28.96 (이 앱 표기');
    expect(quiz(L, 'L01-q6').options.map((o) => o.text)).toContain((wO2 * 100).toFixed(1));
  });

  it('q6 어림 평균 분자량 28.84', () => {
    expect(correct(quiz(L, 'L01-q6'))).toBe((0.21 * 32 + 0.79 * 28).toFixed(2));
  });

  it('얼음 위 포화 수증기 몫(Murphy & Koop 2005) — −20/−40/−70 °C', () => {
    const pIce = (T: number) => Math.exp(9.550426 - 5723.265 / T + 3.53068 * Math.log(T) - 0.00728332 * T);
    const ppm = (tc: number) => (pIce(tc + 273.15) / 101325) * 1e6;
    expect(Math.round(ppm(-20) / 100) * 100).toBe(1000);
    expect(Math.round(ppm(-40))).toBe(127);
    expect(ppm(-70).toFixed(1)).toBe('2.6');
    const t = card(L, '습공기와 이슬점').body;
    expect(t).toContain('약 1,000 ppm');
    expect(t).toContain('약 127 ppm');
    expect(t).toContain('약 2.6 ppm');
  });

  it('25 °C·RH 50% 습공기의 O2 ≈ 20.6 %', () => {
    const xw = (0.5 * 3.17) / 101.325;
    expect(xw.toFixed(3)).toBe('0.016');
    expect((20.95 * (1 - xw)).toFixed(1)).toBe('20.6');
  });

  it('산소 결핍 18 %까지 N2 치환 몫 ≈ 14 %', () => {
    const f = 1 - 18 / 20.95;
    expect(Math.round(f * 100)).toBe(14);
    expect(card(L, '산소 결핍').body).toContain('**14%**');
  });

  it('20.6 % 공기를 20.9 %로 교정 → 약 1.5 % 높게 읽음', () => {
    expect(((20.9 / 20.6 - 1) * 100).toFixed(1)).toBe('1.5');
  });

  it('21/79 모델과 정밀 O2 의 이론 공기량 차 ≈ 0.2 %', () => {
    expect(Math.round(((2 / 0.2095) / (2 / 0.21) - 1) * 1000) / 10).toBeCloseTo(0.2, 1);
  });
});

// «왜?» 꼬리물기 글자 — 카드 하나의 질문·답 전체(깊이 무관)
const whyAll = (c: Card): string => {
  const walk = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(walk)];
  return (c.whys ?? []).flatMap(walk).join('\n');
};

describe('L01 «왜?» 꼬리물기 숫자', () => {
  // 물 포화 증기압 — Antoine 식(1~100 °C, mmHg) 으로 다시 계산
  const pH2O = (tC: number) => 10 ** (8.07131 - 1730.63 / (233.426 + tC)) * 0.133322; // kPa
  it('30 °C 물 증기압 약 4.2 kPa ≈ 1기압의 약 4 %', () => {
    const p = pH2O(30);
    expect(p.toFixed(1)).toBe('4.2');
    expect(Math.round((p / 101.325) * 100)).toBe(4);
    const t = whyAll(card(L, '순물질과 혼합물'));
    expect(t).toContain('약 4.2 kPa');
    expect(t).toContain('약 4%');
  });
  it('10 °C 오를 때 증기압 «거의 두 배 가까이»(1.7~2.0배)', () => {
    for (const t0 of [10, 20, 30]) {
      const r = pH2O(t0 + 10) / pH2O(t0);
      expect(r).toBeGreaterThan(1.7);
      expect(r).toBeLessThan(2.0);
    }
  });
  it('1 ppm = 0.0001 % = 1,000 ppb', () => {
    expect(1 / 10000).toBe(0.0001);
    const t = whyAll(card(L, '%와 ppm'));
    expect(t).toContain('1 ppm = 0.0001%');
    expect(t).toContain('1 ppm = 1,000 ppb');
  });
  it('기체 분자 자체 부피 < 1 % (N2 반데르발스 b = 0.0387 L/mol, 분자 부피 = b/4)', () => {
    expect(0.0387 / 4 / 22.414).toBeLessThan(0.01);
    expect(whyAll(card(L, '%와 ppm'))).toContain('1%도 안 돼요');
  });
  it('물 H : O 질량비 1 : 7.94', () => {
    expect((AW.O / (2 * AW.H)).toFixed(2)).toBe('7.94');
    expect(whyAll(card(L, '혼합물 vs 화합물'))).toContain('1 : 7.94');
  });
  it('N2 질량분율 약 75.5 %', () => {
    const M = AIR_DRY.n2 * N2 + AIR_DRY.o2 * O2 + AIR_DRY.ar * AW.Ar + AIR_DRY.co2 * CO2;
    const w = (AIR_DRY.n2 * N2) / M;
    expect((w * 100).toFixed(1)).toBe('75.5');
    expect(whyAll(card(L, '부피분율 = 분자 수 분율'))).toContain('약 75.5%');
  });
});

describe('L01 «왜?» 검토 보강', () => {
  it('21/79 의 이론 공기량 0.2 % 차이는 O2 20.95 → 21 반올림 몫(아르곤 탓이 아님)', () => {
    expect(fmt1(((2 / 0.2095) / (2 / 0.21) - 1) * 100)).toBe('0.2');
    const t = whyAll(card(L, "계산할 땐 '산소 21"));
    expect(t).toContain('20.95%를 21%로 반올림');
    expect(t).not.toContain('그 몫이에요(전문 카드)');
  });
});
function fmt1(x: number) { return x.toFixed(1); }

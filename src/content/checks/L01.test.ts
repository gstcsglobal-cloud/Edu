import { describe, it, expect } from 'vitest';
import { AW, load, card, quiz, correct, text, shows } from './_lesson';
import { AIR_DRY } from '../../engine';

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

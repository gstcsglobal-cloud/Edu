// SE07 숫자 검산 — 직렬 처리 효율, 메탄 LPM → kW(chem L13 0.597), 하루 kWh, 오답 산수
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE07');
const series = (a: number, b: number) => 1 - (1 - a) * (1 - b);

describe('SE07 처리 방식 총론', () => {
  it('식 카드: 90 % + 90 % → 99 %', () => {
    expect(series(0.9, 0.9)).toBeCloseTo(0.99, 10);
    const c = card(L, '남는 몫이 곱해진다');
    expect(c.formula).toBe('η = 1 − (1 − η₁) × (1 − η₂)');
    expect(c.body).toContain('10 % × 10 % = **1 %**');
    expect(c.body).toContain('100 − 1 = **99 %**');
  });
  it('풀이 ①: 95 % · 90 % → 99.5 %, 2,000 ppm → 10 ppm', () => {
    const e = series(0.95, 0.9);
    expect((e * 100).toFixed(1)).toBe('99.5');
    expect(Math.round(2000 * (1 - e))).toBe(10);
    const t = text(card(L, '풀이 ①'));
    for (const s of ['0.05 × (1 − 0.90) = 0.05 × 0.10 = 0.005', '1 − 0.005 = 0.995 = 99.5 %', '2,000 × 0.005 = 10 ppm', '0.95 × 0.90 = 0.855 → 85.5 %'])
      expect(t).toContain(s);
    expect(correct(quiz(L, 'SE07-q4'))).toBe('99.5 %');
    expect((0.95 * 0.9 * 100).toFixed(1)).toBe('85.5');
    expect((((0.95 + 0.9) / 2) * 100).toFixed(1)).toBe('92.5');
  });
  it('풀이 ②: 메탄 30 LPM ≈ 17.9 kW ≈ 429.6 kWh/일, 히터 10 kW → 240 kWh', () => {
    const perLpm = 802.3 / 22.414 / 60;
    expect(perLpm.toFixed(3)).toBe('0.597');
    expect(JSON.stringify(load('L13'))).toContain('0.597');
    expect((30 * 0.597).toFixed(1)).toBe('17.9');
    expect(((0.03 * 35.8) / 60).toFixed(4)).toBe('0.0179');
    expect((17.9 * 24).toFixed(1)).toBe('429.6');
    expect(10 * 24).toBe(240);
    const t = text(card(L, '풀이 ②'));
    for (const s of ['30 × 0.597 ≈ 17.9 kW', '0.03 × 35.8 MJ/Nm³ ÷ 60 s = 0.0179 MJ/s = 17.9 kW', '17.9 kW × 24 h ≈ 429.6 kWh', '10 kW × 24 h = 240 kWh', '802.3 ÷ 22.414 ÷ 60 ≈ 0.597'])
      expect(JSON.stringify(card(L, '풀이 ②'))).toContain(s);
    expect(t).toContain('429.6');
    expect(correct(quiz(L, 'SE07-q5'))).toBe('약 17.9 kW');
    expect((0.03 * 35.8).toFixed(2)).toBe('1.07');
    expect(((0.03 * 39.7 * 1000) / 60).toFixed(2)).toBe('19.85'); // 보기 «약 19.9»
  });
  it('CF4 분해는 «정해진 온도»가 아니라 온도·체류 시간·H 공급 — chem L28 과 같은 글자', () => {
    const k = '끓는점처럼 정해진 값이 아니에요';
    expect(JSON.stringify(load('L28'))).toContain(k);
    expect(JSON.stringify(L)).toContain(k);
  });
  it('CF4 1 kg ≈ CO2 7.4 t (GWP 7,380 — chem L28)', () => {
    expect((7380 / 1000).toFixed(1)).toBe('7.4');
    expect(card(L, '쓰는 것과 남기는 것').whys![0].a).toContain('CO2 약 7.4 t');
    expect(JSON.stringify(load('L28'))).toContain('CO2 약 7.4톤');
  });
});

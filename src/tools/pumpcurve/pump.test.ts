// FL14·FL15·FL16·EL17 레슨의 숫자를 도구가 그대로 내는지.
import { describe, it, expect } from 'vitest';
import { affinity, compareAtFlow, fanEstimate, FL14, minSpeed, npsh, operatingPoint, psatKPa } from './pump';

describe('FL14 풀이 ① — 운전점과 축동력', () => {
  it('Q 20 m³/h · H 24 m · 수동력 1,308 W · 축동력 2.01 kW', () => {
    const p = operatingPoint(FL14, 1, 1);
    expect(p.Q).toBeCloseTo(20, 9);
    expect(p.H).toBeCloseTo(24, 9);
    expect(Math.round(p.Phyd)).toBe(1308);
    expect((p.Pshaft / 1000).toFixed(2)).toBe('2.01');
  });
  it('수동력 예: 200 L/min · 25 m → 817.5 W, 효율 55 % → 1,486 W', () => {
    const Q = 200 * 60 / 1000; // m³/h
    const P = 1000 * 9.81 * (Q / 3600) * 25;
    expect(P).toBeCloseTo(817.5, 1);
    expect(Math.round(P / 0.55)).toBe(1486);
  });
});

describe('FL15 풀이 ② — 15 m³/h, 밸브 vs 회전수', () => {
  const c = compareAtFlow(FL14, 15);
  it('밸브: H 27.5 m, 버리는 양정 8.75 m, 수동력 1,124 W', () => {
    expect(c.ok).toBe(true);
    expect(c.throttle.Hpump).toBeCloseTo(27.5, 9);
    expect(c.throttle.Hsys).toBeCloseTo(18.75, 9);
    expect(c.throttle.loss).toBeCloseTo(8.75, 9);
    expect(Math.round(c.throttle.Phyd)).toBe(1124);
  });
  it('회전수: r² 0.7266 · 85.2 % · 수동력 766 W · 약 32 % 절감', () => {
    expect((c.speed.r ** 2).toFixed(4)).toBe('0.7266');
    expect((c.speed.r * 100).toFixed(1)).toBe('85.2');
    expect(Math.round(c.speed.Phyd)).toBe(766);
    expect(Math.round(c.throttle.Phyd - c.speed.Phyd)).toBe(358);
    expect(Math.round(c.savingPct)).toBe(32);
  });
  it('전문 카드: 유량 비³ 단순 추정 552 W — 절감을 약 40 % 부풀림', () => {
    expect(Math.round(c.naive.Phyd)).toBe(552);
    expect(Math.round(c.full.Phyd - c.naive.Phyd)).toBe(756);
    expect(Math.round(c.full.Phyd - c.speed.Phyd)).toBe(542);
    expect(Math.round(c.naive.overPct)).toBe(40);
  });
  it('체절 속도 약 61 %', () => {
    expect(Math.round(minSpeed(FL14) * 100)).toBe(61);
    expect(operatingPoint(FL14, 0.6, 1).shutoff).toBe(true);
    expect(operatingPoint(FL14, 0.62, 1).shutoff).toBe(false);
  });
  it('밸브를 잠그면 운전점이 왼쪽 위로(유량 ↓ 양정 ↑), 감속하면 왼쪽 아래로', () => {
    const a = operatingPoint(FL14, 1, 1), v = operatingPoint(FL14, 1, 0.6), s = operatingPoint(FL14, 0.9, 1);
    expect(v.Q).toBeLessThan(a.Q); expect(v.H).toBeGreaterThan(a.H);
    expect(s.Q).toBeLessThan(a.Q); expect(s.H).toBeLessThan(a.H);
  });
  it('밸브 교축으로 15 m³/h 를 맞춘 등가 열림으로 돌리면 같은 운전점', () => {
    const p = operatingPoint(FL14, 1, c.throttle.xEq);
    expect(p.Q).toBeCloseTo(15, 9);
    expect(p.H).toBeCloseTo(27.5, 9);
    expect(p.valveLoss).toBeCloseTo(8.75, 9);
  });
  it('전속 유량보다 많이는 불가', () => {
    expect(compareAtFlow(FL14, 21).ok).toBe(false);
    expect(compareAtFlow(FL14, 0).ok).toBe(false);
  });
});

describe('상사 법칙 (FL15 · EL17)', () => {
  it('80 % → 80 · 64 · 51.2 %, 90 % → 동력 72.9 %, 절반 → 1/8', () => {
    const a = affinity(0.8);
    expect([a.Q, a.H, a.P].map((v) => +(v * 100).toFixed(1))).toEqual([80, 64, 51.2]);
    expect(+(affinity(0.9).P * 100).toFixed(1)).toBe(72.9);
    expect(affinity(0.5).P).toBe(1 / 8);
  });
  it('FL15 풀이 ①: 1,800 → 1,500 rpm: 25.0 m³/h · 13.89 m · 1.447 kW', () => {
    const a = affinity(1500 / 1800);
    expect(30 * a.Q).toBeCloseTo(25, 9);
    expect((20 * a.H).toFixed(2)).toBe('13.89');
    expect((2.5 * a.P).toFixed(3)).toBe('1.447');
  });
  it('블로워 15 kW 80 % → 7.68 kW, 연 8,000 h 약 58,600 kWh', () => {
    const e = fanEstimate(15, 0.8, 8000);
    expect(e.P2).toBeCloseTo(7.68, 9);
    expect(e.save).toBeCloseTo(7.32, 9);
    expect(Math.round(e.kWh / 100) * 100).toBe(58600);
  });
  it('EL17: 15 kW × 0.75³ ≈ 6.33 kW, 약 69,400 kWh', () => {
    const e = fanEstimate(15, 0.75, 8000);
    expect(e.P2.toFixed(2)).toBe('6.33');
    expect(Math.round(e.kWh / 100) * 100).toBe(69400);
  });
});

describe('NPSH (FL16)', () => {
  it('증기압(IF97) = 레슨 표 값', () => {
    expect(psatKPa(20).toFixed(3)).toBe('2.339');
    expect(psatKPa(30).toFixed(3)).toBe('4.247');
    expect(psatKPa(40).toFixed(3)).toBe('7.384');
    expect(psatKPa(60).toFixed(2)).toBe('19.95');
    expect(psatKPa(80).toFixed(2)).toBe('47.41');
    expect(psatKPa(67).toFixed(2)).toBe('27.37');
    expect(psatKPa(68).toFixed(2)).toBe('28.60');
  });
  it('풀이 ①: 4 m 빨아올림·손실 1.5 m·NPSHr 3.5 → 20 °C 4.59 m(가능) · 60 °C 2.80 m(0.70 m 부족)', () => {
    const a = npsh({ Ps: 101.325, T: 20, zs: -4, hf: 1.5, npshr: 3.5 });
    expect(a.npsha.toFixed(2)).toBe('4.59');
    expect(a.margin.toFixed(2)).toBe('1.09');
    expect(a.verdict).toBe('ok');
    const b = npsh({ Ps: 101.325, T: 60, zs: -4, hf: 1.5, npshr: 3.5 });
    expect(b.npsha.toFixed(2)).toBe('2.80');
    expect(b.margin.toFixed(2)).toBe('-0.70');
    expect(b.verdict).toBe('short');
  });
  it('현장 카드: 평소 10.70 m · 이상 시 6.60 m', () => {
    expect(npsh({ Ps: 101.325, T: 30, zs: 1.2, hf: 0.4, npshr: 3 }).npsha.toFixed(2)).toBe('10.70');
    expect(npsh({ Ps: 101.325, T: 60, zs: 0.3, hf: 2.0, npshr: 3 }).npsha.toFixed(2)).toBe('6.60');
  });
  it('대기압 수두 10.33 m', () => {
    expect((101.325 * 1000 / (1000 * 9.81)).toFixed(2)).toBe('10.33');
  });
  it('잘못된 입력', () => {
    expect(npsh({ Ps: 101.325, T: 120, zs: 0, hf: 0, npshr: 1 }).ok).toBe(false);
    expect(npsh({ Ps: NaN, T: 20, zs: 0, hf: 0, npshr: 1 }).ok).toBe(false);
  });
});

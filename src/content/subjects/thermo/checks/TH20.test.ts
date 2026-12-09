// TH20 연소 열수지 — 입열(메탄 LPM·Nm³/h)·보일러 효율(LHV/HHV)·PCW 장부·배기량·배기 손실·CO 손실·손실법·연소×전열·N2 가열·기준 상태 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH20');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const LHV = 35.8, HHV = 39.7; // MJ/Nm³ — chem L19 와 같은 글자
const gas = (lam: number) => { const N2 = (0.79 / 0.21) * 2 * lam, O2 = 2 * (lam - 1); return { N2, O2, wet: 1 + 2 + N2 + O2 }; };

describe('TH20 숫자 검산', () => {
  it('메탄 1 LPM 0.597 kW · 10 Nm³/h 99.4 kW · 물 1.5 m³/h·50 K 87.1 kW · 87.6 % · HHV 79.0 % · 0.902배', () => {
    expect((0.001 * LHV * 1000 / 60).toFixed(3)).toBe('0.597');
    expect(10 * LHV).toBe(358);
    expect((358000 / 3600).toFixed(1)).toBe('99.4');
    const use = (1500 / 3600) * 4.18 * 50;
    expect(use.toFixed(1)).toBe('87.1');
    expect(((use / (358000 / 3600)) * 100).toFixed(1)).toBe('87.6');
    expect((87.6 * LHV / HHV).toFixed(1)).toBe('79.0');
    expect((LHV / HHV).toFixed(3)).toBe('0.902');
    const t = text(card(L, '입열 = 연료 유량 × 발열량'));
    for (const s of ['358,000 ÷ 3,600 ≈ **99.4 kW**', '1,500 ÷ 3,600 × 4.18 × 50 ≈ **87.1 kW**', '87.1 ÷ 99.4 ≈ **87.6 %**', '87.6 × 35.8 ÷ 39.7 ≈ **79.0 %**']) expect(t).toContain(s);
  });

  it('장부: 메탄 20 SLM 11.9 kW · PCW 6.27 kW(53 %) · 나머지 5.6 kW', () => {
    const fuel = 0.020 * LHV * 1000 / 60;
    expect(fuel.toFixed(1)).toBe('11.9');
    const pcw = (30 / 60) * 4.18 * 3;
    expect(pcw.toFixed(2)).toBe('6.27');
    expect(Math.round((pcw / fuel) * 100)).toBe(53);
    expect((11.9 - 6.27).toFixed(1)).toBe('5.6');
    const t = text(card(L, '한 장부에'));
    expect(t).toContain('0.020 × 35.8 ÷ 60 ≈ **11.9 kW**');
    expect(t).toContain('30 ÷ 60 × 4.18 × 3 = **6.27 kW**(약 53 %)');
    expect(t).toContain('11.9 − 6.27 ≈ **5.6 kW**');
  });

  it('배기량: λ 1.2 → N2 9.03 · O2 0.4 · 습 12.43 · 건 10.43 / λ 1.5 → N2 11.29 · 습 15.29', () => {
    const a = gas(1.2), b = gas(1.5);
    expect(a.N2.toFixed(2)).toBe('9.03');
    expect(a.O2.toFixed(1)).toBe('0.4');
    expect(a.wet.toFixed(2)).toBe('12.43');
    expect((a.wet - 2).toFixed(2)).toBe('10.43');
    expect(b.N2.toFixed(2)).toBe('11.29');
    expect(b.O2.toFixed(1)).toBe('1.0');
    expect(b.wet.toFixed(2)).toBe('15.29');
    expect((0.79 / 0.21).toFixed(2)).toBe('3.76');
    const t = text(card(L, '배기량 세기'));
    expect(t).toContain('N2 = 0.79 ÷ 0.21 × 2 × 1.2 ≈ 9.03, O2 = 0.4');
    expect(t).toContain('습 배기량 = 1 + 2 + 9.03 + 0.4 ≈ **12.43 Nm³**, 건 배기량(물 빼고) ≈ **10.43 Nm³**');
    expect(t).toContain('λ = 1.5면 N2 ≈ 11.29, O2 = 1.0 → 습 배기량 ≈ **15.29 Nm³**');
  });

  it('풀이 ①: 배기 손실 3,002 kJ · 8.38 % · λ 1.5 3.69 MJ 10.31 % · 300 °C 4,717 kJ 13.18 %', () => {
    const l1 = gas(1.2).wet * 1.38 * 175;
    expect(Math.round(12.43 * 1.38 * 175)).toBe(3002);
    expect((l1 / 1000).toFixed(2)).toBe('3.00');
    expect(((l1 / 1000 / LHV) * 100).toFixed(2)).toBe('8.38');
    const l2 = gas(1.5).wet * 1.38 * 175;
    expect((l2 / 1000).toFixed(2)).toBe('3.69');
    expect(((l2 / 1000 / LHV) * 100).toFixed(2)).toBe('10.31');
    const l3 = gas(1.2).wet * 1.38 * 275;
    expect((l3 / 1000).toFixed(2)).toBe('4.72');
    // 본문은 화면에 보인 12.43 → 4,717 kJ ≈ 4.72 MJ 로 잇는다: 4.72 ÷ 35.8 = 13.18 %
    // (반올림 전 배기량 12.4286 으로는 13.1750 — 경계라 화면 글자는 보인 값의 계산을 따른다)
    expect(Math.round(12.43 * 1.38 * 275)).toBe(4717);
    expect(((4.72 / LHV) * 100).toFixed(2)).toBe('13.18');
    expect(((12.43 * 1.38 * 275 / 1000 / LHV) * 100).toFixed(2)).toBe('13.18');
    expect((275 / 175).toFixed(2)).toBe('1.57');
    expect((gas(1.5).wet / gas(1.2).wet).toFixed(2)).toBe('1.23');
    const t = text(card(L, '풀이 ① — 배기 손실'));
    for (const s of ['12.43 × 1.38 × (200 − 25) ≈ 3,002 kJ ≈ 3.00 MJ', '3.00 ÷ 35.8 ≈ 8.38 %', '15.29 × 1.38 × 175 ≈ 3.69 MJ → 3.69 ÷ 35.8 ≈ 10.31 %',
      '12.43 × 1.38 × 275 ≈ 4,717 kJ ≈ 4.72 MJ → 4.72 ÷ 35.8 ≈ 13.18 %']) expect(t).toContain(s);
    expect(all).not.toContain('13.17');
    expect(all).toContain('175 → 275 K(1.57배)');
    expect(all).toContain('배기량이 1.23배');
  });

  it('풀이 ②: CO 12.63 MJ/Nm³ · 0.005215 Nm³ · 0.0659 MJ · 0.18 % · 손실 11.56 % · 효율 88.4 %', () => {
    expect((283.0 / 22.414).toFixed(2)).toBe('12.63');
    expect((10.43 * 500e-6).toFixed(6)).toBe('0.005215');
    expect((0.005215 * 12.63).toFixed(4)).toBe('0.0659');
    expect(((0.0659 / LHV) * 100).toFixed(2)).toBe('0.18');
    expect((8.38 + 0.18 + 3).toFixed(2)).toBe('11.56');
    expect((100 - 11.56).toFixed(1)).toBe('88.4');
    expect(500 / 30).toBeGreaterThan(10); // TWA 30 ppm 의 «열 배가 넘어요»
    const t = text(card(L, '풀이 ② — 손실을 빼서'));
    for (const s of ['10.43 × 500×10⁻⁶ ≈ 0.005215 Nm³', '0.005215 × 12.63 ≈ 0.0659 MJ → 0.0659 ÷ 35.8 ≈ 0.18 %', '배기 8.38 + 불완전 0.18 + 방열 3 = 11.56 %', '100 − 11.56 ≈ 88.4 %']) expect(t).toContain(s);
  });

  it('연소 × 전열: 0.98 × 0.85 = 83.3 %', () => {
    expect((0.98 * 0.85 * 100).toFixed(1)).toBe('83.3');
    expect(text(card(L, '연소 효율 × 전열 효율'))).toContain('0.98 × 0.85 = **83.3 %**');
  });

  it('스크러버 유효열: N2 200 LPM → 0.00417 kg/s · 1.119 · 975 K → 약 4.5 kW · 11.9 kW의 약 38 %', () => {
    const m = (0.2 / 22.414) * 28.014 / 60;
    expect(m.toFixed(5)).toBe('0.00417');
    const q = m * 1.119 * 975;
    expect(q.toFixed(1)).toBe('4.5');
    expect(Math.round((q / (0.020 * LHV * 1000 / 60)) * 100)).toBe(38);
    expect(text(card(L, '스크러버의 목표는 효율이 아니다'))).toContain('0.200 ÷ 22.414 × 28.014 ÷ 60 ≈ 0.00417 kg/s');
    expect(text(card(L, '스크러버의 목표는 효율이 아니다'))).toContain('0.00417 × 1.119 × 975 ≈ **4.5 kW**');
  });

  it('기준 상태 6.8 % · 11.9 → 11.1 kW · LNG 39.5 약 10 % · 남은 몫 5.6 → 4.8 kW(약 14 %)', () => {
    expect(((1 - 22.414 / 24.055) * 100).toFixed(1)).toBe('6.8');
    expect((11.933 * 22.414 / 24.055).toFixed(1)).toBe('11.1');
    expect(Math.round((39.5 / LHV - 1) * 100)).toBe(10);
    const d = 11.9 * 0.068;
    expect(d.toFixed(1)).toBe('0.8');
    expect((5.63 - d).toFixed(1)).toBe('4.8');
    expect(Math.round((d / 5.63) * 100)).toBe(14);
    expect(text(card(L, '장부가 안 맞을 때'))).toContain('입열이 11.9 → 약 11.1 kW');
  });

  it('퀴즈 계산(정답·오답 보기)', () => {
    expect(correct(quiz(L, 'TH20-q2'))).toBe('약 5.97 kW');
    expect((0.010 * 35800 / 60).toFixed(2)).toBe('5.97');
    expect((0.010 * 39700 / 60).toFixed(2)).toBe('6.62');
    expect(Math.round(10 * 35800 / 60)).toBe(5967);
    expect(correct(quiz(L, 'TH20-q3'))).toBe('85 %');
    expect(((100 / 85) * 100).toFixed(1)).toBe('117.6');
    expect(correct(quiz(L, 'TH20-q4'))).toBe('약 10.31 %');
    expect(((15.29 * 1.38 * 200) / 35800 * 100).toFixed(2)).toBe('11.79');
    expect(((13.29 * 1.38 * 175) / 35800 * 100).toFixed(2)).toBe('8.97');
    expect(quiz(L, 'TH20-q4').options.map((o) => o.text)).toEqual(['약 10.31 %', '약 11.79 %', '약 8.97 %']);
    expect(correct(quiz(L, 'TH20-q5'))).toBe('약 83.3 %');
    expect(((0.98 + 0.85) / 2 * 100).toFixed(1)).toBe('91.5');
    expect((0.85 / 0.98 * 100).toFixed(1)).toBe('86.7');
    expect(correct(quiz(L, 'TH20-q6'))).toBe('약 81.2 %');
    expect((90 * 35.8 / 39.7).toFixed(1)).toBe('81.2');
    expect((90 * 39.7 / 35.8).toFixed(1)).toBe('99.8');
    expect(correct(quiz(L, 'TH20-q7'))).toBe('85.5 %');
    expect((100 - (10 + 0.5 + 4)).toFixed(1)).toBe('85.5');
    expect((0.9 * 0.995 * 0.96 * 100).toFixed(1)).toBe('86.0');
    expect(why('TH20-q4', 0)).toContain('15.29 × 1.38 × 175 ≈ 3.69 MJ, 3.69 ÷ 35.8 ≈ 10.31 %');
  });
});

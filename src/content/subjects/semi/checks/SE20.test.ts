// SE20 숫자 검산 — 남은 날(여유 ÷ 기울기) · 압력 지도 구간 차압 · 부하로 나눈 기울기 · SiH4 → SiO2 질량
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE20');
const Si = 28.085, H = 1.008, O = 15.999; // IUPAC 2021
const SiH4 = Si + 4 * H, SiO2 = Si + 2 * O;
const days = (alarm: number, now: number, slope: number) => (alarm - now) / slope;
const segs = (p: number[]) => [p[0] - p[1], p[1] - p[2], p[2] - p[3]];

describe('SE20 종합 사례', () => {
  it('숫자 카드: 변경 전 34일 · 변경 후 20 Pa/일 · 경보 13.5일 · 인터록 17.5일', () => {
    expect(days(-80, -350, 8).toFixed(2)).toBe('33.75'); // ≈ 34
    expect(Math.round(days(-80, -350, 8))).toBe(34);
    const slope = (-110 - -350) / 12;
    expect(slope).toBe(20);
    expect(days(-80, -350, slope)).toBe(13.5);
    expect(days(0, -350, slope)).toBe(17.5);
    const t = card(L, '숫자 두 개').body;
    for (const s of ['270 ÷ 8 ≈ **34일**', '240 ÷ 12 = **20 Pa/일**', '270 ÷ 20 = **13.5일**', '350 ÷ 20 = **17.5일**'])
      expect(t).toContain(s);
  });

  it('풀이 ①: 구간 차압 150/300/200 → 450/270/180, P₁→P₂ 3배', () => {
    expect(segs([-350, -500, -800, -1000])).toEqual([150, 300, 200]);
    expect(segs([-110, -560, -830, -1010])).toEqual([450, 270, 180]);
    expect(450 / 150).toBe(3);
    const t = text(card(L, '풀이 ①'));
    for (const s of ['P₁→P₂ = 150, P₂→P₃ = 300, P₃→P₄ = 200 Pa', 'P₁→P₂ = −110 − (−560) = 450', 'P₂→P₃ = −560 − (−830) = 270', 'P₃→P₄ = −830 − (−1,010) = 180 Pa', '150 → 450 Pa (3배)'])
      expect(t).toContain(s);
  });

  it('풀이 ②: 0.080 · 0.133 · 1.67배 · 기대 12 · 남는 8 (40 %)', () => {
    expect((8 / 100).toFixed(3)).toBe('0.080');
    expect((20 / 150).toFixed(3)).toBe('0.133');
    expect((20 / 150 / (8 / 100)).toFixed(2)).toBe('1.67');
    expect(8 * 1.5).toBe(12);
    expect(20 - 12).toBe(8);
    expect((8 / 20) * 100).toBe(40);
    const t = text(card(L, '풀이 ②'));
    for (const s of ['8 ÷ 100 = 0.080', '20 ÷ 150 ≈ 0.133', '0.133 ÷ 0.080 ≈ 1.67배', '8 × 1.5 = 12 Pa/일', '20 − 12 = 8 Pa/일(전체의 40 %)'])
      expect(t).toContain(s);
  });

  it('SiH4 → SiO2: 32.117 · 60.083 · 하루 2.0/3.0 kg → 3.74/5.61 kg', () => {
    expect(SiH4.toFixed(3)).toBe('32.117');
    expect(SiO2.toFixed(3)).toBe('60.083');
    expect((2.0 * SiO2 / SiH4).toFixed(2)).toBe('3.74');
    expect((3.0 * SiO2 / SiH4).toFixed(2)).toBe('5.61');
    const w = JSON.stringify(card(L, '풀이 ②').whys);
    for (const s of ['SiH4 32.117 g 이 SiO2 60.083 g', '약 3.74 → 5.61 kg/일']) expect(w).toContain(s);
  });

  it('전문: 대책 뒤 12 Pa/일 → 22.5일 → 20일 주기(여유 2.5일)', () => {
    expect(days(-80, -350, 12)).toBe(22.5);
    expect(22.5 - 20).toBe(2.5);
    expect(-350 + 12 * 20).toBe(-110); // 20일 PM 직전 인렛 값
    const b = card(L, '근본 원인과 재발 방지').body;
    expect(b).toContain('270 ÷ 12 = 22.5일 → **20일 주기**(여유 2.5일)');
    // 왜? 카드: 부하 비율만 줄인 20일 주기로는 13.5일에 경보 — 또 섰다
    expect(days(-80, -350, 20)).toBeLessThan(20);
  });

  it('퀴즈 q2·q4·q5 정답과 오답 함정', () => {
    expect(days(-80, -170, 15)).toBe(6);
    expect(correct(quiz(L, 'SE20-q2'))).toBe('6일');
    expect((170 / 15).toFixed(1)).toBe('11.3');
    expect((80 / 15).toFixed(1)).toBe('5.3');
    expect((250 / 15).toFixed(1)).toBe('16.7');
    const before = segs([-300, -450, -750, -950]), now = segs([-270, -410, -990, -1130]);
    expect(before).toEqual([150, 300, 200]);
    expect(now).toEqual([140, 580, 140]);
    expect(now.indexOf(Math.max(...now))).toBe(1);
    expect(correct(quiz(L, 'SE20-q4'))).toContain('P₂→P₃');
    expect(quiz(L, 'SE20-q4').options[2].why).toContain('300 → 580 Pa');
    expect(6 * 1.25).toBe(7.5);
    expect(15 - 6 * 1.25).toBe(7.5);
    expect((6 / 1.25).toFixed(1)).toBe('4.8');
    expect((15 - 6 / 1.25).toFixed(1)).toBe('10.2');
    expect(correct(quiz(L, 'SE20-q5'))).toBe('7.5 Pa/일, 남는 몫 7.5 Pa/일');
    // 오답: 부하 비율을 제곱(압력 손실 ∝ 유량²과 혼동) → 6 × 1.25² = 9.375 ≈ 9.4, 15 − 9.375 ≈ 5.6
    expect((6 * 1.25 ** 2).toFixed(1)).toBe('9.4');
    expect((15 - 6 * 1.25 ** 2).toFixed(1)).toBe('5.6');
    expect(quiz(L, 'SE20-q5').options[3].text).toBe('9.4 Pa/일, 남는 몫 5.6 Pa/일');
    expect(quiz(L, 'SE20-q5').options[3].why).toContain('6 × 1.25² ≈ 9.4');
  });
});

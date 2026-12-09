import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA16');
const { log: ln } = Math;
const trap = (y: number[], dt: number) => y.slice(1).reduce((a, v, i) => a + ((y[i] + v) / 2) * dt, 0);

describe('MA16 적분 직관 — 숫자 검산', () => {
  it('20 × 5 = 100 L · 60 × 2 = 120 km · 오답 4 · 25', () => {
    expect(20 * 5).toBe(100); expect(60 * 2).toBe(120); expect(20 / 5).toBe(4); expect(20 + 5).toBe(25);
    has('20 × 5 = **100 L**'); has('60 km/h × 2 h = **120 km**');
    ans('MA16-q1', '100 L'); opt('MA16-q1', '4 L'); opt('MA16-q1', '25 L');
    ans('MA16-q3', '전체 양');
  });
  it('히터 5 kW × 8 h = 40 kWh · 1 kWh = 3.6 MJ · 144 MJ · 오답 0.625 · 13 · 144,000', () => {
    expect(5 * 8).toBe(40); expect(1000 * 3600).toBe(3_600_000); expect(fx(40 * 3.6, 0)).toBe('144');
    expect(5 / 8).toBe(0.625); expect(5 * 8 * 3600).toBe(144000);
    has('5 × 8 = **40 kWh**'); has('1,000 J/s × 3,600 s = **3,600,000 J = 3.6 MJ**'); has('40 × 3.6 = **144 MJ**');
    ans('MA16-q2', '40 kWh'); opt('MA16-q2', '0.625 kWh'); opt('MA16-q2', '13 kWh'); opt('MA16-q2', '144,000 kWh');
  });
  it('하루 LNG: 14,400 + 36,000 + 7,200 = 57,600 L · ÷ 1,440 = 40 · 단순 평균 36.7 · 2,062 MJ · 573 kWh', () => {
    expect(30 * 480).toBe(14400); expect(50 * 720).toBe(36000); expect(30 * 240).toBe(7200); expect(14400 + 36000 + 7200).toBe(57600);
    expect(24 * 60).toBe(1440); expect(57600 / 1440).toBe(40); expect(fx((30 + 50 + 30) / 3, 1)).toBe('36.7');
    expect(fx(57.6 * 35.8, 0)).toBe('2062'); expect(fx((57.6 * 35.8) / 3.6, 0)).toBe('573');
    has('30 × 480 min = **14,400 L**'); has('50 × 720 min = **36,000 L**'); has('30 × 240 min = **7,200 L**'); has('합 = **57,600 L = 57.6 m³**');
    has('57,600 ÷ 1,440 min = **40 L/min**'); has('(30 + 50 + 30) ÷ 3 = 36.7'); inWhy('24 h × 60 min/h = 1,440 min');
    inWhy('57.6 × 35.8 = **2,062 MJ**'); inWhy('2,062 ÷ 3.6 = **573 kWh**');
  });
  it('시간 가중 평균: 30 × 18 h + 50 × 6 h → 35 · 단순 40 · 거꾸로 45 · 80', () => {
    expect((30 * 18 + 50 * 6) / 24).toBe(35); expect((30 * 1080 + 50 * 360) / 1440).toBe(35); expect(30 * 1080 + 50 * 360).toBe(50400);
    expect((30 * 6 + 50 * 18) / 24).toBe(45); expect((30 + 50) / 2).toBe(40);
    inWhy('(30 + 50) ÷ 2 = 40이라고 하면 실제 평균(35)보다 커요');
    ans('MA16-q4', '35 L/min'); opt('MA16-q4', '40 L/min'); opt('MA16-q4', '45 L/min'); opt('MA16-q4', '80 L/min');
  });
  it('사다리꼴: x² 0~2 참값 8/3 = 2.667, 간격 1 → 3.0 · 풀이 ① 430 + 490 + 480 = 1,400, 평균 46.7, 왼쪽 1,380', () => {
    expect(fx(8 / 3, 3)).toBe('2.667'); expect(trap([0, 1, 4], 1)).toBe(3);
    has('참값 8/3 = **2.667**'); has('(0 + 1) ÷ 2 + (1 + 4) ÷ 2 = 0.5 + 2.5 = **3.0**'); inWhy('2³ ÷ 3 − 0 = 8 ÷ 3 = 2.667');
    expect(trap([40, 46], 10)).toBe(430); expect(trap([46, 52], 10)).toBe(490); expect(trap([52, 44], 10)).toBe(480); expect(trap([40, 46, 52, 44], 10)).toBe(1400);
    expect(fx(1400 / 30, 1)).toBe('46.7'); expect((40 + 46 + 52) * 10).toBe(1380);
    has('0–10분: (40 + 46) ÷ 2 × 10 = 430 L'); has('10–20분: (46 + 52) ÷ 2 × 10 = 490 L'); has('20–30분: (52 + 44) ÷ 2 × 10 = 480 L');
    has('합 = 430 + 490 + 480 = 1,400 L'); has('평균 = 1,400 ÷ 30 = 46.7 L/min'); has('(40 + 46 + 52) × 10 = 1,380 L — 20 L 차이');
  });
  it('q5: 30·50·40 → 400 + 450 = 850 · 오답 800 · 900 · 1,200', () => {
    expect(trap([30, 50, 40], 10)).toBe(850); expect((30 + 50) * 10).toBe(800); expect((50 + 40) * 10).toBe(900); expect((30 + 50 + 40) * 10).toBe(1200);
    ans('MA16-q5', '850 L'); opt('MA16-q5', '800 L'); opt('MA16-q5', '900 L'); opt('MA16-q5', '1,200 L');
  });
  it('bh³/12: b·(h³/24 + h³/24)', () => {
    const b = 3, h = 2, N = 200000; let s = 0; for (let i = 0; i < N; i++) { const y = -h / 2 + (i + 0.5) * (h / N); s += b * y * y * (h / N); }
    expect(s).toBeCloseTo(b * h ** 3 / 12, 6); expect(h ** 3 / 24 + h ** 3 / 24).toBeCloseTo(h ** 3 / 12, 12);
    inWhy('b × (h³/24 + h³/24) = **bh³/12**');
  });
  it('풀이 ②: 등온 30 kJ × ln(1/3) = −33.0 kJ · 300 kPa · 직선 40 kJ · q6: 40 × ln 2 = 27.7 · 오답 20 · 40 · 30', () => {
    expect(fx(100 * 0.3, 0)).toBe('30'); expect(fx(ln(0.1 / 0.3), 4)).toBe('-1.0986'); expect(fx(30 * ln(0.1 / 0.3), 1)).toBe('-33.0');
    expect(fx(30 / 0.1, 0)).toBe('300'); expect(fx(((100 + 300) / 2) * 0.2, 0)).toBe('40');
    has('W = P₁V₁ × ln(V₂ ÷ V₁) = 30 × ln(0.1 ÷ 0.3) = 30 × (−1.0986) = −33.0 kJ'); has('끝 압력 = 30 ÷ 0.1 = 300 kPa');
    has('(100 + 300) ÷ 2 × 0.2 = 40 kJ');
    expect(fx(200 * 0.2 * ln(2), 1)).toBe('27.7'); expect(fx(ln(2), 3)).toBe('0.693'); expect(fx(200 * 0.1, 0)).toBe('20'); expect(fx(((200 + 400) / 2) * 0.1, 0)).toBe('30');
    ans('MA16-q6', '27.7 kJ'); opt('MA16-q6', '20 kJ'); opt('MA16-q6', '40 kJ'); opt('MA16-q6', '30 kJ');
  });
  it('TWA: 50 + 50 + 20 = 120 ppm·h → 15 ppm · 단순 26.3 · 오답 120 · 50', () => {
    const area = 25 * 2 + 50 * 1 + 4 * 5;
    expect(area).toBe(120); expect(area / 8).toBe(15); expect(fx((25 + 50 + 4) / 3, 1)).toBe('26.3'); expect(2 + 1 + 5).toBe(8);
    has('25 × 2 + 50 × 1 + 4 × 5 = 50 + 50 + 20 = **120 ppm·h**'); has('TWA = 120 ÷ 8 = **15 ppm**'); has('(25 + 50 + 4) ÷ 3 = 26.3 ppm');
    ans('MA16-q7', '15 ppm'); opt('MA16-q7', '26.3 ppm'); opt('MA16-q7', '120 ppm'); opt('MA16-q7', '50 ppm');
  });
  it('오프셋 0.2 × 1,440 = 288 L · 수지 (20 − 18) × 30 = +60 L', () => {
    expect(fx(0.2 * 1440, 0)).toBe('288'); expect((20 - 18) * 30).toBe(60);
    has('0.2 × 1,440 = **288 L**'); has('(20 − 18) × 30 = **+60 L**');
    ans('MA16-q8', '영점 오프셋도'); opt('MA16-q8', '저절로 지워진다');
  });
});

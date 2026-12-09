// TH16 대류 — 뉴턴 냉각·필요 넓이·방열판 팬 정지·Nu→h·디투스–뵐터(물/공기)·h ∝ v^0.8·Zuber 임계 열유속 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH16');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const db = (Re: number, Pr: number, n: number) => 0.023 * Re ** 0.8 * Pr ** n;

describe('TH16 숫자 검산', () => {
  it('뉴턴 냉각: 10 × 0.5 × 40 = 200 W · 공기 쪽 저항 1 ÷ (10 × 1) = 0.1', () => {
    expect(10 * 0.5 * 40).toBe(200);
    expect(1 / (10 * 1)).toBe(0.1);
    const f = text(card(L, '뉴턴 냉각 법칙 q'));
    expect(f).toContain('q = 10 × 0.5 × 40 = **200 W**');
    expect(f).toContain('1 ÷ (10 × 1)');
  });

  it('h 범위 표(Incropera 표 1.1)와 필요 넓이 0.5 m² · 0.001 m²', () => {
    const t = text(card(L, 'h는 얼마쯤'));
    for (const s of ['기체 **2~25**, 액체 50~1,000', '기체 **25~250**, 액체 **100~20,000**', '**2,500~100,000**']) expect(t).toContain(s);
    expect(100 / (10 * 20)).toBe(0.5);
    expect(100 / (5000 * 20)).toBe(0.001);
    expect(0.001 * 1e4).toBe(10);
    expect(t).toContain('100 ÷ (10 × 20) = **0.5 m²**');
    expect(t).toContain('100 ÷ (5,000 × 20) = **0.001 m²**(10 cm²)');
  });

  it('방열판: h 50 → 100 K(125 °C) · h 10 → 500 K', () => {
    expect(100 / (50 * 0.02)).toBeCloseTo(100, 9);
    expect(100 / (10 * 0.02)).toBeCloseTo(500, 9);
    expect(25 + 100).toBe(125);
    const t = text(card(L, '방열판의 냉각 팬'));
    expect(t).toContain('ΔT = 100 ÷ (50 × 0.02) = **100 K** → 방열판 약 125 °C');
    expect(t).toContain('ΔT = 100 ÷ (10 × 0.02) = **500 K**');
  });

  it('풀이 ①: 물 Nu 267.4 → h 6,557 · 공기 Nu 57.2 → h 15.0 · 약 437배', () => {
    expect((50000 ** 0.8).toFixed(1)).toBe('5743.5');
    expect((5.83 ** 0.4).toFixed(4)).toBe('2.0243');
    expect(Math.round(20000 ** 0.8)).toBe(2759);
    expect((0.707 ** 0.3).toFixed(3)).toBe('0.901');
    const nuW = db(50000, 5.83, 0.4), nuA = db(20000, 0.707, 0.3);
    expect(nuW.toFixed(1)).toBe('267.4');
    expect(nuA.toFixed(1)).toBe('57.2');
    expect((0.023 * 5743.5 * 2.0243).toFixed(1)).toBe('267.4');
    expect((0.023 * 2759 * 0.901).toFixed(1)).toBe('57.2');
    const hW = 267.4 * 0.613 / 0.025, hA = 57.2 * 0.0263 / 0.1;
    expect(Math.round(hW)).toBe(6557);
    expect(hA.toFixed(1)).toBe('15.0');
    expect(Math.round(6557 / 15.0)).toBe(437);
    // 물 6,557 은 액체 강제 대류 범위(100~20,000) 안, 공기 15.0 은 기체 범위 하한 25 아래 — 본문이 그렇게 밝혀야 한다
    expect(hW).toBeGreaterThan(100); expect(hW).toBeLessThan(20000);
    expect(hA).toBeLessThan(25);
    const ex = text(card(L, '풀이 ① — 디투스–뵐터'));
    for (const s of ['50,000^0.8 ≈ 5,743.5, 5.83^0.4 ≈ 2.0243', 'Nu = 0.023 × 5,743.5 × 2.0243 ≈ 267.4', '267.4 × 0.613 ÷ 0.025 ≈ 6,557 W/(m²·K)',
      '20,000^0.8 ≈ 2,759, 0.707^0.3 ≈ 0.901', 'Nu = 0.023 × 2,759 × 0.901 ≈ 57.2', 'h = 57.2 × 0.0263 ÷ 0.1 ≈ 15.0 W/(m²·K)', '6,557 ÷ 15.0 ≈ 437배', '기체 범위(25~250)보다 조금 작다']) expect(ex).toContain(s);
  });

  it('h ∝ v^0.8: 2배 → 1.74 · 절반 → 0.574 · √2 1.41', () => {
    expect((2 ** 0.8).toFixed(2)).toBe('1.74');
    expect((0.5 ** 0.8).toFixed(3)).toBe('0.574');
    expect(Math.SQRT2.toFixed(2)).toBe('1.41');
    const t = text(card(L, '유량이 두 배면 h는'));
    expect(t).toContain('h × 2^0.8 ≈ **1.74배**');
    expect(t).toContain('h × 0.5^0.8 ≈ **0.574배**');
  });

  it('임계 열유속(Zuber, 1 atm 물) ≈ 1.26 MW/m² · 1 cm² 에 126 W · 공기 1 W', () => {
    const rl = 1 / 0.001043, rv = 1 / 1.6720, s = 0.0589, g = 9.81, hfg = 2256.4e3;
    const q = 0.149 * hfg * Math.sqrt(rv) * (s * g * (rl - rv)) ** 0.25;
    expect((q / 1e6).toFixed(2)).toBe('1.26');
    expect(Math.round(1.26e6 * 1e-4)).toBe(126);
    expect(100 * 100 * 1e-4).toBe(1);
    expect(text(card(L, '핵비등과 막비등'))).toContain('약 **1.26 MW/m²**');
    expect(all).toContain('1 cm²에 약 126 W');
  });

  it('퀴즈 계산(정답·오답 보기)', () => {
    expect(correct(quiz(L, 'TH16-q2'))).toBe('200 W');
    expect(10 * 0.5).toBe(5);
    expect(10 * 40).toBe(400);
    expect(correct(quiz(L, 'TH16-q5'))).toBe('약 3,000 W/(m²·K)');
    expect(100 * 0.6 / 0.02).toBeCloseTo(3000, 9);
    expect((100 * 0.6 * 0.02).toFixed(1)).toBe('1.2');
    expect((100 * 0.02 / 0.6).toFixed(2)).toBe('3.33');
    expect(correct(quiz(L, 'TH16-q6'))).toBe('약 1.74배');
    expect(correct(quiz(L, 'TH16-q4'))).toBe('100 K에서 500 K로 커진다(계산상)');
    expect(why('TH16-q4', 0)).toContain('100 ÷ (50 × 0.02) = 100 K → 100 ÷ (10 × 0.02) = 500 K');
  });
});

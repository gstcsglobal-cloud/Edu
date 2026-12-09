// FL17 수격 작용과 체크 밸브: 주코프스키 식·임계 폐쇄 시간·압력파 속도·완폐쇄 어림을 다시 계산해 본문·풀이·문항·«왜?»와 대조.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL17');
const rho = 1000, g = 9.81, K = 2.2e9;
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const jouk = (a: number, dv: number) => rho * a * dv; // Pa
const wave = (E: number, DoverE: number) => Math.sqrt((K / rho) / (1 + (K * DoverE) / E));

describe('FL17 숫자 검산', () => {
  it('물 압력파 속도(단단한 관) √(K/ρ) ≈ 1,483 m/s, 1 MPa 눌림 0.045 %', () => {
    const a0 = Math.sqrt(K / rho);
    expect(Math.round(a0)).toBe(1483);
    expect(f(1e6 / K * 100, 3)).toBe('0.045');
    expect(all).toContain('1 ÷ 2,200 ≈ 0.045 %');
    expect(all).toContain('√(2.2 × 10⁹ ÷ 1,000) ≈ 1,483 m/s');
    expect(text(card(L, '관이 무르면'))).toContain('√(2.2 × 10⁹ ÷ 1,000) ≈ **1,483 m/s**');
  });

  it('주코프스키: 1,200 × 1 → 1.2 MPa(122.3 m), 동압 500 Pa', () => {
    expect(jouk(1200, 1)).toBe(1_200_000);
    expect(f(1200 * 1 / g, 1)).toBe('122.3');
    expect(0.5 * rho * 1 ** 2).toBe(500);
    expect(1.2 / 0.3).toBe(4);
    const c = text(card(L, '주코프스키 식'));
    for (const s of ['ΔP = 1,000 × 1,200 × 1 = 1,200,000 Pa = **1.2 MPa**', '**평소의 4배**']) expect(c).toContain(s);
    expect(all).toContain('ΔH = a × Δv ÷ g = 1,200 × 1 ÷ 9.81 = **122.3 m**');
  });

  it('임계 폐쇄 시간: 150 m → 0.25 s, PVC 375 m/s → 0.8 s', () => {
    expect(2 * 150 / 1200).toBe(0.25);
    expect(2 * 150 / 375).toBe(0.8);
    expect(text(card(L, '임계 폐쇄 시간 2L/a'))).toContain('2L/a = **0.25 s**');
    expect(text(card(L, '압력파 — 물은'))).toContain('2 × 150 ÷ 1,200 = 0.25초');
    expect(all).toContain('2 × 150 ÷ 375 = 0.8 s');
  });

  it('체크 밸브 슬램: 역류 0.5 m/s → 0.6 MPa', () => {
    expect(jouk(1200, 0.5)).toBe(600_000);
    expect(text(card(L, '펌프가 멈출 때'))).toContain('1,000 × 1,200 × 0.5 = 600,000 Pa = **0.6 MPa**');
  });

  it('압력파 속도: 강관 1,343 · PVC 375 m/s (D/e = 20)', () => {
    expect(f(2.2 * 20 / 200, 2)).toBe('0.22');
    expect(f(2.2 * 20 / 3, 2)).toBe('14.67');
    expect(Math.round(wave(200e9, 20))).toBe(1343);
    expect(Math.round(wave(3e9, 20))).toBe(375);
    expect(f(wave(200e9, 20) / wave(3e9, 20), 1)).toBe('3.6');
    const c = text(card(L, '관이 무르면'));
    expect((1343 / 375).toFixed(1)).toBe('3.6');
    expect(opt('FL17-q8', 1).text).toContain('약 3.6분의 1(375 vs 1,343 m/s)');
    for (const s of ['2.2 × 20 ÷ 200 = 0.22 → 1,483 ÷ √1.22 = **약 1,343 m/s**', '2.2 × 20 ÷ 3 = 14.67 → 1,483 ÷ √15.67 = **약 375 m/s**', '약 3.6분의 1']) expect(c).toContain(s);
  });

  it('풀이 ①: 2.4 MPa vs 0.12 MPa → 20배', () => {
    expect(jouk(1200, 2)).toBe(2_400_000);
    const slow = (2 * rho * 150 * 2) / 5;
    expect(slow).toBe(120_000);
    expect(2.4e6 / slow).toBe(20);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['2L ÷ a = 2 × 150 ÷ 1,200 = 0.25 s', 'ΔP = ρ a Δv = 1,000 × 1,200 × 2 = 2,400,000 Pa = 2.4 MPa', 'ΔP ≈ 2ρLv ÷ T = 2 × 1,000 × 150 × 2 ÷ 5 = 120,000 Pa = 0.12 MPa', '2.4 ÷ 0.12 = 20배']) expect(c).toContain(s);
  });

  it('풀이 ②: PVC 375 × 1.5 → 0.56 MPa, 위 0.86, 아래 −0.26 → 절대압 음수', () => {
    expect(jouk(375, 1.5)).toBe(562_500);
    expect(f(0.3 + 0.56, 2)).toBe('0.86');
    expect(f(0.3 - 0.56, 2)).toBe('-0.26');
    expect(101.325 - 260).toBeLessThan(0);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['ΔP = ρ a Δv = 1,000 × 375 × 1.5 = 562,500 Pa ≈ 0.56 MPa', '0.3 + 0.56 = 0.86 MPa', '0.3 − 0.56 = −0.26 MPa', '101.325 − 260 < 0 kPa']) expect(c).toContain(s);
  });

  it('문항 보기 산술(q3·q5·q6)', () => {
    expect(jouk(1000, 1.5)).toBe(1_500_000);
    expect(correct(quiz(L, 'FL17-q3'))).toBe('1.5 MPa');
    expect(0.5 * rho * 1.5 ** 2).toBe(1125);
    expect(opt('FL17-q3', 0).why).toContain('1,125 Pa');
    expect(opt('FL17-q3', 3).text).toBe(`${jouk(1000, 1.5) * 10 / 1e6} MPa`);
    expect(correct(quiz(L, 'FL17-q5'))).toBe(`${2 * 300 / 1200} s`);
    expect(opt('FL17-q5', 0).text).toBe(`${300 / 1200} s`);
    expect(opt('FL17-q5', 1).text).toBe(`${1200 / 300} s`);
    expect(opt('FL17-q5', 3).text).toBe(`${(4 * 300 / 1200).toFixed(1)} s`);
    const tc = 2 * 200 / 1000;
    expect(tc).toBe(0.4);
    const dp = (2 * rho * 200 * 1.5) / 10;
    expect(dp).toBe(60_000);
    expect(correct(quiz(L, 'FL17-q6'))).toBe(`${dp / 1e6} MPa`);
    expect(opt('FL17-q6', 1).text).toBe(`${jouk(1000, 1.5) / 1e6} MPa`);
    expect(opt('FL17-q6', 2).text).toBe(`${dp / 2 / 1e6} MPa`);
    expect(opt('FL17-q6', 3).text).toBe(`${(dp * 10 / 1e6).toFixed(1)} MPa`);
  });
});

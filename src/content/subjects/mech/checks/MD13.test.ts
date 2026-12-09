// MD13 피로 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD13');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const amp = (mx: number, mn: number) => (mx - mn) / 2;
const mean = (mx: number, mn: number) => (mx + mn) / 2;
const goodman = (sa: number, sm: number, Se: number, Su: number) => 1 / (sa / Se + sm / Su);
const kf = (kt: number, q: number) => 1 + q * (kt - 1);

describe('MD13 숫자 검산', () => {
  it('진폭·평균·반복 횟수: 100·100, 60·0, 2,520,000번/일, 3.97일', () => {
    const t = text(card(L, '진폭·평균과 반복 횟수'));
    expect(t).toContain(`σ_a = (200 − 0) ÷ 2 = **${amp(200, 0)} MPa**, σ_m = (200 + 0) ÷ 2 = **${mean(200, 0)} MPa**`);
    expect(t).toContain(`σ_a = (60 − (−60)) ÷ 2 = **${amp(60, -60)} MPa**, σ_m = **${mean(60, -60)} MPa**`);
    const perDay = 1750 * 60 * 24;
    expect(t).toContain(`1,750 × 60 × 24 = **${n(perDay, 0)}번/일**`);
    expect(t).toContain(`10,000,000 ÷ 2,520,000 = **약 ${n(1e7 / perDay, 2)}일**`);
    expect(text(card(L, '철사 클립'))).toContain(`하루에 **${perDay / 10000}만 번**`);
  });

  it('S–N: 0.5 × 600 = 300 MPa', () => {
    expect(text(card(L, 'S–N 곡선과 피로 한도'))).toContain(`S_u 600 MPa 강 → S_e′ ≈ **${0.5 * 600} MPa**`);
  });

  it('Kf 1.8 · 홈 진폭 72 MPa', () => {
    const t = text(card(L, '피로 노치 계수 Kf'));
    expect(t).toContain(`Kf = 1 + 0.8 × (2.0 − 1) = **${kf(2.0, 0.8)}**`);
    expect(t).toContain(`σ_a = 1.8 × 40 = **${n(kf(2.0, 0.8) * 40, 0)} MPa**`);
  });

  it('수정 계수 0.6 → S_e 180 MPa', () => {
    expect(text(card(L, '수정 계수'))).toContain(`S_e = 0.6 × 300 = **${0.6 * 300} MPa**`);
  });

  it('풀이 ①: 굿맨 n = 2.0 (평균 무시하면 3.0)', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`S_e′ = 0.5 × 600 = ${0.5 * 600} MPa`);
    expect(t).toContain(`S_e = 0.6 × 300 = ${0.6 * 300} MPa`);
    expect(t).toContain(`60 ÷ 180 + 100 ÷ 600 = ${n(60 / 180, 3)} + ${n(100 / 600, 3)} = ${n(60 / 180 + 100 / 600, 3)}`);
    expect(t).toContain(`n = 1 ÷ 0.500 = ${n(goodman(60, 100, 180, 600), 1)}`);
    expect(t).toContain(`σ_max = 60 + 100 = ${60 + 100} MPa`);
    const w = card(L, '풀이 ①').whys![0].a;
    expect(w).toContain(`n = 180 ÷ 60 = ${n(180 / 60, 1)}`);
    expect(Math.round(100 * (3.0 / 2.0 - 1))).toBe(50);
  });

  it('풀이 ②: 72 → n 2.5, 198 → n 0.91', () => {
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`σ_a = 1.8 × 40 = ${1.8 * 40} MPa`);
    expect(t).toContain(`n = 180 ÷ 72 = ${n(180 / 72, 1)}`);
    expect(t).toContain(`σ_a = 1.8 × 110 = ${n(1.8 * 110, 0)} MPa`);
    expect(t).toContain(`n = 180 ÷ 198 = ${n(180 / 198, 2)}`);
    expect(180 / 198).toBeLessThan(1);
  });

  it('마이너: 0.2 + 0.3 = 0.5', () => {
    const D = 2e5 / 1e6 + 3e4 / 1e5;
    expect(text(card(L, '볼트 피로·부식 피로'))).toContain(`D = ${2e5 / 1e6} + ${3e4 / 1e5} = **${D}**`);
  });

  it('문항 계산', () => {
    const q2 = quiz(L, 'MD13-q2');
    expect(correct(q2)).toBe(`${amp(200, 0)} MPa`);
    expect(q2.options.map((o) => o.text)).toEqual(expect.arrayContaining(['200 MPa', `${(200 - 0) / 4} MPa`, '0 MPa']));
    const q3 = quiz(L, 'MD13-q3');
    expect(correct(q3)).toBe(`${0.5 * 600} MPa`);
    expect(q3.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${0.8 * 600} MPa`, `${0.25 * 600} MPa`]));
    const q4 = quiz(L, 'MD13-q4');
    expect(correct(q4)).toBe(n(goodman(50, 120, 200, 600), 2));
    expect(q4.options[q4.answer].why).toContain(`50/200 + 120/600 = 0.25 + 0.20 = 0.45 = 1/n → n = 1 ÷ 0.45 = ${n(goodman(50, 120, 200, 600), 2)}`);
    expect(q4.options.map((o) => o.text)).toEqual(expect.arrayContaining([n(200 / 50, 1), n(50 / 200 + 120 / 600, 2), n(600 / 170, 2)]));
    const q5 = quiz(L, 'MD13-q5');
    expect(correct(q5)).toBe(n(kf(2.5, 0.8), 1));
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining(['2.5', n(2.5 * 0.8, 1), n(0.8 * 1.5, 1)]));
    const q8 = quiz(L, 'MD13-q8');
    expect(correct(q8)).toBe(String(2e5 / 1e6 + 3e4 / 1e5));
    expect(q8.options.map((o) => o.text)).toEqual(expect.arrayContaining([n((2e5 + 3e4) / 1e6, 2), n(0.2 * 0.3, 2), n(1 / 0.5, 1)]));
  });
});

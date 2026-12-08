// MD04 응력·변형률·후크 법칙 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';
import type { Card, Why } from '../../../schema';

/** 카드 본문 + «왜?» 답 전체 */
const whyText = (ws: Why[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyText(w.more)]);
const full = (c: Card) => [text(c), ...whyText(c.whys)].join('\n');

const L = load('MD04');
const E = 200_000; // MPa
const As = 58.0; // M10 보통 나사, ISO 898-1
const opt = (id: string, i: number) => quiz(L, id).options[i].text;

const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

describe('MD04 숫자 검산', () => {
  it('ISO 898-1 식으로 M10×1.5 Aₛ = 57.99 ≈ 58.0 mm²', () => {
    const d2 = 10 - 0.649519 * 1.5;
    const d3 = 10 - 1.226869 * 1.5;
    const a = (Math.PI / 4) * ((d2 + d3) / 2) ** 2;
    const t = text(card(L, '유효 단면적은 어디서'));
    expect(shows(t, d2, 3) && shows(t, d3, 3)).toBe(true);
    expect(shows(t, (d2 + d3) / 2, 3)).toBe(true);
    expect(shows(t, a, 2)).toBe(true);
    expect(a.toFixed(1)).toBe('58.0');
    // 기하 상수: H = (√3/2)P, d2 = d − (3/4)H, d3 = d − (5/4)H − H/6
    const H = Math.sqrt(3) / 2;
    expect((0.75 * H).toFixed(6)).toBe('0.649519');
    expect((1.25 * H + H / 6).toFixed(6)).toBe('1.226869');
  });

  it('M10 10 kN: 172.4 MPa vs 몸통 78.5 mm² → 127 MPa(26 % 작게) · 행거 2 kN → 34.5 MPa', () => {
    const t = text(card(L, 'M10 볼트에 10 kN'));
    expect(shows(t, 10000 / As, 0)).toBe(true);
    const body = (Math.PI * 10 ** 2) / 4;
    expect(shows(t, body, 1)).toBe(true);
    expect(shows(t, 10000 / body, 0)).toBe(true);
    expect(Math.round((1 - (10000 / body) / (10000 / As)) * 100)).toBe(26);
    expect(shows(t, 2000 / As, 1)).toBe(true);
  });

  it('풀이 ① 강봉 Ø10·1 m·5 kN: 78.54 mm² · 63.66 MPa · 3.183e-4 · 0.318 mm', () => {
    const t = text(card(L, '풀이 ①'));
    const A = (Math.PI * 10 ** 2) / 4;
    const s = 5000 / A;
    const e = s / E;
    expect(shows(t, A, 2) && shows(t, s, 2)).toBe(true);
    expect(t).toContain(`${(e * 1e4).toFixed(3)} × 10⁻⁴`);
    expect(shows(t, e * 1000, 3)).toBe(true);
    expect((5000 * 1000) / (A * E)).toBeCloseTo(e * 1000, 12);
    // 변형률 카드·푸아송 카드가 같은 숫자를 쓴다
    expect(text(card(L, '변형률 — 늘어난'))).toContain(`${(e * 1e4).toFixed(2)} × 10⁻⁴`);
    const p = text(card(L, '푸아송 비'));
    expect(p).toContain(`${(0.3 * e * 1e5).toFixed(2)} × 10⁻⁵`);
    expect(p).toContain(`**${(0.3 * e * 10).toFixed(5)} mm**`);
  });

  it('풀이 ② 볼트 50 mm: 172.4 MPa · 8.62e-4 · 0.0431 mm · k 232 kN/mm', () => {
    const t = text(card(L, '풀이 ②'));
    const s = 10000 / As;
    expect(shows(t, s, 1)).toBe(true);
    expect(t).toContain(`${((s / E) * 1e4).toFixed(2)} × 10⁻⁴`);
    expect(shows(t, (s / E) * 50, 4)).toBe(true);
    expect((As * E) / 50).toBe(232000);
    expect(t).toContain('232,000 N/mm');
    expect(10000 / 232000).toBeCloseTo((s / E) * 50, 12);
    // 비유 카드의 «약 0.043 mm»
    expect(full(card(L, '고무줄과 용수철'))).toContain(`약 ${((s / E) * 50).toFixed(3)} mm`);
  });

  it('계산 줄(정확한 글자)', () => {
    const A = (Math.PI * 100) / 4, s1 = 5000 / A, e1 = s1 / E;
    const t1 = text(card(L, '풀이 ①'));
    expect(t1).toContain(`A = π × 10² ÷ 4 = ${n(A, 2)} mm²`);
    expect(t1).toContain(`σ = 5,000 N ÷ ${n(A, 2)} mm² = ${n(s1, 2)} MPa`);
    expect(t1).toContain(`ε = σ ÷ E = ${n(s1, 2)} ÷ 200,000 = ${(e1 * 1e4).toFixed(3)} × 10⁻⁴`);
    expect(t1).toContain(`δ = ε × L = ${(e1 * 1e4).toFixed(3)} × 10⁻⁴ × 1,000 mm = ${(e1 * 1000).toFixed(3)} mm`);
    const s2 = 10000 / As;
    const t2 = text(card(L, '풀이 ②'));
    expect(t2).toContain(`σ = 10,000 ÷ 58.0 = ${n(s2, 1)} MPa`);
    expect(t2).toContain(`δ = ε × 50 mm = ${((s2 / E) * 50).toFixed(4)} mm`);
    const f = text(card(L, 'M10 볼트에 10 kN'));
    expect(f).toContain(`σ = 10,000 ÷ 58.0 = **${Math.round(s2)} MPa**`);
    expect(f).toContain(`σ = 2,000 ÷ 58.0 ≈ ${n(2000 / As, 1)} MPa`);
  });

  it('E 비·G·8.8 등급', () => {
    expect((200 / 70).toFixed(1)).toBe('2.9');
    const G = 200 / (2 * (1 + 0.3));
    expect(shows(text(card(L, '전단 응력과')), G, 1)).toBe(true);
    expect(8 * 100).toBe(800);
    expect(8 * 8 * 10).toBe(640);
  });

  it('문항 숫자', () => {
    expect(correct(quiz(L, 'MD04-q2'))).toBe(`${20000 / 400} MPa`);
    expect(opt('MD04-q2', 0)).toBe(`${(20 * 400).toLocaleString('en-US')} MPa`);
    expect(opt('MD04-q2', 1)).toBe(`${20 / 400} MPa`);
    expect(correct(quiz(L, 'MD04-q4'))).toBe(`약 ${Math.round(10000 / As)} MPa`);
    expect(opt('MD04-q4', 0)).toBe(`약 ${Math.round(10000 / ((Math.PI * 100) / 4))} MPa`);
    expect(opt('MD04-q4', 2)).toBe(`약 ${Math.round(100000 / As).toLocaleString('en-US')} MPa`);
    const d = (10000 * 2000) / (100 * E);
    expect(correct(quiz(L, 'MD04-q5'))).toBe(`${d.toFixed(1)} mm`);
    expect(opt('MD04-q5', 0)).toBe(`${(10000 * 2) / (100 * E)} mm`);
    expect(opt('MD04-q5', 3)).toBe(`${((10000 * 2000) / (100 * 200)).toLocaleString('en-US')} mm`);
    expect(correct(quiz(L, 'MD04-q6'))).toBe(`약 ${(200 / 2.6).toFixed(1)} GPa`);
    expect(opt('MD04-q6', 1)).toBe(`약 ${(200 / 1.3).toFixed(1)} GPa`);
    expect(opt('MD04-q6', 3)).toBe(`${200 * 0.3} GPa`);
  });
});

import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF03');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF03 에 «${s}» 없음`).toBe(true);
const APF = { half: 10, full: 50, scba: 10000 } as const; // OSHA 29 CFR 1910.134 Table 1

describe('SF03 보호구 — 숫자 검산', () => {
  it('산소 20.9 % → 18 % 가 되려면 다른 기체 13.9 % (L34 와 같은 값)', () => {
    const x = 1 - 18 / 20.9;
    expect((x * 100).toFixed(1)).toBe('13.9');
    expect((20.9 * (1 - 0.139)).toFixed(1)).toBe('18.0');
    const t = text(card(l, '산소 18 %'));
    expect(t).toContain('20.9 × (1 − 0.139) = **18.0 %**'); expect(t).toContain('약 **13.9 %**');
    has('18 % 이상 23.5 % 미만'); has('19.5 % 미만');
  });

  it('풀이 ①: 위험비 35 ÷ 2 = 17.5 · 반면형 20 ppm × · 전면형 100 ppm ○ · 산소 17.5 % → 공기 공급식', () => {
    const t = text(card(l, '풀이 ①'));
    expect(35 / 2).toBe(17.5);
    expect(APF.half * 2).toBe(20); expect(APF.half * 2 < 35).toBe(true);
    expect(APF.full * 2).toBe(100); expect(APF.full * 2 >= 35).toBe(true);
    expect(17.5 < 18).toBe(true);
    for (const s of ['35 ÷ 2 = 17.5', '10 × 2 = 20 ppm < 35 ppm', '50 × 2 = 100 ppm ≥ 35 ppm', '17.5 % < 18 %']) expect(t).toContain(s);
  });

  it('q4: 80 ÷ 5 = 16 → 전면형(최대 250 ppm) · 반면형 최대 50 ppm · 오답 400(곱) · 0.0625(거꾸로)', () => {
    const q = quiz(l, 'SF03-q4');
    expect(80 / 5).toBe(16); expect(APF.full * 5).toBe(250); expect(APF.half * 5).toBe(50);
    expect(correct(q)).toBe('필요 APF 16 — 전면형(APF 50) 정화식');
    expect(q.options[0].why).toContain('250 ppm');
    expect(q.options[1].why).toContain('50 ppm');
    expect(80 * 5).toBe(400); expect(q.options[2].text).toContain('400');
    expect(5 / 80).toBe(0.0625); expect(q.options[3].text).toContain('0.0625');
  });

  it('장갑: 풀이 ② 90 ÷ 30 = 3켤레 · q6 150 ÷ 60 = 2.5 → 3켤레(내림 2 오답)', () => {
    expect(Math.ceil(90 / 30)).toBe(3);
    expect(text(card(l, '풀이 ②'))).toContain('90분 ÷ 30분 = 3');
    expect(150 / 60).toBe(2.5); expect(Math.ceil(150 / 60)).toBe(3); expect(Math.floor(150 / 60)).toBe(2);
    const q = quiz(l, 'SF03-q6');
    expect(correct(q)).toBe(`${Math.ceil(150 / 60)}켤레`);
    expect(q.options[1].text).toBe(`${Math.floor(150 / 60)}켤레`);
    has('1등급 10분 이상, 2등급 30분 이상, 3등급 60분 이상, 4등급 120분 이상, 5등급 240분 이상, 6등급 480분 이상');
  });

  it('밀착도: 반면형 100(= APF 10 × 10배) · 전면형 500 · q7 85 < 100 불합격', () => {
    expect(APF.half * 10).toBe(100);
    has('반면형 **100 이상**'); has('전면형 **500 이상**'); has('반면형 10 → 100');
    expect(85 < 100).toBe(true);
    expect(correct(quiz(l, 'SF03-q7'))).toContain('불합격');
    for (const s of ['반면형(코·입만) 정화식: **10**', '전면형 정화식: **50**', '**10,000**']) has(s);
  });
});

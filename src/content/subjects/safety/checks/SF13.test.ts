import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF13');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF13 에 «${s}» 없음`).toBe(true);
const LFL_CH4 = 5.0; // vol% — 이 앱 기준값(chem L25·L34)
const volPct = (lel: number, lfl = LFL_CH4) => (lel * lfl) / 100;
const ppm = (vol: number) => vol * 10_000;
const PI = 3.1416;

describe('SF13 작업 허가 — 숫자 검산', () => {
  it('수식 카드: 10 %LEL → 0.50 vol%(5,000 ppm) · 4 %LEL → 0.20 vol% · IEC 4.4 → 0.44 vol%', () => {
    const c = card(l, '측정값 읽기');
    const t = text(c);
    expect(c.formula).toBe('vol% = %LEL × LFL ÷ 100');
    expect(volPct(10).toFixed(2)).toBe('0.50'); expect(ppm(volPct(10))).toBeCloseTo(5000, 6);
    expect(volPct(4).toFixed(2)).toBe('0.20'); expect(ppm(volPct(4))).toBeCloseTo(2000, 6);
    expect(volPct(10, 4.4).toFixed(2)).toBe('0.44');
    for (const s of ['10 × 5.0 ÷ 100 = **0.50 vol%** = 5,000 ppm', '4 × 5.0 ÷ 100 = **0.20 vol%** = 2,000 ppm', '같은 10 %LEL 이 0.44 vol%']) expect(t).toContain(s);
  });

  it('풀이 ①: 6 %LEL → 0.30 vol% = 3,000 ppm · 15 %LEL → 0.75 vol% = 7,500 ppm (10 %LFL 초과)', () => {
    const t = text(card(l, '풀이 ①'));
    expect(volPct(6).toFixed(2)).toBe('0.30'); expect(ppm(volPct(6))).toBeCloseTo(3000, 6);
    expect(volPct(15).toFixed(2)).toBe('0.75'); expect(ppm(volPct(15))).toBeCloseTo(7500, 6);
    expect(15).toBeGreaterThan(10);
    for (const s of ['6 × 5.0 ÷ 100 = 0.30 vol% = 3,000 ppm', '15 × 5.0 ÷ 100 = 0.75 vol% = 7,500 ppm', '(10 %LFL)마저 넘는다']) expect(t).toContain(s);
  });

  it('풀이 ②: 35 ft = 10.668 m · π × 11² = 380.1 m² · √380.1 = 19.5 · 15:20 + 30분 = 15:50 · + 60분 = 16:20', () => {
    const t = text(card(l, '풀이 ②'));
    expect((35 * 0.3048).toFixed(3)).toBe('10.668'); expect((35 * 0.3048).toFixed(1)).toBe('10.7');
    const A = PI * 11 ** 2;
    expect(11 ** 2).toBe(121); expect(A.toFixed(1)).toBe('380.1'); expect(Math.sqrt(380.1).toFixed(1)).toBe('19.5');
    const end = 15 * 60 + 20, start = 14 * 60;
    expect(end - start).toBe(80); // 1시간 20분
    const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    expect(hm(end + 30)).toBe('15:50'); expect(hm(end + 60)).toBe('16:20');
    for (const s of ['35 × 0.3048 = 10.668 m ≈ 10.7 m', '3.1416 × 11² = 3.1416 × 121 = 380.1 m²', '√380.1 = 19.5', '15:20 + 30분 = 15:50', '15:20 + 60분 = 16:20', '작업 시간(1시간 20분)']) expect(t).toContain(s);
    has('35 ft(10.7 m)');
  });

  it('q4: 8 %LEL → 0.40 vol% · 오답 40(÷100 누락) · 1.6(나눔) · 8', () => {
    const q = quiz(l, 'SF13-q4');
    expect(correct(q)).toBe(`${volPct(8).toFixed(2)} vol%`);
    expect(ppm(volPct(8))).toBeCloseTo(4000, 6); expect(q.options[0].why).toContain('8 × 5.0 ÷ 100 = 0.40 vol% (= 4,000 ppm)');
    expect(8 * 5.0).toBe(40); expect(q.options[1].text).toBe('40 vol%');
    expect((8 / 5.0).toFixed(1)).toBe('1.6'); expect(q.options[2].text).toBe('1.6 vol%');
  });

  it('q7: π × 11² ≈ 380 m² · 오답 둘레 69.1 · 121 · π × 22² = 1,520.5', () => {
    const q = quiz(l, 'SF13-q7');
    expect(correct(q)).toBe('약 380 m²');
    expect((2 * PI * 11).toFixed(1)).toBe('69.1'); expect(q.options[0].text).toBe('약 69.1 m²');
    expect(q.options[1].text).toBe('약 121 m²');
    expect((PI * 22 ** 2).toFixed(1)).toBe('1520.5'); expect(q.options[3].text).toBe('약 1,520 m²');
    expect(q.options[3].why).toContain('π × 22² = 1,520.5');
    expect(q.options[2].why).toContain('π × 11² = 3.1416 × 121 = 380.1 m²');
  });

  it('정리 카드가 본문 숫자와 같다', () => {
    const t = text(card(l, '정리'));
    for (const s of ['OSHA 35 ft ≈ 10.7 m', '10 %LEL = 0.50 vol%', '6 %LEL = 0.30 vol%, 15 %LEL = 0.75 vol%', '반경 11 m = 380.1 m²', '허가서 = 위험 확인 + 대책 + 서명 + 종료 확인']) expect(t).toContain(s);
  });
});

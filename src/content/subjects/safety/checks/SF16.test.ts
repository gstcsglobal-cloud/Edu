import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF16');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF16 에 «${s}» 없음`).toBe(true);
const H = 2400; // 1인 연 근로시간(시험 관례: 8 h × 300일)
const freq = (n: number, hours: number) => (n / hours) * 1e6; // 도수율
const sev = (days: number, hours: number) => (days / hours) * 1e3; // 강도율
const lost = (rest: number) => (rest * 300) / 365; // 휴업 일수 → 근로손실일수
const osha = (n: number, hours: number) => (n * 2e5) / hours;

describe('SF16 안전 문화와 해외 현장 — 숫자 검산', () => {
  it('관례: 8 × 300 = 2,400 h · 연천인율 = 도수율 × 2.4 · 사망 25 × 300 = 7,500일 · 400 × 2,400 = 960,000', () => {
    expect(8 * 300).toBe(H);
    expect((1e3 / 1e6) * H).toBeCloseTo(2.4, 12);
    expect(25 * 300).toBe(7500);
    expect(400 * H).toBe(960000);
    has('400 × 2,400 = 960,000 ≈ 100만'); has('25 × 300 = 7,500일'); has('연천인율 = 도수율 × 2.4'); has('20만 ÷ 100만 = 0.2배');
    expect(2e5 / 1e6).toBeCloseTo(0.2, 12);
  });

  it('수식 카드: 50명 → 120,000 h · 2건 16.7 · 1건 8.33', () => {
    const t = text(card(l, '도수율'));
    const h = 50 * H;
    expect(h).toBe(120000);
    expect(freq(2, h).toFixed(1)).toBe('16.7'); expect(freq(1, h).toFixed(2)).toBe('8.33');
    for (const s of ['50명 × 1인 연 2,400시간 = 120,000시간', '2 ÷ 120,000 × 1,000,000 = **16.7**', '1 ÷ 120,000 × 1,000,000 = **8.33**']) expect(t).toContain(s);
  });

  it('풀이 ①: 960,000 h · 도수율 3.125 · 손실 60일 · 강도율 0.0625 · 연천인율 7.5 · 종합 0.44 · OSHA 0.625', () => {
    const t = text(card(l, '풀이 ①'));
    const h = 400 * H;
    const f = freq(3, h);
    expect(f).toBeCloseTo(3.125, 12); expect(f.toFixed(2)).toBe('3.13');
    expect(lost(73)).toBeCloseTo(60, 12);
    const s = sev(lost(73), h);
    expect(s).toBeCloseTo(0.0625, 12); expect(s.toFixed(2)).toBe('0.06');
    expect((3 / 400) * 1000).toBeCloseTo(7.5, 12); expect(f * 2.4).toBeCloseTo(7.5, 12);
    expect((f * s).toFixed(4)).toBe('0.1953'); expect(Math.sqrt(f * s).toFixed(2)).toBe('0.44');
    expect(osha(3, h)).toBeCloseTo(0.625, 12); expect(osha(3, h).toFixed(2)).toBe('0.63');
    for (const s2 of ['400 × 2,400 = 960,000시간', '3 ÷ 960,000 × 1,000,000 = 3.125 ≈ 3.13', '73 × 300 ÷ 365 = 60일', '60 ÷ 960,000 × 1,000 = 0.0625 ≈ 0.06', '3 ÷ 400 × 1,000 = 7.5 (검산: 3.125 × 2.4 = 7.5)', '√(3.125 × 0.0625) = √0.1953 = 0.44', '3 × 200,000 ÷ 960,000 = 0.625 ≈ 0.63']) expect(t).toContain(s2);
    has('73 × 300 ÷ 365 = 60일이 손실');
  });

  it('q5: 250명 → 600,000 h, 3건 → 도수율 5.0 · 오답 12(연천인율) · 0.005 · 1.0(OSHA)', () => {
    const q = quiz(l, 'SF16-q5');
    const h = 250 * H;
    expect(h).toBe(600000);
    expect(freq(3, h).toFixed(1)).toBe('5.0'); expect(correct(q)).toBe('5.0');
    expect(q.options[1].why).toContain('250 × 2,400 = 600,000시간 → 3 ÷ 600,000 × 1,000,000 = 5.0');
    expect((3 / 250) * 1000).toBeCloseTo(12, 12); expect(q.options[0].text).toBe('12.0');
    expect((3 / h) * 1000).toBeCloseTo(0.005, 12); expect(q.options[2].text).toBe('0.005');
    expect(osha(3, h)).toBeCloseTo(1.0, 12); expect(q.options[3].text).toBe('1.0');
  });

  it('q6: 146일 → 120일 → 강도율 0.20 · 오답 0.24(환산 누락) · 200 · 120', () => {
    const q = quiz(l, 'SF16-q6');
    expect(lost(146)).toBeCloseTo(120, 12);
    expect(sev(120, 600000).toFixed(2)).toBe('0.20'); expect(correct(q)).toBe('0.20');
    expect(q.options[3].why).toContain('146 × 300 ÷ 365 = 120일 → 120 ÷ 600,000 × 1,000 = 0.20');
    expect(sev(146, 600000).toFixed(2)).toBe('0.24'); expect(q.options[0].text).toBe('0.24');
    expect((120 / 600000) * 1e6).toBeCloseTo(200, 9); expect(q.options[1].text).toBe('200');
    expect(q.options[2].text).toBe('120');
  });

  it('정리 카드가 본문 숫자와 같다', () => {
    const t = text(card(l, '정리'));
    for (const s of ['50명(120,000 h) 2건 → 16.7', '400명 3건·휴업 73일 → 3.13 · 0.06 · 7.5 · 0.44, OSHA 식 0.63', '현상 파악 → 본질 추구 → 대책 수립 → 목표 설정']) expect(t).toContain(s);
  });
});

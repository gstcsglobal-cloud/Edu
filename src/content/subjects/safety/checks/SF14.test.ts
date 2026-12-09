import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF14');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF14 에 «${s}» 없음`).toBe(true);
const EYE = 1.5, SHOWER = 75.7, MIN = 15; // ANSI/ISEA Z358.1 — L/min, 분

describe('SF14 비상 대응 — 숫자 검산', () => {
  it('수식 카드: 세안 1.5 × 15 = 22.5 L · 샤워 75.7 × 15 = 1,135.5 L', () => {
    const c = card(l, '비상 샤워·세안기');
    const t = text(c);
    expect(EYE * MIN).toBeCloseTo(22.5, 9);
    expect(SHOWER * MIN).toBeCloseTo(1135.5, 9);
    expect(Math.round(SHOWER * MIN)).toBe(1136);
    for (const s of ['1.5 × 15 = **22.5 L**', '75.7 × 15 = **1,135.5 L**(약 1,136 L)', '**10초 안에**', '(16~38 °C — 표준 부록의 권고 범위)']) expect(t).toContain(s);
  });

  it('풀이 ①: 60 ÷ 22.5 = 2.67 → 2회 · 500 ÷ 75.7 = 6.6분 · 500 ÷ 1,135.5 = 44 %', () => {
    const t = text(card(l, '풀이 ①'));
    expect((60 / (EYE * MIN)).toFixed(2)).toBe('2.67'); expect(Math.floor(60 / (EYE * MIN))).toBe(2);
    expect((500 / SHOWER).toFixed(1)).toBe('6.6');
    expect(Math.round((500 / (SHOWER * MIN)) * 100)).toBe(44);
    for (const s of ['1.5 L/min × 15 min = 22.5 L', '60 ÷ 22.5 = 2.67 → 15분 세안 2회', '75.7 L/min × 15 min = 1,135.5 L', '500 ÷ 75.7 = 6.6분', '500 ÷ 1,135.5 = 44 %']) expect(t).toContain(s);
  });

  it('풀이 ②: 180 ÷ 1.2 = 150 s → 210 s = 3.5분 · 300 ÷ 1.2 = 250 s → 310 s = 5.2분 · 지연 29 %', () => {
    const t = text(card(l, '풀이 ②'));
    expect(180 / 1.2).toBeCloseTo(150, 9); expect((60 + 180 / 1.2) / 60).toBeCloseTo(3.5, 9);
    expect(300 / 1.2).toBeCloseTo(250, 9); expect(((60 + 300 / 1.2) / 60).toFixed(1)).toBe('5.2');
    expect(Math.round((60 / 210) * 100)).toBe(29);
    for (const s of ['180 ÷ 1.2 = 150 s', '60 + 150 = 210 s = 3.5분', '300 ÷ 1.2 = 250 s', '60 + 250 = 310 s = 5.2분', '60 ÷ 210 = 29 %']) expect(t).toContain(s);
  });

  it('q5: 75.7 × 15 ≈ 1,136 L · 오답 22.5(세안) · 5.0(나눔) · 4,542(60분)', () => {
    const q = quiz(l, 'SF14-q5');
    expect(correct(q)).toBe('약 1,136 L');
    expect(q.options[2].why).toContain('75.7 × 15 = 1,135.5 L');
    expect(q.options[0].text).toBe(`약 ${(EYE * MIN).toFixed(1)} L`);
    expect((SHOWER / MIN).toFixed(1)).toBe('5.0'); expect(q.options[1].text).toBe('약 5.0 L');
    expect(SHOWER * 60).toBeCloseTo(4542, 9); expect(q.options[3].text).toBe('약 4,542 L');
  });

  it('q6: 240 ÷ 1.2 = 200 s, 90 + 200 = 290 s ≈ 4.8분 · 오답 3.3 · 1.5 · 13.5(km/h)', () => {
    const q = quiz(l, 'SF14-q6');
    expect(240 / 1.2).toBeCloseTo(200, 9);
    expect(((90 + 240 / 1.2) / 60).toFixed(1)).toBe('4.8');
    expect(correct(q)).toBe('약 4.8분');
    expect(q.options[1].why).toContain('240 ÷ 1.2 = 200 s, 90 + 200 = 290 s ≈ 4.8분');
    expect((200 / 60).toFixed(1)).toBe('3.3'); expect(q.options[0].text).toBe('약 3.3분');
    expect(90 / 60).toBeCloseTo(1.5, 9); expect(q.options[2].text).toBe('약 1.5분');
    const kmh = 1.2 / 3.6; // 1.2 km/h 를 m/s 로
    expect((240 / kmh).toFixed(0)).toBe('720');
    expect((720 + 90) / 60).toBeCloseTo(13.5, 9); expect(q.options[3].text).toBe('약 13.5분');
    expect(q.options[3].why).toContain('240 ÷ 0.333 = 720 s + 90 s = 810 s');
  });

  it('정리 카드가 본문 숫자와 같다', () => {
    const t = text(card(l, '정리'));
    for (const s of ['세안 1.5 L/min(22.5 L)·샤워 75.7 L/min(1,135.5 L)', '60 L 세안기 = 2회, 500 L 샤워 = 6.6분', '대피 180 m → 3.5분, 300 m → 5.2분']) expect(t).toContain(s);
    has('한국 119(화재·구급)·112(경찰), 대만 119·110, 일본 119·110, 미국 911');
  });
});

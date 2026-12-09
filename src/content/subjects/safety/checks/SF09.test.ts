import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF09');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF09 에 «${s}» 없음`).toBe(true);
const rad = (d: number) => (d * Math.PI) / 180;
const G0 = 9.80665; // 1 kgf (SI 2019 표준 중력 가속도)
/** 두 줄 줄걸이 한 줄 장력 = (W ÷ 2) ÷ cos(θ ÷ 2) */
const leg = (W: number, theta: number) => (W / 2) / Math.cos(rad(theta / 2));

describe('SF09 고온·회전체·중량물·고소 — 숫자 검산', () => {
  it('수식 카드: 0° 0.5 · 60° 0.577 · 90° 0.707 · 120° 1.0 · 200 kg·90° → 141.4 kgf ≈ 1,387 N', () => {
    const t = text(card(l, '줄걸이 각도'));
    expect(leg(1, 0)).toBeCloseTo(0.5, 12);
    expect(Math.cos(rad(30)).toFixed(3)).toBe('0.866');
    expect(leg(1, 60).toFixed(3)).toBe('0.577');
    expect(Math.cos(rad(45)).toFixed(3)).toBe('0.707');
    expect(leg(1, 90).toFixed(3)).toBe('0.707');
    expect(leg(1, 120)).toBeCloseTo(1.0, 12);
    expect(leg(200, 90).toFixed(1)).toBe('141.4');
    expect(Math.round(leg(200, 90) * G0)).toBe(1387);
    for (const s of ['0.5 ÷ 0.866 = **0.577배**', '100 ÷ 0.707 = **141.4 kgf**(약 1,387 N)', '**1.0배**']) expect(t).toContain(s);
    expect(card(l, '줄걸이 각도').formula).toBe('한 줄 장력 = (무게 ÷ 2) ÷ cos(줄걸이 각도 ÷ 2)');
  });

  it('풀이 ①: 300 → 40 °C(주변 25, τ 2 h) 5.82 h ≈ 5시간 49분 · 50 °C 4.80 h', () => {
    const t = text(card(l, '풀이 ①'));
    expect(300 - 25).toBe(275); expect(40 - 25).toBe(15);
    expect((275 / 15).toFixed(2)).toBe('18.33');
    expect(Math.log(275 / 15).toFixed(3)).toBe('2.909');
    const tt = 2 * Math.log(275 / 15);
    expect(tt.toFixed(2)).toBe('5.82');
    expect(Math.round((tt - 5) * 60)).toBe(49);
    expect(Math.log(11).toFixed(3)).toBe('2.398');
    const t50 = 2 * Math.log(275 / 25);
    expect(t50.toFixed(2)).toBe('4.80');
    expect(Math.round(tt - t50)).toBe(1); // 마지막 10 °C 에 약 1시간
    for (const s of ['300 − 25 = 275 °C', '275 ÷ 15 = 18.33', '2 h × 2.909 = 5.82 h ≈ 5시간 49분', '275 ÷ 25 = 11 → 2 × ln 11 = 2 × 2.398 = 4.80 h']) expect(t).toContain(s);
  });

  it('풀이 ②: 400 kg — 60° 230.9 kgf · 120° 400 kgf · 250 kg 줄 73.7° 이하', () => {
    const t = text(card(l, '풀이 ②'));
    expect(leg(400, 60).toFixed(1)).toBe('230.9');
    expect(leg(400, 120)).toBeCloseTo(400, 9);
    const half = (Math.acos(200 / 250) * 180) / Math.PI;
    expect(half.toFixed(1)).toBe('36.9');
    expect((2 * half).toFixed(1)).toBe('73.7');
    for (const s of ['200 ÷ cos 30° = 200 ÷ 0.866 = 230.9 kgf', '200 ÷ cos 60° = 200 ÷ 0.5 = 400 kgf', '200 ÷ 250 = 0.8 → 각도 ÷ 2 = 36.9° → 각도 ≤ 73.7°']) expect(t).toContain(s);
  });

  it('와이어로프 7 %: 12 × 0.93 = 11.16 mm · 넓이 0.93² = 0.865 → 약 13.5 % 감소', () => {
    expect((12 * 0.93).toFixed(2)).toBe('11.16');
    expect((0.93 ** 2).toFixed(3)).toBe('0.865');
    expect(((1 - 0.93 ** 2) * 100).toFixed(1)).toBe('13.5');
    has('12 × 0.93 = 11.16 mm'); has('0.93² = 0.865 → **약 13.5 %**');
  });

  it('자유 낙하: 2 m → 0.64초 · 1.8 m → 5.9 m/s · 사다리 발 거리 1/4 → 약 75° · 4 ft ≈ 1.2 m', () => {
    expect(Math.sqrt((2 * 2) / 9.81).toFixed(2)).toBe('0.64');
    has('t = √(2 × 2 ÷ 9.81) = **0.64초**');
    expect(Math.sqrt(2 * 9.81 * 1.8).toFixed(1)).toBe('5.9');
    has('√(2 × 9.81 × 1.8) = **5.9 m/s**');
    expect(Math.round((Math.acos(0.25) * 180) / Math.PI)).toBe(76); // cos θ = 1/4 → 75.5°
    expect(((Math.acos(0.25) * 180) / Math.PI).toFixed(1)).toBe('75.5'); // «약 75°»
    has('사다리 길이의 약 1/4**(약 75°)');
    expect((4 * 0.3048).toFixed(1)).toBe('1.2'); has('4 ft(약 1.2 m)');
    expect(8000 / 4.448222).toBeCloseTo(1798.5, 1); // OSHA 1,800 lbf ≈ 8 kN
  });

  it('q2: 120° → 1.0배 · 오답 0.5(0°) · 0.577(60°) · 2.0(무게 ÷ 0.5)', () => {
    const q = quiz(l, 'SF09-q2');
    expect(correct(q)).toBe('1.0배');
    expect(leg(1, 0)).toBeCloseTo(0.5, 12); expect(q.options[0].text).toBe('0.5배');
    expect(leg(1, 60).toFixed(3)).toBe('0.577'); expect(q.options[1].text).toBe('0.577배');
    expect(1 / 0.5).toBe(2); expect(q.options[3].text).toBe('2.0배');
  });

  it('q4: 300 kg·90° → 150 ÷ 0.707 ≈ 212 · 오답 150 · 173.2(60°) · 300(120°)', () => {
    const q = quiz(l, 'SF09-q4');
    expect(Math.round(150 / 0.707)).toBe(212); expect(Math.round(leg(300, 90))).toBe(212);
    expect(correct(q)).toBe('약 212 kgf');
    expect(q.options[0].text).toBe('150 kgf');
    expect(leg(300, 60).toFixed(1)).toBe('173.2'); expect((150 / 0.866).toFixed(1)).toBe('173.2'); expect(q.options[1].text).toBe('173.2 kgf');
    expect(leg(300, 120)).toBeCloseTo(300, 9); expect(q.options[3].text).toBe('300 kgf');
  });

  it('q5: (200−20)/(50−20) = 6 → 1.5 × ln 6 = 2.69 h · 오답 2.08(주변 무시) · 9.0(ln 없음) · 1.5(τ)', () => {
    const q = quiz(l, 'SF09-q5');
    expect(180 / 30).toBe(6);
    expect(Math.log(6).toFixed(3)).toBe('1.792');
    expect((1.5 * Math.log(6)).toFixed(2)).toBe('2.69');
    expect(correct(q)).toBe('약 2.69 h');
    expect(Math.log(4).toFixed(3)).toBe('1.386'); expect((1.5 * Math.log(4)).toFixed(2)).toBe('2.08');
    expect(q.options[1].text).toBe('약 2.08 h');
    expect(1.5 * 6).toBe(9); expect(q.options[2].text).toBe('9.0 h');
    expect(Math.round(180 * Math.exp(-1))).toBe(66); // τ 뒤 온도 차 약 66 °C
    expect(q.options[3].why).toContain('약 66 °C 차');
  });
});

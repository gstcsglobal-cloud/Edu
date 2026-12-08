import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN04');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const G = 9.80665;          // 표준 중력 가속도(정의값)
const PATM = 101.325;       // 표준 대기압 kPa
const rgh = (rho: number, hMm: number) => rho * G * (hMm / 1000);

describe('IN04 압력 측정 — 숫자 검산', () => {
  it('절대 = 게이지 + 대기압: −150 Pa → 101.175 kPa · q2 200 kPa → 301.3 kPa(오답 98.7)', () => {
    expect(f(PATM - 0.150, 3)).toBe('101.175');
    has(text(card(l, '게이지·절대·차압')), '101.325 − 0.150 = **101.175 kPa**');
    expect(f(200 + PATM, 1)).toBe('301.3');
    expect(correct(quiz(l, 'IN04-q2'))).toBe('약 301.3 kPa');
    expect(f(200 - PATM, 1)).toBe('98.7'); expect(opt('IN04-q2', 0)).toBe('약 98.7 kPa');
    has(quiz(l, 'IN04-q1').options[1].why, '101.175 kPa');
  });

  it('액주계: 1 mmH2O = 9.80665 Pa, 15 mm ≈ 147.1 Pa, −150 Pa ≈ −15 mmH2O, 수은 약 13.6배', () => {
    expect(f(rgh(1000, 1), 5)).toBe('9.80665');
    expect(f(rgh(1000, 15), 1)).toBe('147.1');
    expect(f(150 / rgh(1000, 1), 0)).toBe('15');
    expect(f(13595 / 1000, 1)).toBe('13.6');   // 수은 0 °C 13,595 kg/m³ / 물 1,000
    const c = text(card(l, '액주계'));
    for (const s of ['**147.1 Pa**', '**1 mmH2O = 9.80665 Pa ≈ 9.8 Pa**', '−15 mmH2O']) has(c, s);
    has(why, '약 13.6배'); has(why, '약 998 kg/m³'); has(why, '약 0.2 %');
    expect(f((1 - 998 / 1000) * 100, 1)).toBe('0.2');
  });

  it('풀이 ①: 25 mm → 245.2 Pa, 절대 101.080 kPa, 998 kg/m³ → 244.7 Pa', () => {
    expect(f(rgh(1000, 25), 1)).toBe('245.2');
    expect(f(PATM - rgh(1000, 25) / 1000, 3)).toBe('101.080');
    expect(f(rgh(998, 25), 1)).toBe('244.7');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['≈ 245.2 Pa', '−245.2 Pa = −25 mmH2O', '≈ 101.080 kPa', '≈ 244.7 Pa', '0.2 %']) has(c, s);
  });

  it('q4: 40 mm → 392.3 Pa · 오답 39.2(4 mm) · 3,923(0.4 m) · 40', () => {
    expect(f(rgh(1000, 40), 1)).toBe('392.3');
    expect(correct(quiz(l, 'IN04-q4'))).toBe('약 392 Pa');
    has(quiz(l, 'IN04-q4').options[1].why, '392.3 Pa');
    expect(f(rgh(1000, 4), 1)).toBe('39.2'); expect(opt('IN04-q4', 0)).toBe('약 39.2 Pa');
    expect(f(rgh(1000, 400), 0)).toBe('3923'); expect(opt('IN04-q4', 2)).toBe('약 3,923 Pa');
  });

  it('풀이 ②·q6: 물 30 mm = 294.2 Pa = 0~500 Pa 의 58.8 %, 실제 400 → 지시 105.8 · 오답 6 % · 590 %', () => {
    const e = rgh(1000, 30);
    expect(f(e, 1)).toBe('294.2');
    expect(f((e / 500) * 100, 1)).toBe('58.8');
    expect(f(400 - e, 1)).toBe('105.8');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['≈ 294.2 Pa', '≈ 58.8 %', '≈ 105.8 Pa']) has(c, s);
    expect(correct(quiz(l, 'IN04-q6'))).toBe('약 59 %');
    expect(f((30 / 500) * 100, 0)).toBe('6'); expect(opt('IN04-q6', 0)).toBe('약 6 %');
    expect(f((rgh(1000, 300) / 500) * 100, 0)).toBe('588'); expect(opt('IN04-q6', 2)).toBe('약 590 %');
  });
});

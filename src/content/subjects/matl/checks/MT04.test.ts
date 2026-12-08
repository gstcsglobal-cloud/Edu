// MT04 열처리 — 가열 온도·침탄 깊이·뜨임 변수를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc } from './_mt';

const { L, has } = lessonText('MT04');
const K = (c: number) => c + 273.15;
/** 홀로몬–재피: 같은 P 를 주는 시간(h) — C = 20 */
const hjTime = (T1c: number, t1h: number, T2c: number) => 10 ** ((K(T1c) * (20 + Math.log10(t1h))) / K(T2c) - 20);

describe('MT04 숫자 검산', () => {
  it('과공석강 담금질 = A1 727 + 30~50 → 757~777 °C · q4 오답 677~697 / 942~962 / 1,177~1,197', () => {
    expect([727 + 30, 727 + 50]).toEqual([757, 777]);
    has('727 + 30~50 = **757~777 °C**');
    const q = quiz(L, 'MT04-q4');
    expect(correct(q)).toBe(`${727 + 30}~${727 + 50} °C`);
    expect(q.options.map((o) => o.text)).toEqual([
      `${727 - 50}~${727 - 30} °C`,
      `${727 + 30}~${727 + 50} °C`,
      `${912 + 30}~${912 + 50} °C`,
      `${fc(1147 + 30)}~${fc(1147 + 50)} °C`,
    ]);
  });

  it('풀이 ① 침탄: 4 h → 1.0 mm, 1.5 mm 는 4 × 1.5² = 9 h, 2.0 mm 는 16 h · q5 오답 8 / 5.7 / 32', () => {
    const t = (depth: number) => 4 * (depth / 1.0) ** 2;
    expect(1.5 ** 2).toBe(2.25);
    expect(t(1.5)).toBe(9);
    expect(t(2.0)).toBe(16);
    const tx = text(card(L, '침탄 깊이는 시간의 제곱근'));
    for (const s of ['1.5² = 2.25', '4 h × 2.25 = 9 h', '6 h', '16 h']) expect(tx).toContain(s);
    const q = quiz(L, 'MT04-q5');
    expect(correct(q)).toBe('16시간');
    expect(4 * 2).toBe(8);
    expect((4 * Math.SQRT2).toFixed(1)).toBe('5.7');
    expect(4 * 2 ** 3).toBe(32);
    expect(q.options.map((o) => o.text)).toEqual(['8시간', '약 5.7시간', '16시간', '32시간']);
  });

  it('풀이 ② 홀로몬–재피: 600 °C 1 h → P 17,463, 650 °C 에서 log t = −1.083, 0.0826 h ≈ 5.0분', () => {
    const P = K(600) * 20;
    expect(fc(P, 0)).toBe('17,463');
    expect((P / K(650)).toFixed(3)).toBe('18.917');
    expect((P / K(650) - 20).toFixed(3)).toBe('-1.083');
    const th = hjTime(600, 1, 650);
    expect(th.toFixed(4)).toBe('0.0826');
    expect((th * 60).toFixed(1)).toBe('5.0');
    const tx = text(card(L, '홀로몬–재피'));
    for (const s of ['873.15', '17,463', '923.15', '18.917', '−1.083', '0.0826 h', '약 5.0분']) expect(tx).toContain(s);
  });

  it('q7 550 °C: 17,463 ÷ 823.15 = 21.215 → t ≈ 16.4 h · 오답 °C 그대로 66 h', () => {
    const q = quiz(L, 'MT04-q7');
    const P = K(600) * 20;
    expect((P / K(550)).toFixed(3)).toBe('21.215');
    const t = hjTime(600, 1, 550);
    expect(t.toFixed(1)).toBe('16.4');
    expect(correct(q)).toBe('약 16시간');
    expect(q.options[2].why).toContain('16.4 h');
    const wrong = (600 * 20) / 550;
    expect(wrong.toFixed(2)).toBe('21.82');
    expect((10 ** (wrong - 20)).toFixed(0)).toBe('66');
    expect(q.options[0].text).toBe('약 66시간');
    expect(q.options[0].why).toContain('21.82');
  });

  it('스테인리스: C ≤ 0.08 % (304) · ≤ 0.03 % (L) · 예민화 450~850 °C · Cr ≥ 10.5 % · 시그마 600~900 °C', () => {
    for (const s of ['0.03 % 이하', '0.08 % 이하', '약 450~850 °C', '**10.5 % 이상**', '약 600~900 °C', '약 1,000~1,100 °C']) has(s);
    expect(0.03).toBeLessThan(0.08);
  });

  it('뜨임·표면 경화 온도 범위 표기', () => {
    for (const s of ['약 150~200 °C', '약 400~650 °C', '약 250~400 °C', '약 450~600 °C', '약 900~950 °C', '약 500~550 °C', '약 600~650 °C']) has(s);
  });
});

// MT02 기계적 성질 — 경도·충격·볼트 등급 숫자를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc } from './_mt';

const { L, has } = lessonText('MT02');
const HB = (F: number, D: number, d: number) => (2 * F) / (Math.PI * D * (D - Math.sqrt(D * D - d * d)));

describe('MT02 숫자 검산', () => {
  it('풀이 ① 브리넬: 3,000 kgf · D 10 · d 4.0 → 228.8 ≈ 229, 인장 강도 3.45 × 228.8 ≈ 789 → 약 790 MPa', () => {
    expect(10 ** 2 - 4.0 ** 2).toBe(84);
    expect(Math.sqrt(84).toFixed(5)).toBe('9.16515');
    expect((10 - Math.sqrt(84)).toFixed(5)).toBe('0.83485');
    expect((Math.PI * 10 * (10 - Math.sqrt(84))).toFixed(3)).toBe('26.228');
    expect((6000 / 26.228).toFixed(1)).toBe('228.8');
    const hb = HB(3000, 10, 4.0);
    expect(hb.toFixed(1)).toBe('228.8');
    expect(hb.toFixed(0)).toBe('229');
    expect((3.45 * hb).toFixed(0)).toBe('789');
    expect((3.45 * 228.8).toFixed(0)).toBe('789');
    expect(Math.round((3.45 * hb) / 10) * 10).toBe(790);
    const t = text(card(L, '브리넬 경도와 인장 강도'));
    for (const s of ['100 − 16 = 84', '9.16515', '0.83485', '26.228', '228.8 ≈ 229', '3.45 × 228.8', '789 MPa', '약 790 MPa']) expect(t).toContain(s);
  });

  it('q4 브리넬 오답: 2 빠뜨림 114 · d 대신 d를 √ 안에 945 · 공 단면적 38', () => {
    const q = quiz(L, 'MT02-q4');
    expect(correct(q)).toBe(`약 ${HB(3000, 10, 4).toFixed(0)}`);
    expect((HB(3000, 10, 4) / 2).toFixed(0)).toBe('114');
    expect(((2 * 3000) / (Math.PI * 10 * (10 - Math.sqrt(100 - 4)))).toFixed(0)).toBe('945');
    expect((3000 / ((Math.PI * 10 ** 2) / 4)).toFixed(0)).toBe('38');
    expect(((Math.PI * 100) / 4).toFixed(1)).toBe('78.5');
    expect(q.options.map((o) => o.text)).toEqual(['약 38', '약 114', '약 229', '약 945']);
  });

  it('비커스: 2 sin 68° = 1.8544 · q5 30 kgf, d 0.50 → 223 · 오답 14 / 111 / 120', () => {
    expect((2 * Math.sin((68 * Math.PI) / 180)).toFixed(4)).toBe('1.8544');
    const hv = (1.8544 * 30) / 0.5 ** 2;
    expect(hv.toFixed(0)).toBe('223');
    expect((1.8544 * 30).toFixed(2)).toBe('55.63');
    const q = quiz(L, 'MT02-q5');
    expect(correct(q)).toBe('약 223');
    expect((1.8544 * 30 * 0.25).toFixed(0)).toBe('14');
    expect(((1.8544 * 30) / 0.5).toFixed(0)).toBe('111');
    expect(30 / 0.25).toBe(120);
    expect(q.options.map((o) => o.text)).toEqual(['약 14', '약 111', '약 120', '약 223']);
    has('136°'); has('68°는 136°의 절반');
  });

  it('q6 샤르피 E = W(h₁ − h₂) = 250 × 0.5 = 125 J · 오답 175 / 300 / 475', () => {
    const q = quiz(L, 'MT02-q6');
    expect(250 * (1.2 - 0.7)).toBeCloseTo(125, 9);
    expect(correct(q)).toBe('125 J');
    expect(250 * 0.7).toBeCloseTo(175, 9);
    expect(250 * 1.2).toBeCloseTo(300, 9);
    expect(250 * (1.2 + 0.7)).toBeCloseTo(475, 9);
    expect(q.options.map((o) => o.text)).toEqual(['125 J', '175 J', '300 J', '475 J']);
  });

  it('볼트 강도 구분(ISO 898-1): 10.9 → 1,000 / 900 MPa · q3 오답 109 / 1,000 / 1,090', () => {
    expect(10 * 100).toBe(1000);
    expect(1000 * 0.9).toBe(900);
    has('10.9 → **1,000 MPa**'); has('1,000 × 0.9 = **900 MPa**');
    const q = quiz(L, 'MT02-q3');
    expect(correct(q)).toBe('900 MPa');
    expect(q.options.map((o) => o.text)).toEqual(['109 MPa', '900 MPa', `${fc(1000)} MPa`, `${fc(1000 + 90)} MPa`]);
  });

  it('1 kgf = 9.80665 N → 3,000 kgf = 29.42 kN · 사과 0.102 kg ≈ 1 N · 250 MPa → 1 mm² 에 약 25 kg', () => {
    expect(((3000 * 9.80665) / 1000).toFixed(2)).toBe('29.42');
    has('3,000 kgf(29.42 kN)');
    expect((0.102 * 9.81).toFixed(2)).toBe('1.00');
    expect((250 / 9.81).toFixed(0)).toBe('25');
    has('0.102 kg × 9.81 m/s² ≈ 1 N'); has('약 25 kg');
  });

  it('HRC 150 kgf · HRB 100 kgf · ASTM E140 · 3.45 × HB', () => {
    for (const s of ['150 kgf', '100 kgf', 'ASTM E140', '3.45 × HB']) has(s);
  });
});

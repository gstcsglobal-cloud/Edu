// MT09 배관·탱크용 플라스틱 — 불소 무게 %·감소 계수·여유 배수를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, AW } from './_mt';

const { L, has } = lessonText('MT09');
const H = 1.008, F = 18.998; // IUPAC 2021 약식값

describe('MT09 숫자 검산', () => {
  it('불소 무게 %: PVDF 64.034 g/mol → 59.3 % · PTFE 100.014 g/mol → 76.0 %', () => {
    const pvdf = 2 * AW.C + 2 * H + 2 * F;
    const ptfe = 2 * AW.C + 4 * F;
    expect(pvdf.toFixed(3)).toBe('64.034');
    expect((2 * F).toFixed(3)).toBe('37.996');
    expect(((2 * F) / pvdf * 100).toFixed(1)).toBe('59.3');
    expect(ptfe.toFixed(3)).toBe('100.014');
    expect((4 * F).toFixed(3)).toBe('75.992');
    expect(((4 * F) / ptfe * 100).toFixed(1)).toBe('76.0');
    const tx = text(card(L, '불소 수지 사다리'));
    for (const s of ['2 × 12.011 + 2 × 1.008 + 2 × 18.998 = 64.034 g/mol → 37.996 ÷ 64.034 = 59.3 %', '2 × 12.011 + 4 × 18.998 = 100.014 g/mol → 75.992 ÷ 100.014 = 76.0 %']) expect(tx).toContain(s);
  });

  it('PVDF PN 16 × 0.55 = 8.8 bar (기초 카드)', () => {
    expect((16 * 0.55).toFixed(1)).toBe('8.8');
    has('16 bar × 0.55 = **8.8 bar**');
  });

  it('풀이 ①: PP 5.0 bar·1.25배, PVDF 9.6 bar·2.4배, 함정 2.5배', () => {
    expect((10 * 0.5).toFixed(1)).toBe('5.0');
    expect(5.0 / 4).toBe(1.25);
    expect((16 * 0.6).toFixed(1)).toBe('9.6');
    expect((9.6 / 4).toFixed(1)).toBe('2.4');
    expect(10 / 4).toBe(2.5);
    const tx = text(card(L, '70 °C·4 bar'));
    for (const s of ['10 bar × 0.50 = 5.0 bar ≥ 4 bar → 통과, 여유 5.0 ÷ 4 = 1.25배', '16 bar × 0.60 = 9.6 bar ≥ 4 bar → 통과, 여유 9.6 ÷ 4 = 2.4배', 'PP 10 bar ÷ 4 = 2.5배', 'PVC 한계 약 60 °C < 최고 70 °C']) expect(tx).toContain(s);
  });

  it('풀이 ②: × 가 없는 재질은 PFA 하나뿐', () => {
    const tx = text(card(L, '가상 내약품성 표'));
    const rows = ['PVC', 'PP', 'PVDF', 'PFA'].map((m) => tx.split('\n').find((l) => l.startsWith(`- ${m}:`)) ?? '');
    const ok = rows.filter((r) => r && !r.includes('×')).map((r) => r.slice(2, r.indexOf(':')));
    expect(ok).toEqual(['PFA']);
  });

  it('q4: 10 × 0.45 = 4.5 < 5 · 오답 5.5 / 22.2', () => {
    expect((10 * 0.45).toFixed(1)).toBe('4.5');
    expect(10 * 0.45 < 5).toBe(true);
    expect((10 * (1 - 0.45)).toFixed(1)).toBe('5.5');
    expect((10 / 0.45).toFixed(1)).toBe('22.2');
    const q = quiz(L, 'MT09-q4');
    expect(correct(q)).toBe('견디지 못한다 — 10 × 0.45 = 4.5 bar < 5 bar');
    expect(q.options[2].text).toContain('10 × (1 − 0.45) = 5.5 bar');
    expect(q.options[3].text).toContain('10 ÷ 0.45 = 22.2 bar');
  });

  it('산소 지수·온도 표기: PP 약 17~18 < 공기 21 · 대략 온도', () => {
    expect(18 < 20.95).toBe(true);
    for (const s of ['**PP**: 약 17~18', '**약 60 °C**', '**약 90 °C**', '**약 80~100 °C**', '**약 120~140 °C**', '**약 200~260 °C**', '56.7 %']) has(s);
  });
});

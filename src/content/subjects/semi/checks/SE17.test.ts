// SE17 숫자 검산 — SS 무게법 · 부하량(mg/L × m³/일 = g/일) · 흡광 검량선 · 중복 시료 · 첨가 회수율
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE17');
const why = (id: string, i: number) => quiz(L, id).options[i].why;
/** SS(mg/L) = (W₂ − W₁)[g] × 1,000 mg/g × 1,000 mL/L ÷ V[mL] */
const ss = (w1: number, w2: number, vmL: number) => ((w2 - w1) * 1000 * 1000) / vmL;
/** 부하량 g/일 = mg/L × m³/일 × 1,000 L/m³ ÷ 1,000 mg/g */
const load_ = (mgL: number, m3d: number) => (mgL * m3d * 1000) / 1000;
const recovery = (before: number, after: number, added: number) => ((after - before) / added) * 100;

describe('SE17 배수 측정과 수질 항목', () => {
  it('공식 카드: SS 0.1250 → 0.1312 g, 200 mL → 6.2 mg → 31 mg/L · F 15 mg/L × 20 m³/일 = 300 g/일', () => {
    expect(((0.1312 - 0.125) * 1000).toFixed(1)).toBe('6.2');
    expect(ss(0.125, 0.1312, 200).toFixed(0)).toBe('31');
    expect(load_(15, 20)).toBe(300);
    expect(15 * 20000).toBe(300000);
    const b = card(L, '두 가지 계산').body;
    expect(b).toContain('W₁ 0.1250 g, W₂ 0.1312 g, V 200 mL → 차이 6.2 mg → 6.2 × 1,000 ÷ 200 = **31 mg/L**');
    expect(b).toContain('15 × 20 = **300 g/일**(0.3 kg/일)');
    const w = JSON.stringify(card(L, '두 가지 계산').whys);
    expect(w).toContain('15 mg/L × 20,000 L/일 = 300,000 mg/일 = 300 g/일');
    expect(w).toContain('200 mL 에 6.2 mg 이면 1 L 에는 5배인 31 mg');
  });

  it('풀이 ①: 기울기 0.180 · 네 점 직선 · 0.237 → 1.25 → 12.5 mg/L · 함정 13.2·1.25', () => {
    const pts: [number, number][] = [[0, 0.012], [0.5, 0.102], [1.0, 0.192], [1.5, 0.282]];
    const slope = (0.282 - 0.012) / 1.5;
    expect(slope.toFixed(3)).toBe('0.180');
    for (const [c, a] of pts) expect(0.012 + slope * c).toBeCloseTo(a, 10);
    // 최소제곱으로 구해도 같은 직선
    const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0);
    const sxx = pts.reduce((s, p) => s + p[0] * p[0], 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0);
    const m = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    expect(m).toBeCloseTo(0.18, 10);
    expect((sy - m * sx) / n).toBeCloseTo(0.012, 10);
    const c = (0.237 - 0.012) / 0.18;
    expect(c.toFixed(2)).toBe('1.25');
    expect((c * 10).toFixed(1)).toBe('12.5');
    expect(((0.237 / 0.18) * 10).toFixed(1)).toBe('13.2');
    const t = text(card(L, '풀이 ①'));
    for (const s of ['(0.282 − 0.012) ÷ (1.50 − 0) = 0.270 ÷ 1.50 = 0.180', '0.012 + 0.180 × 0.50 = 0.102 ✓', 'C = (0.237 − 0.012) ÷ 0.180 = 0.225 ÷ 0.180 = 1.25 mg/L', '1.25 × 10 = 12.5 mg/L', '0.237 ÷ 0.180 × 10 ≈ 13.2 mg/L'])
      expect(t).toContain(s);
  });

  it('풀이 ②: 평균 13.0 · 상대 차이 7.7 % · 회수율 90 % · 회수율 why 의 «0.9 만큼»', () => {
    expect((12.5 + 13.5) / 2).toBe(13);
    expect(((Math.abs(12.5 - 13.5) / 13) * 100).toFixed(1)).toBe('7.7');
    expect(recovery(2.0, 2.9, 1.0).toFixed(0)).toBe('90');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['(12.5 + 13.5) ÷ 2 = 13.0 mg/L', '|12.5 − 13.5| ÷ 13.0 × 100 ≈ 7.7 %', '(2.9 − 2.0) ÷ 1.0 × 100 = 90 %'])
      expect(t).toContain(s);
    expect(JSON.stringify(card(L, '풀이 ②').whys)).toContain('0.9 만큼만');
  });

  it('q3: 300 g/일 (오답 0.3·1.33·300 kg) · q4: 4.5 mg → 18 mg/L (오답 4.5·1.8·180)', () => {
    expect(correct(quiz(L, 'SE17-q3'))).toBe('300 g/일');
    expect((15 * 20) / 1000).toBe(0.3); // m³ 를 L 로 안 바꾸면 300 mg = 0.3 g
    expect((20 / 15).toFixed(2)).toBe('1.33');
    expect(why('SE17-q3', 3)).toContain('15 mg/L × 20,000 L/일 = 300,000 mg/일 = 300 g/일');
    expect(((0.1225 - 0.118) * 1000).toFixed(1)).toBe('4.5');
    expect(ss(0.118, 0.1225, 250).toFixed(0)).toBe('18');
    expect(((4.5 * 100) / 250).toFixed(1)).toBe('1.8');
    expect(((4.5 * 10000) / 250).toFixed(0)).toBe('180');
    expect(correct(quiz(L, 'SE17-q4'))).toBe('18 mg/L');
    expect(why('SE17-q4', 0)).toContain('4.5 mg × 1,000 ÷ 250 = 18 mg/L');
  });

  it('q5: (4.6 − 3.0) ÷ 2.0 = 80 % (오답 153·92·65) · q6: (0.290 − 0.010) ÷ 0.200 × 5 = 7.00 (오답 1.40·7.25·1.45)', () => {
    expect(recovery(3.0, 4.6, 2.0).toFixed(0)).toBe('80');
    expect(((4.6 / 3.0) * 100).toFixed(0)).toBe('153');
    expect(((4.6 / 5.0) * 100).toFixed(0)).toBe('92');
    expect(((3.0 / 4.6) * 100).toFixed(0)).toBe('65');
    expect(correct(quiz(L, 'SE17-q5'))).toBe('80 %');
    const c = (0.29 - 0.01) / 0.2;
    expect(c.toFixed(2)).toBe('1.40');
    expect((c * 5).toFixed(2)).toBe('7.00');
    expect(((0.29 / 0.2) * 5).toFixed(2)).toBe('7.25');
    expect((0.29 / 0.2).toFixed(2)).toBe('1.45');
    expect(correct(quiz(L, 'SE17-q6'))).toBe('7.00 mg/L');
  });

  it('방향 검사: 고염 COD 는 «높게» · 전체 F ≥ 자유 F⁻ · 불소 시료는 폴리에틸렌', () => {
    expect(correct(quiz(L, 'SE17-q8'))).toContain('높게 보일 수');
    expect(why('SE17-q8', 1)).toContain('거꾸로');
    expect(card(L, '숫자의 «자격»').body).toContain('COD 를 실제보다 **높게**');
    expect(correct(quiz(L, 'SE17-q2'))).toBe('폴리에틸렌 병');
    expect(JSON.stringify(card(L, '누가 틀렸나').whys)).toContain('같거나 커요');
  });
});

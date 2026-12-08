// MT01 결합과 결정 구조 — 본문·풀이·퀴즈·«왜?»의 숫자를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, NA, AW } from './_mt';

const { L, has } = lessonText('MT01');

describe('MT01 숫자 검산', () => {
  it('한 칸 속 원자 수: BCC 8×1/8 + 1 = 2, FCC 8×1/8 + 6×1/2 = 4 · q4 오답 2 / 14 / 8', () => {
    expect(8 / 8 + 1).toBe(2);
    expect(8 / 8 + 6 / 2).toBe(4);
    has('8 × 1/8 + 가운데 1 = **2개**'); has('8 × 1/8 + 면 6 × 1/2 = **4개**');
    const q = quiz(L, 'MT01-q4');
    expect(correct(q)).toBe('4개');
    expect(q.options.map((o) => o.text)).toEqual(['2개', '4개', `${8 + 6}개`, '8개']);
  });

  it('채움 비율: BCC π√3/8 = 0.68, FCC π/(3√2) = 0.74 · 이웃 8 / 12', () => {
    const bcc = (Math.PI * Math.sqrt(3)) / 8;
    const fcc = Math.PI / (3 * Math.SQRT2);
    expect(bcc.toFixed(2)).toBe('0.68');
    expect(fcc.toFixed(2)).toBe('0.74');
    // a = 4R/√3 (BCC), a = 2√2 R (FCC) 에서 직접
    const R = 1;
    expect(((2 * (4 / 3) * Math.PI * R ** 3) / ((4 * R) / Math.sqrt(3)) ** 3).toFixed(4)).toBe(bcc.toFixed(4));
    expect(((4 * (4 / 3) * Math.PI * R ** 3) / (2 * Math.SQRT2 * R) ** 3).toFixed(4)).toBe(fcc.toFixed(4));
    has('BCC **0.68**, FCC **0.74**'); has('BCC 약 **68 %**, FCC·HCP 약 **74 %**');
    has('BCC **8개**, FCC·HCP **12개**');
  });

  it('풀이 ① 철의 밀도: a = 0.2866 nm, 2 × 55.845 ÷ (a³ N_A) = 7.88 g/cm³', () => {
    const a = 0.2866e-7; // cm
    const a3 = a ** 3;
    expect(a3.toExponential(3)).toBe('2.354e-23');
    expect((2 * AW.Fe).toFixed(2)).toBe('111.69');
    expect((a3 * NA).toFixed(2)).toBe('14.18');
    const rho = (2 * AW.Fe) / (a3 * NA);
    expect(rho.toFixed(2)).toBe('7.88');
    const t = text(card(L, '철의 밀도'));
    for (const s of ['0.2866', '111.69', '2.354 × 10⁻²³ cm³', '14.18', '7.88 g/cm³', '7.87 g/cm³']) expect(t).toContain(s);
    // 원자 반지름 0.1241 nm 로 a = 4R/√3 = 0.2866 nm (일관성)
    expect(((4 * 0.1241) / Math.sqrt(3)).toFixed(4)).toBe('0.2866');
  });

  it('풀이 ② · q5 홀–페치: 70 + 0.74/√d — 100 µm 144, 25 µm 218 · 오답 µm 그대로 70.1, 선형 366', () => {
    const hp = (dm: number) => 70 + 0.74 / Math.sqrt(dm);
    expect(1 / Math.sqrt(1e-4)).toBeCloseTo(100, 9);
    expect(1 / Math.sqrt(2.5e-5)).toBeCloseTo(200, 9);
    expect(hp(1e-4).toFixed(0)).toBe('144');
    expect(hp(2.5e-5).toFixed(0)).toBe('218');
    const t = text(card(L, '얼마나 강해지나'));
    for (const s of ['100 m^-½', '200 m^-½', '= 144 MPa', '= 218 MPa', '74 → 148 MPa']) expect(t).toContain(s);
    const q = quiz(L, 'MT01-q5');
    expect(correct(q)).toBe('218 MPa');
    expect((70 + 0.74 / Math.sqrt(25)).toFixed(1)).toBe('70.1');
    expect(q.options[0].why).toContain('70.1');
    expect(70 + 0.74 * 100 * 4).toBe(366);
    expect(q.options[3].text).toBe('366 MPa');
  });

  it('철의 변태 온도 912 · 1,394 · 1,538 °C, LNG −162 °C, 액체 질소 약 −196 °C', () => {
    for (const s of ['**912 °C**', '**912 ~ 1,394 °C**', '**1,394 ~ 1,538 °C**', '1,538 °C에서 녹아요', '약 −162 °C', '약 −196 °C']) has(s);
    expect(912).toBeLessThan(1394);
  });

  it('«왜?»: 전위 밀도 10⁵~10⁶ /mm² → 1 cm³ 에 100~1,000 km', () => {
    const perCm3 = (perMm2: number) => perMm2 * 100; // /mm² × 100 mm²/cm² = cm/cm³
    const km = (perMm2: number) => (perCm3(perMm2) / 1e5); // cm → km
    expect(km(1e5)).toBe(100);
    expect(km(1e6)).toBe(1000);
    has('10⁵~10⁶ 개'); has('**약 100~1,000 km**');
  });

  it('«왜?»: 전기음성도 Na 0.93 · Cl 3.16 · F 3.98 (폴링, chem L16 과 같은 글자)', () => {
    has('Na(0.93)와 Cl(3.16)'); has('F 3.98');
  });

  it('케플러: π/√18 = 0.7405 ≈ 74 %, 1611 → 1998 «400년 가까이»', () => {
    expect((Math.PI / Math.sqrt(18)).toFixed(4)).toBe('0.7405');
    expect(1998 - 1611).toBeGreaterThan(380);
    expect(1998 - 1611).toBeLessThan(400);
    has('1998년'); has('2005년 논문, 2014년 컴퓨터 형식 검증');
  });
});

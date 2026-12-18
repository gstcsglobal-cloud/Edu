// 결정 구조 3D — MT01 카드·정리·풀이 ① 의 숫자를 모듈이 기하에서 그대로 다시 내는지 본다.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CRYSTALS, HCP_CA, coordination, countAtoms, cubicDensity, packing, rotate, sites } from './crystal';

const MT01 = readFileSync(new URL('../../content/subjects/matl/lessons/MT01.json', import.meta.url), 'utf8');

describe('crystal — MT01', () => {
  it('칸 속 원자 수: BCC 2 · FCC 4 (레슨 «상자 안 원자 세기») · HCP 육각기둥 6', () => {
    expect(countAtoms('bcc').n).toBeCloseTo(2, 12);
    expect(countAtoms('fcc').n).toBeCloseTo(4, 12);
    expect(countAtoms('hcp').n).toBeCloseTo(6, 12);
    expect(MT01).toContain('꼭짓점 8 × 1/8 + 가운데 1 = **2개**');
    expect(MT01).toContain('꼭짓점 8 × 1/8 + 면 6 × 1/2 = **4개**');
  });

  it('맞닿는 이웃 수: BCC 8 · FCC 12 · HCP 12 — 격자를 깔고 실제로 센다', () => {
    expect(coordination('bcc')).toMatchObject({ n: 8 });
    expect(coordination('bcc').d).toBeCloseTo(Math.sqrt(3) / 2, 12);
    expect(coordination('fcc')).toMatchObject({ n: 12 });
    expect(coordination('fcc').d).toBeCloseTo(Math.SQRT2 / 2, 12);
    expect(coordination('hcp')).toMatchObject({ n: 12 });
    expect(coordination('hcp').d).toBeCloseTo(1, 12);
    expect(MT01).toContain('BCC **8개**, FCC·HCP **12개**');
  });

  it('채움 비율: BCC 0.68 · FCC 0.74 · HCP 0.74 (= π√3/8, π/(3√2))', () => {
    expect(packing('bcc')).toBeCloseTo((Math.PI * Math.sqrt(3)) / 8, 12);
    expect(packing('fcc')).toBeCloseTo(Math.PI / (3 * Math.SQRT2), 12);
    expect(packing('hcp')).toBeCloseTo(packing('fcc'), 12);
    expect(packing('bcc').toFixed(2)).toBe('0.68');
    expect(packing('fcc').toFixed(2)).toBe('0.74');
    expect(packing('hcp').toFixed(2)).toBe('0.74');
    expect(MT01).toContain('BCC **0.68**, FCC **0.74**');
    expect(MT01).toContain('BCC 약 **68 %**, FCC·HCP 약 **74 %**');
  });

  it('HCP 그림의 가운데 판 원자는 위·아래 판 꼭짓점과 정확히 맞닿는다(이상적 c/a)', () => {
    expect(HCP_CA).toBeCloseTo(1.633, 3);
    const s = sites('hcp');
    const mid = s.filter((x) => x.role === 'inside');
    const corner = s.filter((x) => x.role === 'corner' && x.p[2] === 0);
    const dmin = Math.min(...mid.flatMap((m) => corner.map((c) => Math.hypot(m.p[0] - c.p[0], m.p[1] - c.p[1], m.p[2] - c.p[2]))));
    expect(dmin).toBeCloseTo(1, 12);
  });

  it('풀이 ① 철 BCC a = 0.2866 nm, M 55.845 → 약 7.88 g/cm³', () => {
    const r = cubicDensity('bcc', 0.2866, 55.845);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.rho.toFixed(2)).toBe('7.88');
    expect(r.V).toBeCloseTo(2.354e-23, 26);
    expect(r.steps.join('\n')).toContain('8 × 1/8 + 1 = 2개');
    expect(MT01).toContain('0.2866 nm');
    expect(MT01).toContain('7.88 g/cm³');
    expect(cubicDensity('hcp', 0.3, 47.867).ok).toBe(false);
    expect(cubicDensity('fcc', 0, 63.546).ok).toBe(false);
  });

  it('금속 예는 레슨이 든 것만', () => {
    for (const m of ['크롬', '몰리브덴', '텅스텐', '니켈', '구리', '알루미늄', '티타늄', '마그네슘', '아연']) expect(MT01).toContain(m);
    expect(CRYSTALS.bcc.metals.join()).toContain('912 °C');
    expect(CRYSTALS.fcc.metals.join()).toContain('1,394 °C');
    expect(MT01).toContain('**912 ~ 1,394 °C**: FCC');
  });

  it('돌리기는 거리를 바꾸지 않는다', () => {
    const a = rotate([1, 0.5, -0.3], 37, -52), b = rotate([0, 0.2, 0.9], 37, -52);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeCloseTo(Math.hypot(1, 0.3, -1.2), 12);
  });
});

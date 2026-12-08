import { describe, expect, it } from 'vitest';
import { isChemToken } from './Formula';

describe('autoChem token rule', () => {
  it('keeps chemistry formulas, skips technical names that only look like formulas', () => {
    for (const t of ['CO2', 'H2O', 'NF3', 'CH4']) expect(isChemToken(t), t).toBe(true);
    for (const t of ['Pt100', 'Pt1000', 'Ni1000', 'L01', 'EL03']) expect(isChemToken(t), t).toBe(false);
  });
});

import { isChemToken as ict2 } from './Formula';
describe('반도체 가스·강의 번호', () => {
  it('WF6·AsH3 는 화학식, IN10·SF12 는 강의 번호', () => {
    expect(ict2('WF6')).toBe(true);
    expect(ict2('AsH3')).toBe(true);
    expect(ict2('SF6')).toBe(true);
    expect(ict2('IN10')).toBe(false);
    expect(ict2('SF12')).toBe(false);
  });
});

describe('강재 기호', () => {
  it('SS275·SS400 은 화학식이 아니고 C10H22 는 화학식', () => {
    expect(ict2('SS275')).toBe(false);
    expect(ict2('SS400')).toBe(false);
    expect(ict2('C10H22')).toBe(true);
  });
});

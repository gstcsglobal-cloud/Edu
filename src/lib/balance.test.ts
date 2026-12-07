import { describe, it, expect } from 'vitest';
import { parseFormula, sideTotals, isBalanced, parseEquation, elementsOf, coefGcd } from './balance';

describe('parseFormula', () => {
  it('reads simple formulas', () => {
    expect(parseFormula('CH4')).toEqual({ C: 1, H: 4 });
    expect(parseFormula('CO2')).toEqual({ C: 1, O: 2 });
    expect(parseFormula('H2O')).toEqual({ H: 2, O: 1 });
    expect(parseFormula('O2')).toEqual({ O: 2 });
    expect(parseFormula('C')).toEqual({ C: 1 });
    expect(parseFormula('NF3')).toEqual({ N: 1, F: 3 });
    expect(parseFormula('C3H8')).toEqual({ C: 3, H: 8 });
  });
  it('reads two-letter symbols and parentheses', () => {
    expect(parseFormula('NaCl')).toEqual({ Na: 1, Cl: 1 });
    expect(parseFormula('Ca(OH)2')).toEqual({ Ca: 1, O: 2, H: 2 });
  });
  it('rejects garbage', () => {
    expect(() => parseFormula('')).toThrow();
    expect(() => parseFormula('ch4')).toThrow();
    expect(() => parseFormula('Ca(OH')).toThrow();
  });
});

describe('sides and balance', () => {
  it('totals with coefficients', () => {
    expect(sideTotals([{ formula: 'CH4', coef: 1 }, { formula: 'O2', coef: 2 }])).toEqual({ C: 1, H: 4, O: 4 });
    expect(sideTotals([{ formula: 'H2O', coef: 0 }])).toEqual({});
  });
  it('CH4 + 2O2 → CO2 + 2H2O is balanced', () => {
    const { left, right } = parseEquation('CH4 + 2O2 → CO2 + 2H2O');
    expect(isBalanced(left, right)).toBe(true);
    expect(elementsOf(left, right)).toEqual(['C', 'H', 'O']);
  });
  it('all coefficient 1 is unbalanced for methane', () => {
    const { left, right } = parseEquation('CH4 + O2 → CO2 + H2O');
    expect(isBalanced(left, right)).toBe(false);
  });
  it('coefficient-1 cases', () => {
    expect(isBalanced(...pair('C + O2 → CO2'))).toBe(true);
    expect(isBalanced(...pair('C + O2 → CO'))).toBe(false);
    expect(isBalanced(...pair('H2 + O2 → H2O'))).toBe(false);
    expect(isBalanced(...pair('CO + O2 → CO2'))).toBe(false);
  });
  it('game puzzle answers are balanced', () => {
    for (const eq of ['2C + O2 → 2CO', '2CO + O2 → 2CO2', '2H2 + O2 → 2H2O', '2CH4 + 3O2 → 2CO + 4H2O', '2 CH4 + 4 O2 = 2 CO2 + 4 H2O']) {
      expect(isBalanced(...pair(eq))).toBe(true);
    }
  });
  it('zero coefficient never counts as balanced', () => {
    expect(isBalanced([{ formula: 'O2', coef: 0 }], [{ formula: 'O2', coef: 0 }])).toBe(false);
    expect(isBalanced([], [])).toBe(false);
  });
  it('gcd detects reducible coefficients', () => {
    expect(coefGcd(parseEquation('2CH4 + 4O2 → 2CO2 + 4H2O').left)).toBe(2);
    expect(coefGcd([{ formula: 'C', coef: 3 }, { formula: 'O2', coef: 2 }])).toBe(1);
  });
});

function pair(eq: string): [ReturnType<typeof parseEquation>['left'], ReturnType<typeof parseEquation>['right']] {
  const { left, right } = parseEquation(eq);
  return [left, right];
}

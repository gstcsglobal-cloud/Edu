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

import { autoChem } from './Formula';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement, Fragment } from 'react';
const html = (s: string) => renderToStaticMarkup(createElement(Fragment, null, ...autoChem(s)));
describe('본문 괄호', () => {
  it('«(SF11)» 의 닫는 괄호 때문에 강의 번호가 화학식이 되지 않는다', () => {
    expect(html('자세히는 (SF11) 참고')).not.toContain('<sub>');
    expect(html('(IN17)')).not.toContain('<sub>');
  });
  it('짝 맞는 괄호 화학식은 그대로 — Ca(OH)2', () => {
    expect(html('소석회 Ca(OH)2 투입')).toContain('<sub>');
  });
  it('괄호 안 화학식 (CO2) 도 아래첨자', () => {
    expect(html('이산화탄소(CO2)')).toContain('<sub>2</sub>');
  });
});

// 결함 카드 맞히기(MD22) — 카드가 레슨 낱말과 맞는지, 보기 섞기·채점이 바른지.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFECTS, addScore, grade, makeDeck, rng, shuffle } from './defect';

const md22 = readFileSync(new URL('../../content/subjects/mech/lessons/MD22.json', import.meta.url), 'utf8');

describe('카드 내용은 MD22 글자', () => {
  it('레슨의 결함 일곱 가지 + 변색을 모두 담는다', () => {
    const names = DEFECTS.map((d) => d.name);
    for (const n of ['기공', '언더컷', '오버랩', '균열', '융합 불량', '용입 불량', '슬래그 섞임']) expect(names).toContain(n);
    expect(new Set(DEFECTS.map((d) => d.id)).size).toBe(DEFECTS.length);
  });
  it('이름·핵심 낱말이 레슨 본문에 있다', () => {
    for (const d of DEFECTS) expect(md22).toContain(d.name.replace(/\(.*\)/, '').trim());
    for (const w of ['습기 먹은 용접봉', '보호 가스 부족', '고온 균열', '저온 균열', '피로 시작점', '무지개·갈색 띠', '부피 있는 결함', '납작한 결함', '탄소강만'])
      expect(md22).toContain(w);
  });
  it('겉/속 묶음은 레슨 결함 카드 그대로', () => {
    const inside = DEFECTS.filter((d) => d.where === '속').map((d) => d.name).sort();
    expect(inside).toEqual(['슬래그 섞임', '용입 불량', '융합 불량'].sort());
  });
  it('검사 짝: RT 는 기공·슬래그, UT 는 융합 불량·균열 (레슨 비파괴 검사 카드)', () => {
    const by = (n: string) => DEFECTS.find((d) => d.name === n)!.check ?? '';
    expect(by('기공')).toContain('RT');
    expect(by('슬래그 섞임')).toContain('RT');
    expect(by('융합 불량')).toContain('UT');
    expect(by('균열')).toContain('UT');
    expect(by('균열')).toContain('탄소강만');
  });
});

describe('보기 섞기·채점', () => {
  it('한 판에 모든 카드가 한 번씩, 보기 4개는 서로 다르고 정답을 품는다', () => {
    const deck = makeDeck(rng(42));
    expect(deck.map((q) => q.id).sort()).toEqual(DEFECTS.map((d) => d.id).sort());
    for (const q of deck) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.id);
    }
  });
  it('같은 씨앗이면 같은 판, 다른 씨앗이면 대개 다른 판', () => {
    expect(makeDeck(rng(7))).toEqual(makeDeck(rng(7)));
    expect(JSON.stringify(makeDeck(rng(7)))).not.toEqual(JSON.stringify(makeDeck(rng(8))));
  });
  it('정답 자리가 네 칸에 고루 간다(400판)', () => {
    const pos = [0, 0, 0, 0];
    for (let s = 1; s <= 400; s++) for (const q of makeDeck(rng(s))) pos[q.options.indexOf(q.id)]++;
    const total = pos.reduce((a, b) => a + b, 0);
    for (const p of pos) expect(p / total).toBeGreaterThan(0.2);
  });
  it('shuffle 은 원소를 잃지 않는다', () => {
    expect(shuffle([1, 2, 3, 4, 5], rng(3)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('채점·점수', () => {
    const q = makeDeck(rng(1))[0];
    const wrong = q.options.find((o) => o !== q.id)!;
    expect(grade(q, q.id)).toBe(true);
    expect(grade(q, wrong)).toBe(false);
    let s = { right: 0, done: 0, total: 8 };
    s = addScore(s, true); s = addScore(s, false);
    expect(s).toEqual({ right: 1, done: 2, total: 8 });
  });
});

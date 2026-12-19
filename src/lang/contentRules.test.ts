// 중국어 글 규칙 — 일부러 틀린 예로 «잡는지»를 본다(콘텐츠가 다 맞으면 content.test.ts 만으로는 규칙이 살아 있는지 모른다).
import { describe, expect, it } from 'vitest';
import { chineseTextProblems as P } from './contentRules';
import { parsePinyinErhua } from './engine/pinyin';

describe('대만(zh) 글', () => {
  it('맞는 예', () => {
    expect(P('zh', '工程師', 'gōngchéngshī', true)).toEqual([]);
    expect(P('zh', '謝謝', 'xièxie', true)).toEqual([]);
    expect(P('zh', '台灣人', 'Táiwānrén', true)).toEqual([]);
  });
  it('간체자가 섞이면 잡는다', () => {
    expect(P('zh', '工程师', 'gōngchéngshī', true).join()).toMatch(/간체자 师/);
  });
  it('음절 수·성조 부호·병음 없음', () => {
    expect(P('zh', '工程師', 'gōngchéng', true).join()).toMatch(/3자 ≠ 음절 2개/);
    expect(P('zh', '工程師', 'gongchengshi', true).join()).toMatch(/성조 부호 없음/);
    expect(P('zh', '工程師', undefined, true).join()).toMatch(/병음 없음/);
  });
  it('대만 글은 얼화 r 을 받지 않는다', () => {
    expect(P('zh', '一點兒', 'yìdiǎnr', true).length).toBeGreaterThan(0);
  });
});

describe('본토(zs) 글', () => {
  it('맞는 예 — 간체 · 얼화', () => {
    expect(P('zs', '工程师', 'gōngchéngshī', true)).toEqual([]);
    expect(P('zs', '待会儿', 'dāihuìr', true)).toEqual([]);
    expect(P('zs', '一点儿', 'yìdiǎnr', true)).toEqual([]);
    expect(P('zs', '女儿', "nǚ'ér", true)).toEqual([]);
  });
  it('번체자가 섞이면 잡는다', () => {
    expect(P('zs', '工程師', 'gōngchéngshī', true).join()).toMatch(/번체자 師/);
    expect(P('zs', '軟件', 'ruǎnjiàn', true).join()).toMatch(/번체자 軟/);
  });
  it('주음부호를 잡는다', () => {
    expect(P('zs', '你好', 'nǐ hǎo ㄋㄧˇ', true).join()).toMatch(/주음부호/);
    expect(P('zs', 'ㄅ', undefined, false).join()).toMatch(/주음부호/);
  });
  it('儿 이 없는데 얼화 r 이면 잡는다', () => {
    expect(P('zs', '这里', 'zhèr', true).length).toBeGreaterThan(0);
  });
  it('얼화 셈', () => {
    expect(parsePinyinErhua('dāihuìr')).toMatchObject({ erhua: 1 });
    expect(parsePinyinErhua('yí ge')?.erhua).toBe(0);
    expect(parsePinyinErhua('xyz')).toBeNull();
  });
});

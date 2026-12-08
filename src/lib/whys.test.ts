// 실제 레슨은 집필 중이라 바뀐다 — 여기서는 고정 예시만 쓴다.
import { afterEach, describe, expect, it } from 'vitest';
import type { Why } from '../content/schema';
import {
  collectWhys, countWhys, flattenWhys, groupByLesson, indexWhys, MAX_WHY_DEPTH, plainWhyText, sanitizeWhys,
  searchWhys, splitWhysByLevel, whyAt, whyDepth, whyKey, whyTrail,
} from './whys';
import { _resetWhyReadForTest, getWhyRead, markWhyRead, WHY_READ_KEY } from './whyRead';

const tree: Why[] = [
  {
    q: '왜 O2 가 2개예요?', a: '수소 4개를 물로 만들려면 [[산소]] 원자 4개가 필요해요.',
    more: [
      {
        q: '그럼 왜 H2O 는 H 가 2개예요?', a: '산소는 손이 **두 개**라서요.',
        more: [{ q: '손이 왜 두 개예요?', a: '전자 배치 때문이에요.', level: 'deep', more: [{ q: '전자 배치는 왜 그래요?', a: '양자역학의 규칙이에요.', level: 'expert' }] }],
      },
      { q: '산소 원자 하나로는 안 돼요?', a: '산소는 혼자 있지 않고 O2 로 다녀요.', level: 'deep' },
    ],
  },
  { q: '불은 왜 위로 타요?', a: '뜨거운 기체가 가벼워 올라가요.' },
];

describe('whys 나무 펴기·세기', () => {
  it('앞 순서로 펴고 자리·깊이·지나온 질문을 단다', () => {
    const f = flattenWhys(tree);
    expect(f.map((x) => x.path.join('.'))).toEqual(['0', '0.0', '0.0.0', '0.0.0.0', '0.1', '1']);
    expect(f[3].depth).toBe(4);
    expect(f[3].trail).toEqual(['왜 O2 가 2개예요?', '그럼 왜 H2O 는 H 가 2개예요?', '손이 왜 두 개예요?', '전자 배치는 왜 그래요?']);
    expect(countWhys(tree)).toBe(6);
    expect(countWhys(undefined)).toBe(0);
    expect(whyDepth(tree)).toBe(4);
    expect(whyDepth([])).toBe(0);
  });
  it('자리로 찾기·빵부스러기, 없는 자리는 안전하게', () => {
    expect(whyAt(tree, [0, 0, 0])?.q).toBe('손이 왜 두 개예요?');
    expect(whyAt(tree, [0, 9])).toBeUndefined();
    expect(whyAt(tree, [])).toBeUndefined();
    expect(whyTrail(tree, [0, 1]).map((w) => w.q)).toEqual(['왜 O2 가 2개예요?', '산소 원자 하나로는 안 돼요?']);
    expect(whyTrail(tree, [1, 5]).length).toBe(1);
  });
  it('깨진 항목은 버리고 깊이 5 까지만', () => {
    const deep: unknown = [{ q: 'a?', a: '1', more: [{ q: 'b?', a: '2', more: [{ q: 'c?', a: '3', more: [{ q: 'd?', a: '4', more: [{ q: 'e?', a: '5', more: [{ q: 'f?', a: '6' }] }] }] }] }] }];
    expect(whyDepth(sanitizeWhys(deep))).toBe(MAX_WHY_DEPTH);
    expect(sanitizeWhys([null, 3, { q: '', a: 'x' }, { q: '왜?', a: 7 }, { q: ' 좋아요? ', a: '네', more: 'x' }])).toEqual([{ q: '좋아요?', a: '네' }]);
    expect(sanitizeWhys('nope')).toEqual([]);
  });
});

describe('깊이 거르기', () => {
  it('고른 깊이를 넘는 질문은 접는다(순서·번호 유지)', () => {
    const lv2 = tree[0].more!;
    const b = splitWhysByLevel(lv2, 'basic');
    expect(b.shown.map((x) => x.i)).toEqual([0]);
    expect(b.folded.map((x) => x.i)).toEqual([1]);
    expect(splitWhysByLevel(lv2, 'deep').folded).toEqual([]);
    expect(splitWhysByLevel(undefined, 'basic')).toEqual({ shown: [], folded: [] });
    expect(splitWhysByLevel([{ q: 'x?', a: '', level: 'bogus' as never }], 'basic').shown.length).toBe(1);
  });
});

describe('모아 보기 검색', () => {
  const lessons = [
    { id: 'L01', no: 1, title: '물질', cards: [{ kind: 'concept' as const, title: '카드1', body: '', whys: tree }, { kind: 'concept' as const, title: '빈', body: '' }] },
    { id: 'L02', no: 2, title: '원자', cards: [{ kind: 'concept' as const, title: '카드A', body: '', whys: [{ q: '원자는 왜 안 보여요?', a: '너무 작아서 **빛**보다 작아요.' }] }] },
  ];
  const idx = indexWhys(collectWhys(lessons));

  it('모든 깊이를 모으고, 빈 검색은 맨 위 질문만', () => {
    expect(idx.length).toBe(7);
    expect(searchWhys(idx, '').map((e) => e.why.q)).toEqual(['왜 O2 가 2개예요?', '불은 왜 위로 타요?', '원자는 왜 안 보여요?']);
    expect(idx[0].e.cardTitle).toBe('카드1');
    expect(idx[6].e.lessonId).toBe('L02');
  });
  it('질문에서 맞은 것 먼저, 답에서만 맞은 것은 뒤로', () => {
    const r = searchWhys(idx, '산소');
    expect(r[0].why.q).toBe('산소 원자 하나로는 안 돼요?');
    expect(r.map((e) => e.why.q)).toContain('왜 O2 가 2개예요?'); // 답의 [[산소]]
  });
  it('띄어쓰기·대소문자·아래첨자 무시, 초성', () => {
    expect(searchWhys(idx, 'h₂o').map((e) => e.why.q)).toEqual(['그럼 왜 H2O 는 H 가 2개예요?']);
    expect(searchWhys(idx, '위로타').length).toBe(1);
    expect(searchWhys(idx, 'ㅇㅈ').map((e) => e.why.q)).toContain('원자는 왜 안 보여요?');
    expect(searchWhys(idx, '빛').map((e) => e.lessonId)).toEqual(['L02']);
    expect(searchWhys(idx, '없는말')).toEqual([]);
  });
  it('레슨별 묶기·표시 글자 걷기·열쇠', () => {
    const g = groupByLesson(searchWhys(idx, ''));
    expect(g.map((x) => [x.lessonId, x.items.length])).toEqual([['L01', 2], ['L02', 1]]);
    expect(plainWhyText('**굵게** [[몰]]')).toBe('굵게 몰');
    expect(whyKey('L01', 'H₂O 왜?')).toBe(whyKey('L01', 'h2o왜?'));
  });
});

describe('읽음 표시 저장', () => {
  const g = globalThis as { localStorage?: unknown };
  const orig = g.localStorage;
  afterEach(() => { g.localStorage = orig; _resetWhyReadForTest(); });

  it('저장소가 깨져 있거나 던져도 죽지 않는다', () => {
    g.localStorage = { getItem: () => '{broken', setItem: () => { throw new Error('quota'); } };
    _resetWhyReadForTest();
    expect(getWhyRead().size).toBe(0);
    markWhyRead('L01|x');
    expect(getWhyRead().has('L01|x')).toBe(true);
  });
  it('저장하고 다시 읽는다', () => {
    const mem: Record<string, string> = {};
    g.localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; } };
    _resetWhyReadForTest();
    markWhyRead('L02|y');
    _resetWhyReadForTest();
    expect(getWhyRead().has('L02|y')).toBe(true);
    expect(JSON.parse(mem[WHY_READ_KEY])).toEqual(['L02|y']);
  });
});

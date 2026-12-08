import { describe, expect, it } from 'vitest';
import { parsePinyin, pinyinKey, toZhuyin, numbersToMarks, hanCount, hasToneMarks } from './pinyin';
import { normText, matchesAny, checkFill, checkBuild, similarity, speakVerdict, kataToHira } from './check';
import { learn, wrong, right, dueIds, masteredCount, sanitizeDeck, DAY_MS, LAST_BOX, type Deck } from './srs';
import { addXp, currentStreak, todayXp, emptyStats, sanitizeStats, dayKey } from './stats';
import { seeded, makeChoices, buildSteps, cardQuestion } from './quiz';
import { scorePlacement, buildPlacement } from './placement';
import type { BuildItem, Course, FillItem, Lesson, Unit, VocabItem } from '../schema';

describe('병음', () => {
  it('성조 부호와 숫자를 같은 열쇠로', () => {
    expect(pinyinKey('nǐ hǎo')).toBe('ni3 hao3');
    expect(pinyinKey('ni3hao3')).toBe('ni3 hao3');
    expect(pinyinKey('Nǐhǎo')).toBe('ni3 hao3');
    expect(pinyinKey('xièxie')).toBe('xie4 xie5');
    expect(pinyinKey('xie4xie')).toBe('xie4 xie5');
    expect(pinyinKey('xie4 xie0')).toBe('xie4 xie5');
    expect(pinyinKey('lv4')).toBe('lü4');
    expect(pinyinKey('nü3')).toBe('nü3');
  });
  it('격음 부호가 없으면 a/o/e 앞에서 끊지 않는다', () => {
    expect(pinyinKey("Xī'ān")).toBe('xi1 an1');
    expect(pinyinKey('xiān')).toBe('xian1');
    expect(pinyinKey('gōngchéngshī')).toBe('gong1 cheng2 shi1');
    expect(pinyinKey('bù hǎoyìsi')).toBe('bu4 hao3 yi4 si5');
    expect(pinyinKey('duōshǎo qián')).toBe('duo1 shao3 qian2');
  });
  it('못 읽는 글은 null', () => {
    expect(parsePinyin('hello')).toBeNull();
    expect(parsePinyin('')).toBeNull();
    expect(pinyinKey('ǎá')).toBeNull();
  });
  it('주음부호', () => {
    expect(toZhuyin('nǐ hǎo')).toBe('ㄋㄧˇ ㄏㄠˇ');
    expect(toZhuyin('xièxie')).toBe('ㄒㄧㄝˋ ˙ㄒㄧㄝ');
    expect(toZhuyin('zhī chī shī rì zī cì sī')).toBe('ㄓ ㄔ ㄕ ㄖˋ ㄗ ㄘˋ ㄙ');
    expect(toZhuyin('jù qù xū')).toBe('ㄐㄩˋ ㄑㄩˋ ㄒㄩ');
    expect(toZhuyin('yuè yún yuǎn')).toBe('ㄩㄝˋ ㄩㄣˊ ㄩㄢˇ');
    expect(toZhuyin('liù duì dūn')).toBe('ㄌㄧㄡˋ ㄉㄨㄟˋ ㄉㄨㄣ');
    expect(toZhuyin('wǒ yǒu wèn')).toBe('ㄨㄛˇ ㄧㄡˇ ㄨㄣˋ');
    expect(toZhuyin('xióng zhōng')).toBe('ㄒㄩㄥˊ ㄓㄨㄥ');
    expect(toZhuyin('bō ér')).toBe('ㄅㄛ ㄦˊ');
  });
  it('숫자 → 부호', () => {
    expect(numbersToMarks('ni3 hao3')).toBe('nǐ hǎo');
    expect(numbersToMarks('liu4 gui4 lv4')).toBe('liù guì lǜ');
    expect(numbersToMarks('dou1')).toBe('dōu');
  });
  it('한자 수 · 부호 유무', () => {
    expect(hanCount('謝謝！')).toBe(2);
    expect(hasToneMarks('xie xie')).toBe(false);
    expect(hasToneMarks('xièxie')).toBe(true);
  });
});

describe('답 맞추기', () => {
  it('영어 — 대소문자·문장부호·축약형', () => {
    expect(normText("I'm an Engineer.", 'en')).toBe('i am an engineer');
    expect(matchesAny('i am an engineer', ["I'm an engineer."], 'en')).toBe(true);
    expect(matchesAny("Don't touch", ['Do not touch.'], 'en')).toBe(true);
    expect(matchesAny('I’m here', ["I'm here"], 'en')).toBe(true);
    expect(matchesAny('engineers', ['engineer'], 'en')).toBe(false);
  });
  it('일본어 — 가타카나/히라가나 · 전각 · 한자 대안 · 읽기', () => {
    expect(kataToHira('ガス')).toBe('がす');
    expect(matchesAny('がす', ['ガス'], 'ja')).toBe(true);
    expect(matchesAny('ｶﾞｽ', ['ガス'], 'ja')).toBe(true);
    const f: FillItem = { id: 'ja-t1', type: 'fill', text: '___です', ko: '점검입니다', answer: '点検', reading: 'てんけん' };
    expect(checkFill(f, 'てんけん', 'ja')).toBe(true);
    expect(checkFill(f, '点検。', 'ja')).toBe(true);
    expect(checkFill(f, 'てんき', 'ja')).toBe(false);
  });
  it('중국어 — 한자 또는 병음(부호·숫자)', () => {
    const f: FillItem = { id: 'zh-t1', type: 'fill', text: '___', ko: '고맙습니다', answer: '謝謝', reading: 'xièxie' };
    expect(checkFill(f, '謝謝！', 'zh')).toBe(true);
    expect(checkFill(f, 'xie4xie', 'zh')).toBe(true);
    expect(checkFill(f, 'xièxie', 'zh')).toBe(true);
    expect(checkFill(f, 'xie3xie', 'zh')).toBe(false);
  });
  it('문장 만들기 — 정답 순서와 다른 정답', () => {
    const b: BuildItem = { id: 'en-b1', type: 'build', ko: '', tiles: ['I', 'work', 'here'], sep: ' ', answer: 'I work here', alts: [['here', 'I', 'work']] };
    expect(checkBuild(b, ['I', 'work', 'here'])).toBe(true);
    expect(checkBuild(b, ['here', 'I', 'work'])).toBe(true);
    expect(checkBuild(b, ['work', 'I', 'here'])).toBe(false);
  });
  it('말하기 비교', () => {
    expect(similarity('nice to meet you', 'Nice to meet you!', 'en')).toBe(1);
    expect(speakVerdict(similarity('nice to see you', 'Nice to meet you', 'en'))).toBe('close');
    expect(similarity('ありがとうございます', 'ありがとうございます。', 'ja')).toBe(1);
    expect(speakVerdict(similarity('', 'x', 'en'))).toBe('retry');
  });
});

describe('간격 반복', () => {
  const t0 = 1_700_000_000_000;
  it('배우면 내일, 틀리면 지금, 맞히면 위로', () => {
    let d = learn({}, ['a', 'b'], t0);
    expect(dueIds(d, t0)).toEqual([]);
    expect(dueIds(d, t0 + DAY_MS)).toEqual(['a', 'b']);
    d = wrong(d, 'a', t0);
    expect(dueIds(d, t0)).toEqual(['a']);
    d = right(d, 'b', t0);
    expect(d.b.box).toBe(2);
    expect(learn(d, ['a'], t0)).toBe(d); // 이미 있는 것은 그대로
  });
  it('마지막 상자에서도 지우지 않는다', () => {
    let d: Deck = { x: { box: LAST_BOX, due: t0 } };
    d = right(d, 'x', t0);
    expect(d.x.box).toBe(LAST_BOX);
    expect(masteredCount(d)).toBe(1);
  });
  it('망가진 저장본', () => {
    expect(sanitizeDeck({ a: { box: 9, due: 1 }, b: { box: 2, due: 5 }, c: null })).toEqual({ b: { box: 2, due: 5 } });
    expect(sanitizeDeck('x')).toEqual({});
  });
});

describe('XP · 연속', () => {
  const day = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
  it('어제에 이어 하면 +1, 하루 비면 1로', () => {
    let s = addXp(emptyStats(), 10, day(2026, 3, 1));
    expect(s.streak).toBe(1);
    s = addXp(s, 10, day(2026, 3, 1, 20));
    expect(s.streak).toBe(1);
    expect(todayXp(s, day(2026, 3, 1))).toBe(20);
    s = addXp(s, 10, day(2026, 3, 2, 8));
    expect(s.streak).toBe(2);
    expect(currentStreak(s, day(2026, 3, 3))).toBe(2);
    expect(currentStreak(s, day(2026, 3, 4))).toBe(0);
    s = addXp(s, 10, day(2026, 3, 5));
    expect(s.streak).toBe(1);
    expect(s.xp).toBe(40);
  });
  it('0 이하는 무시 · 저장본 정리', () => {
    const s = emptyStats();
    expect(addXp(s, 0, 1)).toBe(s);
    expect(sanitizeStats({ xp: -1, streak: 2, lastDay: 'x', days: { '2026-01-01': 5, bad: 1 } }))
      .toEqual({ xp: 0, streak: 2, lastDay: null, days: { '2026-01-01': 5 } });
    expect(dayKey(day(2026, 12, 8))).toBe('2026-12-08');
  });
});

const V = (id: string, term: string, ko: string): VocabItem => ({ id, type: 'vocab', term, ko });

describe('문항 만들기', () => {
  it('보기 — 정답 포함, 겹침 없음, 재현', () => {
    const c = makeChoices('a', [['a', 'b', 'c'], ['d', 'e']], 4, seeded(1));
    expect(c).toHaveLength(4);
    expect(new Set(c).size).toBe(4);
    expect(c).toContain('a');
    expect(makeChoices('a', [['b', 'c', 'd', 'e']], 4, seeded(7))).toEqual(makeChoices('a', [['b', 'c', 'd', 'e']], 4, seeded(7)));
    expect(makeChoices('a', [['b']], 4, seeded(1))).toHaveLength(2);
  });
  it('레슨 → 배우기 5장 뒤에 확인 5문제, 다른 문항은 제자리', () => {
    const items = [1, 2, 3, 4, 5, 6].map((n) => V(`t-${n}`, `w${n}`, `뜻${n}`));
    const lesson: Lesson = { id: 'L', title: '', items: [...items.slice(0, 5), { id: 't-s', type: 'speak', text: 'x', ko: 'y' }, items[5]] };
    const steps = buildSteps(lesson, [], seeded(3));
    expect(steps.map((s) => s.kind)).toEqual(['learn', 'learn', 'learn', 'learn', 'learn', 'card', 'card', 'card', 'card', 'card', 'item', 'learn', 'card']);
    for (const s of steps) if (s.kind === 'card') expect(s.q.choices).toContain(s.q.answer);
  });
  it('거꾸로 문제는 외국어 보기', () => {
    const pool = [V('a', '水', '물'), V('b', '火', '불'), V('c', '木', '나무')];
    const q = cardQuestion(pool[0], 'reverse', [pool], seeded(2));
    expect(q.answer).toBe('水');
    expect(q.choicesTarget).toBe(true);
    expect(q.choices.sort()).toEqual(['木', '水', '火'].sort());
  });
});

describe('배치 시험', () => {
  it('앞에서부터 이어진 통과만', () => {
    const mk = (stageId: string) => ({ stageId, q: { itemId: '', q: '', choices: ['o', 'x'], answer: 'o', promptTarget: true, choicesTarget: false } });
    const qs = [mk('s1'), mk('s1'), mk('s1'), mk('s1'), mk('s2'), mk('s2'), mk('s2'), mk('s2'), mk('s3'), mk('s3'), mk('s3'), mk('s3')];
    const ans = ['o', 'o', 'o', 'x', 'o', 'x', 'x', 'x', 'o', 'o', 'o', 'o'];
    const r = scorePlacement(qs, ans);
    expect(r.passed).toEqual(['s1']);
    expect(r.start).toBe('s2');
    expect(r.perStage.s3.right).toBe(4);
  });
  it('카드가 모자란 단계는 건너뛴다', () => {
    const unit: Unit = { id: 'u1', lang: 'ja', stage: 's1', title: '', goal: '', lessons: [{ id: 'l1', title: '', items: [V('a', 'a', '1'), V('b', 'b', '2'), V('c', 'c', '3'), V('d', 'd', '4'), V('e', 'e', '5')] }] };
    const course: Course = { lang: 'ja', title: '', native: '', tts: [], stages: [
      { id: 's1', title: '', goal: '', track: 'main', units: ['u1'] },
      { id: 's2', title: '', goal: '', track: 'main', units: [] },
      { id: 'f', title: '', goal: '', track: 'field', units: ['u1'] },
    ] };
    const qs = buildPlacement(course, new Map([['u1', unit]]), seeded(1));
    expect(qs).toHaveLength(4);
    expect(qs.every((q) => q.stageId === 's1')).toBe(true);
  });
});

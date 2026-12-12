// 콘텐츠 검사 — 모든 콘텐츠 파일(진짜 + 견본)을 형식대로 확인한다. 실패하면 «파일 · id · 무엇이» 목록을 보여 준다.
import { describe, it, expect } from 'vitest';
import { RAW, SEED, buildContent, type RawSet } from './index';
import { validateContent, formatIssues, checkQuestion, errorsOnly, warningsOnly } from './validate';
import { PRONOUNCE_RAW, buildPronounce, validatePronounce } from './pronounce';

/** 앱이 실제로 싣는 한 벌 — 종류마다 진짜 파일이 있으면 진짜, 없으면 견본(로더와 같은 규칙) */
function effective(): RawSet {
  const out = {} as RawSet;
  for (const k of Object.keys(RAW) as (keyof RawSet)[]) out[k] = Object.keys(RAW[k]).length ? RAW[k] : SEED[k];
  return out;
}

describe('콘텐츠 검사', () => {
  it('견본(_seed) 콘텐츠는 형식에 맞다', () => {
    const issues = errorsOnly(validateContent(SEED));
    expect(issues, '\n' + formatIssues(issues)).toEqual([]);
  });

  it('앱이 싣는 콘텐츠(진짜 파일 + 빈 종류는 견본)는 형식에 맞다', () => {
    const real = Object.entries(RAW).map(([k, v]) => `${k}:${Object.keys(v).length}`).join(' ');
    // 견본 파닉스·알파벳이 견본 단어를 가리키는 동안(진짜 단어 묶음이 아직 없거나 일부만 있을 때)은 견본 단어 id 도 인정한다
    const seedIds = Object.values(SEED.words).flatMap((f) => ((f as { words?: { id: string }[] }).words ?? []).map((w) => w.id));
    const usesSeedRefs = !Object.keys(RAW.phonics).length || !Object.keys(RAW.alphabet).length;
    const all = validateContent(effective(), { extraWordIds: usesSeedRefs ? seedIds : [] });
    const warns = warningsOnly(all);
    if (warns.length) console.warn(`콘텐츠 알림 ${warns.length}건(실패 아님):\n` + formatIssues(warns));
    const issues = errorsOnly(all);
    expect(issues, `\n진짜 파일 수 ${real}\n` + formatIssues(issues, 200)).toEqual([]);
  });

  it('로더가 검사를 통과한 항목을 빠짐없이 싣는다(조용히 빠지는 것 없음)', () => {
    const eff = effective();
    const c = buildContent(eff);
    const nWords = Object.values(eff.words).reduce((s: number, f) => s + ((f as { words?: unknown[] }).words?.length ?? 0), 0);
    expect(c.words.length).toBe(nWords);
    const nStories = Object.keys(eff.stories).length;
    expect(c.stories.length).toBe(nStories);
    const nGrammar = Object.keys(eff.grammar).length;
    expect(c.grammar.length).toBe(nGrammar);
    for (const s of c.stories) expect(s.quiz.length, s.id).toBe(((eff.stories[Object.keys(eff.stories).find((k) => (eff.stories[k] as { id: string }).id === s.id)!] as { quiz: unknown[] }).quiz).length);
  });

  // ── 음성 대조(negative control): 일부러 틀린 콘텐츠를 넣으면 검사가 «붉게» 뜨는지 ──
  it('음성 대조 — 틀린 콘텐츠는 파일·id 와 함께 잡힌다', () => {
    const bad = {
      alphabet: { './alphabet.json': { letters: [{ upper: 'A', lower: 'b', name: 'ay', sound: '', word: 'apple', emoji: '🍎' }] } },
      phonics: { './phonics.json': { units: [{ id: 'ph-x', title: 't', sound: 's', graphemes: ['a'], words: ['w-nothing'], tipKo: 'x' }] } },
      words: {
        './words/a.json': { pack: 'a', title: 'A', world: 3, level: 3, words: [
          { id: 'w-cat', en: 'cat', ko: '고양이', emoji: '🐱', pos: 'n', level: 3 },
          { id: 'w-hand', en: 'hand', ko: '손', emoji: '👋🏽', pos: 'n', level: 9 }] },
        './words/b.json': { pack: 'b', title: 'B', world: 4, level: 4, words: [
          { id: 'w-cat', en: 'cat', ko: '고양이', emoji: '🐱', pos: 'n', level: 4 },
          { id: 'w-x', en: 'x', ko: 'x', pos: 'n', level: 4 }] }
      },
      patterns: { './patterns/w4.json': { world: 4, patterns: [{ id: 'p1', level: 4, title: 't', noteKo: 'n', model: [{ en: 'a', ko: 'b', who: 'D' }], frame: ['I am {zzz}.', '{this/that} is ok.'],
        check: [{ kind: 'order', ko: '나', tokens: ['I', 'am', '.'], answer: 'I am Mina.', alts: ['You am.'] }] }] } },
      grammar: { './grammar/g.json': { id: 'g1', world: 6, level: 6, title: 't', explainKo: ['x'], examples: [{ en: 'a', ko: 'b' }],
        check: [{ kind: 'choice', q: 'q', options: ['a', 'a'], answer: 3 }] } },
      stories: { './stories/s.json': { id: 's1', level: 3, title: 't', titleKo: 't', emoji: '', words: ['w-ghost'],
        pages: [{ en: 'a', ko: 'b', choices: [{ en: 'x', ko: 'y', goto: 2 }, { en: 'x', ko: 'y', goto: 1 }] }, { en: 'c', ko: 'd' }], quiz: [] } }
    };
    const issues = validateContent(bad);
    const has = (file: string, id: string, re: RegExp) => issues.some((i) => i.file === file && i.id === id && re.test(i.msg));
    expect(has('alphabet.json', 'b', /upper\/lower/)).toBe(true);
    expect(has('alphabet.json', '-', /26자/)).toBe(true);
    expect(has('phonics.json', 'ph-x', /없는 단어 id/)).toBe(true);
    expect(has('words/b.json', 'w-cat', /id 중복/)).toBe(true);
    expect(has('words/b.json', 'w-cat', /다른 묶음/)).toBe(true);
    expect(has('words/a.json', 'w-hand', /피부색/)).toBe(true);
    expect(has('words/a.json', 'w-hand', /level 범위/)).toBe(true);
    expect(has('words/b.json', 'w-x', /emoji 칸이 없음/)).toBe(true);
    expect(has('patterns/w4.json', 'p1#q0', /answer 를 만들 수 없음/)).toBe(true);
    expect(has('patterns/w4.json', 'p1#q0', /alts/)).toBe(true);
    expect(has('patterns/w4.json', 'p1', /model.who/)).toBe(true);
    expect(issues.some((i) => i.warn && /\{zzz\}/.test(i.msg))).toBe(true); // 자유 칸은 «알림»
    expect(issues.some((i) => /this\/that/.test(i.msg))).toBe(false); // «/» 고르기 칸은 괜찮음
    expect(has('grammar/g.json', 'g1#q0', /보기 중복/)).toBe(true);
    expect(has('grammar/g.json', 'g1#q0', /answer 범위/)).toBe(true);
    expect(has('stories/s.json', 's1@p0', /goto 가 없는 쪽/)).toBe(true);
    expect(has('stories/s.json', 's1', /emoji 가 비어/)).toBe(true);
    expect(has('stories/s.json', 's1', /없는 단어 id: w-ghost/)).toBe(true);
    expect(has('stories/s.json', 's1', /확인 문제가 0개/)).toBe(true);
  });

  it('문제 검사 — order 는 섞인 토큰·문장부호·다른 정답을 받는다', () => {
    expect(checkQuestion({ kind: 'order', ko: '나', tokens: ['Mina', '.', 'am', 'I'], answer: 'I am Mina.', alts: ['Am I Mina.'] })).toEqual([]);
    expect(checkQuestion({ kind: 'blank', en: 'I am', ko: '나', options: ['a', 'b'], answer: 0 })[0]).toMatch(/___/);
    expect(checkQuestion({ kind: 'spell', say: 'cat', ko: '고양이', answer: 'c4t' })[0]).toMatch(/영문자/);
  });
});

describe('발음 콘텐츠(pronounce/*.json)', () => {
  it('진짜 파일은 형식에 맞고, 로더가 빠짐없이 싣는다', () => {
    const errs = validatePronounce(PRONOUNCE_RAW);
    expect(errs, '\n' + errs.join('\n')).toEqual([]);
    const c = buildPronounce(PRONOUNCE_RAW);
    const count = (k: string) => Object.values(PRONOUNCE_RAW).reduce((n: number, f) => n + (((f as Record<string, unknown[]>)[k]) ?? []).length, 0);
    expect(c.pairs.length).toBe(count('pairs'));
    expect(c.steps.length).toBe(count('steps'));
    expect(c.words.length).toBe(count('words'));
    expect(c.steps.map((s) => s.step)).toEqual([2, 3, 4, 5, 6]);
    // 소리 짝꿍 여섯 가지가 모두 있다(r/l · f/p · v/b · th/s · z/j · i/ee)
    expect(c.pairs.map((p) => p.id).sort()).toEqual(['fp', 'iee', 'rl', 'ths', 'vb', 'zj']);
  });

  it('음성 대조: 망가진 파일은 «무엇이» 틀렸는지 잡는다', () => {
    const bad = {
      'a.json': {
        pairs: [{ id: 'p1', label: 'x', tipKo: '짧음', words: [['cat', 'cat', '고양이', '고양이'], ['dog']] }],
        steps: [
          { step: 2, items: [{ id: 's1', en: 'two words', ko: '두', level: 2 }] },
          { step: 5, items: [{ id: 's1', en: 'Not a twister here', ko: '뜻', level: 1 }] },
          { step: 4, items: [{ id: 's2', en: 'Peter Piper picked peppers', ko: '뜻', level: 1, twister: true }] },
          { step: 7, items: [] }
        ],
        accents: [{ lang: 'fr-FR', flag: '🇫🇷', ko: '프랑스' }],
        words: [{ id: 'w1', ko: '같음', emoji: '❓', us: 'lift', uk: 'lift' }]
      }
    };
    const errs = validatePronounce(bad).join('\n');
    for (const re of [/입 모양 팁/, /짝이 같은 낱말/, /짝은 \[a, b/, /2단계는 한 낱말/, /3학년용\(level 1\)/, /3줄 이상/, /id 가 겹쳐요/,
      /잰말놀이\(twister/, /잰말놀이는 5–6계단에만/, /계단은 2–6/, /억양 항목 형식/, /미국·영국 낱말이 같아요/, /계단 3 콘텐츠가 없어요/, /소리 짝꿍이 1개/])
      expect(errs).toMatch(re);
  });
});

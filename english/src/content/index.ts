// 콘텐츠 로더 — 있는 파일만 읽는다(import.meta.glob, 빌드 때 번들에 들어가 오프라인에서도 열린다).
// 종류별로 진짜 파일이 하나도 없을 때만 _seed/ 의 작은 견본을 쓴다(콘텐츠 담당이 채우는 중에도 앱이 돈다).
// 로더는 너그럽다: 형식이 조금 어긋난 항목은 버리고 계속 간다 — 엄격한 확인은 validate.ts(검사)가 한다.
import type { Content, Letter, PhonicsUnit, Word, WordPack, Pattern, GrammarUnit, Story, Question, LevelNo } from './types';

type Raw = Record<string, unknown>;
const g = (m: Record<string, unknown>): Raw => m as Raw;

export const RAW = {
  alphabet: g(import.meta.glob('./alphabet.json', { eager: true, import: 'default' })),
  phonics: g(import.meta.glob('./phonics.json', { eager: true, import: 'default' })),
  words: g(import.meta.glob('./words/**/*.json', { eager: true, import: 'default' })),
  patterns: g(import.meta.glob('./patterns/**/*.json', { eager: true, import: 'default' })),
  grammar: g(import.meta.glob('./grammar/**/*.json', { eager: true, import: 'default' })),
  stories: g(import.meta.glob('./stories/**/*.json', { eager: true, import: 'default' }))
};
export const SEED = {
  alphabet: g(import.meta.glob('./_seed/alphabet.json', { eager: true, import: 'default' })),
  phonics: g(import.meta.glob('./_seed/phonics.json', { eager: true, import: 'default' })),
  words: g(import.meta.glob('./_seed/words/*.json', { eager: true, import: 'default' })),
  patterns: g(import.meta.glob('./_seed/patterns/*.json', { eager: true, import: 'default' })),
  grammar: g(import.meta.glob('./_seed/grammar/*.json', { eager: true, import: 'default' })),
  stories: g(import.meta.glob('./_seed/stories/*.json', { eager: true, import: 'default' }))
};
export type RawSet = typeof RAW;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const str = (x: unknown, d = ''): string => (typeof x === 'string' ? x : d);
const sorted = (m: Raw) => Object.keys(m).sort().map((k) => m[k]);

function normLetters(files: unknown[]): Letter[] {
  const out: Letter[] = [];
  for (const f of files) {
    const arr = Array.isArray(f) ? f : isObj(f) && Array.isArray(f.letters) ? f.letters : [];
    for (const l of arr) {
      if (!isObj(l)) continue;
      const one = str(l.letter) || str(l.upper) || str(l.lower);
      if (!one) continue;
      const words = Array.isArray(l.words) ? l.words.map((x) => str(x)).filter(Boolean) : [];
      const examples = Array.isArray(l.examples)
        ? l.examples.filter(isObj).map((e) => ({ id: str(e.id) || undefined, en: str(e.en), ko: str(e.ko), emoji: str(e.emoji) })).filter((e) => e.en)
        : [];
      const ex0 = examples.find((e) => e.emoji) ?? examples[0];
      out.push({
        id: str(l.id) || undefined,
        upper: str(l.upper, one.toUpperCase()),
        lower: str(l.lower, one.toLowerCase()),
        name: str(l.name) || undefined,
        nameKo: str(l.nameKo) || undefined,
        sound: str(l.sound),
        soundKo: str(l.soundKo) || undefined,
        ipa: str(l.ipa) || undefined,
        words, examples,
        word: str(l.word) || str(l.example) || ex0?.id || ex0?.en || words[0] || '',
        emoji: str(l.emoji) || ex0?.emoji || '',
        tipKo: str(l.tipKo) || undefined
      });
    }
  }
  return out;
}

function okQuestion(q: unknown): q is Question {
  if (!isObj(q)) return false;
  switch (q.kind) {
    case 'choice':
    case 'blank':
    case 'listen':
      return Array.isArray(q.options) && q.options.length >= 2 && typeof q.answer === 'number' && q.answer >= 0 && q.answer < q.options.length;
    case 'order':
      return Array.isArray(q.tokens) && q.tokens.length >= 2 && typeof q.answer === 'string';
    case 'spell':
      return typeof q.answer === 'string' && q.answer.length > 0;
    default:
      return false;
  }
}
const qs = (x: unknown): Question[] => (Array.isArray(x) ? x.filter(okQuestion) : []);

function normWord(w: unknown, packLevel: number): Word | null {
  if (!isObj(w) || !str(w.id) || !str(w.en) || !str(w.ko)) return null;
  const lv = typeof w.level === 'number' ? w.level : packLevel;
  return {
    id: str(w.id),
    en: str(w.en),
    ko: str(w.ko),
    emoji: str(w.emoji),
    pos: (str(w.pos, 'n') as Word['pos']),
    level: Math.min(8, Math.max(1, Math.round(lv))) as LevelNo,
    ex: isObj(w.ex) && str(w.ex.en) ? { en: str(w.ex.en), ko: str(w.ex.ko) } : undefined,
    tags: Array.isArray(w.tags) ? w.tags.filter((t): t is string => typeof t === 'string') : undefined
  };
}

export function buildContent(raw: RawSet, seed: RawSet = raw): Content {
  const seeded: string[] = [];
  const pick = (k: keyof RawSet) => {
    if (Object.keys(raw[k]).length > 0) return sorted(raw[k]);
    if (Object.keys(seed[k]).length > 0 && seed !== raw) seeded.push(k);
    return sorted(seed[k]);
  };
  const letters = normLetters(pick('alphabet'));

  const phonics: PhonicsUnit[] = [];
  for (const f of pick('phonics')) {
    const units = isObj(f) && Array.isArray(f.units) ? f.units : Array.isArray(f) ? f : [];
    for (const u of units) {
      if (!isObj(u) || !str(u.id)) continue;
      phonics.push({
        id: str(u.id), title: str(u.title, str(u.sound)), sound: str(u.sound),
        graphemes: Array.isArray(u.graphemes) ? u.graphemes.map((x) => str(x)).filter(Boolean) : [],
        words: Array.isArray(u.words) ? u.words.map((x) => str(x)).filter(Boolean) : [],
        minimalPairs: Array.isArray(u.minimalPairs) ? (u.minimalPairs as [string, string][]) : undefined,
        tipKo: str(u.tipKo),
        level: typeof u.level === 'number' ? u.level : undefined,
        sentences: Array.isArray(u.sentences) ? u.sentences.filter(isObj).map((m) => ({ en: str(m.en), ko: str(m.ko) })).filter((m) => m.en) : undefined
      });
    }
  }

  const packs: WordPack[] = [];
  const words: Word[] = [];
  const seenId = new Set<string>();
  for (const f of pick('words')) {
    if (!isObj(f) || !Array.isArray(f.words)) continue;
    const level = typeof f.level === 'number' ? f.level : typeof f.world === 'number' ? f.world : 3;
    const world = typeof f.world === 'number' ? f.world : level;
    const ws = f.words.map((w) => normWord(w, level)).filter((w): w is Word => !!w && !seenId.has(w.id)).map((w) => ({ ...w, world }));
    ws.forEach((w) => seenId.add(w.id));
    packs.push({ pack: str(f.pack, 'pack'), title: str(f.title, str(f.pack)), world, level, words: ws });
    words.push(...ws);
  }

  const patterns: (Pattern & { world: number })[] = [];
  for (const f of pick('patterns')) {
    if (!isObj(f) || !Array.isArray(f.patterns)) continue;
    const world = typeof f.world === 'number' ? f.world : 4;
    for (const p of f.patterns) {
      if (!isObj(p) || !str(p.id)) continue;
      patterns.push({
        id: str(p.id), level: typeof p.level === 'number' ? p.level : world, title: str(p.title),
        frame: Array.isArray(p.frame) ? p.frame.map((x) => str(x)).filter(Boolean) : undefined,
        model: Array.isArray(p.model)
          ? p.model.filter(isObj).map((m) => ({ en: str(m.en), ko: str(m.ko), who: m.who === 'A' || m.who === 'B' || m.who === 'C' ? m.who : undefined }))
          : [],
        slots: Array.isArray(p.slots) ? (p.slots as Pattern['slots']) : undefined,
        noteKo: str(p.noteKo), check: qs(p.check), world
      });
    }
  }

  const grammar: GrammarUnit[] = [];
  for (const f of pick('grammar')) {
    if (!isObj(f) || !str(f.id)) continue;
    grammar.push({
      id: str(f.id), world: typeof f.world === 'number' ? f.world : 6, level: typeof f.level === 'number' ? f.level : 6,
      title: str(f.title), explainKo: Array.isArray(f.explainKo) ? f.explainKo.map((x) => str(x)) : [],
      examples: Array.isArray(f.examples) ? f.examples.filter(isObj).map((m) => ({ en: str(m.en), ko: str(m.ko) })) : [],
      mistakes: Array.isArray(f.mistakes) ? f.mistakes.filter(isObj).map((m) => ({ wrong: str(m.wrong), right: str(m.right), ko: str(m.ko) })).filter((m) => m.wrong && m.right) : undefined,
      check: qs(f.check)
    });
  }

  const stories: Story[] = [];
  for (const f of pick('stories')) {
    if (!isObj(f) || !str(f.id) || !Array.isArray(f.pages) || f.pages.length === 0) continue;
    const n = f.pages.length;
    stories.push({
      id: str(f.id), level: typeof f.level === 'number' ? f.level : 3, title: str(f.title), titleKo: str(f.titleKo), emoji: str(f.emoji, '📖'),
      pages: f.pages.filter(isObj).map((p) => ({
        en: str(p.en), ko: str(p.ko), emoji: str(p.emoji) || undefined,
        choices: Array.isArray(p.choices)
          ? p.choices.filter((c): c is Record<string, unknown> => isObj(c) && typeof c.goto === 'number' && c.goto >= 0 && c.goto < n)
              .map((c) => ({ en: str(c.en), ko: str(c.ko), goto: c.goto as number }))
          : undefined,
        end: p.end === true || undefined,
        next: typeof p.next === 'number' && p.next >= 0 && p.next < n ? p.next : undefined
      })),
      quiz: qs(f.quiz), words: Array.isArray(f.words) ? f.words.map((x) => str(x)).filter(Boolean) : [],
      world: typeof f.world === 'number' ? f.world : undefined,
      mode: f.mode === 'picture' || f.mode === 'branch' ? f.mode : f.pages.some((p) => isObj(p) && Array.isArray(p.choices)) ? 'branch' : 'picture',
      vocab: Array.isArray(f.vocab) ? f.vocab.filter(isObj).filter((v) => str(v.en)).map((v) => ({ en: str(v.en), ko: str(v.ko), emoji: str(v.emoji) })) : undefined
    });
  }
  stories.sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));

  return { letters, phonics, packs, words, patterns, grammar, stories, seeded };
}

let cached: Content | null = null;
/** 앱이 쓰는 콘텐츠 한 벌(처음 부를 때 한 번 만든다) */
export function content(): Content {
  if (!cached) cached = buildContent(RAW, SEED);
  return cached;
}

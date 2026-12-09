// 문제 은행 — 콘텐츠를 «배울 항목(Item)» 한 줄로 편다. SRS·게임·모험이 모두 이 목록을 먹는다.
import type { Content, Letter, Word, Pattern, GrammarUnit, PhonicsUnit, Story } from '../content/types';

export type ItemType = 'letter' | 'word' | 'pattern' | 'grammar';
export type Item = {
  id: string;
  type: ItemType;
  world: number;
  level: number;
  en: string; // 화면에 보일 영어
  ko: string;
  emoji: string;
  say: string; // 읽어 줄 영어
  word?: Word;
  letter?: Letter;
  pattern?: Pattern & { world: number };
  grammar?: GrammarUnit;
  phonics?: string; // 파닉스 단원 id
  /** 글자 항목의 예시 영어 단어 */
  example?: string;
};

export type Bank = {
  items: Item[];
  /** SRS 열쇠 → 항목(+확인 문제 번호). 패턴·문법은 문제마다 `${id}#${i}` */
  byKey: Map<string, { item: Item; q?: number }>;
  byId: Map<string, Item>;
  byWorld: Map<number, Item[]>;
  words: Item[];
  phonics: PhonicsUnit[];
  stories: Story[];
  /** 영어 단어(소문자) → 단어 항목 */
  byEn: Map<string, Item>;
};

export const WORLDS: { no: number; name: string; emoji: string; cefr: string; desc: string }[] = [
  { no: 1, name: '알파벳 섬', emoji: '🔤', cefr: 'Pre-A1', desc: '대·소문자와 글자 소리' },
  { no: 2, name: '파닉스 숲', emoji: '🌳', cefr: 'Pre-A1', desc: '소리를 이어 읽기' },
  { no: 3, name: '단어 마을', emoji: '🏘️', cefr: 'Pre-A1~A1', desc: '기초 단어' },
  { no: 4, name: '문장 다리', emoji: '🌉', cefr: 'A1', desc: '기본 표현' },
  { no: 5, name: '이야기 강', emoji: '🏞️', cefr: 'A1', desc: '문장 넓히기·이야기' },
  { no: 6, name: '문법 성', emoji: '🏰', cefr: 'A1~A2', desc: '기초 문법' },
  { no: 7, name: '독해 산', emoji: '⛰️', cefr: 'A2', desc: '긴 글 읽기' },
  { no: 8, name: '도전 탑', emoji: '🗼', cefr: 'A2~B1', desc: '중학 실전' }
];

export const letterId = (l: Letter) => `l-${l.lower}`;

export function buildBank(c: Content): Bank {
  const items: Item[] = [];
  const wordItem = new Map<string, Item>();
  for (const w of c.words) {
    const it: Item = { id: w.id, type: 'word', world: w.world ?? w.level, level: w.level, en: w.en, ko: w.ko, emoji: w.emoji, say: w.en, word: w };
    wordItem.set(w.id, it);
  }
  const wordsByEn = new Map<string, Item>();
  for (const it of wordItem.values()) if (!wordsByEn.has(it.en.toLowerCase())) wordsByEn.set(it.en.toLowerCase(), it);

  // W1 글자
  for (const l of c.letters) {
    const ex = l.word.startsWith('w-') ? wordItem.get(l.word) : wordsByEn.get(l.word.toLowerCase());
    items.push({
      id: letterId(l), type: 'letter', world: 1, level: 1, en: `${l.upper} ${l.lower}`, ko: `${l.upper} — ${ex?.ko ?? l.word}`,
      emoji: l.emoji || ex?.emoji || '', say: l.name || l.upper, letter: l,
      example: ex?.en ?? (l.word.startsWith('w-') ? l.word.slice(2) : l.word)
    });
  }
  // 단어 — 파닉스 단원 순서를 먼저(W2), 나머지는 묶음 순서대로
  const placed = new Set<string>();
  for (const u of c.phonics) {
    for (const wid of u.words) {
      const it = wordItem.get(wid);
      if (it && !placed.has(wid)) { it.phonics = u.id; items.push(it); placed.add(wid); }
    }
  }
  for (const w of c.words) if (!placed.has(w.id)) { items.push(wordItem.get(w.id)!); placed.add(w.id); }
  for (const p of c.patterns) {
    const m = p.model[0] ?? { en: p.title, ko: p.title };
    items.push({ id: p.id, type: 'pattern', world: p.world, level: p.level, en: m.en, ko: p.title, emoji: '💬', say: m.en, pattern: p });
  }
  for (const g of c.grammar) {
    const m = g.examples[0] ?? { en: g.title, ko: g.title };
    items.push({ id: g.id, type: 'grammar', world: g.world, level: g.level, en: m.en, ko: g.title, emoji: '🏰', say: m.en, grammar: g });
  }
  const byId = new Map(items.map((i) => [i.id, i]));
  const byWorld = new Map<number, Item[]>();
  for (const it of items) {
    const w = Math.max(1, Math.min(8, it.world));
    if (!byWorld.has(w)) byWorld.set(w, []);
    byWorld.get(w)!.push(it);
  }
  const byKey = new Map<string, { item: Item; q?: number }>();
  for (const it of items) for (const k of itemKeys(it)) byKey.set(k, { item: it, q: k.includes('#') ? Number(k.split('#')[1]) : undefined });
  return { items, byId, byKey, byWorld, words: items.filter((i) => i.type === 'word'), phonics: c.phonics, stories: c.stories, byEn: wordsByEn };
}

/** 이야기의 words(Word.id 또는 영어 단어)를 단어 항목으로 */
export function storyWords(bank: Bank, s: Story): Item[] {
  return s.words.map((w) => (w.startsWith('w-') ? bank.byId.get(w) : bank.byEn.get(w.toLowerCase()))).filter((x): x is Item => !!x);
}

export function worldItems(bank: Bank, world: number): Item[] {
  return bank.byWorld.get(world) ?? [];
}

/** 항목의 SRS 열쇠들 — 패턴·문법은 확인 문제마다 `${id}#${i}`, 나머지는 id 하나 */
export function itemKeys(it: Item): string[] {
  const checks = it.pattern?.check ?? it.grammar?.check;
  if ((it.type === 'pattern' || it.type === 'grammar') && checks && checks.length) return checks.map((_, i) => `${it.id}#${i}`);
  return [it.id];
}

/** 한 번이라도 본 항목인가 */
export const isSeen = (srs: Record<string, unknown>, it: Item) => itemKeys(it).some((k) => k in srs);
/** 익힌 항목인가(열쇠 모두 익힘) */
export const isMasteredItem = (srs: Record<string, { mastered: boolean }>, it: Item) => itemKeys(it).every((k) => srs[k]?.mastered);

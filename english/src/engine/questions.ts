// 게임용 문제 만들기 — 항목(Item) 하나로 «고르기·듣기·철자·문장 기차» 문제를 만든다.
// 손으로 쓴 확인 문제(패턴·문법·이야기)는 그대로 옮기고, 단어·글자 문제는 은행에서 오답 보기를 뽑아 자동으로 만든다.
import type { Question } from '../content/types';
import type { Bank, Item } from './bank';
import { type Rng, shuffle, sample, pick } from './rng';
import { optionCount, recallRatio, textOnlyRatio } from './adaptive';
import { tokenize } from './order';

export type Opt = { text: string; emoji?: string; say?: string };
export type GQ = {
  key: string;
  itemId: string;
  kind: 'choice' | 'listen' | 'spell' | 'order' | 'blank';
  /** 한국어 지시문(3학년은 읽어 준다) */
  hintKo: string;
  prompt: { text?: string; ko?: string; emoji?: string; say?: string };
  options?: Opt[];
  answer?: number;
  answerText?: string;
  tokens?: string[];
  alts?: string[];
  why?: string;
};

let seq = 0;
const key = () => `q${++seq}`;

function withShuffled(opts: Opt[], answer: number, rng: Rng): { options: Opt[]; answer: number } {
  const idx = shuffle(opts.map((_, i) => i), rng);
  return { options: idx.map((i) => opts[i]), answer: idx.indexOf(answer) };
}

/** 같은 종류에서 오답 보기 n 개 — 같은 레벨·품사 먼저, 글자·뜻·그림이 겹치지 않게 */
export function distractors(bank: Bank, it: Item, n: number, rng: Rng, needEmoji = false): Item[] {
  const pool = bank.items.filter(
    (x) => x.type === it.type && x.id !== it.id && x.en.toLowerCase() !== it.en.toLowerCase() && x.ko !== it.ko &&
      (!needEmoji || (x.emoji && x.emoji !== it.emoji))
  );
  const near = pool.filter((x) => x.level === it.level && (it.type !== 'word' || x.word?.pos === it.word?.pos));
  const far = pool.filter((x) => !near.includes(x));
  const out: Item[] = [];
  const seenEn = new Set([it.en.toLowerCase()]);
  const seenKo = new Set([it.ko]);
  const seenEm = new Set([it.emoji]);
  for (const x of [...shuffle(near, rng), ...shuffle(far, rng)]) {
    if (out.length >= n) break;
    if (seenEn.has(x.en.toLowerCase()) || seenKo.has(x.ko) || (needEmoji && seenEm.has(x.emoji))) continue;
    seenEn.add(x.en.toLowerCase()); seenKo.add(x.ko); seenEm.add(x.emoji);
    out.push(x);
  }
  return out;
}

export type WordMode = 'pic2en' | 'en2ko' | 'ko2en' | 'listen2pic' | 'listen2en' | 'spell';

const FORM_KO: Record<string, string> = { past: '과거형', comp: '비교급(더 ~한)', sup: '최상급(가장 ~한)' };

/** 태그 past:/comp:/sup: 가 있는 단어로 «형태 바꾸기» 문제(과거형·비교급) */
export function formQuestion(_bank: Bank, it: Item, d: number, rng: Rng): GQ | null {
  const tags = it.word?.tags ?? [];
  const forms = tags.map((t) => /^(past|comp|sup):(.+)$/.exec(t)).filter((m): m is RegExpExecArray => !!m);
  if (!forms.length) return null;
  const [, kind, form] = pick(forms, rng);
  const base = it.en;
  const wrong = new Set<string>();
  const regular = kind === 'past' ? (base.endsWith('e') ? base + 'd' : base + 'ed') : kind === 'comp' ? base + 'er' : base + 'est';
  for (const c of [regular, base, kind === 'past' ? base + 's' : 'more ' + base, kind === 'sup' ? 'most ' + base : base + 'ing']) if (c !== form) wrong.add(c);
  const opts = [form, ...shuffle([...wrong], rng).slice(0, optionCount(d) - 1)];
  const { options, answer } = withShuffled(opts.map((t) => ({ text: t, say: t })), 0, rng);
  return { key: key(), itemId: it.id, kind: 'choice', hintKo: `«${base}» 의 ${FORM_KO[kind]}은?`, prompt: { text: base, ko: `${it.ko} → ${FORM_KO[kind]}`, say: base, emoji: it.emoji || undefined }, options, answer };
}

export function wordQuestion(bank: Bank, it: Item, d: number, rng: Rng, force?: WordMode): GQ {
  if (!force && d >= 2 && rng() < 0.3) {
    const f = formQuestion(bank, it, d, rng);
    if (f) return f;
  }
  const n = optionCount(d);
  const hasPic = !!it.emoji;
  let mode: WordMode;
  if (force) mode = force;
  else if (rng() < recallRatio(d) && /^[a-zA-Z]+$/.test(it.en) && it.en.length <= 10) mode = 'spell';
  else {
    const textOnly = !hasPic || rng() < textOnlyRatio(d);
    mode = pick(textOnly ? (['en2ko', 'ko2en', 'listen2en'] as WordMode[]) : (['pic2en', 'listen2pic', 'pic2en', 'en2ko'] as WordMode[]), rng);
  }
  if (mode === 'spell') {
    return { key: key(), itemId: it.id, kind: 'spell', hintKo: '소리를 듣고 철자를 맞춰요', prompt: { emoji: it.emoji, ko: it.ko, say: it.say }, answerText: it.en };
  }
  const needEmoji = mode === 'listen2pic' && hasPic;
  const ds = distractors(bank, it, n - 1, rng, needEmoji);
  const all = [it, ...ds];
  const asOpt = (x: Item): Opt => {
    switch (mode) {
      case 'en2ko': return { text: x.ko };
      case 'listen2pic': return { text: hasPic ? '' : x.en, emoji: x.emoji, say: x.say };
      default: return { text: x.en, say: x.say };
    }
  };
  const { options, answer } = withShuffled(all.map(asOpt), 0, rng);
  const base = { key: key(), itemId: it.id, options, answer };
  switch (mode) {
    case 'pic2en': return { ...base, kind: 'choice', hintKo: '그림에 맞는 단어를 골라요', prompt: { emoji: it.emoji, ko: d <= 1 ? it.ko : undefined } };
    case 'en2ko': return { ...base, kind: 'choice', hintKo: '뜻을 골라요', prompt: { text: it.en, say: it.say, emoji: d <= 2 ? it.emoji : undefined } };
    case 'ko2en': return { ...base, kind: 'choice', hintKo: '영어로 무엇일까요?', prompt: { ko: it.ko, emoji: it.emoji || undefined } };
    case 'listen2pic': return { ...base, kind: 'listen', hintKo: '잘 듣고 맞는 그림을 골라요', prompt: { say: it.say } };
    default: return { ...base, kind: 'listen', hintKo: '잘 듣고 맞는 단어를 골라요', prompt: { say: it.say } };
  }
}

export function letterQuestion(bank: Bank, it: Item, d: number, rng: Rng): GQ {
  const L = it.letter!;
  const ds = distractors(bank, it, optionCount(d) - 1, rng).map((x) => x.letter!);
  const mode = pick(['listen', 'upper2lower', 'lower2upper', 'pic'] as const, rng);
  const all = [L, ...ds];
  if (mode === 'listen') {
    const { options, answer } = withShuffled(all.map((l) => ({ text: `${l.upper} ${l.lower}`, say: l.upper })), 0, rng);
    return { key: key(), itemId: it.id, kind: 'listen', hintKo: '글자 이름을 듣고 골라요', prompt: { say: L.upper }, options, answer };
  }
  if (mode === 'pic' && it.emoji) {
    const { options, answer } = withShuffled(all.map((l) => ({ text: l.lower })), 0, rng);
    return { key: key(), itemId: it.id, kind: 'choice', hintKo: '이 그림은 어떤 글자로 시작할까요?', prompt: { emoji: it.emoji, say: it.example }, options, answer };
  }
  const up = mode === 'upper2lower';
  const { options, answer } = withShuffled(all.map((l) => ({ text: up ? l.lower : l.upper, say: l.upper })), 0, rng);
  return { key: key(), itemId: it.id, kind: 'choice', hintKo: up ? '같은 글자의 작은 글자를 골라요' : '같은 글자의 큰 글자를 골라요', prompt: { text: up ? L.upper : L.lower, say: L.upper }, options, answer };
}

/** 손으로 쓴 확인 문제 → 게임 문제 */
export function fromQuestion(q: Question, itemId: string, rng: Rng): GQ {
  switch (q.kind) {
    case 'choice': {
      const s = withShuffled(q.options.map((t) => ({ text: t, say: t })), q.answer, rng);
      return { key: key(), itemId, kind: 'choice', hintKo: q.qKo ? q.qKo : '알맞은 답을 골라요', prompt: { text: q.q, ko: q.qKo, say: q.q }, ...s, why: q.why };
    }
    case 'blank': {
      const s = withShuffled(q.options.map((t) => ({ text: t })), q.answer, rng);
      return { key: key(), itemId, kind: 'blank', hintKo: '빈칸에 알맞은 말을 골라요', prompt: { text: q.en, ko: q.ko }, ...s, why: q.why };
    }
    case 'listen': {
      const s = withShuffled(q.options.map((t) => ({ text: t })), q.answer, rng);
      return { key: key(), itemId, kind: 'listen', hintKo: '잘 듣고 골라요', prompt: { say: q.say }, ...s };
    }
    case 'spell':
      return { key: key(), itemId, kind: 'spell', hintKo: '소리를 듣고 철자를 맞춰요', prompt: { say: q.say, ko: q.ko }, answerText: q.answer };
    case 'order':
      return { key: key(), itemId, kind: 'order', hintKo: '단어 칸을 순서대로 이어 문장을 만들어요', prompt: { ko: q.ko }, tokens: shuffle(q.tokens, rng), answerText: q.answer, alts: q.alts };
  }
}

/** 예문으로 문장 기차 문제 만들기 */
export function orderFromSentence(en: string, ko: string, itemId: string, rng: Rng): GQ | null {
  const toks = tokenize(en);
  if (toks.length < 3 || toks.length > 10) return null;
  return { key: key(), itemId, kind: 'order', hintKo: '단어 칸을 순서대로 이어 문장을 만들어요', prompt: { ko, say: en }, tokens: shuffle(toks, rng), answerText: en };
}

/** SRS 열쇠 하나 → 문제 하나('p-x#2' 면 그 확인 문제 그대로) */
export function questionForKey(bank: Bank, key: string, d: number, rng: Rng): GQ | null {
  const hit = bank.byKey.get(key);
  if (!hit) return null;
  const checks = hit.item.pattern?.check ?? hit.item.grammar?.check ?? [];
  if (hit.q !== undefined && checks[hit.q]) return fromQuestion(checks[hit.q], key, rng);
  return questionFor(bank, hit.item, d, rng);
}

/** 항목 하나 → 문제 하나(종류에 맞게) */
export function questionFor(bank: Bank, it: Item, d: number, rng: Rng): GQ {
  if (it.type === 'letter') return letterQuestion(bank, it, d, rng);
  if (it.type === 'word') return wordQuestion(bank, it, d, rng);
  const checks = it.pattern?.check ?? it.grammar?.check ?? [];
  if (checks.length) { const i = Math.floor(rng() * checks.length); return fromQuestion(checks[i], `${it.id}#${i}`, rng); }
  const m = it.pattern?.model[0] ?? it.grammar?.examples[0];
  const o = m && orderFromSentence(m.en, m.ko, it.id, rng);
  if (o) return o;
  return { key: key(), itemId: it.id, kind: 'choice', hintKo: '뜻을 골라요', prompt: { text: it.en }, options: [{ text: it.ko }, { text: '모르겠어요' }], answer: 0 };
}

/** 문장 기차용 — 패턴·문법·예문에서 order 문제를 모은다 */
export function orderQuestions(bank: Bank, items: Item[], n: number, rng: Rng): GQ[] {
  const out: GQ[] = [];
  for (const it of shuffle(items, rng)) {
    if (out.length >= n) break;
    const checks = (it.pattern?.check ?? it.grammar?.check ?? []).filter((q) => q.kind === 'order');
    if (checks.length) { const q = pick(checks, rng); out.push(fromQuestion(q, `${it.id}#${(it.pattern?.check ?? it.grammar?.check ?? []).indexOf(q)}`, rng)); continue; }
    const ex = it.word?.ex ?? it.pattern?.model[0] ?? it.grammar?.examples[0];
    const o = ex && orderFromSentence(ex.en, ex.ko, it.id, rng);
    if (o) out.push(o);
  }
  if (out.length < n) {
    // 모자라면 은행 전체에서 예문을 더 찾는다
    const more = bank.items.filter((x) => !items.includes(x) && (x.word?.ex || x.pattern || x.grammar));
    for (const it of sample(more, 40, rng)) {
      if (out.length >= n) break;
      const checks = (it.pattern?.check ?? it.grammar?.check ?? []).filter((q) => q.kind === 'order');
      const q = checks.length ? (() => { const c = pick(checks, rng); return fromQuestion(c, `${it.id}#${(it.pattern?.check ?? it.grammar?.check ?? []).indexOf(c)}`, rng); })() : (() => {
        const ex = it.word?.ex ?? it.pattern?.model[0] ?? it.grammar?.examples[0];
        return ex ? orderFromSentence(ex.en, ex.ko, it.id, rng) : null;
      })();
      if (q) out.push(q);
    }
  }
  return out;
}

export function checkSpell(input: string, answer: string): boolean {
  return input.trim().toLowerCase() === answer.trim().toLowerCase();
}

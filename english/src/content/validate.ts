// 콘텐츠 검사 — 모든 파일을 형식대로 확인하고, 실패마다 «파일 + id + 무엇이»를 남긴다.
// (로더는 너그럽게 읽고 넘어가므로, 조용히 빠지는 항목이 없도록 여기서 엄격하게 잡는다.)
import { canBuild } from '../engine/order';

/** warn = 실패로 치지 않고 알리기만(검사 출력에 보인다) */
export type Issue = { file: string; id: string; msg: string; warn?: true };
type Files = Record<string, unknown>;
export type ValidateInput = {
  alphabet: Files; phonics: Files; words: Files; patterns: Files; grammar: Files; stories: Files;
};

const POS = new Set(['n', 'v', 'adj', 'adv', 'prep', 'pron', 'det', 'conj', 'int', 'phr']);
const SKIN = /[\u{1F3FB}-\u{1F3FF}]/u;
const PICT = /\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u{1F1E6}-\u{1F1FF}]|⃣/u;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const nonEmpty = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const lvOk = (x: unknown) => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 8;

function emojiIssue(e: unknown, allowEmpty: boolean): string | null {
  if (typeof e !== 'string') return 'emoji 칸이 없음(빈 글자 "" 라도 있어야 함)';
  if (e === '') return allowEmpty ? null : 'emoji 가 비어 있음';
  if (SKIN.test(e)) return `피부색 변형 이모지 금지: ${e}`;
  if (!PICT.test(e)) return `이모지가 아님: ${e}`;
  if (/[A-Za-z가-힣]/.test(e)) return `이모지 칸에 글자가 섞임: ${e}`;
  return null;
}

export function checkQuestion(q: unknown): string[] {
  const errs: string[] = [];
  if (!isObj(q)) return ['문제가 객체가 아님'];
  const opts = (o: unknown) => {
    if (!Array.isArray(o) || o.length < 2) return errs.push('options 가 2개 이상이어야 함');
    if (!o.every(nonEmpty)) errs.push('빈 보기');
    if (new Set(o.map((x) => String(x).trim().toLowerCase())).size !== o.length) errs.push(`보기 중복: ${o.join(' | ')}`);
    return 0;
  };
  const ans = (a: unknown, o: unknown) => {
    if (!Number.isInteger(a) || !Array.isArray(o) || (a as number) < 0 || (a as number) >= o.length) errs.push(`answer 범위 밖: ${String(a)}`);
  };
  switch (q.kind) {
    case 'choice':
      if (!nonEmpty(q.q)) errs.push('q 없음');
      opts(q.options); ans(q.answer, q.options);
      break;
    case 'blank':
      if (!nonEmpty(q.en) || !/_{3,}/.test(q.en)) errs.push(`blank.en 에 ___ 없음: ${String(q.en)}`);
      if (!nonEmpty(q.ko)) errs.push('ko 없음');
      opts(q.options); ans(q.answer, q.options);
      break;
    case 'listen':
      if (!nonEmpty(q.say)) errs.push('say 없음');
      opts(q.options); ans(q.answer, q.options);
      break;
    case 'spell':
      if (!nonEmpty(q.say)) errs.push('say 없음');
      if (!nonEmpty(q.ko)) errs.push('ko 없음');
      if (!nonEmpty(q.answer) || !/^[A-Za-z][A-Za-z '-]*$/.test(q.answer)) errs.push(`spell.answer 는 영문자만: ${String(q.answer)}`);
      break;
    case 'order': {
      if (!nonEmpty(q.ko)) errs.push('ko 없음');
      const toks = q.tokens;
      if (!Array.isArray(toks) || toks.length < 2 || !toks.every(nonEmpty)) { errs.push('tokens 가 2개 이상의 글자여야 함'); break; }
      if (!nonEmpty(q.answer)) { errs.push('answer 없음'); break; }
      if (!canBuild(toks as string[], q.answer)) errs.push(`tokens 로 answer 를 만들 수 없음: [${toks.join(' ')}] → "${q.answer}"`);
      if (q.alts !== undefined) {
        if (!Array.isArray(q.alts)) errs.push('alts 는 배열');
        else for (const a of q.alts) if (!nonEmpty(a) || !canBuild(toks as string[], a)) errs.push(`alts 를 tokens 로 만들 수 없음: "${String(a)}"`);
      }
      break;
    }
    default:
      errs.push(`모르는 kind: ${String(q.kind)}`);
  }
  return errs;
}

export type ValidateOpts = {
  /** 교차 참조(파닉스·알파벳·이야기의 Word.id)를 볼 때 더 인정할 단어 id — 견본 파닉스가 견본 단어를 가리킬 때 */
  extraWordIds?: Iterable<string>;
};

export function validateContent(input: ValidateInput, opts: ValidateOpts = {}): Issue[] {
  const out: Issue[] = [];
  const add = (file: string, id: string, msg: string) => out.push({ file: file.replace(/^\.\//, ''), id, msg });
  const warn = (file: string, id: string, msg: string) => out.push({ file: file.replace(/^\.\//, ''), id, msg, warn: true });
  const qcheck = (file: string, id: string, qs: unknown, need: boolean) => {
    if (!Array.isArray(qs)) { if (need) add(file, id, 'check/quiz 배열이 없음'); return; }
    if (need && qs.length === 0) add(file, id, '확인 문제가 0개');
    qs.forEach((q, i) => checkQuestion(q).forEach((m) => add(file, `${id}#q${i}`, m)));
  };

  // ── 단어 ──
  const wordIds = new Map<string, string>();
  const wordEnPos = new Map<string, string>();
  const packNames = new Map<string, string>();
  for (const [file, f] of Object.entries(input.words)) {
    if (!isObj(f)) { add(file, '-', '파일이 객체가 아님'); continue; }
    if (!nonEmpty(f.pack)) add(file, '-', 'pack 없음');
    else if (packNames.has(f.pack)) add(file, f.pack, `pack 이름 중복(${packNames.get(f.pack)})`);
    else packNames.set(f.pack, file);
    if (!nonEmpty(f.title)) add(file, String(f.pack), 'title 없음');
    if (!lvOk(f.world)) add(file, String(f.pack), `world 범위(1–8) 밖: ${String(f.world)}`);
    if (!lvOk(f.level)) add(file, String(f.pack), `level 범위(1–8) 밖: ${String(f.level)}`);
    if (!Array.isArray(f.words) || f.words.length === 0) { add(file, String(f.pack), 'words 가 비어 있음'); continue; }
    for (const w of f.words) {
      if (!isObj(w)) { add(file, '?', '단어가 객체가 아님'); continue; }
      const id = nonEmpty(w.id) ? w.id : `?${String(w.en)}`;
      if (!nonEmpty(w.id) || !/^w-[a-z0-9-]+$/.test(w.id)) add(file, id, `id 형식(w-소문자)이 아님: ${String(w.id)}`);
      else if (wordIds.has(w.id)) add(file, id, `id 중복(${wordIds.get(w.id)})`);
      else wordIds.set(w.id, file);
      if (!nonEmpty(w.en) || !/^[A-Za-z][A-Za-z .'’-]*$/.test(w.en)) add(file, id, `en 형식: ${String(w.en)}`);
      if (!nonEmpty(w.ko)) add(file, id, 'ko 없음');
      if (!POS.has(String(w.pos))) add(file, id, `pos 모름: ${String(w.pos)}`);
      if (!lvOk(w.level)) add(file, id, `level 범위(1–8) 밖: ${String(w.level)}`);
      else if (lvOk(f.level) && w.level !== f.level) add(file, id, `단어 level(${String(w.level)}) ≠ 묶음 level(${String(f.level)})`);
      const em = emojiIssue(w.emoji, true);
      if (em) add(file, id, em);
      if (w.ex !== undefined && (!isObj(w.ex) || !nonEmpty(w.ex.en) || !nonEmpty(w.ex.ko))) add(file, id, 'ex 는 {en, ko}');
      if (w.tags !== undefined && (!Array.isArray(w.tags) || !w.tags.every(nonEmpty))) add(file, id, 'tags 는 글자 배열');
      if (nonEmpty(w.en)) {
        const k = `${w.en.trim().toLowerCase()}|${String(w.pos)}`;
        const prev = wordEnPos.get(k);
        if (prev && prev !== file) add(file, id, `같은 단어(${w.en}/${String(w.pos)})가 다른 묶음에도 있음: ${prev}`);
        else if (prev === file) add(file, id, `같은 단어(${w.en}/${String(w.pos)})가 묶음 안에 두 번`);
        else wordEnPos.set(k, file);
      }
    }
  }

  const known = new Set([...wordIds.keys(), ...(opts.extraWordIds ?? [])]);

  // ── 알파벳 ──
  for (const [file, f] of Object.entries(input.alphabet)) {
    const letters = isObj(f) && Array.isArray(f.letters) ? f.letters : null;
    if (!letters) { add(file, '-', 'letters 배열이 없음'); continue; }
    const seen = new Set<string>();
    for (const l of letters) {
      if (!isObj(l)) { add(file, '?', '글자가 객체가 아님'); continue; }
      const id = String(l.lower ?? l.upper ?? '?');
      if (!nonEmpty(l.upper) || !/^[A-Z]$/.test(l.upper)) add(file, id, `upper 는 대문자 한 글자: ${String(l.upper)}`);
      if (!nonEmpty(l.lower) || !/^[a-z]$/.test(l.lower)) add(file, id, `lower 는 소문자 한 글자: ${String(l.lower)}`);
      if (nonEmpty(l.upper) && nonEmpty(l.lower) && l.upper.toLowerCase() !== l.lower) add(file, id, 'upper/lower 가 다른 글자');
      if (seen.has(id)) add(file, id, '글자 중복');
      seen.add(id);
      if (!nonEmpty(l.name) && !nonEmpty(l.nameKo)) add(file, id, 'name 또는 nameKo 없음');
      if (!nonEmpty(l.sound)) add(file, id, 'sound 없음');
      const lw = Array.isArray(l.words) ? l.words : [];
      const exs = Array.isArray(l.examples) ? l.examples : [];
      if (!nonEmpty(l.word) && lw.length === 0 && exs.length === 0) add(file, id, '예시 단어(word · words · examples) 없음');
      for (const w of [...(nonEmpty(l.word) ? [l.word] : []), ...lw])
        if (!nonEmpty(w)) add(file, id, 'words 항목이 빈 글자');
        else if (w.startsWith('w-') && known.size > 0 && !known.has(w)) add(file, id, `예시 단어 id 가 없음: ${w}`);
      exs.forEach((e, i) => {
        if (!isObj(e) || !nonEmpty(e.en) || !nonEmpty(e.ko)) add(file, `${id}#ex${i}`, 'examples 항목은 {en, ko, emoji}');
        else { const em = emojiIssue(e.emoji, true); if (em) add(file, `${id}#ex${i}`, em); }
      });
      if (l.emoji !== undefined) { const em = emojiIssue(l.emoji, true); if (em) add(file, id, em); }
    }
    if (seen.size !== 26) add(file, '-', `알파벳이 26자가 아님(${seen.size})`);
  }

  // ── 파닉스 ──
  for (const [file, f] of Object.entries(input.phonics)) {
    const units = isObj(f) && Array.isArray(f.units) ? f.units : null;
    if (!units) { add(file, '-', 'units 배열이 없음'); continue; }
    const ids = new Set<string>();
    for (const u of units) {
      if (!isObj(u)) { add(file, '?', '단원이 객체가 아님'); continue; }
      const id = String(u.id ?? '?');
      if (!nonEmpty(u.id)) add(file, id, 'id 없음');
      else if (ids.has(u.id)) add(file, id, 'id 중복');
      ids.add(id);
      for (const k of ['title', 'sound', 'tipKo'] as const) if (!nonEmpty(u[k])) add(file, id, `${k} 없음`);
      if (!Array.isArray(u.graphemes) || u.graphemes.length === 0 || !u.graphemes.every(nonEmpty)) add(file, id, 'graphemes 가 비어 있음');
      if (!Array.isArray(u.words) || u.words.length === 0) add(file, id, 'words 가 비어 있음');
      else for (const w of u.words) if (!nonEmpty(w) || !known.has(w)) add(file, id, `없는 단어 id: ${String(w)}`);
      if (u.level !== undefined && !lvOk(u.level)) add(file, id, `level 범위(1–8) 밖: ${String(u.level)}`);
      if (u.sentences !== undefined && (!Array.isArray(u.sentences) || !u.sentences.every((m) => isObj(m) && nonEmpty(m.en) && nonEmpty(m.ko)))) add(file, id, 'sentences 는 {en, ko} 배열');
      if (u.minimalPairs !== undefined) {
        if (!Array.isArray(u.minimalPairs)) add(file, id, 'minimalPairs 는 배열');
        else for (const p of u.minimalPairs) {
          if (!Array.isArray(p) || p.length !== 2 || !p.every(nonEmpty)) add(file, id, `minimalPairs 항목은 [a, b]: ${JSON.stringify(p)}`);
          else for (const w of p) if (w.startsWith('w-') && !known.has(w)) add(file, id, `minimalPairs 에 없는 단어 id: ${w}`);
        }
      }
    }
  }

  // ── 패턴 ──
  const patIds = new Map<string, string>();
  for (const [file, f] of Object.entries(input.patterns)) {
    if (!isObj(f) || !Array.isArray(f.patterns)) { add(file, '-', '{ world, patterns } 형식이 아님'); continue; }
    if (!lvOk(f.world)) add(file, '-', `world 범위(1–8) 밖: ${String(f.world)}`);
    for (const p of f.patterns) {
      if (!isObj(p)) { add(file, '?', '패턴이 객체가 아님'); continue; }
      const id = String(p.id ?? '?');
      if (!nonEmpty(p.id)) add(file, id, 'id 없음');
      else if (patIds.has(p.id)) add(file, id, `id 중복(${patIds.get(p.id)})`);
      else patIds.set(p.id, file);
      if (!lvOk(p.level)) add(file, id, `level 범위(1–8) 밖: ${String(p.level)}`);
      if (!nonEmpty(p.title)) add(file, id, 'title 없음');
      if (!nonEmpty(p.noteKo)) add(file, id, 'noteKo 없음');
      if (!Array.isArray(p.model) || p.model.length === 0 || !p.model.every((m) => isObj(m) && nonEmpty(m.en) && nonEmpty(m.ko))) add(file, id, 'model 은 {en, ko} 1개 이상');
      if (p.frame !== undefined) {
        if (!Array.isArray(p.frame) || !p.frame.every(nonEmpty)) add(file, id, 'frame 은 글자 배열');
        else {
          const names = new Set(Array.isArray(p.slots) ? p.slots.filter(isObj).map((x) => String(x.name)) : []);
          for (const line of p.frame) for (const m of line.matchAll(/\{([^}]+)\}/g)) if (!m[1].includes('/') && !names.has(m[1])) warn(file, id, `frame 의 {${m[1]}} 가 slots 에 없음 — 보기 없는 «자유 칸»으로 보여 줌(보기를 주려면 slots 에 추가)`);
        }
      }
      if (Array.isArray(p.model)) for (const m of p.model) if (isObj(m) && m.who !== undefined && !['A', 'B', 'C'].includes(String(m.who))) add(file, id, `model.who 는 A/B/C: ${String(m.who)}`);
      if (p.slots !== undefined && (!Array.isArray(p.slots) || !p.slots.every((s) => isObj(s) && nonEmpty(s.name) && Array.isArray(s.options) && s.options.length > 0))) add(file, id, 'slots 는 {name, options[]}');
      qcheck(file, id, p.check, true);
    }
  }

  // ── 문법 ──
  const gIds = new Map<string, string>();
  for (const [file, f] of Object.entries(input.grammar)) {
    if (!isObj(f)) { add(file, '-', '파일이 객체가 아님'); continue; }
    const id = String(f.id ?? '?');
    if (!nonEmpty(f.id)) add(file, id, 'id 없음');
    else if (gIds.has(f.id)) add(file, id, `id 중복(${gIds.get(f.id)})`);
    else gIds.set(f.id, file);
    if (!lvOk(f.world)) add(file, id, `world 범위(1–8) 밖: ${String(f.world)}`);
    if (!lvOk(f.level)) add(file, id, `level 범위(1–8) 밖: ${String(f.level)}`);
    if (!nonEmpty(f.title)) add(file, id, 'title 없음');
    if (!Array.isArray(f.explainKo) || f.explainKo.length === 0 || !f.explainKo.every(nonEmpty)) add(file, id, 'explainKo 가 비어 있음');
    if (!Array.isArray(f.examples) || f.examples.length === 0 || !f.examples.every((m) => isObj(m) && nonEmpty(m.en) && nonEmpty(m.ko))) add(file, id, 'examples 는 {en, ko} 1개 이상');
    if (f.mistakes !== undefined && (!Array.isArray(f.mistakes) || !f.mistakes.every((m) => isObj(m) && nonEmpty(m.wrong) && nonEmpty(m.right) && nonEmpty(m.ko)))) add(file, id, 'mistakes 는 {wrong, right, ko} 배열');
    qcheck(file, id, f.check, true);
  }

  // ── 이야기 ──
  const sIds = new Map<string, string>();
  for (const [file, f] of Object.entries(input.stories)) {
    if (!isObj(f)) { add(file, '-', '파일이 객체가 아님'); continue; }
    const id = String(f.id ?? '?');
    if (!nonEmpty(f.id)) add(file, id, 'id 없음');
    else if (sIds.has(f.id)) add(file, id, `id 중복(${sIds.get(f.id)})`);
    else sIds.set(f.id, file);
    if (!lvOk(f.level)) add(file, id, `level 범위(1–8) 밖: ${String(f.level)}`);
    if (!nonEmpty(f.title)) add(file, id, 'title 없음');
    if (!nonEmpty(f.titleKo)) add(file, id, 'titleKo 없음');
    const em = emojiIssue(f.emoji, false);
    if (em) add(file, id, em);
    if (!Array.isArray(f.pages) || f.pages.length === 0) { add(file, id, 'pages 가 비어 있음'); continue; }
    const n = f.pages.length;
    f.pages.forEach((p, i) => {
      const pid = `${id}@p${i}`;
      if (!isObj(p)) { add(file, pid, '쪽이 객체가 아님'); return; }
      if (!nonEmpty(p.en)) add(file, pid, 'en 없음');
      if (!nonEmpty(p.ko)) add(file, pid, 'ko 없음');
      if (p.emoji !== undefined) { const e = emojiIssue(p.emoji, true); if (e) add(file, pid, e); }
      if (p.end !== undefined && typeof p.end !== 'boolean') add(file, pid, 'end 는 true/false');
      if (p.next !== undefined && (!Number.isInteger(p.next) || (p.next as number) < 0 || (p.next as number) >= n)) add(file, pid, `next 가 없는 쪽: ${String(p.next)}`);
      if (p.choices !== undefined) {
        if (!Array.isArray(p.choices) || p.choices.length < 2) add(file, pid, 'choices 는 2개 이상');
        else for (const c of p.choices) {
          if (!isObj(c) || !nonEmpty(c.en) || !nonEmpty(c.ko)) add(file, pid, '갈림길은 {en, ko, goto}');
          else if (!Number.isInteger(c.goto) || (c.goto as number) < 0 || (c.goto as number) >= n) add(file, pid, `goto 가 없는 쪽(0부터 셈, 쪽 수 ${n}): ${String(c.goto)}`);
          else if (c.goto === i) add(file, pid, 'goto 가 자기 쪽');
        }
      }
    });
    qcheck(file, id, f.quiz, true);
    if (f.world !== undefined && !lvOk(f.world)) add(file, id, `world 범위(1–8) 밖: ${String(f.world)}`);
    if (f.mode !== undefined && f.mode !== 'picture' && f.mode !== 'branch') add(file, id, `mode 는 picture/branch: ${String(f.mode)}`);
    if (f.mode === 'branch' && !f.pages.some((p) => isObj(p) && Array.isArray(p.choices))) add(file, id, 'branch 이야기에 갈림길이 없음');
    if (f.vocab !== undefined) {
      if (!Array.isArray(f.vocab)) add(file, id, 'vocab 은 배열');
      else f.vocab.forEach((v, i) => {
        if (!isObj(v) || !nonEmpty(v.en) || !nonEmpty(v.ko)) add(file, `${id}#v${i}`, 'vocab 항목은 {en, ko, emoji}');
        else { const e = emojiIssue(v.emoji, true); if (e) add(file, `${id}#v${i}`, e); }
      });
    }
    // 갈림길 이야기: 갈래마다 끝(end)에 닿아야 한다 — 끝 없이 다른 갈래로 새지 않게
    if (f.pages.some((p) => isObj(p) && Array.isArray(p.choices))) {
      const pages = f.pages as Record<string, unknown>[];
      const targets = new Set<number>();
      pages.forEach((p) => Array.isArray(p.choices) && (p.choices as Record<string, unknown>[]).forEach((c) => typeof c.goto === 'number' && targets.add(c.goto)));
      for (const t of targets) {
        let i = t, steps = 0, ok = false;
        while (i >= 0 && i < n && steps++ < n) {
          const p = pages[i];
          if (!isObj(p) || p.end === true || Array.isArray(p.choices)) { ok = true; break; }
          const nx = typeof p.next === 'number' ? p.next : i + 1;
          if (nx !== i + 1) { ok = true; break; }
          if (targets.has(nx)) break; // 다른 갈래 시작으로 샘
          i = nx;
        }
        if (i >= n) ok = true;
        if (!ok) add(file, `${id}@p${t}`, '이 갈래가 end: true 없이 다른 갈래로 이어짐');
      }
    }
    if (!Array.isArray(f.words) || !f.words.every(nonEmpty)) add(file, id, 'words 는 글자 배열');
    else for (const w of f.words) if (w.startsWith('w-') && known.size > 0 && !known.has(w)) add(file, id, `없는 단어 id: ${w}`);
  }
  return out;
}

export const errorsOnly = (issues: Issue[]) => issues.filter((i) => !i.warn);
export const warningsOnly = (issues: Issue[]) => issues.filter((i) => i.warn);

export function formatIssues(issues: Issue[], max = 80): string {
  const lines = issues.slice(0, max).map((i) => `  ${i.warn ? '(알림) ' : ''}${i.file} · ${i.id} · ${i.msg}`);
  if (issues.length > max) lines.push(`  … 외 ${issues.length - max}건`);
  return lines.join('\n');
}

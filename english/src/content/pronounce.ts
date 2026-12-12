// 발음 놀이 콘텐츠 — content/pronounce/*.json (발음 챌린지 계단 · 억양 세계여행).
// 문제 은행(Item)과 따로 둔다: 이 놀이들은 «별만» 주고 SRS·코인에 들어가지 않는다(말소리는 앱이 확인할 수 없다).
// 문장은 직접 지었거나 오래된 «공공의» 잰말놀이(She sells seashells… 등)만 쓴다.

export type PairWord = [string, string, string, string]; // [a, b, a 뜻, b 뜻]
export type MinimalPair = { id: string; label: string; tipKo: string; words: PairWord[] };
export type LadderItem = { id: string; en: string; ko: string; level: 1 | 2; twister?: boolean };
export type LadderStepContent = { step: number; items: LadderItem[] };
export type Accent = { lang: string; flag: string; ko: string };
export type AccentSentence = { id: string; en: string; ko: string };
export type WordDiff = { id: string; ko: string; emoji: string; us: string; uk: string };
export type SoundDiff = { id: string; word: string; us: string; uk: string; tipKo: string };
export type PronounceContent = {
  pairs: MinimalPair[];
  steps: LadderStepContent[];
  accents: Accent[];
  sentences: AccentSentence[];
  words: WordDiff[];
  sounds: SoundDiff[];
};

type Raw = Record<string, unknown>;
export const PRONOUNCE_RAW: Raw = import.meta.glob('./pronounce/*.json', { eager: true, import: 'default' }) as Raw;

const isObj = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const s = (x: unknown) => (typeof x === 'string' ? x : '');

/** 파일들을 한 덩어리로(형식이 어긋난 항목은 버림 — 엄격한 확인은 validatePronounce) */
export function buildPronounce(raw: Raw = PRONOUNCE_RAW): PronounceContent {
  const out: PronounceContent = { pairs: [], steps: [], accents: [], sentences: [], words: [], sounds: [] };
  for (const k of Object.keys(raw).sort()) {
    const f = raw[k];
    if (!isObj(f)) continue;
    for (const p of arr(f.pairs)) if (isObj(p) && s(p.id) && Array.isArray(p.words))
      out.pairs.push({ id: s(p.id), label: s(p.label), tipKo: s(p.tipKo), words: arr(p.words).filter((w): w is PairWord => Array.isArray(w) && w.length === 4 && w.every((x) => typeof x === 'string')) });
    for (const st of arr(f.steps)) if (isObj(st) && typeof st.step === 'number')
      out.steps.push({ step: st.step, items: arr(st.items).filter(isObj).filter((i) => s(i.id) && s(i.en)).map((i) => ({ id: s(i.id), en: s(i.en), ko: s(i.ko), level: i.level === 2 ? 2 : 1, ...(i.twister ? { twister: true } : {}) })) });
    for (const a of arr(f.accents)) if (isObj(a) && s(a.lang)) out.accents.push({ lang: s(a.lang), flag: s(a.flag), ko: s(a.ko) });
    for (const a of arr(f.sentences)) if (isObj(a) && s(a.id) && s(a.en)) out.sentences.push({ id: s(a.id), en: s(a.en), ko: s(a.ko) });
    for (const a of arr(f.words)) if (isObj(a) && s(a.id) && s(a.us) && s(a.uk)) out.words.push({ id: s(a.id), ko: s(a.ko), emoji: s(a.emoji), us: s(a.us), uk: s(a.uk) });
    for (const a of arr(f.sounds)) if (isObj(a) && s(a.id) && s(a.word)) out.sounds.push({ id: s(a.id), word: s(a.word), us: s(a.us), uk: s(a.uk), tipKo: s(a.tipKo) });
  }
  out.steps.sort((a, b) => a.step - b.step);
  return out;
}

let cache: PronounceContent | null = null;
export const pronounce = () => (cache ??= buildPronounce());

/** 엄격한 검사 — 틀린 곳을 «파일 · id · 무엇» 글로 */
export function validatePronounce(raw: Raw): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();
  const uniq = (file: string, id: string) => { if (ids.has(id)) errs.push(`${file} ${id}: id 가 겹쳐요`); ids.add(id); };
  const EN = /^[A-Za-z][A-Za-z ,.'?!-]*$/;
  const steps = new Set<number>();
  let accents = 0, pairs = 0, words = 0;
  for (const file of Object.keys(raw).sort()) {
    const f = raw[file];
    if (!isObj(f)) { errs.push(`${file}: 객체가 아니에요`); continue; }
    for (const p of arr(f.pairs)) {
      if (!isObj(p)) { errs.push(`${file}: pairs 항목 형식`); continue; }
      const id = s(p.id); uniq(file, id); pairs++;
      if (!s(p.label)) errs.push(`${file} ${id}: label 없음`);
      if (s(p.tipKo).length < 8) errs.push(`${file} ${id}: 입 모양 팁(tipKo)이 없어요`);
      const ws = arr(p.words);
      if (ws.length < 2) errs.push(`${file} ${id}: 짝 단어가 2쌍 이상이어야 해요`);
      for (const w of ws) {
        if (!Array.isArray(w) || w.length !== 4 || !w.every((x) => typeof x === 'string' && x)) { errs.push(`${file} ${id}: 짝은 [a, b, a뜻, b뜻]`); continue; }
        if (!EN.test(w[0]) || !EN.test(w[1])) errs.push(`${file} ${id}: 영어 낱말 형식(${w[0]}/${w[1]})`);
        if (w[0].toLowerCase() === w[1].toLowerCase()) errs.push(`${file} ${id}: 짝이 같은 낱말`);
      }
    }
    for (const st of arr(f.steps)) {
      if (!isObj(st) || typeof st.step !== 'number') { errs.push(`${file}: steps 항목 형식`); continue; }
      if (st.step < 2 || st.step > 6) errs.push(`${file}: 계단은 2–6(1계단은 소리 짝꿍 pairs)`);
      steps.add(st.step);
      const items = arr(st.items).filter(isObj);
      if (!items.some((i) => i.level !== 2)) errs.push(`${file} ${st.step}단계: 3학년용(level 1) 줄이 없어요`);
      if (items.length < 3) errs.push(`${file} ${st.step}단계: 3줄 이상`);
      for (const i of items) {
        const id = s(i.id); uniq(file, id);
        if (!EN.test(s(i.en))) errs.push(`${file} ${id}: 영어 형식(${s(i.en)})`);
        if (!s(i.ko)) errs.push(`${file} ${id}: 한국어 뜻(ko) 없음`);
        if (i.level !== 1 && i.level !== 2) errs.push(`${file} ${id}: level 은 1 또는 2`);
        const n = s(i.en).split(/\s+/).length;
        if (st.step === 2 && n !== 1) errs.push(`${file} ${id}: 2단계는 한 낱말`);
        if (st.step === 3 && n !== 2) errs.push(`${file} ${id}: 3단계는 두 낱말`);
        if (st.step >= 4 && n < 3) errs.push(`${file} ${id}: ${st.step}단계는 문장`);
        if (st.step >= 5 && !i.twister) errs.push(`${file} ${id}: 5–6계단은 잰말놀이(twister: true)`);
        if (st.step < 5 && i.twister) errs.push(`${file} ${id}: 잰말놀이는 5–6계단에만`);
        if (i.level === 1 && n > 10) errs.push(`${file} ${id}: 3학년용 줄은 10낱말까지`);
      }
    }
    for (const a of arr(f.accents)) {
      if (!isObj(a) || !/^en-[A-Z]{2}$/.test(s(a.lang)) || !s(a.flag) || !s(a.ko)) errs.push(`${file}: 억양 항목 형식(${JSON.stringify(a)})`);
      else accents++;
    }
    for (const a of arr(f.sentences)) { if (!isObj(a) || !EN.test(s(a.en)) || !s(a.ko)) errs.push(`${file}: 억양 문장 형식`); else uniq(file, s(a.id)); }
    for (const a of arr(f.words)) {
      if (!isObj(a) || !s(a.us) || !s(a.uk) || !s(a.ko)) { errs.push(`${file}: 낱말 차이 형식`); continue; }
      uniq(file, s(a.id)); words++;
      if (s(a.us) === s(a.uk)) errs.push(`${file} ${s(a.id)}: 미국·영국 낱말이 같아요`);
    }
    for (const a of arr(f.sounds)) { if (!isObj(a) || !s(a.word) || !s(a.us) || !s(a.uk) || !s(a.tipKo)) errs.push(`${file}: 소리 차이 형식`); else uniq(file, s(a.id)); }
  }
  if (pairs < 6) errs.push(`소리 짝꿍이 ${pairs}개 — r/l · f/p · v/b · th/s · z/j · i/ee 여섯 가지`);
  for (let k = 2; k <= 6; k++) if (!steps.has(k)) errs.push(`계단 ${k} 콘텐츠가 없어요`);
  if (accents < 2) errs.push('억양이 2개 이상이어야 해요');
  if (words < 4) errs.push('미국·영국 낱말 차이가 4개 이상이어야 해요');
  return errs;
}

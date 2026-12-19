// 한어병음 — 성조 부호(nǐ hǎo)와 성조 숫자(ni3 hao3)를 같은 열쇠로 읽고, 주음부호(ㄋㄧˇ ㄏㄠˇ)로 바꾼다.
// 콘텐츠의 주음부호는 사람이 따로 적지 않고 여기서 만든다 — 병음 하나만 맞으면 둘이 어긋날 일이 없다.

export interface Syllable {
  /** 성조 없는 철자(ü 는 그대로, j/q/x/y 뒤 u 는 철자대로 u) */
  base: string;
  /** 1–4 성, 5 = 경성 */
  tone: 1 | 2 | 3 | 4 | 5;
}

const MARKS: Record<string, [string, number]> = {};
for (const [plain, row] of Object.entries({
  a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ',
})) {
  [...row].forEach((ch, k) => { MARKS[ch] = [plain, k + 1]; });
}

// ── 맞는 음절 목록(성모 × 운모 결합 규칙). 조금 넉넉하게 잡는다 — 목적은 음절 나누기와 오타 잡기.
const ZERO = [
  'a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'er',
  'yi', 'ya', 'ye', 'yao', 'you', 'yan', 'yin', 'yang', 'ying', 'yong',
  'wu', 'wa', 'wo', 'wai', 'wei', 'wan', 'wen', 'wang', 'weng',
  'yu', 'yue', 'yuan', 'yun',
];
const F_A = ['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong'];
const F_I = ['i', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing'];
const F_U = ['u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang'];
const COMBOS: Array<[string[], string[]]> = [
  [['b', 'p', 'm'], ['a', 'o', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'i', 'ie', 'iao', 'iu', 'ian', 'in', 'ing', 'u']],
  [['f'], ['a', 'o', 'ei', 'ou', 'an', 'en', 'ang', 'eng', 'u']],
  [['m'], ['e']],
  [['d', 't'], [...F_A, ...F_I, 'u', 'uo', 'ui', 'uan', 'un']],
  [['n', 'l'], [...F_A, ...F_I, 'u', 'uo', 'uan', 'un', 'ü', 'üe', 'iang']],
  [['g', 'k', 'h'], [...F_A.filter((f) => f !== 'o'), ...F_U]],
  [['j', 'q', 'x'], [...F_I, 'iong', 'u', 'ue', 'uan', 'un']],
  [['zh', 'ch', 'sh', 'r'], [...F_A.filter((f) => f !== 'o'), 'i', ...F_U]],
  [['z', 'c', 's'], [...F_A.filter((f) => f !== 'o'), 'i', 'u', 'uo', 'ui', 'uan', 'un']],
];
export const SYLLABLES: ReadonlySet<string> = (() => {
  const s = new Set<string>(ZERO);
  for (const [ins, fins] of COMBOS) for (const i of ins) for (const f of fins) s.add(i + f);
  return s;
})();

const SPLIT = /[\s'’\-·,.!?;:，。！？、；：「」『』（）()]+/;

/** 병음 글(성조 부호든 숫자든)을 음절로 나눈다. 못 읽으면 null. */
export function parsePinyin(text: string): Syllable[] | null {
  const src = text.normalize('NFC').toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü');
  const words = src.split(SPLIT).filter(Boolean);
  if (!words.length) return null;
  const out: Syllable[] = [];
  for (const w of words) {
    const r = parseWord(w);
    if (!r) return null;
    out.push(...r);
  }
  return out;
}

function parseWord(w: string): Syllable[] | null {
  const letters: string[] = [];
  const mark: number[] = [];
  const digitAt = new Map<number, number>(); // 글자 위치 → 그 앞 음절의 숫자 성조
  for (const ch of w) {
    if (/[0-5]/.test(ch)) {
      if (!letters.length) return null;
      digitAt.set(letters.length, Number(ch));
      continue;
    }
    const m = MARKS[ch];
    if (m) { letters.push(m[0]); mark.push(m[1]); continue; }
    if (/[a-zü]/.test(ch)) { letters.push(ch); mark.push(0); continue; }
    return null;
  }
  const n = letters.length;
  const memo = new Map<number, Syllable[] | null>();
  const go = (i: number): Syllable[] | null => {
    if (i === n) return [];
    if (memo.has(i)) return memo.get(i)!;
    let res: Syllable[] | null = null;
    for (let L = Math.min(6, n - i); L >= 1 && !res; L--) {
      const end = i + L;
      const base = letters.slice(i, end).join('');
      if (!SYLLABLES.has(base)) continue;
      // 숫자 성조로 끊긴 자리를 넘어갈 수 없다
      let crosses = false;
      for (let k = i + 1; k < end; k++) if (digitAt.has(k)) crosses = true;
      if (crosses) continue;
      // a/o/e 로 시작하는 음절은 단어 중간이면 격음 부호(')가 있어야 한다 → 여기선 단어 첫머리나 숫자 뒤만
      if (i > 0 && /^[aoe]/.test(base) && !digitAt.has(i)) continue;
      const marks = mark.slice(i, end).filter((t) => t > 0);
      if (marks.length > 1) continue;
      const t = marks[0] ?? digitAt.get(end) ?? 5;
      const rest = go(end);
      if (rest) res = [{ base, tone: (t === 0 ? 5 : t) as Syllable['tone'] }, ...rest];
    }
    memo.set(i, res);
    return res;
  };
  return go(0);
}

/** 비교용 열쇠: "ni3 hao3". 못 읽으면 null. */
export function pinyinKey(text: string): string | null {
  const s = parsePinyin(text);
  return s ? s.map((x) => x.base + x.tone).join(' ') : null;
}

/** 성조 부호가 하나라도 있는지(콘텐츠 검사용) */
export function hasToneMarks(text: string): boolean {
  return [...text.normalize('NFC')].some((ch) => ch in MARKS);
}

const VOWEL_MARKS: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
/** 음절 하나에 성조 부호를 얹는다(a·e 우선, ou 는 o, 그 밖엔 마지막 모음). */
export function markSyllable(base: string, tone: number): string {
  if (tone < 1 || tone > 4) return base;
  let idx = base.search(/[ae]/);
  if (idx < 0) idx = base.indexOf('ou');
  if (idx < 0) {
    for (let k = base.length - 1; k >= 0; k--) if ('iouü'.includes(base[k])) { idx = k; break; }
  }
  if (idx < 0) return base;
  const v = base[idx];
  return base.slice(0, idx) + VOWEL_MARKS[v][tone - 1] + base.slice(idx + 1);
}

/** 숫자 병음 → 부호 병음("ni3 hao3" → "nǐ hǎo"). 못 읽으면 원문. */
export function numbersToMarks(text: string): string {
  const s = parsePinyin(text);
  return s ? s.map((x) => markSyllable(x.base, x.tone)).join(' ') : text;
}

// ── 주음부호
const ZY_INIT: Record<string, string> = {
  b: 'ㄅ', p: 'ㄆ', m: 'ㄇ', f: 'ㄈ', d: 'ㄉ', t: 'ㄊ', n: 'ㄋ', l: 'ㄌ', g: 'ㄍ', k: 'ㄎ', h: 'ㄏ',
  j: 'ㄐ', q: 'ㄑ', x: 'ㄒ', zh: 'ㄓ', ch: 'ㄔ', sh: 'ㄕ', r: 'ㄖ', z: 'ㄗ', c: 'ㄘ', s: 'ㄙ',
};
const ZY_FINAL: Record<string, string> = {
  '': '', a: 'ㄚ', o: 'ㄛ', e: 'ㄜ', 'ê': 'ㄝ', ai: 'ㄞ', ei: 'ㄟ', ao: 'ㄠ', ou: 'ㄡ', an: 'ㄢ', en: 'ㄣ', ang: 'ㄤ', eng: 'ㄥ', er: 'ㄦ',
  ong: 'ㄨㄥ', i: 'ㄧ', ia: 'ㄧㄚ', ie: 'ㄧㄝ', iao: 'ㄧㄠ', iou: 'ㄧㄡ', ian: 'ㄧㄢ', in: 'ㄧㄣ', iang: 'ㄧㄤ', ing: 'ㄧㄥ', iong: 'ㄩㄥ',
  u: 'ㄨ', ua: 'ㄨㄚ', uo: 'ㄨㄛ', uai: 'ㄨㄞ', uei: 'ㄨㄟ', uan: 'ㄨㄢ', uen: 'ㄨㄣ', uang: 'ㄨㄤ', ueng: 'ㄨㄥ',
  'ü': 'ㄩ', 'üe': 'ㄩㄝ', 'üan': 'ㄩㄢ', 'ün': 'ㄩㄣ',
};
const ZERO_FINAL: Record<string, string> = {
  yi: 'i', ya: 'ia', ye: 'ie', yao: 'iao', you: 'iou', yan: 'ian', yin: 'in', yang: 'iang', ying: 'ing', yong: 'iong',
  wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'uei', wan: 'uan', wen: 'uen', wang: 'uang', weng: 'ueng',
  yu: 'ü', yue: 'üe', yuan: 'üan', yun: 'ün',
};
const ZY_TONE = ['', '', 'ˊ', 'ˇ', 'ˋ'];

/** 음절 하나 → 주음부호. */
export function syllableToZhuyin(s: Syllable): string {
  let init = '';
  let fin: string;
  const b = s.base;
  if (ZERO_FINAL[b] !== undefined) fin = ZERO_FINAL[b];
  else {
    const two = b.slice(0, 2);
    init = ['zh', 'ch', 'sh'].includes(two) ? two : b[0] in ZY_INIT ? b[0] : '';
    fin = b.slice(init.length);
    if (['j', 'q', 'x'].includes(init) && fin.startsWith('u')) fin = 'ü' + fin.slice(1);
    if (fin === 'iu') fin = 'iou';
    else if (fin === 'ui') fin = 'uei';
    else if (fin === 'un') fin = 'uen';
    if (['zh', 'ch', 'sh', 'r', 'z', 'c', 's'].includes(init) && fin === 'i') fin = '';
  }
  const body = (init ? ZY_INIT[init] : '') + (ZY_FINAL[fin] ?? '?');
  return s.tone === 5 ? '˙' + body : body + ZY_TONE[s.tone];
}

/** 병음 글 → 주음부호(음절 사이 띄움). 못 읽으면 null. */
export function toZhuyin(pinyin: string): string | null {
  const s = parsePinyin(pinyin);
  return s ? s.map(syllableToZhuyin).join(' ') : null;
}

/** 한자(번체) 글자 수 — 병음 음절 수와 대조할 때 쓴다. */
export function hanCount(text: string): number {
  return [...text].filter((ch) => /\p{Script=Han}/u.test(ch)).length;
}

export const TONE_NAME = ['', '1성(높고 평평)', '2성(올라감)', '3성(낮게 꺾임)', '4성(떨어짐)', '경성(가볍게)'];

/**
 * 본토 병음의 얼화(儿化) — «huìr»·«diǎnr»·«zhèr» 처럼 음절 끝에 r 이 붙고 글자 儿 하나가 따로 소리 나지 않는다.
 * 낱말마다 읽어 보고, 못 읽으면 끝의 r 을 떼고 다시 읽는다. erhua = 그렇게 뗀 r 의 수(= 소리 없는 儿 의 수).
 */
export function parsePinyinErhua(text: string): { syllables: Syllable[]; erhua: number } | null {
  const words = text.normalize('NFC').split(SPLIT).filter(Boolean);
  if (!words.length) return null;
  const out: Syllable[] = [];
  let erhua = 0;
  for (const w of words) {
    let s = parsePinyin(w);
    if (!s && /r$/i.test(w) && w.length > 1) {
      s = parsePinyin(w.slice(0, -1));
      if (s) erhua++;
    }
    if (!s) return null;
    out.push(...s);
  }
  return { syllables: out, erhua };
}

/** 주음부호 글자(ㄅ–ㄩ · 확장 ㆠ–ㆿ · 성조 ˊˇˋ˙ 는 따로 보지 않는다) */
export const BOPOMOFO = /[\u3100-\u312f\u31a0-\u31bf]/;

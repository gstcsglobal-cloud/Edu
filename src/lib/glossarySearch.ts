// 용어집 화면용 정렬·검색 — 화면(GlossaryPage)과 검사가 같은 함수를 쓴다.
// 정렬: 한글로 시작하는 말을 가나다순으로 먼저, 영문·약어·숫자로 시작하는 말은 뒤에(ICU 'ko' 정렬은 영문을 앞에 두므로 두 무리로 나눈다).
// 검색: 띄어쓰기·대소문자·아래첨자(₂)를 무시하고 용어와 쉬운 설명 모두에서 찾는다. 초성만 치면(ㅁㅈ) 용어의 초성과 맞춘다.
import type { GlossaryEntry } from '../content/schema';

const HANGUL_START = /^[가-힣ㄱ-ㆎ]/;
const SUBS: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';

export function normalizeQuery(s: string): string {
  return s.normalize('NFC').toLowerCase().replace(/[₀-₉]/g, (c) => SUBS[c] ?? c).replace(/[\s·・,]/g, '');
}

/** 한글 음절의 초성만(다른 글자는 그대로) — «몰분율» → «ㅁㅂㅇ» */
export function choseong(s: string): string {
  let out = '';
  for (const ch of s) {
    const c = ch.charCodeAt(0) - 0xac00;
    out += c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch;
  }
  return out;
}

const isAllCho = (q: string) => q.length > 0 && [...q].every((c) => CHO.includes(c));

export function isHangulTerm(term: string): boolean {
  return HANGUL_START.test(term.trim());
}

const collator = new Intl.Collator('ko', { sensitivity: 'base', numeric: true });

export function sortGlossary(list: readonly GlossaryEntry[]): GlossaryEntry[] {
  return [...list].sort((a, b) => {
    const ga = isHangulTerm(a.term) ? 0 : 1;
    const gb = isHangulTerm(b.term) ? 0 : 1;
    return ga - gb || collator.compare(a.term, b.term);
  });
}

export interface IndexedEntry { e: GlossaryEntry; term: string; plain: string; cho: string }

export function indexGlossary(list: readonly GlossaryEntry[]): IndexedEntry[] {
  return sortGlossary(list).map((e) => {
    const term = normalizeQuery(e.term);
    return { e, term, plain: normalizeQuery(e.plain), cho: choseong(term) };
  });
}

/** 용어에서 맞은 것을 먼저(앞부분 일치 → 포함), 설명에서만 맞은 것은 뒤로. 각 무리 안에서는 가나다 순서를 지킨다. */
export function searchGlossary(index: readonly IndexedEntry[], query: string): GlossaryEntry[] {
  const q = normalizeQuery(query);
  if (!q) return index.map((x) => x.e);
  const cho = isAllCho(q);
  const starts: GlossaryEntry[] = [], inTerm: GlossaryEntry[] = [], inPlain: GlossaryEntry[] = [];
  for (const x of index) {
    if (cho) {
      if (x.cho.startsWith(q)) starts.push(x.e);
      else if (x.cho.includes(q)) inTerm.push(x.e);
      continue;
    }
    if (x.term.startsWith(q)) starts.push(x.e);
    else if (x.term.includes(q)) inTerm.push(x.e);
    else if (x.plain.includes(q)) inPlain.push(x.e);
  }
  return [...starts, ...inTerm, ...inPlain];
}

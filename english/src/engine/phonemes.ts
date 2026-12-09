// 소리 조각(파닉스) — 단어를 «글자 이름»이 아니라 «소리» 조각으로 나눈다.
// 브라우저 음성(TTS)은 소리 기호를 못 읽으니, 그 소리에 가장 가깝게 들리는 «철자»를 쓴다(예: c → "kuh", sh → "shh").
// 완벽한 음소가 아니라 «아이가 이어 붙여 단어가 들리게» 하는 것이 목표다. 표는 한 곳(여기) — 화면은 이걸 읽기만 한다.

export type Seg = {
  /** 화면에 보일 글자 조각(예: 'sh', 'igh', 'a') */
  g: string;
  /** TTS 로 읽을 소리 철자 — 빈 글자면 «소리 없음»(마법의 e) */
  say: string;
  /** 조각의 종류(화면 색) */
  kind: 'consonant' | 'vowel' | 'team' | 'silent';
};

/** 자음 — 짧게 끊어 읽는 소리 */
export const CONSONANT: Record<string, string> = {
  b: 'buh', c: 'kuh', d: 'duh', f: 'fff', g: 'guh', h: 'huh', j: 'juh', k: 'kuh', l: 'lll', m: 'mmm', n: 'nnn',
  p: 'puh', q: 'kuh', r: 'rrr', s: 'sss', t: 'tuh', v: 'vvv', w: 'wuh', x: 'ks', y: 'yuh', z: 'zzz'
};
/** 두 글자 이상이 한 소리 */
export const DIGRAPH: Record<string, string> = {
  sh: 'shh', ch: 'chuh', th: 'thh', wh: 'wuh', ph: 'fff', ck: 'kuh', ng: 'ng', nk: 'nk', qu: 'kwuh',
  tch: 'chuh', dge: 'juh', kn: 'nnn', wr: 'rrr',
  ll: 'lll', ss: 'sss', ff: 'fff', zz: 'zzz', tt: 'tuh', pp: 'puh', bb: 'buh', dd: 'duh', gg: 'guh', mm: 'mmm', nn: 'nnn', rr: 'rrr'
};
/** 짧은 모음 */
export const SHORT: Record<string, string> = { a: 'aah', e: 'eh', i: 'ih', o: 'ah', u: 'uh' };
/** 긴 모음(마법의 e: cake, bike, home, cute, Pete) */
export const LONG: Record<string, string> = { a: 'ay', e: 'ee', i: 'eye', o: 'oh', u: 'you' };
/** 모음 짝·r 모음 */
export const TEAM: Record<string, string> = {
  igh: 'eye', eigh: 'ay', ai: 'ay', ay: 'ay', ee: 'ee', ea: 'ee', ey: 'ee', ie: 'eye', oa: 'oh', oe: 'oh', ow: 'oh', ou: 'ow',
  oo: 'oo', ew: 'you', ue: 'you', oi: 'oy', oy: 'oy', au: 'aw', aw: 'aw',
  ar: 'ar', or: 'or', er: 'er', ir: 'er', ur: 'er', air: 'air', ear: 'ear'
};

const VOWELS = 'aeiou';
const isV = (c: string | undefined) => !!c && VOWELS.includes(c);

/** 단어 → 소리 조각. 알파벳이 아닌 글자는 버린다. */
export function segment(word: string): Seg[] {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  const out: Seg[] = [];
  // 마법의 e: 끝이 «모음 + 자음 1개 + e» (cake, bike, home, cute) — 그 모음은 길게, 끝 e 는 소리 없음
  const magic = w.length >= 3 && w.endsWith('e') && !isV(w[w.length - 2]) && isV(w[w.length - 3]) && !(w.length >= 4 && isV(w[w.length - 4]));
  const magicAt = magic ? w.length - 3 : -1;
  let i = 0;
  while (i < w.length) {
    if (magic && i === w.length - 1) { out.push({ g: 'e', say: '', kind: 'silent' }); i++; continue; }
    if (i === magicAt) { out.push({ g: w[i], say: LONG[w[i]], kind: 'vowel' }); i++; continue; }
    const rest = w.slice(i);
    // 모음 짝·r 모음(긴 것부터) — 단, 마법의 e 자리를 먹지 않게
    const team = Object.keys(TEAM).sort((a, b) => b.length - a.length).find((t) => rest.startsWith(t) && !(magic && i + t.length > magicAt && i <= magicAt));
    if (team) { out.push({ g: team, say: TEAM[team], kind: 'team' }); i += team.length; continue; }
    const di = Object.keys(DIGRAPH).sort((a, b) => b.length - a.length).find((d) => rest.startsWith(d) && !(magic && i + d.length > w.length - 1));
    if (di) { out.push({ g: di, say: DIGRAPH[di], kind: 'consonant' }); i += di.length; continue; }
    const c = w[i];
    if (isV(c)) out.push({ g: c, say: SHORT[c], kind: 'vowel' });
    // 끝의 y: 한 음절(my, fly)이면 «eye», 아니면(happy, baby) «ee»
    else if (c === 'y' && i === w.length - 1 && i > 0) out.push({ g: 'y', say: [...w.slice(0, i)].some(isV) ? 'ee' : 'eye', kind: 'vowel' });
    else out.push({ g: c, say: CONSONANT[c] ?? c, kind: 'consonant' });
    i++;
  }
  return out;
}

/** 첫 소리(첫소리 고르기 놀이) */
export const firstSound = (word: string) => segment(word)[0];

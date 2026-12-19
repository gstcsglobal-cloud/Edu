// 중국어 글 검사 규칙 — 대만(zh)과 본토(zs). content.test.ts(모든 단원 JSON)와 vocab 검사, rules.test.ts(되돌림 대조)가 같이 쓴다.
// zh: 번체자만(간체 전용 글자 X) · 병음(성조 부호) · 한자 수 = 음절 수 · 주음부호로 바뀌어야 한다(엔진이 병음에서 만든다).
// zs: 간체자만(번체 전용 글자 X) · 주음부호 금지 · 병음(성조 부호) · 한자 수 = 음절 수 + 얼화(儿化) 儿 수.
import { simplifiedIn, traditionalIn } from './engine/hanzi';
import { BOPOMOFO, hanCount, hasToneMarks, parsePinyin, parsePinyinErhua, toZhuyin } from './engine/pinyin';

const HAN = /\p{Script=Han}/u;

/** 글 한 줄(+읽기)의 문제 목록. 비면 통과. need: 한자가 있으면 읽기가 꼭 있어야 하나. */
export function chineseTextProblems(lang: 'zh' | 'zs', text: string, reading: string | undefined, need: boolean): string[] {
  const out: string[] = [];
  if (lang === 'zh') {
    const simp = simplifiedIn(text);
    if (simp.length) out.push(`간체자 ${simp.join('')} — 번체로`);
  } else {
    const trad = traditionalIn(text);
    if (trad.length) out.push(`번체자 ${trad.join('')} — 간체로`);
    if (BOPOMOFO.test(text) || (reading && BOPOMOFO.test(reading))) out.push(`본토 중국어에는 주음부호를 쓰지 않는다: ${text}`);
  }
  if (!HAN.test(text)) return out;
  if (!reading) { if (need) out.push(`병음 없음: ${text}`); return out; }
  const parsed = lang === 'zs' ? parsePinyinErhua(reading) : (() => { const s = parsePinyin(reading); return s ? { syllables: s, erhua: 0 } : null; })();
  if (!parsed) { out.push(`병음을 못 읽음: ${reading}`); return out; }
  const syl = parsed.syllables;
  // 경성 한 글자(嗎 ma, 個 ge)만 부호 없이 허용
  if (!hasToneMarks(reading) && !(syl.length === 1 && syl[0].tone === 5)) out.push(`성조 부호 없음: ${reading}`);
  const er = [...text].filter((c) => c === '儿').length;
  if (parsed.erhua > er) out.push(`얼화 r 이 ${parsed.erhua}개인데 儿 은 ${er}개: ${text} / ${reading}`);
  if (syl.length + parsed.erhua !== hanCount(text)) out.push(`글자 ${hanCount(text)}자 ≠ 음절 ${syl.length}개${parsed.erhua ? ` + 얼화 ${parsed.erhua}` : ''}: ${text} / ${reading}`);
  if (lang === 'zh' && (!toZhuyin(reading) || toZhuyin(reading)!.includes('?'))) out.push(`주음부호로 못 바꿈: ${reading}`);
  return out;
}

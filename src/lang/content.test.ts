// 콘텐츠 검사 — 모든 JSON 이 스키마·읽기 규칙을 지키는지. 새 집필분도 이 검사를 통과해야 배포된다.
import { describe, expect, it } from 'vitest';
import { library, unitsOf } from './content';
import { EXAM_TAGS, LANGS, isChinese, isQuiz, type Example, type Item, type LangCode } from './schema';
import { BOPOMOFO, toZhuyin } from './engine/pinyin';
import { checkBuild, matchesAny } from './engine/check';
import { chineseTextProblems } from './contentRules';

const lib = library();
/** 한국어(완성형·자모) — 숫자 뜻(1, 40)도 뜻으로 친다 */
const HANGUL = /[가-힣ㄱ-ㆎ0-9]/;
const HAN = /\p{Script=Han}/u;
/** 일본어 읽기: 가나·장음·문장부호·띄어쓰기만(한자 X) */
const KANA_ONLY = /^[぀-ゟ゠-ヿ　-〿！-｠\s!?.,、。ー・]+$/u;
interface Ctx { lang: LangCode; where: string }
const errs: string[] = [];
const bad = (c: Ctx, msg: string) => errs.push(`${c.where}: ${msg}`);

/** 중국어(대만 zh · 본토 zs) 한 줄 — 규칙은 contentRules.ts 한 곳 */
function checkZhText(c: Ctx, text: string, reading: string | undefined, need: boolean) {
  if (c.lang !== 'zh' && c.lang !== 'zs') return;
  for (const m of chineseTextProblems(c.lang, text, reading, need)) bad(c, m);
}
function checkJaText(c: Ctx, text: string, reading: string | undefined, need: boolean) {
  if (reading !== undefined && !KANA_ONLY.test(reading)) bad(c, `읽기는 가나로만: ${reading}`);
  if (need && HAN.test(text) && !reading) bad(c, `한자가 있는데 가나 읽기 없음: ${text}`);
}
function checkText(c: Ctx, text: string, reading: string | undefined, need = true) {
  if (!text || !text.trim()) bad(c, '빈 글');
  if (isChinese(c.lang)) checkZhText(c, text, reading, need);
  if (c.lang === 'ja') checkJaText(c, text, reading, need);
  if (c.lang === 'en' && reading !== undefined && !/^\/.+\/$/.test(reading)) bad(c, `영어 읽기는 /IPA/ 꼴로: ${reading}`);
}
function checkEx(c: Ctx, e: Example) {
  checkText(c, e.t, e.r);
  if (!HANGUL.test(e.ko)) bad(c, `예문 한국어 뜻 없음: ${e.t}`);
}
function checkChoices(c: Ctx, choices: string[], answer: string) {
  if (!answer) bad(c, '정답 없음');
  if (choices.length < 2) bad(c, '보기는 2개 이상');
  if (!choices.includes(answer)) bad(c, `보기에 정답 없음: ${answer}`);
  if (new Set(choices).size !== choices.length) bad(c, '보기 중복');
}
const ko = (c: Ctx, s: string | undefined, what: string) => { if (!s || !HANGUL.test(s)) bad(c, `${what}: 한국어 없음`); };

function checkTags(c: Ctx, tags: string[] | undefined) {
  for (const t of tags ?? []) if (!(t in EXAM_TAGS)) bad(c, `모르는 시험 꼬리표 «${t}» — schema.ts EXAM_TAGS 에 있는 것만`);
}

function checkItem(c: Ctx, it: Item) {
  if (!it.id.startsWith(`${c.lang}-`)) bad(c, `id 는 «${c.lang}-» 로 시작`);
  checkTags(c, it.tags);
  switch (it.type) {
    case 'script':
      if (!it.char || !it.answer) bad(c, '글자·정답 없음');
      ko(c, it.ko, '한국어 근사음');
      if (c.lang === 'zh') {
        if (!it.say || !it.sayReading) bad(c, '주음부호 문항은 대표 글자(say)·병음(sayReading) 필수');
        else checkZhText(c, it.say, it.sayReading, true);
      }
      if (c.lang === 'zs') {
        // 본토 소리 단위는 병음 글자(b·ang·zh…)로 — 주음부호 없이. 대표 글자를 달면 병음도 같이.
        if (BOPOMOFO.test(it.char) || BOPOMOFO.test(it.answer)) bad(c, `본토 과정에 주음부호: ${it.char}`);
        if (it.say && /\p{Script=Han}/u.test(it.say)) checkZhText(c, it.say, it.sayReading, true);
      }
      if (c.lang === 'ja' && !/^[぀-ヿ]+$/.test(it.char)) bad(c, `가나 글자가 아님: ${it.char}`);
      break;
    case 'vocab':
      ko(c, it.ko, '뜻');
      checkText(c, it.term, it.reading);
      if (c.lang === 'ja' && !it.reading) bad(c, `일본어 낱말은 가나 읽기 필수: ${it.term}`);
      if (isChinese(c.lang) && !it.reading) bad(c, `중국어 낱말은 병음 필수: ${it.term}`);
      if (it.ex) checkEx(c, it.ex);
      break;
    case 'listen':
      checkChoices(c, it.choices, it.answer);
      ko(c, it.q, '질문');
      checkText(c, it.audio, undefined, false);
      break;
    case 'read':
      checkChoices(c, it.choices, it.answer);
      ko(c, it.q, '질문');
      checkText(c, it.prompt, it.reading, false);
      break;
    case 'build':
      ko(c, it.ko, '뜻');
      if (it.tiles.length < 2) bad(c, '조각은 2개 이상');
      if (it.answer !== it.tiles.join(it.sep)) bad(c, `answer ≠ tiles.join(sep): ${it.answer}`);
      if (!checkBuild(it, it.tiles)) bad(c, '정답 순서가 정답으로 안 잡힘');
      for (const x of it.extra ?? []) if (it.tiles.includes(x)) bad(c, `헷갈림 조각이 정답에 있음: ${x}`);
      checkText(c, it.answer, it.reading);
      break;
    case 'fill':
      ko(c, it.ko, '뜻');
      if (it.text.split('___').length !== 2) bad(c, '빈칸(___)은 정확히 하나');
      if (it.choices) checkChoices(c, it.choices, it.answer);
      if (!matchesAny(it.answer, [it.answer], c.lang)) bad(c, `정답이 비교에서 사라짐: ${it.answer}`);
      checkText(c, it.answer, it.reading);
      break;
    case 'speak':
      ko(c, it.ko, '뜻');
      checkText(c, it.text, it.reading);
      break;
    case 'dialogue':
      if (!it.lines.some((l) => l.who === it.role)) bad(c, `역할 ${it.role} 의 줄이 없음`);
      ko(c, it.scene, '장면');
      for (const l of it.lines) { checkText(c, l.t, l.r); ko(c, l.ko, '대사 뜻'); }
      break;
    case 'grammar':
      ko(c, it.body, '본문');
      if (!it.examples.length) bad(c, '예문 없음');
      it.examples.forEach((e) => checkEx(c, e));
      for (const w of flatWhys(it.whys)) {
        if (!w.q.endsWith('?')) bad(c, `«왜?» 질문은 ?로 끝: ${w.q}`);
        ko(c, w.a, '«왜?» 답');
      }
      break;
    case 'prompt':
      if (!it.model || !it.q) bad(c, '문제·모범 답안 없음');
      ko(c, it.modelKo, '모범 답안 번역'); ko(c, it.qko, '문제 번역');
      if (!it.structure.length || !it.tips.length) bad(c, '구조·요령 없음');
      break;
  }
}
function flatWhys(ws: { q: string; a: string; more?: unknown[] }[] | undefined): { q: string; a: string }[] {
  if (!ws) return [];
  return ws.flatMap((w) => [w, ...flatWhys(w.more as typeof ws)]);
}

// ── 한 번 돌려 모은다
const ids = new Map<string, string>();
const dup = (id: string, where: string) => {
  if (ids.has(id)) errs.push(`${where}: id 중복 ${id} (먼저: ${ids.get(id)})`);
  else ids.set(id, where);
};
for (const lang of LANGS) {
  const course = lib.courses.get(lang);
  if (!course) { errs.push(`${lang}: course.json 없음`); continue; }
  const listed = new Set<string>();
  for (const st of course.stages) {
    dup(st.id, `${lang}/course`);
    for (const uid of st.units) {
      if (listed.has(uid)) errs.push(`${lang}/course: 단원 ${uid} 가 두 단계에 있음`);
      listed.add(uid);
      const u = lib.units.get(uid);
      if (!u) { errs.push(`${lang}/course: 없는 단원 ${uid}`); continue; }
      if (u.stage !== st.id) errs.push(`${uid}: stage «${u.stage}» ≠ 실린 단계 «${st.id}»`);
    }
  }
  for (const u of lib.units.values()) {
    if (u.lang !== lang) continue;
    if (!listed.has(u.id)) errs.push(`${u.id}: course.json 어느 단계에도 없음`);
    dup(u.id, `${u.id}`);
    if (!u.lessons.length) errs.push(`${u.id}: 레슨 없음`);
    ko({ lang, where: u.id }, u.goal, '단원 목표');
    checkTags({ lang, where: u.id }, u.tags);
    for (const l of u.lessons) {
      dup(l.id, `${u.id}/${l.id}`);
      if (!l.items.length) errs.push(`${u.id}/${l.id}: 문항 없음`);
      for (const it of l.items) {
        const where = `${u.id}/${l.id}/${it.id}`;
        dup(it.id, where);
        checkItem({ lang, where }, it);
      }
    }
  }
}
for (const f of lib.files.units) {
  const m = /content\/(\w+)\/units\/([^/]+)\.json$/.exec(f);
  const u = m && lib.units.get(m[2]);
  if (!m || !u || u.lang !== m[1]) errs.push(`${f}: 파일 이름(언어/단원 id)과 내용이 다름`);
}

describe('외국어 콘텐츠', () => {
  it('네 언어 과정이 있다(zs = 본토 간체 과정)', () => {
    expect([...lib.courses.keys()].sort()).toEqual(['en', 'ja', 'zh', 'zs']);
  });
  it('중국어 음성 태그 — 대만은 zh-TW, 본토는 zh-CN 이 먼저', () => {
    expect(lib.courses.get('zh')?.tts[0]).toBe('zh-TW');
    expect(lib.courses.get('zs')?.tts[0]).toBe('zh-CN');
  });
  it('본토(zs) 과정에는 주음부호가 한 글자도 없다', () => {
    const units = [...lib.units.values()].filter((u) => u.lang === 'zs');
    expect(units.length).toBeGreaterThan(0);
    const hits = units.filter((u) => BOPOMOFO.test(JSON.stringify(u))).map((u) => u.id);
    expect(hits).toEqual([]);
  });
  it('본토(zs) 시험 대비는 HSK 꼬리표로', () => {
    const tags = new Set<string>();
    for (const u of lib.units.values()) if (u.lang === 'zs') { (u.tags ?? []).forEach((t) => tags.add(t)); u.lessons.forEach((l) => l.items.forEach((i) => (i.tags ?? []).forEach((t) => tags.add(t)))); }
    expect([...tags].some((t) => t.startsWith('HSK-'))).toBe(true);
    expect([...tags].filter((t) => t.startsWith('TOCFL-'))).toEqual([]);
  });
  it('스키마·읽기·번체·병음 규칙 위반 0건', () => {
    expect(errs).toEqual([]);
  });
  it('언어마다 1단계는 채워져 있고 현장 부록이 있다', () => {
    for (const lang of LANGS) {
      const c = lib.courses.get(lang)!;
      expect(c.stages[0].units.length).toBeGreaterThan(0);
      expect(c.stages.some((s) => s.track === 'field' && s.units.length > 0)).toBe(true);
      expect(unitsOf(lib, lang).length).toBeGreaterThan(5);
    }
  });
  it('정답이 있는 문항이 언어마다 충분하다', () => {
    for (const lang of LANGS) {
      const n = (lib.byLang.get(lang) ?? []).filter(isQuiz).length;
      expect(n).toBeGreaterThan(60);
    }
  });
  it('일본어 가나 — 히라가나·가타카나 기본 46자가 빠짐없이', () => {
    const chars = new Set((lib.byLang.get('ja') ?? []).filter((i) => i.type === 'script').map((i) => (i.type === 'script' ? i.char : '')));
    const hira = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
    const kata = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
    for (const ch of hira + kata) expect(chars.has(ch), ch).toBe(true);
  });
  it('주음부호 37개가 빠짐없이', () => {
    const chars = new Set((lib.byLang.get('zh') ?? []).filter((i) => i.type === 'script').map((i) => (i.type === 'script' ? i.char : '')));
    const all = 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ';
    expect([...all].length).toBe(37);
    for (const ch of all) expect(chars.has(ch), ch).toBe(true);
  });
  it('주음부호 정답(병음)이 대표 글자의 병음과 맞는다', () => {
    for (const it of lib.byLang.get('zh') ?? []) {
      if (it.type !== 'script' || !it.sayReading) continue;
      const zy = toZhuyin(it.sayReading) ?? '';
      expect(zy.includes(it.char), `${it.char} ↔ ${it.say} ${it.sayReading} (${zy})`).toBe(true);
    }
  });
});

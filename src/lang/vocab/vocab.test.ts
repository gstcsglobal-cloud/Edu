// 단어장 — 데이터 모양(1,000 낱말 · 네 언어 표기 규칙)과 카드·퀴즈 논리
import { describe, expect, it } from 'vitest';
import raw from './words.json';
import { LEVELS, TOPICS, buildQuiz, buildSession, filterWords, freshLeft, matchWord, readingOf, termOf, topicStats, wordKey, type Word } from './deck';
import { chineseTextProblems } from '../contentRules';
import { traditionalIn, simplifiedIn } from '../engine/hanzi';
import { seeded } from '../engine/quiz';
import { DAY_MS } from '../engine/srs';
import { dayKey } from '../engine/stats';

const words = raw as Word[];
const KANA = /^[ぁ-ゖァ-ヺー・]+$/;
const ROMAJI = /^[a-zāīūēō' -]+$/;
/** 성조 부호 병음 글자(띄어쓰기·격음 부호) */
const PINYIN = /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü' ]+$/;
const FIELDS = ['id', 't', 'lv', 'ko', 'en', 'zh', 'p', 'zs', 'ja', 'jk', 'jr'] as const;

describe('단어장 데이터', () => {
  it('1,000 낱말 · id·영어 표제어 겹침 없음 · 모든 칸 채움', () => {
    expect(words).toHaveLength(1000);
    expect(new Set(words.map((w) => w.id)).size).toBe(1000);
    expect(new Set(words.map((w) => w.en.toLowerCase())).size).toBe(1000);
    const bad = words.filter((w) => FIELDS.some((k) => w[k] === undefined || String(w[k]).trim() === '') || (w.ps !== undefined && !w.ps.trim()));
    expect(bad.map((w) => w.id)).toEqual([]);
    for (const w of words) expect(Object.keys(w).every((k) => (FIELDS as readonly string[]).includes(k) || k === 'ps'), w.id).toBe(true);
  });
  it('id 는 v0001 꼴(진도 열쇠 — 바꾸지 않는다)', () => {
    expect(words.filter((w) => !/^v\d{4}$/.test(w.id)).map((w) => w.id)).toEqual([]);
  });
  it('주제 21개 · 급 1–3 — 주제마다 낱말이 있다', () => {
    const ids = new Set(TOPICS.map((t) => t.id));
    expect(TOPICS).toHaveLength(21);
    expect(words.filter((w) => !ids.has(w.t)).map((w) => w.id)).toEqual([]);
    expect(words.filter((w) => !(w.lv in LEVELS)).map((w) => w.id)).toEqual([]);
    for (const t of TOPICS) expect(words.some((w) => w.t === t.id), t.id).toBe(true);
  });
  it('표제어는 하나씩(빗금·여러 표기 없음), 한국어 뜻에 한글', () => {
    expect(words.filter((w) => /[/／]/.test(w.en + w.zh + w.zs + w.ja)).map((w) => w.id)).toEqual([]);
    expect(words.filter((w) => !/[가-힣]/.test(w.ko)).map((w) => w.id)).toEqual([]);
  });
  it('일본어: jk 는 가나만 · jr 은 헵번식 로마자(장음 부호)만', () => {
    expect(words.filter((w) => !KANA.test(w.jk)).map((w) => `${w.id} ${w.jk}`)).toEqual([]);
    expect(words.filter((w) => !ROMAJI.test(w.jr)).map((w) => `${w.id} ${w.jr}`)).toEqual([]);
  });
  it('병음 글자만(p · ps, 고유명사는 대문자 허용) — ps 는 p 와 다를 때만', () => {
    const py = (s: string) => PINYIN.test(s.toLowerCase());
    expect(words.filter((w) => !py(w.p)).map((w) => `${w.id} ${w.p}`)).toEqual([]);
    expect(words.filter((w) => w.ps !== undefined && (!py(w.ps) || w.ps === w.p)).map((w) => `${w.id} ${w.ps}`)).toEqual([]);
  });
  it('대만(zh): 번체자 · 병음 음절 = 한자 수 · 주음부호로 바뀐다', () => {
    const errs = words.flatMap((w) => chineseTextProblems('zh', w.zh, w.p, true).map((m) => `${w.id}: ${m}`));
    expect(errs).toEqual([]);
  });
  it('본토(zs): 간체자 · 주음부호 없음 · 음절(+얼화) = 한자 수', () => {
    const errs = words.flatMap((w) => chineseTextProblems('zs', w.zs, w.ps ?? w.p, true).map((m) => `${w.id}: ${m}`));
    expect(errs).toEqual([]);
  });
  it('OpenCC 문구 변환이면 걸리지만 대만 표준인 낱말(台灣人·局限空間·機台)은 통과한다', () => {
    for (const t of ['台灣人', '局限空間', '機台']) {
      const w = words.find((x) => x.zh === t);
      if (w) expect(simplifiedIn(w.zh), t).toEqual([]);
    }
  });
  it('zs 와 zh 가 같은 글자면 번체 전용·간체 전용 글자가 없는 글자뿐', () => {
    const same = words.filter((w) => w.zh === w.zs);
    expect(same.filter((w) => traditionalIn(w.zs).length || simplifiedIn(w.zh).length).map((w) => w.id)).toEqual([]);
  });
});

describe('단어장 표기·찾기', () => {
  const w = (id: string) => words.find((x) => x.id === id)!;
  it('언어별 표기와 읽기', () => {
    const x = w('v1000');
    expect(termOf(x, 'zh')).toBe(x.zh);
    expect(termOf(x, 'zs')).toBe(x.zs);
    expect(readingOf(x, 'zh')).toEqual({ pinyin: x.p });
    expect(readingOf(x, 'zs')).toEqual({ pinyin: x.ps ?? x.p });
    expect(readingOf(x, 'en')).toEqual({});
    const kanaOnly = words.find((y) => y.ja === y.jk)!;
    expect(readingOf(kanaOnly, 'ja').kana).toBeUndefined();
    const withPs = words.find((y) => y.ps)!;
    expect(readingOf(withPs, 'zs').pinyin).toBe(withPs.ps);
  });
  it('찾기 — 한국어 · 영어 · 성조 없는 병음 · 숫자 성조 · 로마자', () => {
    const x = w('v0001'); // 零 líng
    expect(matchWord(x, 'zh', '영')).toBe(true);
    expect(matchWord(x, 'zh', 'zero')).toBe(true);
    expect(matchWord(x, 'zh', 'ling')).toBe(true);
    expect(matchWord(x, 'zh', 'ling2')).toBe(true);
    expect(matchWord(x, 'zh', 'ling4')).toBe(false);
    expect(matchWord(x, 'ja', 'zero')).toBe(true);
    expect(filterWords(words, 'en', { topics: ['gas'], lv: 3 }).every((y) => y.t === 'gas' && y.lv === 3)).toBe(true);
  });
});

describe('카드 · 하루 새 낱말 · 퀴즈', () => {
  const now = new Date(2026, 11, 18, 9).getTime();
  it('오늘 새 낱말 한도 — 오늘 본 만큼 줄고, 다음 날 다시 찬다', () => {
    expect(freshLeft({}, 'ja', 10, now)).toBe(10);
    expect(freshLeft({ ja: { day: dayKey(now), n: 7 } }, 'ja', 10, now)).toBe(3);
    expect(freshLeft({ ja: { day: dayKey(now), n: 12 } }, 'ja', 10, now)).toBe(0);
    expect(freshLeft({ ja: { day: dayKey(now - DAY_MS), n: 10 } }, 'ja', 10, now)).toBe(10);
    expect(freshLeft({ zh: { day: dayKey(now), n: 10 } }, 'ja', 10, now)).toBe(10);
  });
  it('복습할 때가 된 카드 먼저 + 새 낱말(기초부터) — 레슨 상자와 언어가 섞이지 않는다', () => {
    const deck = {
      [wordKey('ja', 'v0500')]: { box: 2, due: now - 1000 },
      [wordKey('ja', 'v0600')]: { box: 3, due: now + DAY_MS },
      [wordKey('zh', 'v0700')]: { box: 1, due: now - 1000 },
      'ja-snd-1-a': { box: 1, due: now - 1000 },
    };
    const s = buildSession(words, deck, 'ja', { limit: 5, fresh: {}, now });
    expect(s.due.map((x) => x.id)).toEqual(['v0500']);
    expect(s.fresh).toHaveLength(5);
    expect(s.fresh.every((x) => x.lv === 1)).toBe(true);
    expect(s.fresh.some((x) => x.id === 'v0500' || x.id === 'v0600')).toBe(false);
    const topic = buildSession(words, deck, 'ja', { limit: 50, fresh: {}, now, filter: { topics: ['gas'] } });
    expect(topic.fresh.every((x) => x.t === 'gas')).toBe(true);
    expect(topic.due).toEqual([]);
    const none = buildSession(words, deck, 'ja', { limit: 10, fresh: { ja: { day: dayKey(now), n: 10 } }, now });
    expect(none.fresh).toEqual([]);
  });
  it('주제별 진도', () => {
    const deck = { [wordKey('en', words[0].id)]: { box: 5, due: now + DAY_MS } };
    const st = topicStats(words, deck, 'en', now);
    const t = st.get(words[0].t)!;
    expect(t.seen).toBe(1);
    expect(t.mastered).toBe(1);
    expect([...st.values()].reduce((n, x) => n + x.total, 0)).toBe(1000);
  });
  it('4지선다 — 정답 포함·겹침 없는 보기 4개, 본 낱말 먼저, 문항 수 지킴', () => {
    const deck = { [wordKey('zs', 'v0100')]: { box: 1, due: now } };
    const qs = buildQuiz(words, deck, 'zs', 15, 'meaning', seeded(7));
    expect(qs).toHaveLength(15);
    expect(qs[0].word.id).toBe('v0100');
    for (const q of qs) {
      expect(q.choices).toHaveLength(4);
      expect(q.choices).toContain(q.answer);
      expect(new Set(q.choices).size).toBe(4);
    }
    expect(buildQuiz(words, {}, 'en', 10, 'listen', seeded(1), { topics: ['elec'] }).every((q) => q.word.t === 'elec')).toBe(true);
  });
});

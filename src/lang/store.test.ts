import { afterEach, describe, expect, it, vi } from 'vitest';
import { sanitizeLang, getLang, answer, finishLesson, _resetLangForTest, LANG_STORAGE_KEY } from './store';
import { pickVoice } from './audio';

afterEach(() => { vi.unstubAllGlobals(); _resetLangForTest(); });

describe('외국어 저장소 — 절대 던지지 않는다', () => {
  it('깨진 값은 기본값으로', () => {
    expect(sanitizeLang('x').goal).toBe(50);
    const p = sanitizeLang({ last: 'fr', goal: 7, rate: 2, done: { a: 1, b: 'x' }, deck: { k: { box: 2, due: 1 } }, stats: { xp: 30 } });
    expect(p.last).toBeNull();
    expect(p.goal).toBe(50);
    expect(p.rate).toBe(1);
    expect(p.done).toEqual({ a: 1 });
    expect(p.deck.k.box).toBe(2);
    expect(p.stats.xp).toBe(30);
  });
  it('localStorage 가 던져도 메모리로 이어 간다', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('quota'); } });
    expect(getLang().done).toEqual({});
    finishLesson('ja-x', ['ja-a'], 20, 1_000);
    answer('ja-b', false, 10, 1_000);
    expect(getLang().done['ja-x']).toBe(1_000);
    expect(getLang().deck['ja-a'].box).toBe(1);
    expect(getLang().deck['ja-b'].due).toBe(1_000);
    expect(getLang().stats.xp).toBe(20);
  });
  it('깨진 JSON', () => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => (k === LANG_STORAGE_KEY ? '{oops' : null), setItem: () => undefined });
    expect(getLang().v).toBe(1);
  });
});

describe('목소리 고르기', () => {
  const v = (lang: string, localService = true) => ({ lang, localService, name: lang, voiceURI: lang, default: false }) as SpeechSynthesisVoice;
  it('대만 → 없으면 본토 표준어, 광둥어는 쓰지 않는다', () => {
    expect(pickVoice(['zh-TW', 'zh-CN'], [v('zh-HK'), v('zh-CN')])?.lang).toBe('zh-CN');
    expect(pickVoice(['zh-TW', 'zh-CN'], [v('zh_TW'), v('zh-CN')])?.lang).toBe('zh_TW');
    expect(pickVoice(['zh-TW'], [v('zh-HK')])).toBeNull();
  });
  it('영어는 미국 → 영국 → 아무 영어', () => {
    expect(pickVoice(['en-US', 'en-GB'], [v('en-GB'), v('en-AU')])?.lang).toBe('en-GB');
    expect(pickVoice(['en-US', 'en-GB'], [v('en-AU')])?.lang).toBe('en-AU');
    expect(pickVoice(['ja-JP'], [v('ko-KR')])).toBeNull();
  });
});

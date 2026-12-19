// 목소리 고르기 · 다른 언어로 읽지 않기 · 목소리 종류(남자·여자·노인·아가씨·학생·직접 조절)
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseVoice, guessGender, personaTune, pickVoice, rankVoices, recognitionLang, speak, speakAll, voiceStatus, zhVariant } from './audio';

const v = (lang: string, name = lang, localService = true) => ({ lang, name, voiceURI: `${name}|${lang}`, localService, default: false }) as SpeechSynthesisVoice;

interface FakeU { text: string; lang: string; voice: SpeechSynthesisVoice | null; rate: number; pitch: number }
function stubSpeech(list: SpeechSynthesisVoice[]) {
  const spoken: FakeU[] = [];
  class U implements FakeU {
    lang = ''; voice: SpeechSynthesisVoice | null = null; rate = 1; pitch = 1;
    constructor(public text: string) {}
  }
  vi.stubGlobal('SpeechSynthesisUtterance', U);
  vi.stubGlobal('window', { speechSynthesis: { getVoices: () => list, speak: (u: FakeU) => spoken.push(u), cancel: () => undefined, addEventListener: () => undefined } });
  return spoken;
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('언어가 먼저 — 다른 언어 목소리로 읽지 않는다', () => {
  it('한국어 목소리만 있으면 일본어를 읽지 않고 no-voice', () => {
    const spoken = stubSpeech([v('ko-KR', 'Yuna')]);
    expect(speak('こんにちは', ['ja-JP'])).toBe('no-voice');
    expect(spoken).toEqual([]);
    expect(voiceStatus(['ja-JP'])).toBe('no-voice');
    expect(speakAll(['你好', '謝謝'], ['zh-TW', 'zh-CN'])).toBe('no-voice');
    expect(spoken).toEqual([]);
  });
  it('맞는 목소리가 있으면 그 목소리·그 언어로 읽는다', () => {
    const spoken = stubSpeech([v('ko-KR', 'Yuna'), v('ja-JP', 'Kyoko')]);
    expect(speak('こんにちは', ['ja-JP'], 0.7)).toBe('ok');
    expect(spoken).toHaveLength(1);
    expect(spoken[0].voice?.name).toBe('Kyoko');
    expect(spoken[0].lang).toBe('ja-JP');
    expect(spoken[0].rate).toBeCloseTo(0.7);
  });
  it('목소리 목록을 아예 주지 않는 브라우저(일부 iOS)는 lang 만 정해 읽는다', () => {
    const spoken = stubSpeech([]);
    expect(speak('hello', ['en-US', 'en-GB'])).toBe('ok');
    expect(spoken[0].lang).toBe('en-US');
    expect(spoken[0].voice).toBeNull();
  });
  it('반복 횟수만큼 읽는다(1–3)', () => {
    const spoken = stubSpeech([v('en-US', 'Samantha')]);
    speak('pump', ['en-US'], { times: 3 });
    expect(spoken).toHaveLength(3);
    speak('pump', ['en-US'], { times: 9 });
    expect(spoken).toHaveLength(6);
  });
});

describe('중국어 갈래', () => {
  it('갈래 판정', () => {
    expect(zhVariant('zh-TW')).toBe('tw');
    expect(zhVariant('zh_Hant_TW')).toBe('tw');
    expect(zhVariant('zh-CN')).toBe('cn');
    expect(zhVariant('cmn-Hans-CN')).toBe('cn');
    expect(zhVariant('zh-Hans')).toBe('cn');
    expect(zhVariant('zh-HK')).toBe('hk');
    expect(zhVariant('yue-HK')).toBe('hk');
    expect(zhVariant('zh')).toBe('plain');
  });
  const all = [v('zh-HK', 'Sinji'), v('yue-HK', 'Yue'), v('zh-CN', 'Tingting'), v('zh-TW', 'Meijia'), v('ko-KR')];
  it('대만(zh): zh-TW → zh-CN, 광둥어는 없다', () => {
    expect(rankVoices(['zh-TW', 'zh-CN'], all).map((x) => x.lang)).toEqual(['zh-TW', 'zh-CN']);
    expect(pickVoice(['zh-TW', 'zh-CN'], [v('zh-HK'), v('zh-CN')])?.lang).toBe('zh-CN');
    expect(pickVoice(['zh-TW'], [v('zh-HK'), v('yue-HK')])).toBeNull();
  });
  it('본토(zs): zh-CN·zh-Hans → zh-TW(같은 표준어), 광둥어는 없다', () => {
    expect(rankVoices(['zh-CN'], all).map((x) => x.lang)).toEqual(['zh-CN', 'zh-TW']);
    expect(pickVoice(['zh-CN'], [v('zh-TW'), v('cmn-Hans-CN')])?.lang).toBe('cmn-Hans-CN');
    expect(pickVoice(['zh-CN'], [v('zh-TW')])?.lang).toBe('zh-TW');
    expect(pickVoice(['zh-CN'], [v('zh-HK'), v('ko-KR')])).toBeNull();
  });
  it('음성 인식 언어 — 대만 zh-TW · 본토 zh-CN', () => {
    expect(recognitionLang('zs', ['zh-CN'])).toBe('zh-CN');
    expect(recognitionLang('zh', ['zh-TW', 'zh-CN'])).toBe('zh-TW');
    expect(recognitionLang('ja', ['ja-JP'])).toBe('ja-JP');
  });
});

describe('목소리 종류', () => {
  it('이름으로 성별 짐작 — 모르면 null', () => {
    expect(guessGender(v('en-US', 'Microsoft David - English (United States)'))).toBe('male');
    expect(guessGender(v('en-US', 'Microsoft Zira - English (United States)'))).toBe('female');
    expect(guessGender(v('en-GB', 'Google UK English Female'))).toBe('female');
    expect(guessGender(v('en-GB', 'Google UK English Male'))).toBe('male');
    expect(guessGender(v('ja-JP', 'Kyoko'))).toBe('female');
    expect(guessGender(v('ja-JP', 'Microsoft Ichiro'))).toBe('male');
    expect(guessGender(v('zh-CN', 'Microsoft Yunxi Online (Natural)'))).toBe('male');
    expect(guessGender(v('zh-TW', 'Microsoft HsiaoChen Online (Natural)'))).toBe('female');
    expect(guessGender(v('ja-JP', 'ja-jp-x-jac-local'))).toBe('male');
    expect(guessGender(v('zh-CN', '普通话 男声'))).toBe('male');
    expect(guessGender(v('en-US', 'Voice 7'))).toBeNull();
  });
  const en = [v('en-US', 'Samantha'), v('en-US', 'Alex'), v('en-GB', 'Daniel')];
  it('남자·여자 — 같은 언어 안에서 찾는다', () => {
    expect(chooseVoice(['en-US', 'en-GB'], en, { persona: 'male' })).toMatchObject({ voice: { name: 'Alex' }, genderMatched: true });
    expect(chooseVoice(['en-US', 'en-GB'], en, { persona: 'female' })).toMatchObject({ voice: { name: 'Samantha' }, genderMatched: true });
    expect(chooseVoice(['en-US'], en, { persona: 'auto' })).toMatchObject({ voice: { name: 'Samantha' }, genderMatched: null });
  });
  it('언어가 성별보다 먼저 — 일본어 남자 목소리가 없으면 한국어 남자가 아니라 일본어 여자 목소리(높낮이만 낮춤)', () => {
    const list = [v('ko-KR', 'Microsoft InJoon (male)'), v('ja-JP', 'Kyoko')];
    const ch = chooseVoice(['ja-JP'], list, { persona: 'male' });
    expect(ch).toMatchObject({ voice: { name: 'Kyoko' }, genderMatched: false });
    expect(personaTune('male', ch!.genderMatched).pitch).toBeLessThan(1);
  });
  it('대만 과정은 남자 목소리 때문에 본토 목소리로 넘어가지 않는다', () => {
    const list = [v('zh-TW', 'Meijia'), v('zh-CN', 'Microsoft Yunxi')];
    expect(chooseVoice(['zh-TW', 'zh-CN'], list, { persona: 'male' })).toMatchObject({ voice: { name: 'Meijia' }, genderMatched: false });
  });
  it('사람이 고른 목소리 — 그 언어일 때만', () => {
    expect(chooseVoice(['en-US', 'en-GB'], en, { voiceURI: 'Daniel|en-GB' })?.voice.name).toBe('Daniel');
    expect(chooseVoice(['ja-JP'], [...en, v('ja-JP', 'Kyoko')], { voiceURI: 'Daniel|en-GB' })?.voice.name).toBe('Kyoko');
  });
  it('나이는 높낮이·빠르기로 흉내 — 범위 밖 직접 조절은 잘라 낸다', () => {
    expect(personaTune('elder', null)).toEqual({ pitch: 0.7, rate: 0.85 });
    expect(personaTune('student', null)).toEqual({ pitch: 1.4, rate: 1.08 });
    expect(personaTune('lady', true).pitch).toBe(1.25);
    expect(personaTune('auto', null)).toEqual({ pitch: 1, rate: 1 });
    expect(personaTune('custom', null, { pitch: 5, rate: 0.1 })).toEqual({ pitch: 1.6, rate: 0.6 });
  });
  it('읽을 때 목소리 종류가 높낮이·빠르기에 얹힌다', () => {
    const spoken = stubSpeech([v('en-US', 'Samantha')]);
    speak('hello', ['en-US'], { rate: 1, persona: 'elder' });
    expect(spoken[0].pitch).toBe(0.7);
    expect(spoken[0].rate).toBeCloseTo(0.85);
    speak('hello', ['en-US'], { rate: 1, persona: 'male' });
    expect(spoken[1].voice?.name).toBe('Samantha');
    expect(spoken[1].pitch).toBe(0.75);
  });
});

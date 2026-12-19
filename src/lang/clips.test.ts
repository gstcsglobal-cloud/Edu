// 녹음 목소리 — 열쇠(hash) · 목소리 종류별 고르기 · 없으면 기기 목소리 · 영어 괄호 빼기 · 대화(섞어 읽기)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clipHash, findClip, personaClips, setClipIndex, sha1Hex, stripParens } from './clips';
import { clipRate, speak, speakAll, stopSpeaking } from './audio';
import { sayOf, type Word } from './vocab/deck';

const ix = (o: Record<string, string[]>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.map(clipHash).sort().join('')]));

describe('열쇠 — 만드는 쪽(Python sha1(NFC)[:16])과 같다', () => {
  it('알려진 값', () => {
    expect(clipHash('Hello')).toBe('f7ff9e8b7bb2e09b');
    expect(clipHash('  Hello \n')).toBe('f7ff9e8b7bb2e09b'); // 앞뒤 공백은 뺀다
    expect(clipHash('你好，請問需要幫忙嗎？')).toBe('efa46e21eaa3ec90');
    expect(clipHash('cafe\u0301')).toBe('f424452a9673918c'); // NFD → NFC 로 맞춘다
    expect(sha1Hex('')).toBe('da39a3ee5e6b4b0d3255bfef95601890afd80709');
    expect(sha1Hex('a'.repeat(1000)).slice(0, 16)).toBe('291e9a6c66994949'); // 여러 덩어리
  });
});

describe('영어 낱말은 괄호 풀이를 빼고 읽는다', () => {
  const w = { id: 'x', en: 'check (bill)', ja: '会計', zh: '帳單', zs: '账单', ko: '계산서' } as unknown as Word;
  it('stripParens · sayOf', () => {
    expect(stripParens('number (phone, room)')).toBe('number');
    expect(stripParens('boss (owner) man')).toBe('boss man');
    expect(sayOf(w, 'en')).toBe('check');
    expect(sayOf(w, 'zh')).toBe('帳單'); // 다른 언어는 그대로
  });
});

describe('목소리 종류 → 녹음', () => {
  beforeEach(() => setClipIndex(ix({
    'en/am_michael': ['Hello'], 'en/af_heart': ['Hello'],
    'zh/zm_yunjian': ['你好'], 'zh/zf_xiaoxiao': ['你好', '謝謝'], 'zh/zm_yunxia': ['你好'],
  })));
  afterEach(() => setClipIndex(null));
  it('남자·여자·노인·아가씨', () => {
    expect(findClip('Hello', 'en', 'male')).toMatchObject({ voice: 'am_michael', factor: 1, url: `/tts/en/am_michael/${clipHash('Hello')}.mp3` });
    expect(findClip('Hello', 'en', 'female')).toMatchObject({ voice: 'af_heart', factor: 1 });
    expect(findClip('Hello', 'en', 'elder')).toMatchObject({ voice: 'am_michael', factor: 0.88 });
    expect(findClip('Hello', 'en', 'lady')).toMatchObject({ voice: 'af_heart', factor: 1.04 });
  });
  it('학생 — 중국어는 젊은 남자(yunxia), 없으면 여자를 빠르게 · 영어는 여자를 빠르게', () => {
    expect(findClip('你好', 'zh', 'student')).toMatchObject({ voice: 'zm_yunxia', factor: 1 });
    expect(findClip('謝謝', 'zh', 'student')).toMatchObject({ voice: 'zf_xiaoxiao', factor: 1.1 });
    expect(findClip('Hello', 'en', 'student')).toMatchObject({ voice: 'af_heart', factor: 1.1 });
  });
  it('자동·직접 조절은 녹음을 쓰지 않는다 · 녹음 없는 글·언어는 null', () => {
    expect(personaClips('auto', 'en')).toEqual([]);
    expect(findClip('Hello', 'en', 'auto')).toBeNull();
    expect(findClip('Hello', 'en', 'custom')).toBeNull();
    expect(findClip('Goodbye', 'en', 'male')).toBeNull();
    expect(findClip('你好', 'zs', 'male')).toBeNull(); // zh 녹음은 zs 에 쓰지 않는다(글자·열쇠가 다르다)
    expect(findClip('謝謝', 'zh', 'male')).toBeNull(); // 남자 녹음이 없으면 여자로 바꾸지 않는다 → 기기 목소리
  });
  it('목록이 없으면(index.json 없음) 녹음 없음', () => {
    setClipIndex(null);
    expect(findClip('Hello', 'en', 'male')).toBeNull();
  });
  it('빠르기 — 종류 배수 × 듣기 속도, 배수가 1 이 아닐 때만 높낮이도 바뀐다', () => {
    expect(clipRate(1, 0.6)).toEqual({ playbackRate: 0.6, preservesPitch: true });
    expect(clipRate(0.88, 1)).toEqual({ playbackRate: 0.88, preservesPitch: false });
    expect(clipRate(1.1, 1.2).playbackRate).toBeCloseTo(1.32);
    expect(clipRate(0.88, 0.5).playbackRate).toBe(0.5); // 아래 한계
  });
});

// ── 재생 — Audio 와 speechSynthesis 를 흉내 낸다
interface Ev { kind: 'clip' | 'tts'; text?: string; src?: string; rate: number; pitch?: boolean | number; lang?: string }
function stubAll(voiceList: Array<{ lang: string; name: string }>) {
  const log: Ev[] = [];
  const pendingU: Array<{ onend: (() => void) | null }> = [];
  let audio: FakeAudio | null = null;
  class FakeAudio {
    src = ''; playbackRate = 1; defaultPlaybackRate = 1; preservesPitch = true;
    onended: (() => void) | null = null; onerror: (() => void) | null = null;
    constructor() { audio = this; }
    play() { log.push({ kind: 'clip', src: this.src, rate: this.playbackRate, pitch: this.preservesPitch }); return Promise.resolve(); }
    pause() { /* */ }
  }
  class U { lang = ''; voice: unknown = null; rate = 1; pitch = 1; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(public text: string) {} }
  vi.stubGlobal('Audio', FakeAudio);
  vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, json: () => Promise.resolve({}) }));
  vi.stubGlobal('SpeechSynthesisUtterance', U);
  const list = voiceList.map((v) => ({ ...v, voiceURI: v.name, localService: true, default: false }));
  vi.stubGlobal('window', { speechSynthesis: {
    getVoices: () => list,
    speak: (u: U) => { log.push({ kind: 'tts', text: u.text, rate: u.rate, pitch: u.pitch, lang: u.lang }); pendingU.push(u); },
    cancel: () => undefined, addEventListener: () => undefined,
  } });
  return {
    log,
    /** 지금 재생 중인 것을 끝낸다 */
    end: () => { if (log.at(-1)?.kind === 'clip') audio?.onended?.(); else pendingU.shift()?.onend?.(); },
    fail: () => audio?.onerror?.(),
  };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('재생 — 녹음이 있으면 녹음, 없으면 기기 목소리(같은 언어만)', () => {
  beforeEach(() => setClipIndex(ix({ 'en/am_michael': ['Hello', 'How are you?'], 'en/af_heart': ['Hello'] })));
  afterEach(() => { stopSpeaking(); setClipIndex(null); vi.unstubAllGlobals(); });

  it('남자 → 녹음 파일을 오디오로(기기 목소리는 쓰지 않는다)', () => {
    const s = stubAll([{ lang: 'en-US', name: 'Google US English' }]);
    expect(speak('Hello', ['en-US'], { persona: 'male', clipLang: 'en', rate: 1 })).toBe('ok');
    expect(s.log).toEqual([{ kind: 'clip', src: `/tts/en/am_michael/${clipHash('Hello')}.mp3`, rate: 1, pitch: true }]);
  });
  it('노인 → 남자 녹음을 0.88 배·높낮이 함께 · 천천히(0.6)도 곱한다', () => {
    const s = stubAll([]);
    speak('Hello', ['en-US'], { persona: 'elder', clipLang: 'en', rate: 0.6 });
    expect(s.log[0]).toMatchObject({ kind: 'clip', pitch: false });
    expect(s.log[0].rate).toBeCloseTo(0.528);
  });
  it('녹음이 없는 글 → 예전 그대로 기기 목소리', () => {
    const s = stubAll([{ lang: 'en-US', name: 'Google US English' }]);
    expect(speak('Goodbye', ['en-US'], { persona: 'male', clipLang: 'en' })).toBe('ok');
    expect(s.log).toHaveLength(1);
    expect(s.log[0]).toMatchObject({ kind: 'tts', text: 'Goodbye', lang: 'en-US', pitch: 0.75 }); // 남자 목소리가 없어 높낮이만
  });
  it('자동은 녹음이 있어도 기기 목소리', () => {
    const s = stubAll([{ lang: 'en-US', name: 'Google US English' }]);
    speak('Hello', ['en-US'], { persona: 'auto', clipLang: 'en' });
    expect(s.log.map((e) => e.kind)).toEqual(['tts']);
  });
  it('녹음 없는 글 + 맞는 기기 목소리 없음 → no-voice, 다른 언어로 읽지 않는다', () => {
    const s = stubAll([{ lang: 'ko-KR', name: 'Yuna' }]);
    expect(speak('Goodbye', ['en-US'], { persona: 'male', clipLang: 'en' })).toBe('no-voice');
    expect(s.log).toEqual([]);
    // 녹음이 있으면 기기 목소리가 없어도 읽는다
    expect(speak('Hello', ['en-US'], { persona: 'male', clipLang: 'en' })).toBe('ok');
    expect(s.log.map((e) => e.kind)).toEqual(['clip']);
  });
  it('대화 — 줄마다 녹음/기기 목소리를 차례로(끝나야 다음)', async () => {
    const s = stubAll([{ lang: 'en-US', name: 'Google US English' }]);
    expect(speakAll(['Hello', 'Goodbye', 'How are you?'], ['en-US'], { persona: 'male', clipLang: 'en', times: 2 })).toBe('ok');
    expect(s.log.map((e) => e.kind)).toEqual(['clip']); // 첫 줄이 끝나기 전엔 다음이 없다
    s.end(); s.end(); s.end(); s.end(); s.end();
    expect(s.log.map((e) => e.kind + ':' + (e.text ?? e.src?.slice(-20)))).toEqual([
      `clip:${clipHash('Hello')}.mp3`, 'tts:Goodbye', `clip:${clipHash('How are you?')}.mp3`,
      `clip:${clipHash('Hello')}.mp3`, 'tts:Goodbye', `clip:${clipHash('How are you?')}.mp3`,
    ]);
    await flush();
  });
  it('대화 — 기기 목소리가 없으면 녹음 있는 줄만 읽고 no-voice', () => {
    const s = stubAll([{ lang: 'ko-KR', name: 'Yuna' }]);
    expect(speakAll(['Hello', 'Goodbye', 'How are you?'], ['en-US'], { persona: 'male', clipLang: 'en' })).toBe('no-voice');
    s.end(); s.end();
    expect(s.log.map((e) => e.kind)).toEqual(['clip', 'clip']);
  });
  it('파일을 못 읽으면(404) 그 줄은 기기 목소리로', () => {
    const s = stubAll([{ lang: 'en-US', name: 'Google US English' }]);
    speak('Hello', ['en-US'], { persona: 'male', clipLang: 'en' });
    s.fail();
    expect(s.log.map((e) => e.kind)).toEqual(['clip', 'tts']);
  });
  it('새로 누르면 이전 대화는 멈춘다', () => {
    const s = stubAll([{ lang: 'en-US', name: 'Google US English' }]);
    speakAll(['Hello', 'How are you?'], ['en-US'], { persona: 'male', clipLang: 'en' });
    const first = s.log.length;
    speak('Goodbye', ['en-US'], { persona: 'auto', clipLang: 'en' });
    s.end(); s.end();
    expect(s.log.slice(first).map((e) => e.kind + ':' + (e.text ?? ''))).toEqual(['tts:Goodbye']);
  });
});

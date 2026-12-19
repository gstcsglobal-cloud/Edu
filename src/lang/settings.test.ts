// 사용자 설정 — 기본값은 예전 동작 그대로 · 가져오기는 아는 열쇠만·범위 안으로 · 초기화는 학습 기록을 건드리지 않는다
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SETTINGS_KEY, _resetSettingsForTest, defaultSettings, exportSettings, getSettings, parseSettingsFile, resetSettings, sanitizeSettings, updateSettings, visibleLangs } from './settings';
import { LANG_STORAGE_KEY, _resetLangForTest, finishLesson, getLang, sanitizeLang, setGoal, setRate, vocabLearn } from './store';
import { ACCENT_COLORS, DARK, LIGHT, contrast, themeVars } from './theme';
import { ACCENTS } from './settings';

function memStorage() {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } });
  return m;
}
afterEach(() => { vi.unstubAllGlobals(); _resetSettingsForTest(); _resetLangForTest(); });

describe('설정 기본값 = 예전 화면 그대로', () => {
  it('라이트 · 보통 글자 · 파랑 · 읽기·주음 보임 · 자동 듣기 1번 · 퀴즈 15 · 네 언어 다 보임', () => {
    const d = defaultSettings();
    expect(d).toMatchObject({ theme: 'light', font: 1, accent: 'blue', showReading: true, showZhuyin: true, showKoSound: true, autoPlay: true, repeat: 1, quizLen: 15, persona: 'auto', pitch: 1, rate: 1 });
    expect(d.langs).toEqual(['en', 'ja', 'zh', 'zs']);
  });
  it('저장된 설정이 없으면 기본값', () => {
    memStorage();
    expect(getSettings()).toEqual(defaultSettings());
    expect(visibleLangs()).toEqual(['en', 'ja', 'zh', 'zs']);
  });
  it('옛 진도(단어장 칸 없음)를 읽어도 그대로 — 단어장은 빈 채로 더해진다', () => {
    const old = { v: 1, last: 'ja', done: { 'ja-a': 5 }, placed: {}, deck: { 'ja-x': { box: 3, due: 9 } }, stats: { xp: 120, days: {}, streak: 2, lastDay: null }, goal: 30, rate: 0.7 };
    const p = sanitizeLang(old);
    expect(p.done).toEqual({ 'ja-a': 5 });
    expect(p.deck['ja-x']).toEqual({ box: 3, due: 9 });
    expect(p.goal).toBe(30);
    expect(p.rate).toBe(0.7);
    expect(p.vocab).toEqual({ deck: {}, fresh: {} });
  });
});

describe('가져오기 — 아는 열쇠만, 범위 안으로', () => {
  it('모르는 열쇠는 버리고, 범위 밖 숫자는 가장 가까운 허용값으로', () => {
    const s = sanitizeSettings({ theme: 'neon', font: 9, accent: 'red', repeat: 7, dailyNew: 12, quizLen: 999, pitch: 9, rate: -3, langs: ['fr', 'zs'], topics: ['gas', 'gas', 'X!', 3], voices: { ja: 'Kyoko', fr: 'x', en: 5 }, evil: '<script>' });
    expect(s.theme).toBe('light');
    expect(s.font).toBe(3);
    expect(s.accent).toBe('blue');
    expect(s.repeat).toBe(3);
    expect(s.dailyNew).toBe(10);
    expect(s.quizLen).toBe(30);
    expect(s.pitch).toBe(1.6);
    expect(s.rate).toBe(0.6);
    expect(s.langs).toEqual(['zs']);
    expect(s.topics).toEqual(['gas']);
    expect(s.voices).toEqual({ ja: 'Kyoko' });
    expect('evil' in s).toBe(false);
  });
  it('언어를 다 끄면 전부 보이게(빈 첫 화면 금지)', () => {
    expect(sanitizeSettings({ langs: [] }).langs).toEqual(['en', 'ja', 'zh', 'zs']);
  });
  it('내보내기 → 가져오기 왕복, 설정 파일이 아니면 null', () => {
    const s = sanitizeSettings({ theme: 'dark', accent: 'teal', persona: 'elder' });
    const r = parseSettingsFile(exportSettings(s, { goal: 100, speed: 0.85 }));
    expect(r?.settings).toEqual(s);
    expect(r?.goal).toBe(100);
    expect(r?.speed).toBe(0.85);
    expect(parseSettingsFile('{"kind":"other","settings":{}}')).toBeNull();
    expect(parseSettingsFile('not json')).toBeNull();
    expect(parseSettingsFile(JSON.stringify({ done: { a: 1 } }))).toBeNull();
  });
  it('내보낸 파일에는 학습 기록이 없다', () => {
    const text = exportSettings(defaultSettings(), { goal: 50, speed: 1 });
    for (const k of ['done', 'deck', 'stats', 'vocab', 'placed']) expect(text.includes(`"${k}"`)).toBe(false);
  });
  it('목표·속도는 허용값만 받는다', () => {
    memStorage();
    setGoal(77); setRate(3);
    expect(getLang().goal).toBe(50);
    expect(getLang().rate).toBe(1);
    setGoal(100); setRate(0.85);
    expect(getLang().goal).toBe(100);
    expect(getLang().rate).toBe(0.85);
  });
});

describe('초기화는 설정만 — 학습 기록은 그대로', () => {
  it('끝낸 레슨·복습 상자·XP·단어장이 남는다', () => {
    const m = memStorage();
    finishLesson('ja-l1', ['ja-a', 'ja-b'], 20, 1_000);
    vocabLearn('ja:v0001', 'ja', true, 1_000);
    updateSettings({ theme: 'dark', accent: 'purple', persona: 'student', langs: ['ja'] });
    const before = m.get(LANG_STORAGE_KEY);
    expect(m.has(SETTINGS_KEY)).toBe(true);
    resetSettings();
    expect(getSettings()).toEqual(defaultSettings());
    expect(m.has(SETTINGS_KEY)).toBe(false);
    expect(m.get(LANG_STORAGE_KEY)).toBe(before);
    _resetLangForTest();
    const p = getLang();
    expect(p.done['ja-l1']).toBe(1_000);
    expect(p.deck['ja-a'].box).toBe(1);
    expect(p.vocab.deck['ja:v0001'].box).toBe(1);
    expect(p.stats.xp).toBeGreaterThan(0);
  });
  it('저장소가 던져도 설정은 메모리로 계속', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('q'); }, removeItem: () => { throw new Error('r'); } });
    expect(updateSettings({ font: 2 }).font).toBe(2);
    expect(resetSettings().font).toBe(1);
  });
});

describe('색 대비(WCAG AA 4.5:1)', () => {
  it('라이트·파랑은 앱 토큰과 같은 값(예전 그대로)', () => {
    const t = themeVars(false, 'blue');
    expect(t['--lg-accent']).toBe('#2563eb');
    expect(t['--lg-bg']).toBe('#f7f8fa');
    expect(t['--lg-muted']).toBe('#5b6472');
  });
  for (const dark of [false, true]) {
    const P = dark ? DARK : LIGHT;
    it(`${dark ? '다크' : '라이트'} — 본문·흐린 글자·맞음/틀림/경고 글자`, () => {
      for (const bg of [P.panel, P.bg, P.panel2]) {
        expect(contrast(P.text, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(P.muted, bg)).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(P.ok, P.okBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(P.bad, P.badBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(P.warm, P.warmBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(P.okInk, P.okBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(P.warmInk, P.warmBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(P.whyInk, P.whyBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(P.whyTitle, P.panel)).toBeGreaterThanOrEqual(4.5);
    });
    for (const a of ACCENTS) {
      it(`${dark ? '다크' : '라이트'} · ${ACCENT_COLORS[a].label} — 단추 흰 글자 · 강조 글자`, () => {
        const c = ACCENT_COLORS[a];
        expect(contrast('#ffffff', c.accent)).toBeGreaterThanOrEqual(4.5);
        const text = dark ? c.darkText : c.text;
        for (const bg of [P.panel, P.bg]) expect(contrast(text, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(text, dark ? c.darkSoft : c.soft)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

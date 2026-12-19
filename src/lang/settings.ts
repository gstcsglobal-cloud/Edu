// 외국어 «사용자 설정» — localStorage 'chemlab.lang.settings.v1' 한 열쇠. 진도('chemlab.lang.v1')와 따로 둔다:
// 설정을 초기화·가져오기 해도 학습 기록(끝낸 레슨·복습 상자·XP·단어장)은 절대 건드리지 않는다.
// 기본값은 설정 화면이 생기기 전의 동작과 똑같다(라이트 · 보통 글자 · 파랑 · 읽기 보임 · 자동 듣기 1번 · 퀴즈 15문제).
// 깨진 값·모르는 열쇠는 버리고 범위 밖 숫자는 가장 가까운 허용값으로 — 절대 던지지 않는다.
import { useSyncExternalStore } from 'react';
import { LANGS, type LangCode } from './schema';

export const SETTINGS_KEY = 'chemlab.lang.settings.v1';

export type Theme = 'light' | 'dark' | 'system';
export type Accent = 'blue' | 'green' | 'purple' | 'orange' | 'teal';
export type Persona = 'auto' | 'male' | 'female' | 'elder' | 'lady' | 'student' | 'custom';
export type CardDir = 'target' | 'ko';

export const THEMES: readonly Theme[] = ['light', 'dark', 'system'];
export const ACCENTS: readonly Accent[] = ['blue', 'green', 'purple', 'orange', 'teal'];
export const PERSONAS: readonly Persona[] = ['auto', 'male', 'female', 'elder', 'lady', 'student', 'custom'];
/** 글자 크기 4단 — 0 작게 · 1 보통(기본, 예전 크기) · 2 크게 · 3 아주 크게 */
export const FONT_STEPS = [0.9, 1, 1.12, 1.25] as const;
export const DAILY_NEW = [5, 10, 15, 20, 30] as const;
export const QUIZ_LENS = [10, 15, 20, 30] as const;
export const PITCH_RANGE = [0.5, 1.6] as const;
export const RATE_RANGE = [0.6, 1.4] as const;

export interface LangSettings {
  v: 1;
  // 화면
  theme: Theme;
  font: 0 | 1 | 2 | 3;
  accent: Accent;
  // 표시
  /** 병음·가나·로마자 읽기 줄 */
  showReading: boolean;
  /** 주음부호(대만 zh 에만 있다) */
  showZhuyin: boolean;
  /** 글자 카드의 한글 근사음(예: «ㄅ · ㅂ») */
  showKoSound: boolean;
  /** 단어 카드 앞면 — target: 외국어 → 뜻 · ko: 뜻 → 외국어 */
  cardDir: CardDir;
  /** 카드가 나오면 저절로 읽기 */
  autoPlay: boolean;
  /** 저절로 읽을 때 몇 번(1–3) */
  repeat: 1 | 2 | 3;
  // 학습
  /** 첫 화면·언어 고르기에 보일 언어(비우지 않는다) */
  langs: LangCode[];
  dailyNew: number;
  quizLen: number;
  /** 단어장 관심 주제(빈 배열 = 전체) */
  topics: string[];
  // 목소리
  persona: Persona;
  pitch: number;
  rate: number;
  /** 언어별로 고른 목소리(voiceURI). 없으면 자동. */
  voices: Partial<Record<LangCode, string>>;
}

export function defaultSettings(): LangSettings {
  return {
    v: 1, theme: 'light', font: 1, accent: 'blue',
    showReading: true, showZhuyin: true, showKoSound: true, cardDir: 'target', autoPlay: true, repeat: 1,
    langs: [...LANGS], dailyNew: 10, quizLen: 15, topics: [],
    persona: 'auto', pitch: 1, rate: 1, voices: {},
  };
}

const oneOf = <T>(list: readonly T[], v: unknown, d: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
/** 허용값 중 가장 가까운 것(숫자가 아니면 기본값) */
const nearest = (list: readonly number[], v: unknown, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)) : d;
const clamp = (v: unknown, [lo, hi]: readonly [number, number], d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100 : d;

/** 주제 id 모양만 본다(목록 대조는 단어장이 한다) */
const TOPIC_ID = /^[a-z]{2,12}$/;

/** 저장값·가져온 JSON → 안전한 설정. 아는 열쇠만, 범위 안으로. */
export function sanitizeSettings(raw: unknown): LangSettings {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
  const o = raw as Record<string, unknown>;
  const langs = Array.isArray(o.langs) ? LANGS.filter((l) => (o.langs as unknown[]).includes(l)) : d.langs;
  const voices: Partial<Record<LangCode, string>> = {};
  if (o.voices && typeof o.voices === 'object') {
    for (const l of LANGS) {
      const v = (o.voices as Record<string, unknown>)[l];
      if (typeof v === 'string' && v.length > 0 && v.length <= 200) voices[l] = v;
    }
  }
  return {
    v: 1,
    theme: oneOf(THEMES, o.theme, d.theme),
    font: nearest([0, 1, 2, 3], o.font, d.font) as LangSettings['font'],
    accent: oneOf(ACCENTS, o.accent, d.accent),
    showReading: bool(o.showReading, d.showReading),
    showZhuyin: bool(o.showZhuyin, d.showZhuyin),
    showKoSound: bool(o.showKoSound, d.showKoSound),
    cardDir: oneOf(['target', 'ko'] as const, o.cardDir, d.cardDir),
    autoPlay: bool(o.autoPlay, d.autoPlay),
    repeat: nearest([1, 2, 3], o.repeat, d.repeat) as LangSettings['repeat'],
    langs: langs.length ? langs : d.langs,
    dailyNew: nearest(DAILY_NEW, o.dailyNew, d.dailyNew),
    quizLen: nearest(QUIZ_LENS, o.quizLen, d.quizLen),
    topics: Array.isArray(o.topics) ? [...new Set(o.topics.filter((t): t is string => typeof t === 'string' && TOPIC_ID.test(t)))].slice(0, 40) : d.topics,
    persona: oneOf(PERSONAS, o.persona, d.persona),
    pitch: clamp(o.pitch, PITCH_RANGE, d.pitch),
    rate: clamp(o.rate, RATE_RANGE, d.rate),
    voices,
  };
}

// ── 저장소(진도 저장소와 같은 방식: 메모리 사본 + 구독)
function read(): LangSettings {
  try {
    const s = globalThis.localStorage?.getItem(SETTINGS_KEY);
    return s ? sanitizeSettings(JSON.parse(s)) : defaultSettings();
  } catch {
    return defaultSettings();
  }
}
function write(s: LangSettings): void {
  try { globalThis.localStorage?.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* 메모리 사본으로 계속 */ }
}

let current: LangSettings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): LangSettings {
  if (!current) current = read();
  return current;
}
export function updateSettings(patch: Partial<LangSettings>): LangSettings {
  const next = sanitizeSettings({ ...getSettings(), ...patch });
  current = next;
  write(next);
  for (const l of listeners) { try { l(); } catch { /* 구독자 오류가 저장을 막지 않게 */ } }
  return next;
}
export function subscribeSettings(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
export function useSettings(): LangSettings {
  return useSyncExternalStore(subscribeSettings, getSettings, getSettings);
}

/** 설정만 기본값으로. 진도 열쇠는 읽지도 쓰지도 않는다. */
export function resetSettings(): LangSettings {
  current = defaultSettings();
  try { globalThis.localStorage?.removeItem(SETTINGS_KEY); } catch { /* 무시 */ }
  for (const l of listeners) { try { l(); } catch { /* 무시 */ } }
  return current;
}

// ── 내보내기·가져오기(설정 + 하루 목표·읽기 속도). 학습 기록은 담지 않는다.
export const EXPORT_KIND = 'chemlab-lang-settings';
export interface SettingsFile { kind: typeof EXPORT_KIND; v: 1; settings: LangSettings; goal?: number; speed?: number }

export function exportSettings(s: LangSettings, extra: { goal: number; speed: number }): string {
  const f: SettingsFile = { kind: EXPORT_KIND, v: 1, settings: s, goal: extra.goal, speed: extra.speed };
  return JSON.stringify(f, null, 2);
}

/** 가져온 글 → 설정(+ 목표·속도 후보). 형식이 아니면 null — 화면은 «이 파일은 설정 파일이 아니에요». */
export function parseSettingsFile(text: string): { settings: LangSettings; goal?: number; speed?: number } | null {
  let o: unknown;
  try { o = JSON.parse(text); } catch { return null; }
  if (!o || typeof o !== 'object') return null;
  const f = o as Record<string, unknown>;
  if (f.kind !== EXPORT_KIND || !f.settings || typeof f.settings !== 'object') return null;
  return {
    settings: sanitizeSettings(f.settings),
    goal: typeof f.goal === 'number' ? f.goal : undefined,
    speed: typeof f.speed === 'number' ? f.speed : undefined,
  };
}

/** 첫 화면(앱 홈)의 언어 카드 거르기 — 저장소가 깨져도 전부 보인다. */
export function visibleLangs(): LangCode[] {
  return getSettings().langs;
}

/** 시험용 */
export function _resetSettingsForTest(): void { current = null; }

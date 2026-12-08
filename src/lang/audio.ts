// 소리 — 브라우저 내장 음성 합성(speechSynthesis)과, 있으면 음성 인식. 서버·API 키 없음.
// 음성이 없으면 «없다»고 말하고 진행은 막지 않는다. 음성 인식은 언제나 선택 사항.

export type SpeakResult = 'ok' | 'no-tts' | 'no-voice';

const norm = (tag: string) => tag.replace('_', '-').toLowerCase();

export function hasTTS(): boolean {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  } catch { return false; }
}

function voices(): SpeechSynthesisVoice[] {
  try { return window.speechSynthesis.getVoices() ?? []; } catch { return []; }
}

/** 언어 태그 목록(앞 것 우선)에 맞는 목소리. 광둥어(zh-HK)는 표준 중국어 대신 쓰지 않는다. */
export function pickVoice(tags: readonly string[], list: readonly SpeechSynthesisVoice[] = voices()): SpeechSynthesisVoice | null {
  for (const tag of tags) {
    const t = norm(tag);
    const exact = list.filter((v) => norm(v.lang) === t);
    if (exact.length) return exact.find((v) => v.localService) ?? exact[0];
  }
  const base = norm(tags[0] ?? '').split('-')[0];
  if (!base) return null;
  const loose = list.filter((v) => norm(v.lang).split('-')[0] === base && !(base === 'zh' && /hk|yue/.test(norm(v.lang))));
  return loose[0] ?? null;
}

/** 목소리 목록이 늦게 오는 브라우저(크롬)를 위해 한 번 기다린다. */
export function voicesReady(timeoutMs = 1500): Promise<void> {
  return new Promise((resolve) => {
    if (!hasTTS() || voices().length) { resolve(); return; }
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    try { window.speechSynthesis.addEventListener('voiceschanged', finish, { once: true }); } catch { /* 옛 브라우저 */ }
    setTimeout(finish, timeoutMs);
  });
}

/** 지금 이 언어로 읽을 수 있나 — 'ok' 가 아니면 화면에 안내 */
export function voiceStatus(tags: readonly string[]): SpeakResult {
  if (!hasTTS()) return 'no-tts';
  const list = voices();
  if (!list.length) return 'ok'; // 목록을 안 주는 브라우저(일부 iOS)도 lang 만으로 읽는다
  return pickVoice(tags, list) ? 'ok' : 'no-voice';
}

export function speak(text: string, tags: readonly string[], rate = 1): SpeakResult {
  if (!hasTTS()) return 'no-tts';
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(tags);
    u.lang = v?.lang ?? tags[0] ?? '';
    if (v) u.voice = v;
    u.rate = rate;
    synth.speak(u);
    return v || !voices().length ? 'ok' : 'no-voice';
  } catch {
    return 'no-tts';
  }
}

/** 여러 줄을 차례로(대화 전체 듣기) */
export function speakAll(texts: readonly string[], tags: readonly string[], rate = 1): SpeakResult {
  if (!hasTTS()) return 'no-tts';
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const v = pickVoice(tags);
    for (const t of texts) {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = v?.lang ?? tags[0] ?? '';
      if (v) u.voice = v;
      u.rate = rate;
      synth.speak(u);
    }
    return v || !voices().length ? 'ok' : 'no-voice';
  } catch {
    return 'no-tts';
  }
}

export function stopSpeaking(): void {
  try { if (hasTTS()) window.speechSynthesis.cancel(); } catch { /* 무시 */ }
}

// ── 음성 인식(크롬·안드로이드·사파리 일부). 없으면 «스스로 확인».
interface RecResultEvent { results: ArrayLike<ArrayLike<{ transcript: string }>> }
interface Recognizer {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean;
  onresult: ((e: RecResultEvent) => void) | null; onerror: ((e: unknown) => void) | null; onend: (() => void) | null;
  start(): void; abort(): void;
}
type RecCtor = new () => Recognizer;

function recCtor(): RecCtor | null {
  try {
    const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  } catch { return null; }
}
export function hasRecognition(): boolean { return typeof window !== 'undefined' && !!recCtor(); }

export interface Listening { done: Promise<string[]>; stop: () => void }

/** 한 번 듣고 후보 글 목록을 돌려준다(못 들으면 빈 목록). 최대 8초. */
export function listenOnce(tag: string): Listening | null {
  const C = recCtor();
  if (!C) return null;
  let rec: Recognizer;
  try { rec = new C(); } catch { return null; }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const done = new Promise<string[]>((resolve) => {
    let out: string[] = [];
    const finish = () => { if (timer) clearTimeout(timer); resolve(out); };
    rec.lang = tag; rec.interimResults = false; rec.maxAlternatives = 3; rec.continuous = false;
    rec.onresult = (e) => {
      try {
        const r = e.results[0];
        out = Array.from({ length: r.length }, (_, i) => r[i].transcript);
      } catch { out = []; }
    };
    rec.onerror = () => finish();
    rec.onend = () => finish();
    try { rec.start(); } catch { finish(); }
    timer = setTimeout(() => { try { rec.abort(); } catch { /* 무시 */ } finish(); }, 8000);
  });
  return { done, stop: () => { try { rec.abort(); } catch { /* 무시 */ } } };
}

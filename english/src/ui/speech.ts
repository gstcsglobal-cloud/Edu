// 소리 — 브라우저 음성(Web Speech). 영어는 en-US 의 «자연스러운» 목소리를 고르고, 한국어 지시문은 ko-KR.
// 음성이 없는 기기에서도 아무 일 없이 넘어간다(글자로 대체).

const NICE = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Ana', 'Allison', 'Ava', 'Karen', 'Serena', 'Natural'];
let voices: SpeechSynthesisVoice[] = [];

function synth(): SpeechSynthesis | null {
  try { return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null; } catch { return null; }
}

function refresh() {
  const s = synth();
  if (s) voices = s.getVoices();
}
if (synth()) {
  refresh();
  try { synth()!.addEventListener('voiceschanged', refresh); } catch { /* 옛 브라우저 */ }
}

function bestVoice(lang: 'en' | 'ko'): SpeechSynthesisVoice | undefined {
  if (!voices.length) refresh();
  if (lang === 'ko') return voices.find((v) => v.lang.toLowerCase().startsWith('ko'));
  const us = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === 'en-us');
  const pool = us.length ? us : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  for (const n of NICE) {
    const v = pool.find((x) => x.name.includes(n));
    if (v) return v;
  }
  return pool.find((v) => /natural|neural|premium|enhanced/i.test(v.name)) ?? pool[0];
}

export const hasSpeech = () => !!synth();

let rate = 0.9;
export function setRate(r: number) { rate = Math.max(0.5, Math.min(1.3, r)); }

// ── 잘 안 나오던 이유와 대책 ──
// ① 모바일(특히 iOS·안드로이드 크롬)은 «사람이 누른 순간»에 한 번 말해 본 적이 없으면 자동 재생을 막는다
//    → 첫 터치 때 소리 없는 짧은 발화로 «잠금 해제»해 둔다.
// ② 크롬은 cancel() 바로 뒤의 speak() 를 가끔 삼킨다 → 취소 뒤 잠깐 쉬고 말한다.
// ③ 발화 객체가 가비지 수집되면 onend 가 안 와서 이어 읽기가 멈춘다 → 살아 있는 동안 붙잡아 둔다.
// ④ 크롬은 가끔 «일시정지» 상태로 굳는다 → 말하기 전에 resume().
let unlocked = false;
const alive = new Set<SpeechSynthesisUtterance>();
let gen = 0; // 새 말하기가 시작되면 앞의 예약을 무효로
let lastStartOk = true;
const listeners = new Set<(ok: boolean) => void>();
/** 소리가 실제로 시작됐는지(아니면 «무음 모드 확인» 안내를 띄우려고) */
export function onSpeechHealth(f: (ok: boolean) => void) { listeners.add(f); return () => { listeners.delete(f); }; }
const report = (ok: boolean) => { lastStartOk = ok; listeners.forEach((f) => f(ok)); };
export const speechLooksOk = () => lastStartOk;

function unlock() {
  const s = synth();
  if (!s || unlocked) return;
  unlocked = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    u.lang = 'en-US';
    s.speak(u);
  } catch { /* */ }
  refresh();
}
if (typeof window !== 'undefined') {
  const h = () => unlock();
  window.addEventListener('pointerdown', h, { capture: true, passive: true });
  window.addEventListener('touchend', h, { capture: true, passive: true });
  window.addEventListener('keydown', h, { capture: true });
}

type Part = { text: string; lang: 'en' | 'ko'; rate?: number; tag?: string; voice?: SpeechSynthesisVoice };

function utter(p: Part): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(p.text);
  u.lang = p.tag ?? (p.lang === 'ko' ? 'ko-KR' : 'en-US');
  const v = p.voice ?? bestVoice(p.lang);
  if (v) u.voice = v;
  u.rate = p.lang === 'ko' ? 1 : p.rate ?? rate;
  u.pitch = 1.05;
  u.volume = 1;
  return u;
}

function play(parts: Part[]) {
  const s = synth();
  if (!s) { report(false); return; }
  const my = ++gen;
  try { if (s.speaking || s.pending) s.cancel(); } catch { /* */ }
  const list = parts.filter((p) => p.text && p.text.trim());
  if (!list.length) return;
  let i = 0;
  let started = false;
  const next = () => {
    if (my !== gen || i >= list.length) return;
    const u = utter(list[i++]);
    alive.add(u);
    u.onstart = () => { if (!started) { started = true; report(true); } };
    const done = () => { alive.delete(u); if (my === gen) setTimeout(next, 120); };
    u.onend = done;
    u.onerror = done;
    try { s.resume(); } catch { /* */ }
    try { s.speak(u); } catch { done(); }
  };
  // ② 취소 직후 바로 말하면 크롬이 삼킨다
  setTimeout(next, 80);
  // 1.8초 안에 소리가 시작되지 않으면 «안 들릴 수 있음»을 알린다(무음 모드·볼륨·음성 미설치)
  setTimeout(() => { if (my === gen && !started) report(false); }, 1800);
}

export function speak(text: string, opts: { lang?: 'en' | 'ko'; rate?: number; interrupt?: boolean } = {}) {
  if (!text) return;
  play([{ text, lang: opts.lang ?? 'en', rate: opts.rate }]);
}

/** 한국어 지시문 → 영어 순서로 이어 읽기(앞 문장이 끝나야 다음이 나온다) */
export function speakSeq(parts: { text: string; lang: 'en' | 'ko'; rate?: number }[]) {
  play(parts);
}

/** 이 기기의 목소리 목록(언어·이름) */
export function allVoices(): SpeechSynthesisVoice[] {
  if (!voices.length) refresh();
  return voices;
}
/** 목소리가 바뀌면(처음 불러올 때 늦게 오는 브라우저가 많다) */
export function onVoices(f: () => void): () => void {
  const s = synth();
  if (!s) return () => {};
  const h = () => { refresh(); f(); };
  try { s.addEventListener('voiceschanged', h); } catch { return () => {}; }
  return () => { try { s.removeEventListener('voiceschanged', h); } catch { /* */ } };
}
/** 정해진 목소리로 말하기(억양·다른 나라 말) — 목소리가 없으면 말하지 않는다(엉뚱한 목소리로 읽지 않게) */
export function speakWith(text: string, voice: SpeechSynthesisVoice | undefined, opts: { rate?: number } = {}) {
  if (!text || !voice) return false;
  play([{ text, lang: 'en', tag: voice.lang, voice, rate: opts.rate }]);
  return true;
}

export function stopSpeech() {
  gen++;
  try { synth()?.cancel(); } catch { /* */ }
}

// ── 음성 인식(있으면) ──
type Rec = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e?: { error?: string }) => void) | null; onend: (() => void) | null };

function recCtor(): (new () => Rec) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
export const hasRecognition = () => { try { return !!recCtor(); } catch { return false; } };

/**
 * 듣기 결과 — 실패도 «왜»를 나눈다(마이크가 막힌 것을 «틀린 발음»으로 보이지 않게).
 * broken: 마이크·서비스를 쓸 수 없음(not-allowed·service-not-allowed·audio-capture·network·시작 실패) → 화면은 «말한 뒤 👍» 모드로
 * quiet: 소리를 못 들음(no-speech·aborted·시간 초과) → 다시 해 보기(틀림으로 세지 않음)
 */
export type HearResult = { alts: string[]; error?: 'broken' | 'quiet'; code?: string };
const BROKEN = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported', 'bad-grammar']);

export function listen(timeoutMs = 6000): Promise<HearResult> {
  return new Promise((resolve) => {
    const C = recCtor();
    if (!C) return resolve({ alts: [], error: 'broken', code: 'unsupported' });
    let done = false;
    const finish = (v: HearResult) => { if (!done) { done = true; resolve(v); } };
    try {
      const r = new C();
      r.lang = 'en-US';
      r.interimResults = false;
      r.maxAlternatives = 5;
      r.onresult = (e) => {
        const out: string[] = [];
        const res = e.results[0];
        for (let i = 0; i < res.length; i++) out.push(res[i].transcript);
        finish({ alts: out });
      };
      r.onerror = (e) => { const code = e?.error ?? 'unknown'; finish({ alts: [], error: BROKEN.has(code) ? 'broken' : 'quiet', code }); };
      r.onend = () => finish({ alts: [], error: 'quiet', code: 'end' });
      r.start();
      setTimeout(() => { try { r.abort(); } catch { /* */ } finish({ alts: [], error: 'quiet', code: 'timeout' }); }, timeoutMs);
    } catch { finish({ alts: [], error: 'broken', code: 'start' }); }
  });
}

/** 한 번 듣고 후보 글자들을 돌려준다(실패하면 빈 배열) */
export async function listenOnce(timeoutMs = 6000): Promise<string[]> {
  return (await listen(timeoutMs)).alts;
}

/** 들은 말이 목표와 맞나 — 문장부호·대소문자 무시, 단어의 80 % 이상 */
export function speechMatches(heard: string[], target: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
  const want = norm(target);
  if (!want.length) return false;
  return heard.some((h) => {
    const got = new Set(norm(h));
    return want.filter((w) => got.has(w)).length / want.length >= 0.8;
  });
}

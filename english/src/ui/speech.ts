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

export function speak(text: string, opts: { lang?: 'en' | 'ko'; rate?: number; interrupt?: boolean } = {}) {
  const s = synth();
  if (!s || !text) return;
  try {
    if (opts.interrupt !== false) s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const lang = opts.lang ?? 'en';
    u.lang = lang === 'ko' ? 'ko-KR' : 'en-US';
    const v = bestVoice(lang);
    if (v) u.voice = v;
    u.rate = lang === 'ko' ? 1 : opts.rate ?? rate;
    u.pitch = 1.05;
    s.speak(u);
  } catch { /* 무시 */ }
}

/** 한국어 지시문 → 영어 순서로 이어 읽기 */
export function speakSeq(parts: { text: string; lang: 'en' | 'ko' }[]) {
  const s = synth();
  if (!s) return;
  try { s.cancel(); } catch { /* */ }
  parts.filter((p) => p.text).forEach((p) => speak(p.text, { lang: p.lang, interrupt: false }));
}

export function stopSpeech() {
  try { synth()?.cancel(); } catch { /* */ }
}

// ── 음성 인식(있으면) ──
type Rec = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null };

function recCtor(): (new () => Rec) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
export const hasRecognition = () => { try { return !!recCtor(); } catch { return false; } };

/** 한 번 듣고 후보 글자들을 돌려준다(실패하면 빈 배열) */
export function listenOnce(timeoutMs = 6000): Promise<string[]> {
  return new Promise((resolve) => {
    const C = recCtor();
    if (!C) return resolve([]);
    let done = false;
    const finish = (v: string[]) => { if (!done) { done = true; resolve(v); } };
    try {
      const r = new C();
      r.lang = 'en-US';
      r.interimResults = false;
      r.maxAlternatives = 5;
      r.onresult = (e) => {
        const out: string[] = [];
        const res = e.results[0];
        for (let i = 0; i < res.length; i++) out.push(res[i].transcript);
        finish(out);
      };
      r.onerror = () => finish([]);
      r.onend = () => finish([]);
      r.start();
      setTimeout(() => { try { r.abort(); } catch { /* */ } finish([]); }, timeoutMs);
    } catch { finish([]); }
  });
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

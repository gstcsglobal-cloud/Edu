// 녹음 목소리(앱에 담긴 mp3) — 기기 목소리가 언어마다 하나(대개 여자)뿐인 휴대폰에서도 «남자»를 고르면 정말 남자 목소리가 나오게.
//
// 파일: public/tts/<lang>/<voice>/<hash>.mp3 (배포 base 아래). 만드는 법은 src/lang/README.md «녹음 목소리».
//   hash = SHA-1(UTF-8(NFC(앞뒤 공백 뺀 글)))의 앞 16 자리 16진수 — 만드는 쪽(Python)과 한 글자도 다르면 못 찾는다.
// 목록: public/tts/index.json = { "<lang>/<voice>": "<정렬된 16자리 hash 를 이어 붙인 한 줄>" } — scripts/tts-sync.mjs 가 만든다.
//   없는 파일을 하나씩 두드려 보지(404) 않으려고 목록을 한 번만 받는다. 목록이 없거나 깨졌으면 «녹음 없음»(기기 목소리로 읽는다).
import type { LangCode } from './schema';
import type { Persona } from './settings';

// ── SHA-1 (동기) — 누르는 순간 바로 재생해야 해서(휴대폰은 누른 그 순간에만 소리를 허락한다) crypto.subtle(비동기)을 쓰지 않는다.
function utf8(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}
export function sha1Hex(s: string): string {
  const msg = utf8(s);
  const len = msg.length;
  const words = ((len + 8) >>> 6) + 1; // 64 바이트 덩어리 수
  const w = new Uint32Array(words * 16);
  for (let i = 0; i < len; i++) w[i >>> 2] |= msg[i] << (24 - (i % 4) * 8);
  w[len >>> 2] |= 0x80 << (24 - (len % 4) * 8);
  const bits = len * 8;
  w[words * 16 - 1] = bits >>> 0;
  w[words * 16 - 2] = Math.floor(bits / 0x100000000);
  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
  const x = new Uint32Array(80);
  const rol = (n: number, c: number) => (n << c) | (n >>> (32 - c));
  for (let b = 0; b < words; b++) {
    for (let i = 0; i < 16; i++) x[i] = w[b * 16 + i];
    for (let i = 16; i < 80; i++) x[i] = rol(x[i - 3] ^ x[i - 8] ^ x[i - 14] ^ x[i - 16], 1);
    let a = h0, bb = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      const f = i < 20 ? (bb & c) | (~bb & d) : i < 40 ? bb ^ c ^ d : i < 60 ? (bb & c) | (bb & d) | (c & d) : bb ^ c ^ d;
      const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
      const t = (rol(a, 5) + f + e + k + x[i]) >>> 0;
      e = d; d = c; c = rol(bb, 30) >>> 0; bb = a; a = t;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + bb) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
  }
  return [h0, h1, h2, h3, h4].map((n) => n.toString(16).padStart(8, '0')).join('');
}

/** 파일 이름 열쇠 — 앞뒤 공백을 빼고 NFC 로 맞춘 글의 SHA-1 앞 16 자리 */
export const clipHash = (text: string): string => sha1Hex(text.trim().normalize('NFC')).slice(0, 16);

/** 단어장 영어 낱말에서 괄호 풀이를 뺀다 — «check (bill)» → «check». 녹음도 이 글로 만들었다. */
export const stripParens = (s: string): string => s.replace(/\s*\(.*?\)\s*/g, ' ').trim();

// ── 목소리
export const VOICES: Record<LangCode, { male: string; female: string; young?: string }> = {
  en: { male: 'am_michael', female: 'af_heart' },
  ja: { male: 'jm_kumo', female: 'jf_alpha' },
  zh: { male: 'zm_yunjian', female: 'zf_xiaoxiao', young: 'zm_yunxia' },
  zs: { male: 'zm_yunjian', female: 'zf_xiaoxiao', young: 'zm_yunxia' },
};

/** 녹음으로 읽는 목소리 종류(자동·직접 조절은 기기 목소리 그대로) */
export const RECORDED: readonly Persona[] = ['male', 'female', 'elder', 'lady', 'student'];
export const isRecorded = (p: Persona | undefined): boolean => !!p && RECORDED.includes(p);

/** 목소리 종류 → 녹음 후보(앞 것 우선). factor ≠ 1 이면 높낮이도 같이 바뀐다(preservesPitch 끔). */
export interface ClipCand { voice: string; factor: number }
export function personaClips(p: Persona, lang: LangCode): ClipCand[] {
  const v = VOICES[lang];
  switch (p) {
    case 'male': return [{ voice: v.male, factor: 1 }];
    case 'female': return [{ voice: v.female, factor: 1 }];
    case 'elder': return [{ voice: v.male, factor: 0.88 }];
    case 'lady': return [{ voice: v.female, factor: 1.04 }];
    case 'student': return [...(v.young ? [{ voice: v.young, factor: 1 }] : []), { voice: v.female, factor: 1.1 }];
    default: return [];
  }
}

// ── 목록(index.json)
type Index = Record<string, string>;
let index: Index | null = null;
let loading: Promise<void> | null = null;
let failedAt = 0;
const listeners = new Set<() => void>();

function has(key: string, hash: string): boolean {
  const s = index?.[key];
  if (!s) return false;
  let lo = 0, hi = Math.floor(s.length / 16) - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const h = s.slice(mid * 16, mid * 16 + 16);
    if (h === hash) return true;
    if (h < hash) lo = mid + 1; else hi = mid - 1;
  }
  return false;
}

/** 시험·도구용 — 목록을 바로 넣는다(null = 받지 않은 상태로) */
export function setClipIndex(ix: Index | null): void {
  index = ix ? Object.fromEntries(Object.entries(ix).filter(([, v]) => typeof v === 'string')) : null;
  loading = null;
  failedAt = 0;
  listeners.forEach((f) => f());
}

export const clipBase = (): string => `${import.meta.env.BASE_URL ?? './'}tts/`;

/** 목록을 한 번 받는다(목소리 종류가 녹음일 때만 부른다). 실패하면 «녹음 없음» — 1분 뒤 다시 시도할 수 있다. */
export function loadClipIndex(): Promise<void> {
  if (index) return Promise.resolve();
  if (loading) return loading;
  if (failedAt && Date.now() - failedAt < 60_000) return Promise.resolve();
  if (typeof fetch !== 'function') return Promise.resolve();
  loading = fetch(`${clipBase()}index.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j: unknown) => {
      if (!j || typeof j !== 'object') throw new Error('bad index');
      setClipIndex(j as Index);
    })
    .catch(() => { failedAt = Date.now(); loading = null; });
  return loading;
}
export const clipIndexReady = (): boolean => index !== null;

/** 목록이 도착하면 알림 — 설정 화면이 다시 그린다 */
export function onClipsChanged(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** 이 언어·목소리 녹음이 하나라도 있나 */
export const hasVoiceClips = (lang: LangCode, voice: string): boolean => !!index?.[`${lang}/${voice}`];

export interface Clip { url: string; voice: string; factor: number }

/** 이 글의 녹음 — 목소리 종류의 후보 차례로, 있는 첫 것. 없으면 null(기기 목소리로). */
export function findClip(text: string, lang: LangCode, persona: Persona): Clip | null {
  if (!index) return null;
  const cands = personaClips(persona, lang);
  if (!cands.length) return null;
  const h = clipHash(text);
  for (const c of cands) {
    if (has(`${lang}/${c.voice}`, h)) return { url: `${clipBase()}${lang}/${c.voice}/${h}.mp3`, voice: c.voice, factor: c.factor };
  }
  return null;
}

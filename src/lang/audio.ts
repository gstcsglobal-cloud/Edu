// 소리 — 브라우저 내장 음성 합성(speechSynthesis)과, 있으면 음성 인식. 서버·API 키 없음.
//
// 규칙 하나가 가장 중요하다: **다른 언어의 목소리로는 절대 읽지 않는다.**
// 예전에는 맞는 목소리가 없어도 lang 만 정해 읽혔는데, 많은 휴대폰이 그러면 기본(한국어) 목소리로 외국어를 읽어
// «듣기를 누르면 한국인 발음»이 났다. 이제 맞는 목소리가 없으면 읽지 않고 'no-voice' 를 돌려주고,
// 화면이 «이 기기에 ○○ 목소리가 없습니다 — 설치 방법»을 보여 준다.
// 예외: 목소리 목록을 아예 주지 않는 브라우저(일부 iOS)는 고를 수가 없으니 lang 만 정해 읽는다(그 브라우저가 언어로 고른다).
//
// 목소리 종류(자동·남자·여자·노인·아가씨·학생·직접 조절): 성별은 목소리 이름으로 짐작하고,
// 나이는 높낮이(pitch)·빠르기(rate)로 흉내 낸다. 언어가 맞는 것이 언제나 성별보다 먼저다.
// 단, 안드로이드 크롬은 언어마다 기기 목소리를 하나(대개 여자)만 주어 «남자»를 골라도 높낮이만 낮은 여자 목소리였다.
// 그래서 남자·여자·노인·아가씨·학생은 앱에 담긴 «녹음 목소리»(clips.ts)가 있으면 그것으로 읽고, 없는 글만 기기 목소리로 읽는다.
// 자동·직접 조절은 예전 그대로 기기 목소리.
import type { Persona } from './settings';
import type { LangCode } from './schema';
import { clipIndexReady, findClip, isRecorded, loadClipIndex, type Clip } from './clips';
import { PITCH_RANGE, RATE_RANGE } from './settings';

export type SpeakResult = 'ok' | 'no-tts' | 'no-voice';
export type Gender = 'female' | 'male';

const norm = (tag: string) => tag.replace(/_/g, '-').toLowerCase().replace(/^cmn(?=-|$)/, 'zh');
const base = (tag: string) => norm(tag).split('-')[0];

export function hasTTS(): boolean {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  } catch { return false; }
}

export function voices(): SpeechSynthesisVoice[] {
  try { return window.speechSynthesis.getVoices() ?? []; } catch { return []; }
}

/** 중국어 목소리의 갈래 — tw 대만 · cn 본토(간체·싱가포르 포함) · hk 광둥어(쓰지 않는다) · plain 그냥 zh */
export function zhVariant(lang: string): 'tw' | 'cn' | 'hk' | 'plain' {
  const t = norm(lang);
  if (t.startsWith('yue') || /(^|-)(yue|hk|mo)(-|$)/.test(t)) return 'hk';
  if (/(^|-)(tw|hant)(-|$)/.test(t)) return 'tw';
  if (/(^|-)(cn|hans|sg)(-|$)/.test(t)) return 'cn';
  return 'plain';
}

/**
 * 언어 태그 목록(앞 것 우선)에 맞는 목소리를 «가까운 순»으로. 다른 언어는 하나도 들어오지 않는다.
 * 중국어: 태그에 zh-TW 가 먼저면 대만 → 본토 → 그냥 zh, zh-CN 이 먼저면 본토 → 그냥 zh → 대만. 광둥어(hk·yue)는 늘 뺀다.
 * 그 밖의 언어: 태그와 똑같은 지역 → 같은 언어의 다른 지역(en-AU 등).
 * 같은 자리 안에서는 기기 안 목소리(localService)가 먼저.
 */
export function rankVoices(tags: readonly string[], list: readonly SpeechSynthesisVoice[] = voices()): SpeechSynthesisVoice[] {
  const first = tags[0];
  if (!first) return [];
  const b = base(first);
  const want = tags.map((t) => zhVariant(t)).filter((x) => x !== 'hk');
  const zhOrder = [...new Set([...want, ...(want[0] === 'tw' ? ['tw', 'cn', 'plain'] : ['cn', 'plain', 'tw'])])];
  const rankOf = (v: SpeechSynthesisVoice): number => {
    const vl = norm(v.lang ?? '');
    if (base(vl) !== b && !(b === 'zh' && vl.startsWith('yue'))) return -1;
    if (b === 'zh') {
      const k = zhVariant(vl);
      return k === 'hk' ? -1 : zhOrder.indexOf(k);
    }
    const exact = tags.findIndex((t) => norm(t) === vl);
    return exact >= 0 ? exact : tags.length;
  };
  return list
    .map((v, i) => ({ v, i, r: rankOf(v) }))
    .filter((x) => x.r >= 0)
    .sort((x, y) => x.r - y.r || Number(!!y.v.localService) - Number(!!x.v.localService) || x.i - y.i)
    .map((x) => x.v);
}

/** 언어 태그 목록에 맞는 가장 가까운 목소리. 없으면 null — 다른 언어로 대신하지 않는다. */
export function pickVoice(tags: readonly string[], list: readonly SpeechSynthesisVoice[] = voices()): SpeechSynthesisVoice | null {
  return rankVoices(tags, list)[0] ?? null;
}

// ── 성별 짐작 — 흔한 Microsoft · Apple · Google 목소리 이름과 «female/male/女/男» 낱말, 안드로이드 목소리 부호.
// 확실한 것만 담았다. 모르면 null(«모름»)이라고 화면에 그대로 보인다.
const FEMALE_NAMES = [
  // Microsoft
  'zira', 'aria', 'jenny', 'michelle', 'sonia', 'libby', 'natasha', 'clara', 'emma', 'ava', 'hazel', 'susan', 'catherine', 'linda', 'heather',
  'nanami', 'ayumi', 'haruka', 'sayaka', 'mayu', 'shiori', 'aoi', 'huihui', 'yaoyao', 'xiaoxiao', 'xiaoyi', 'xiaohan', 'xiaomo', 'xiaorui',
  'xiaoxuan', 'xiaoqiu', 'xiaoshuang', 'xiaoyan', 'xiaochen', 'hanhan', 'yating', 'hsiaochen', 'hsiaoyu', 'zhiyu', 'tracy',
  // Apple
  'samantha', 'karen', 'moira', 'tessa', 'fiona', 'victoria', 'allison', 'kate', 'serena', 'kyoko', 'o-ren', 'mei-jia', 'meijia', 'ting-ting',
  'tingting', 'yu-shu', 'yushu', 'lili', 'lilian', 'shasha', 'flo', 'sandy', 'shelley', 'grandma',
];
const MALE_NAMES = [
  // Microsoft
  'david', 'mark', 'guy', 'ryan', 'george', 'eric', 'christopher', 'roger', 'steffan', 'brian', 'andrew', 'davis', 'tony', 'jason',
  'ichiro', 'keita', 'daichi', 'naoki', 'kangkang', 'yunxi', 'yunyang', 'yunjian', 'yunfeng', 'yunhao', 'yunze', 'yunye',
  'zhiwei', 'yunjhe',
  // Apple
  'alex', 'daniel', 'fred', 'tom', 'aaron', 'arthur', 'oliver', 'rishi', 'otoya', 'hattori', 'li-mu', 'limu', 'reed', 'rocko', 'eddy', 'grandpa', 'ralph',
];
/** 안드로이드(구글 TTS) 목소리 부호 — «언어-x-부호-local/network» */
const ANDROID_CODES: Record<string, Gender> = {
  'en-us-x-tpc': 'female', 'en-us-x-sfg': 'female', 'en-us-x-iob': 'female', 'en-us-x-iog': 'female', 'en-us-x-tpf': 'female',
  'en-us-x-tpd': 'male', 'en-us-x-iol': 'male', 'en-us-x-iom': 'male',
  'en-gb-x-gba': 'female', 'en-gb-x-gbc': 'female', 'en-gb-x-gbg': 'female', 'en-gb-x-rjs': 'male', 'en-gb-x-gbb': 'male', 'en-gb-x-gbd': 'male',
  'ja-jp-x-htm': 'female', 'ja-jp-x-jab': 'female', 'ja-jp-x-jac': 'male', 'ja-jp-x-jad': 'male',
  'cmn-cn-x-ccc': 'female', 'cmn-cn-x-ccd': 'male', 'cmn-cn-x-cce': 'female',
  'cmn-tw-x-ctc': 'female', 'cmn-tw-x-ctd': 'male', 'cmn-tw-x-cte': 'female',
};
const words = (s: string) => s.toLowerCase().replace(/[()（）,]/g, ' ').split(/[\s_]+/).filter(Boolean);

/** 목소리 이름으로 성별 짐작. 모르면 null. */
export function guessGender(v: Pick<SpeechSynthesisVoice, 'name' | 'voiceURI'>): Gender | null {
  const name = `${v.name ?? ''} ${v.voiceURI ?? ''}`;
  const low = name.toLowerCase();
  if (/female|woman|女/.test(low)) return 'female';
  if (/\bmale\b|\bman\b|男/.test(low)) return 'male';
  for (const [code, g] of Object.entries(ANDROID_CODES)) if (low.includes(code)) return g;
  // «Google US English» 같은 구글 기본 목소리는 여자 목소리다(이름에 성별이 없다)
  if (/^google (us english|日本語|普通话|國語)/.test(low)) return 'female';
  const ws = words(name).flatMap((w) => [w, ...w.split('-')]);
  if (ws.some((w) => FEMALE_NAMES.includes(w))) return 'female';
  if (ws.some((w) => MALE_NAMES.includes(w))) return 'male';
  return null;
}

/** 목소리 종류가 바라는 성별. 노인·학생·자동·직접 조절은 성별을 따지지 않는다. */
export function wantedGender(p: Persona): Gender | null {
  return p === 'male' ? 'male' : p === 'female' || p === 'lady' ? 'female' : null;
}

export interface VoiceChoice {
  voice: SpeechSynthesisVoice;
  /** 바라는 성별을 찾았나(바라는 성별이 없으면 null) */
  genderMatched: boolean | null;
}

/**
 * 목소리 고르기: ① 사람이 고른 목소리(그 언어가 맞을 때만) ② 가장 가까운 언어 갈래 안에서 바라는 성별 ③ 가장 가까운 목소리.
 * 성별 때문에 언어 갈래를 넘지 않는다(대만 과정에 본토 남자 목소리를 쓰지 않는다 — 영어는 지역이 달라도 같은 갈래).
 */
export function chooseVoice(tags: readonly string[], list: readonly SpeechSynthesisVoice[], opts: { persona?: Persona; voiceURI?: string } = {}): VoiceChoice | null {
  const ranked = rankVoices(tags, list);
  if (!ranked.length) return null;
  const want = wantedGender(opts.persona ?? 'auto');
  if (opts.voiceURI) {
    const mine = ranked.find((v) => v.voiceURI === opts.voiceURI);
    if (mine) return { voice: mine, genderMatched: want ? guessGender(mine) === want : null };
  }
  if (!want) return { voice: ranked[0], genderMatched: null };
  const top = ranked[0];
  const sameGroup = (v: SpeechSynthesisVoice) => (base(top.lang) === 'zh' ? zhVariant(v.lang) === zhVariant(top.lang) : true);
  const hit = ranked.find((v) => sameGroup(v) && guessGender(v) === want);
  return hit ? { voice: hit, genderMatched: true } : { voice: top, genderMatched: false };
}

/**
 * 목소리 종류 → 높낮이·빠르기 배수. 바라는 성별을 못 찾았으면 높낮이로 흉내만 낸다
 * (남자 → 낮게, 여자·아가씨 → 높게). 노인·학생은 언제나 높낮이·빠르기로 흉내 낸 것이다.
 */
export function personaTune(p: Persona, genderMatched: boolean | null, custom: { pitch: number; rate: number } = { pitch: 1, rate: 1 }): { pitch: number; rate: number } {
  const c = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 1));
  switch (p) {
    case 'male': return { pitch: genderMatched ? 1 : 0.75, rate: 1 };
    case 'female': return { pitch: genderMatched ? 1 : 1.2, rate: 1 };
    case 'lady': return { pitch: genderMatched ? 1.25 : 1.35, rate: 1.02 };
    case 'elder': return { pitch: 0.7, rate: 0.85 };
    case 'student': return { pitch: 1.4, rate: 1.08 };
    case 'custom': return { pitch: c(custom.pitch, PITCH_RANGE), rate: c(custom.rate, RATE_RANGE) };
    default: return { pitch: 1, rate: 1 };
  }
}

export interface SpeakOpts {
  /** 기본 빠르기(설정의 읽기 속도 · «천천히»는 0.6) */
  rate?: number;
  persona?: Persona;
  custom?: { pitch: number; rate: number };
  /** 사람이 고른 목소리 */
  voiceURI?: string;
  /** 같은 글을 몇 번(1–3) */
  times?: number;
  /** 과정 언어 — 있으면 녹음 목소리를 찾는다(clips.ts). 없으면 기기 목소리만. */
  clipLang?: LangCode;
}
const asOpts = (o: number | SpeakOpts | undefined): SpeakOpts => (typeof o === 'number' ? { rate: o } : o ?? {});

/** 지금 이 언어로 읽을 수 있나 — 'ok' 가 아니면 화면에 안내 */
export function voiceStatus(tags: readonly string[], list: readonly SpeechSynthesisVoice[] | null = null): SpeakResult {
  if (!hasTTS()) return 'no-tts';
  const l = list ?? voices();
  if (!l.length) return 'ok'; // 목록을 안 주는 브라우저(일부 iOS)도 lang 만으로 읽는다
  return pickVoice(tags, l) ? 'ok' : 'no-voice';
}

/** 기기 목소리로 읽을 준비 — 맞는 목소리가 없으면 null 과 까닭 */
function devicePlan(tags: readonly string[], opts: SpeakOpts): { voice: SpeechSynthesisVoice | null; rate: number; pitch: number } | Exclude<SpeakResult, 'ok'> {
  if (!hasTTS()) return 'no-tts';
  const list = voices();
  let voice: SpeechSynthesisVoice | null = null;
  let matched: boolean | null = null;
  if (list.length) {
    const ch = chooseVoice(tags, list, { persona: opts.persona, voiceURI: opts.voiceURI });
    if (!ch) return 'no-voice'; // 다른 언어 목소리로 읽지 않는다
    voice = ch.voice;
    matched = ch.genderMatched;
  }
  const tune = personaTune(opts.persona ?? 'auto', matched, opts.custom);
  return { voice, rate: Math.min(1.6, Math.max(0.5, (opts.rate ?? 1) * tune.rate)), pitch: tune.pitch };
}
type DevicePlan = Exclude<ReturnType<typeof devicePlan>, string>;

function utter(t: string, tags: readonly string[], p: DevicePlan): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(t);
  u.lang = p.voice?.lang ?? tags[0] ?? '';
  if (p.voice) u.voice = p.voice;
  u.rate = p.rate;
  u.pitch = p.pitch;
  return u;
}

// ── 녹음 재생(clips.ts) — 오디오 요소 하나를 돌려 쓴다(아이폰은 누른 순간 만든 요소만 소리를 낸다).
let player: HTMLAudioElement | null = null;
let playToken = 0;
const warmed = new Set<string>();
function audioEl(): HTMLAudioElement | null {
  try {
    if (typeof Audio === 'undefined') return null;
    if (!(player instanceof Audio)) player = new Audio(); // (시험에서 Audio 를 갈아 끼우면 새로)
    return player;
  } catch { return null; }
}
function stopAll(): void {
  playToken++;
  try { player?.pause(); } catch { /* 무시 */ }
  try { if (hasTTS()) window.speechSynthesis.cancel(); } catch { /* 무시 */ }
}
/** 재생한 녹음은 오프라인 저장소에 한 번 넣어 둔다 — 오디오 요소는 범위 요청(206)이라 서비스 워커가 저장하지 않는다 */
function warm(url: string): void {
  if (warmed.has(url)) return;
  warmed.add(url);
  try { if (typeof fetch === 'function') fetch(url).catch(() => undefined); } catch { /* 무시 */ }
}

/** 빠르기 — 목소리 종류 배수 × 듣기 속도. 종류 배수가 1 이 아니면 높낮이도 같이 바뀐다(노인은 낮게, 아가씨·학생은 높게). */
export function clipRate(factor: number, rate = 1): { playbackRate: number; preservesPitch: boolean } {
  const r = Number.isFinite(rate) ? rate : 1;
  return { playbackRate: Math.min(2, Math.max(0.5, factor * r)), preservesPitch: factor === 1 };
}

type Step = { kind: 'clip'; text: string; clip: Clip } | { kind: 'device'; text: string };

/**
 * 여러 줄을 차례로 읽는다.
 * 목소리 종류가 녹음(남자·여자·노인·아가씨·학생)이고 그 줄의 녹음이 있으면 녹음으로, 없는 줄만 기기 목소리로.
 * 기기 목소리는 언어가 맞을 때만 — 맞는 목소리가 없는 줄은 읽지 않고 'no-voice'(녹음 있는 줄은 그대로 읽는다).
 */
export function speakAll(texts: readonly string[], tags: readonly string[], o?: number | SpeakOpts): SpeakResult {
  const opts = asOpts(o);
  const times = Math.min(3, Math.max(1, Math.round(opts.times ?? 1)));
  const lang = opts.clipLang;
  const persona = opts.persona ?? 'auto';
  const clips = lang && isRecorded(persona) ? texts.map((t) => findClip(t, lang, persona)) : texts.map(() => null);
  if (lang && isRecorded(persona) && !clipIndexReady()) void loadClipIndex(); // 다음 누름부터는 녹음으로
  stopAll();
  if (clips.every((c) => !c)) {
    // 녹음이 하나도 없다 — 예전 그대로 기기 목소리(한꺼번에 줄 세운다)
    const p = devicePlan(tags, opts);
    if (typeof p === 'string') return p;
    try {
      const synth = window.speechSynthesis;
      for (let k = 0; k < times; k++) for (const t of texts) synth.speak(utter(t, tags, p));
      return 'ok';
    } catch { return 'no-tts'; }
  }
  // 녹음과 기기 목소리가 섞인다 — 한 줄씩 차례로(끝나면 다음)
  const needDevice = clips.some((c) => !c);
  // 기기 목소리 계획 — 녹음 없는 줄이 있으면 지금, 아니면 녹음을 못 읽었을 때(404 등) 처음 쓸 때 만든다
  let dp: ReturnType<typeof devicePlan> | null = needDevice ? devicePlan(tags, opts) : null;
  const device = () => (dp ??= devicePlan(tags, opts));
  const plan: Step[] = [];
  for (let k = 0; k < times; k++) {
    texts.forEach((t, i) => {
      const c = clips[i];
      if (c) plan.push({ kind: 'clip', text: t, clip: c });
      else if (dp && typeof dp !== 'string') plan.push({ kind: 'device', text: t });
    });
  }
  const token = playToken;
  const next = (i: number): void => {
    if (token !== playToken || i >= plan.length) return;
    const s = plan[i];
    const viaDevice = () => {
      const p = device();
      if (typeof p === 'string') { next(i + 1); return; } // 맞는 기기 목소리도 없으면 그 줄은 건너뛴다
      try {
        const u = utter(s.text, tags, p);
        u.onend = () => next(i + 1);
        u.onerror = () => next(i + 1);
        window.speechSynthesis.speak(u);
      } catch { next(i + 1); }
    };
    if (s.kind === 'device') { viaDevice(); return; }
    const a = audioEl();
    if (!a) { viaDevice(); return; }
    const r = clipRate(s.clip.factor, opts.rate ?? 1);
    let done = false;
    const once = (fn: () => void) => () => { if (!done && token === playToken) { done = true; fn(); } };
    a.onended = once(() => { warm(s.clip.url); next(i + 1); });
    a.onerror = once(viaDevice); // 파일이 없거나 못 읽으면 그 줄은 기기 목소리로
    try {
      a.src = s.clip.url;
      const pp = a as HTMLAudioElement & { webkitPreservesPitch?: boolean; mozPreservesPitch?: boolean };
      pp.preservesPitch = r.preservesPitch;
      pp.webkitPreservesPitch = r.preservesPitch;
      pp.mozPreservesPitch = r.preservesPitch;
      a.defaultPlaybackRate = r.playbackRate;
      a.playbackRate = r.playbackRate;
      const pr = a.play();
      if (pr && typeof pr.catch === 'function') pr.catch(once(viaDevice));
    } catch { once(viaDevice)(); }
  };
  next(0);
  if (needDevice && typeof dp === 'string') return dp; // 녹음 없는 줄을 읽을 기기 목소리가 없다
  return 'ok';
}

export function speak(text: string, tags: readonly string[], o?: number | SpeakOpts): SpeakResult {
  return speakAll([text], tags, o);
}

export function stopSpeaking(): void {
  stopAll();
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

/** 목소리 목록이 바뀔 때(늦게 도착·언어 팩 설치) 알림 — 설정 화면이 다시 그린다 */
export function onVoicesChanged(fn: () => void): () => void {
  if (!hasTTS()) return () => undefined;
  try {
    window.speechSynthesis.addEventListener('voiceschanged', fn);
    return () => { try { window.speechSynthesis.removeEventListener('voiceschanged', fn); } catch { /* 무시 */ } };
  } catch { return () => undefined; }
}

// ── 음성 인식(크롬·안드로이드·사파리 일부). 없으면 «스스로 확인».
/** 음성 인식 언어 — 대만 zh-TW · 본토 zh-CN · 그 밖엔 과정의 첫 tts 태그 */
export function recognitionLang(lang: string, tts: readonly string[]): string {
  if (lang === 'zs') return 'zh-CN';
  if (lang === 'zh') return 'zh-TW';
  return tts[0] ?? lang;
}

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

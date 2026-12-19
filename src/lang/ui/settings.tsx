// 외국어 설정 화면(#/lang/settings) — 화면 · 표시 · 학습 · 목소리 · 관리.
// 초기화·가져오기는 설정만 바꾼다. 끝낸 레슨·복습 상자·XP·단어장 기록은 건드리지 않는다.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LANGS, LANG_META, type LangCode } from '../schema';
import { library } from '../content';
import {
  ACCENTS, DAILY_NEW, PERSONAS, PITCH_RANGE, QUIZ_LENS, RATE_RANGE, THEMES,
  exportSettings, parseSettingsFile, resetSettings, updateSettings, useSettings, type LangSettings, type Persona, type Theme,
} from '../settings';
import { RATES, setGoal, setRate, useLang } from '../store';
import { DEFAULT_GOAL, GOALS } from '../engine/stats';
import { chooseVoice, guessGender, hasTTS, rankVoices, speak, voices, wantedGender, type SpeakResult } from '../audio';
import { TOPICS } from '../vocab/deck';
import { findClip, isRecorded, loadClipIndex, onClipsChanged, personaClips } from '../clips';
import { ACCENT_COLORS } from '../theme';
import { TopBar, VoiceHelp, VOICE_LANG_NAME, href, useVoicesTick } from './common';

const THEME_LABEL: Record<Theme, string> = { light: '라이트(기본)', dark: '다크', system: '기기 설정 따라' };
const FONT_LABEL = ['작게', '보통', '크게', '아주 크게'];
export const PERSONA_LABEL: Record<Persona, string> = {
  auto: '자동', male: '남자', female: '여자', elder: '노인', lady: '아가씨', student: '학생', custom: '직접 조절',
};
const PERSONA_DESC: Record<Persona, string> = {
  auto: '기기가 고른 그 언어의 기본 목소리',
  male: '남자 녹음 목소리',
  female: '여자 녹음 목소리',
  elder: '남자 녹음 목소리를 낮고 느리게',
  lady: '여자 녹음 목소리를 조금 높게',
  student: '중국어는 젊은 남자 녹음, 그 밖엔 여자 녹음을 높고 조금 빠르게',
  custom: '높낮이·빠르기를 직접',
};
const SAMPLE: Record<LangCode, string> = {
  // 레슨에 있는 문장 — 녹음 목소리가 있으면 그것으로 들어 볼 수 있게
  en: "Nice to meet you. I'm Kim, from the service team.",
  ja: 'はじめまして。設備担当の田中です。',
  zh: '你好，請問需要幫忙嗎？',
  zs: '你好，请问需要帮忙吗？',
};
const GENDER_LABEL = { female: '여자', male: '남자' } as const;

const tagsOf = (lang: LangCode) => library().courses.get(lang)?.tts ?? LANG_META[lang].tts;
const nameOf = (lang: LangCode) => library().courses.get(lang)?.title ?? LANG_META[lang].title;

function Seg<T extends string | number>({ label, value, options, onPick, fmt }: { label: string; value: T; options: readonly T[]; onPick: (v: T) => void; fmt?: (v: T) => string }) {
  return (
    <div className="lg-setting">
      <span>{label}</span>
      <div className="lg-seg" role="group" aria-label={label}>
        {options.map((o) => <button key={String(o)} type="button" className={value === o ? 'on' : ''} aria-pressed={value === o} onClick={() => onPick(o)}>{fmt ? fmt(o) : String(o)}</button>)}
      </div>
    </div>
  );
}
function Toggle({ label, on, onChange, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="lg-toggle">
      <span className="lg-toggle-text"><span>{label}</span>{hint && <span className="lg-muted small">{hint}</span>}</span>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="lg-set-sec" aria-label={title}><h2 className="lg-h3">{title}</h2>{children}</section>;
}

export function SettingsPage() {
  const st = useSettings();
  const p = useLang();
  const set = (patch: Partial<LangSettings>) => updateSettings(patch);
  return (
    <div className="lg-page">
      <TopBar back={href()} title="설정" />
      <p className="lg-muted small">이 기기에만 저장돼요. 설정을 바꾸거나 초기화해도 학습 기록(끝낸 레슨·복습·XP·단어장)은 그대로예요.</p>

      <Section title="화면">
        <Seg label="테마" value={st.theme} options={THEMES} onPick={(theme) => set({ theme })} fmt={(t) => THEME_LABEL[t]} />
        <Seg label="글자 크기" value={st.font} options={[0, 1, 2, 3] as const} onPick={(font) => set({ font })} fmt={(f) => FONT_LABEL[f]} />
        <div className="lg-setting">
          <span>강조색</span>
          <div className="lg-swatches" role="group" aria-label="강조색">
            {ACCENTS.map((a) => (
              <button key={a} type="button" className={`lg-swatch${st.accent === a ? ' on' : ''}`} aria-pressed={st.accent === a} onClick={() => set({ accent: a })}
                style={{ background: ACCENT_COLORS[a].accent }} aria-label={ACCENT_COLORS[a].label}>
                <span aria-hidden="true">{st.accent === a ? '✓' : ''}</span>
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="표시">
        <Toggle label="병음·가나·로마자 보이기" on={st.showReading} onChange={(showReading) => set({ showReading })} />
        <Toggle label="주음부호 보이기" hint="중국어(대만)만 — 본토 중국어는 병음만 써요" on={st.showZhuyin} onChange={(showZhuyin) => set({ showZhuyin })} />
        <Toggle label="한글 근사음 보이기" hint="글자 카드의 «ㅂ에 가까운 소리» 같은 도움말" on={st.showKoSound} onChange={(showKoSound) => set({ showKoSound })} />
        <Seg label="단어 카드 앞면" value={st.cardDir} options={['target', 'ko'] as const} onPick={(cardDir) => set({ cardDir })} fmt={(d) => (d === 'target' ? '외국어 → 뜻' : '뜻 → 외국어')} />
        <Toggle label="자동 듣기" hint="카드가 나오면 저절로 읽어 줘요" on={st.autoPlay} onChange={(autoPlay) => set({ autoPlay })} />
        {st.autoPlay && <Seg label="자동 듣기 반복" value={st.repeat} options={[1, 2, 3] as const} onPick={(repeat) => set({ repeat })} fmt={(n) => `${n}번`} />}
      </Section>

      <Section title="학습">
        <div className="lg-setting lg-setting-col">
          <span>보이는 언어 <span className="lg-muted small">(첫 화면·언어 고르기)</span></span>
          <div className="lg-chips">
            {LANGS.map((l) => {
              const on = st.langs.includes(l);
              const last = on && st.langs.length === 1;
              return (
                <button key={l} type="button" className={`lg-chip${on ? ' on' : ''}`} aria-pressed={on} disabled={last} title={last ? '하나는 남겨 둬요' : undefined}
                  onClick={() => set({ langs: on ? st.langs.filter((x) => x !== l) : LANGS.filter((x) => x === l || st.langs.includes(x)) })}>
                  {on ? '✓ ' : ''}{nameOf(l)}
                </button>
              );
            })}
          </div>
        </div>
        <Seg label="하루 목표" value={p.goal} options={GOALS} onPick={(g) => setGoal(g)} fmt={(g) => `${g} XP`} />
        <Seg label="하루 새 낱말" value={st.dailyNew} options={DAILY_NEW} onPick={(dailyNew) => set({ dailyNew })} fmt={(n) => `${n}개`} />
        <Seg label="퀴즈 문항 수" value={st.quizLen} options={QUIZ_LENS} onPick={(quizLen) => set({ quizLen })} fmt={(n) => `${n}`} />
        <div className="lg-setting lg-setting-col">
          <span>단어장 관심 주제 <span className="lg-muted small">(비우면 전체)</span></span>
          <div className="lg-chips">
            {TOPICS.map((t) => {
              const on = st.topics.includes(t.id);
              return <button key={t.id} type="button" className={`lg-chip small${on ? ' on' : ''}`} aria-pressed={on} onClick={() => set({ topics: on ? st.topics.filter((x) => x !== t.id) : [...st.topics, t.id] })}>{on ? '★ ' : ''}{t.label}</button>;
            })}
          </div>
        </div>
      </Section>

      <VoiceSection />

      <ManageSection />
    </div>
  );
}

/** 녹음 목록(index.json)이 도착하면 다시 그린다 */
function useClipsTick(on: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => onClipsChanged(() => setN((x) => x + 1)), []);
  useEffect(() => { if (on) void loadClipIndex(); }, [on]);
  return n;
}

function VoiceSection() {
  const st = useSettings();
  const p = useLang();
  useVoicesTick();
  const recorded = isRecorded(st.persona);
  useClipsTick(recorded);
  const set = (patch: Partial<LangSettings>) => updateSettings(patch);
  return (
    <Section title="목소리">
      <div className="lg-setting lg-setting-col">
        <span>목소리 종류</span>
        <div className="lg-chips" role="group" aria-label="목소리 종류">
          {PERSONAS.map((x) => <button key={x} type="button" className={`lg-chip${st.persona === x ? ' on' : ''}`} aria-pressed={st.persona === x} onClick={() => set({ persona: x })}>{PERSONA_LABEL[x]}</button>)}
        </div>
        <span className="lg-muted small">{PERSONA_DESC[st.persona]}</span>
      </div>
      {st.persona === 'custom' && (
        <div className="lg-sliders">
          <label>높낮이 {st.pitch.toFixed(2)}<input type="range" min={PITCH_RANGE[0]} max={PITCH_RANGE[1]} step={0.05} value={st.pitch} onChange={(e) => set({ pitch: Number(e.target.value) })} /></label>
          <label>빠르기 {st.rate.toFixed(2)}<input type="range" min={RATE_RANGE[0]} max={RATE_RANGE[1]} step={0.05} value={st.rate} onChange={(e) => set({ rate: Number(e.target.value) })} /></label>
        </div>
      )}
      {recorded ? (
        <p className="lg-muted small">남자·여자·노인·아가씨·학생은 앱에 담긴 녹음 목소리로 읽습니다(기기와 상관없이 같은 목소리). 중국어 녹음은 본토 발음이라 대만식 발음은 «자동»(기기 목소리)을 고르세요. 아직 녹음이 없는 문장은 기기 목소리로 읽습니다.</p>
      ) : (
        <p className="lg-muted small">기기에 깔린 목소리를 써요. 성별은 목소리 이름으로 짐작해요. 언어가 맞는 목소리가 언제나 먼저예요 — 다른 언어 목소리로는 읽지 않아요. (남자·여자·노인·아가씨·학생을 고르면 앱에 담긴 녹음 목소리로 읽어요.)</p>
      )}
      <Seg label="읽기 속도" value={p.rate} options={RATES} onPick={(r) => setRate(r)} fmt={(r) => (r === 1 ? '보통 1.0' : r < 1 ? `느리게 ${r}` : `빠르게 ${r}`)} />
      {!hasTTS() && <VoiceHelp result="no-tts" lang="en" />}
      {hasTTS() && st.langs.map((l) => <LangVoice key={l} lang={l} />)}
      <p className="lg-muted small">녹음 목소리: Kokoro-82M(Apache-2.0)으로 미리 만든 소리예요.</p>
    </Section>
  );
}

function LangVoice({ lang }: { lang: LangCode }) {
  const st = useSettings();
  const p = useLang();
  const [res, setRes] = useState<SpeakResult>('ok');
  const tags = tagsOf(lang);
  const all = voices();
  const list = rankVoices(tags, all);
  const want = wantedGender(st.persona);
  const choice = chooseVoice(tags, all, { persona: st.persona, voiceURI: st.voices[lang] });
  const counts = { female: 0, male: 0, unknown: 0 };
  for (const v of list) counts[guessGender(v) ?? 'unknown']++;
  const pick = (uri: string) => updateSettings({ voices: { ...st.voices, [lang]: uri || undefined } as LangSettings['voices'] });
  const listen = () => setRes(speak(SAMPLE[lang], tags, { rate: p.rate, persona: st.persona, custom: { pitch: st.pitch, rate: st.rate }, voiceURI: st.voices[lang], clipLang: lang }));
  // 이 언어의 견본 문장에 녹음이 있으면 «녹음 목소리로 읽는다» — 높낮이만 바꾼다는 안내는 녹음이 없을 때(기기 목소리로 물러날 때)만
  const clip = isRecorded(st.persona) ? findClip(SAMPLE[lang], lang, st.persona) : null;
  return (
    <div className="lg-voice">
      <p className="lg-voice-head"><b>{nameOf(lang)}</b> <span className="lg-muted small">
        {all.length === 0 ? '이 브라우저는 목소리 목록을 알려 주지 않아요(기기가 언어로 골라 읽어요)' : `이 기기의 목소리 ${list.length}개${list.length ? ` (여자 ${counts.female} · 남자 ${counts.male} · 모름 ${counts.unknown})` : ''}`}
      </span></p>
      {all.length > 0 && list.length === 0 && <VoiceHelp result="no-voice" lang={lang} />}
      {list.length > 0 && (
        <div className="lg-voice-row">
          <select value={st.voices[lang] && list.some((v) => v.voiceURI === st.voices[lang]) ? st.voices[lang] : ''} onChange={(e) => pick(e.target.value)} aria-label={`${nameOf(lang)} 목소리`}>
            <option value="">자동({PERSONA_LABEL[st.persona]})</option>
            {list.map((v) => {
              const g = guessGender(v);
              return <option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}{g ? ` · ${GENDER_LABEL[g]}` : ''}</option>;
            })}
          </select>
          <button type="button" className="lg-say" onClick={listen}><span aria-hidden="true">▶</span> 들어 보기</button>
        </div>
      )}
      {all.length === 0 && <button type="button" className="lg-say" onClick={listen}><span aria-hidden="true">▶</span> 들어 보기</button>}
      {clip && <p className="lg-muted small">녹음 목소리로 읽어요({clip.voice}{personaClips(st.persona, lang)[0]?.voice !== clip.voice ? ' — 젊은 목소리 녹음이 없는 문장이라 대신' : ''}).</p>}
      {!clip && choice && want && choice.genderMatched === false && (
        <p className="lg-muted small">이 기기에는 {VOICE_LANG_NAME[lang].replace(/\(.*\)/, '')} {GENDER_LABEL[want]} 목소리가 없어 기본 목소리({choice.voice.name})로 높낮이만 바꿉니다.</p>
      )}
      {!clip && choice && <p className="lg-muted small">{isRecorded(st.persona) ? '녹음이 없는 문장은 이 기기 목소리로 읽어요' : '지금 쓰는 목소리'}: {choice.voice.name} ({choice.voice.lang})</p>}
      {res !== 'ok' && <VoiceHelp result={res} lang={lang} />}
    </div>
  );
}

function ManageSection() {
  const st = useSettings();
  const p = useLang();
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const doExport = () => {
    const text = exportSettings(st, { goal: p.goal, speed: p.rate });
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = 'learnapp-lang-settings.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMsg('설정 파일을 내려받았어요(학습 기록은 들어 있지 않아요).');
    } catch { setMsg('내려받기를 못 했어요. 이 브라우저가 파일 저장을 막았을 수 있어요.'); }
  };
  const doImport = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text().catch(() => '');
    const r = parseSettingsFile(text);
    if (!r) { setMsg('이 파일은 설정 파일이 아니에요. «설정 내보내기»로 만든 파일을 골라 주세요.'); return; }
    updateSettings(r.settings);
    if (r.goal !== undefined) setGoal(r.goal);
    if (r.speed !== undefined) setRate(r.speed);
    setMsg('설정을 가져왔어요. 맞지 않는 값은 기본값으로 바꿨어요.');
  };
  const doReset = () => {
    resetSettings();
    setGoal(DEFAULT_GOAL);
    setRate(1);
    setConfirm(false);
    setMsg('설정을 처음 값으로 되돌렸어요. 학습 기록은 그대로예요.');
  };
  return (
    <Section title="관리">
      <div className="lg-row">
        <button type="button" className="lg-btn" onClick={doExport}>설정 내보내기</button>
        <button type="button" className="lg-btn" onClick={() => fileRef.current?.click()}>설정 가져오기</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { void doImport(e.target.files?.[0]); e.target.value = ''; }} aria-label="설정 파일" />
      </div>
      {!confirm ? (
        <button type="button" className="lg-btn lg-wide" onClick={() => setConfirm(true)}>설정 초기화</button>
      ) : (
        <div className="lg-confirm" role="alertdialog" aria-label="설정 초기화 확인">
          <p>설정(화면·표시·학습·목소리)을 처음 값으로 되돌릴까요? 학습 기록은 지우지 않아요.</p>
          <div className="lg-row2">
            <button type="button" className="lg-btn" onClick={() => setConfirm(false)}>그만두기</button>
            <button type="button" className="lg-btn lg-danger" onClick={doReset}>초기화</button>
          </div>
        </div>
      )}
      {msg && <p className="lg-note" role="status">{msg}</p>}
    </Section>
  );
}

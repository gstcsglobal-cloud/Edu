// 외국어 학습 — 앱 셸이 #/lang/... 을 여기로 넘긴다(path = 'lang' 뒤 조각들).
//   []                      언어 고르기 · ['settings'] 설정(화면·표시·학습·목소리·관리)
//   [lang]                  과정 지도(본 과정) · [lang,'field'] 현장 부록 · [lang,'exam'] 시험 대비
//   [lang,'unit',id]        단원 · [lang,'lesson',id] 레슨
//   [lang,'review']         복습 · [lang,'practice',tag] 꼬리표 연습
//   [lang,'book']           표현집·찾기 · [lang,'chart'] 글자표 · [lang,'place'] 배치 시험
//   [lang,'words',…]        단어장 1,000 낱말(ui/vocab.tsx — 따로 나눠 싣는다)
import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react';
import './lang.css';
import type { LangCode } from './schema';
import { LANGS } from './schema';
import { setLast } from './store';
import { voicesReady } from './audio';
import { useSettings, type Theme } from './settings';
import { themeVars } from './theme';
import { BookPage, ChartPage, CourseMap, LessonPage, Missing, PlacePage, PracticePage, Picker, ReviewPage, UnitPage, WithCourse } from './ui/pages';
import { SettingsPage } from './ui/settings';

const VocabRoute = lazy(() => import('./ui/vocab'));

const isLang = (s: string | undefined): s is LangCode => !!s && (LANGS as readonly string[]).includes(s);

/** 기기 설정(다크 모드) 따라가기 */
function useDark(theme: Theme): boolean {
  const q = () => { try { return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false; } catch { return false; } };
  const [sys, setSys] = useState(q);
  useEffect(() => {
    if (theme !== 'system') return;
    let m: MediaQueryList | undefined;
    try { m = window.matchMedia?.('(prefers-color-scheme: dark)'); } catch { /* 옛 브라우저 */ }
    if (!m) return;
    const on = () => setSys(m!.matches);
    on();
    m.addEventListener?.('change', on);
    return () => m!.removeEventListener?.('change', on);
  }, [theme]);
  return theme === 'dark' || (theme === 'system' && sys);
}

export default function LangApp({ path }: { path: string[] }) {
  const [l, view, arg] = path;
  const lang = isLang(l) ? l : null;
  const st = useSettings();
  const dark = useDark(st.theme);

  useEffect(() => { void voicesReady(); }, []);
  useEffect(() => { if (lang) setLast(lang); }, [lang]);
  // 글자 크기(rem 기준)와 다크 바탕은 문서 뿌리에 — 언어 화면을 떠나면 되돌린다(다른 과목 화면은 그대로 라이트)
  useEffect(() => {
    const root = document.documentElement;
    if (st.font !== 1) root.dataset.lgFont = String(st.font); else delete root.dataset.lgFont;
    if (dark) root.dataset.lgTheme = 'dark'; else delete root.dataset.lgTheme;
    return () => { delete root.dataset.lgFont; delete root.dataset.lgTheme; };
  }, [st.font, dark]);

  let page;
  if (!l) page = <Picker />;
  else if (l === 'settings') page = <SettingsPage />;
  else if (!lang) page = <Missing />;
  else if (view === 'words') {
    page = (
      <WithCourse lang={lang} fallback>
        <Suspense fallback={<p className="lg-muted" style={{ padding: 16 }}>단어장을 불러오는 중…</p>}>
          <VocabRoute lang={lang} path={path.slice(2)} />
        </Suspense>
      </WithCourse>
    );
  } else {
    let inner;
    switch (view) {
      case undefined: inner = <CourseMap lang={lang} track="main" />; break;
      case 'field': inner = <CourseMap lang={lang} track="field" />; break;
      case 'exam': inner = <CourseMap lang={lang} track="exam" />; break;
      case 'unit': inner = arg ? <UnitPage key={arg} id={arg} /> : <Missing lang={lang} />; break;
      case 'lesson': inner = arg ? <LessonPage key={arg} id={arg} /> : <Missing lang={lang} />; break;
      case 'review': inner = <ReviewPage lang={lang} />; break;
      case 'practice': inner = arg ? <PracticePage key={arg} lang={lang} tag={arg} /> : <Missing lang={lang} />; break;
      case 'book': inner = <BookPage lang={lang} />; break;
      case 'chart': inner = <ChartPage lang={lang} />; break;
      case 'place': inner = <PlacePage lang={lang} />; break;
      default: inner = <Missing lang={lang} />;
    }
    page = <WithCourse lang={lang}>{inner}</WithCourse>;
  }
  const style = themeVars(dark, st.accent) as CSSProperties;
  return <div className="lg-app" data-theme={dark ? 'dark' : 'light'} data-font={st.font} style={style}>{page}</div>;
}

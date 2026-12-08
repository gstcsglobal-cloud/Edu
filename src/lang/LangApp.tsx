// 외국어 학습 — 앱 셸이 #/lang/... 을 여기로 넘긴다(path = 'lang' 뒤 조각들).
//   []                      언어 고르기
//   [lang]                  과정 지도(본 과정) · [lang,'field'] 현장 부록 · [lang,'exam'] 시험 대비
//   [lang,'unit',id]        단원 · [lang,'lesson',id] 레슨
//   [lang,'review']         복습 · [lang,'practice',tag] 꼬리표 연습
//   [lang,'book']           표현집·찾기 · [lang,'chart'] 글자표 · [lang,'place'] 배치 시험
import { useEffect } from 'react';
import './lang.css';
import type { LangCode } from './schema';
import { LANGS } from './schema';
import { setLast } from './store';
import { voicesReady } from './audio';
import { BookPage, ChartPage, CourseMap, LessonPage, Missing, PlacePage, PracticePage, Picker, ReviewPage, UnitPage, WithCourse } from './ui/pages';

const isLang = (s: string | undefined): s is LangCode => !!s && (LANGS as readonly string[]).includes(s);

export default function LangApp({ path }: { path: string[] }) {
  const [l, view, arg] = path;
  const lang = isLang(l) ? l : null;

  useEffect(() => { void voicesReady(); }, []);
  useEffect(() => { if (lang) setLast(lang); }, [lang]);

  let page;
  if (!l) page = <Picker />;
  else if (!lang) page = <Missing />;
  else {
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
  return <div className="lg-app">{page}</div>;
}

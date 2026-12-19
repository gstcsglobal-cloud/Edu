// 마지막으로 본 과목 — 홈의 «이어서» 단추. 진도(chemlab.v1)와 따로 둔 작은 열쇠라 옛 진도 형식을 건드리지 않는다.
// 값: 기술 과목 id(subjects.ts) 또는 'lang/<en|ja|zh|zs>'. 모르는 값·깨진 저장소면 undefined(절대 던지지 않는다).
import { LANGUAGES, getSubject } from '../content/subjects';

export const LAST_SUBJECT_KEY = 'learnapp.lastSubject';

export interface LastSubject { key: string; title: string; href: string }

export function resolveLast(key: unknown): LastSubject | undefined {
  if (typeof key !== 'string') return undefined;
  const s = getSubject(key);
  if (s) return { key, title: s.title, href: `#/s/${s.id}` };
  const m = /^lang\/(\w+)$/.exec(key);
  const lang = m ? LANGUAGES.find((l) => l.id === m[1]) : undefined;
  return lang ? { key, title: lang.title, href: `#/lang/${lang.id}` } : undefined;
}

export function getLastSubject(): LastSubject | undefined {
  try { return resolveLast(globalThis.localStorage?.getItem(LAST_SUBJECT_KEY)); } catch { return undefined; }
}

export function setLastSubject(key: string): void {
  if (!resolveLast(key)) return;
  try {
    if (globalThis.localStorage?.getItem(LAST_SUBJECT_KEY) !== key) globalThis.localStorage?.setItem(LAST_SUBJECT_KEY, key);
  } catch { /* 사생활 보호 모드·용량 초과 — 기억만 못 할 뿐 */ }
}

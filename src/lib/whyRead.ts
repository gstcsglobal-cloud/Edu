// «왜?» 질문 읽음 표시 — localStorage 'chemlab.whys.v1' 한 열쇠(진도 저장본과 따로: 그 형식을 건드리지 않으려고).
// 사생활 보호 모드·용량 초과·깨진 JSON 이어도 던지지 않는다: 메모리 사본으로 이어 간다.
import { useSyncExternalStore } from 'react';

export const WHY_READ_KEY = 'chemlab.whys.v1';
const MAX_KEYS = 5000;

let current: ReadonlySet<string> | null = null;
const listeners = new Set<() => void>();

function load(): ReadonlySet<string> {
  try {
    const s = globalThis.localStorage?.getItem(WHY_READ_KEY);
    const arr: unknown = s ? JSON.parse(s) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function getWhyRead(): ReadonlySet<string> {
  if (!current) current = load();
  return current;
}

export function markWhyRead(key: string): void {
  const cur = getWhyRead();
  if (cur.has(key)) return;
  const next = new Set(cur);
  next.add(key);
  current = next;
  try {
    globalThis.localStorage?.setItem(WHY_READ_KEY, JSON.stringify([...next].slice(-MAX_KEYS)));
  } catch { /* 저장 못 해도 이번 실행 동안은 기억한다 */ }
  for (const l of listeners) { try { l(); } catch { /* 구독자 오류 무시 */ } }
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function useWhyRead(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getWhyRead, getWhyRead);
}

/** 시험용 */
export function _resetWhyReadForTest(): void { current = null; }

// 학습 진도 — localStorage 'chemlab.v1' 한 열쇠.
// 사생활 보호 모드·용량 초과·깨진 JSON 이어도 절대 던지지 않는다: 메모리 사본으로 계속 돌아간다.
import { useSyncExternalStore } from 'react';
import { sanitizeSrs, type SrsState } from './srs';
import type { Level } from '../content/schema';
import { isLevel } from './level';

export const STORAGE_KEY = 'chemlab.v1';

export interface BestScore { correct: number; total: number }
export interface Progress {
  v: 1;
  /** 레슨 id → 처음 끝낸 시각(ms) */
  completed: Record<string, number>;
  /** 레슨 id → 가장 좋은 퀴즈 점수 */
  best: Record<string, BestScore>;
  /** 문항 id → 라이트너 상자 */
  srs: SrsState;
  /** 화면 설정 — 깊이 계단·계산기 입력. 옛 저장본에는 없으므로 sanitize 가 기본값을 채운다. */
  prefs: Prefs;
}

/** 계산기 입력(LPM, 0 °C·1 atm 기준). */
export interface CalcInputs { fuel: number; o2: number; cda: number; n2: number }
export interface Prefs { level: Level; calc: CalcInputs }

export const DEFAULT_CALC: CalcInputs = { fuel: 10, o2: 0, cda: 95.24, n2: 0 };

function sanitizePrefs(raw: unknown): Prefs {
  const out: Prefs = { level: 'basic', calc: { ...DEFAULT_CALC } };
  if (!raw || typeof raw !== 'object') return out;
  const o = raw as Record<string, unknown>;
  if (isLevel(o.level)) out.level = o.level;
  if (o.calc && typeof o.calc === 'object') {
    const c = o.calc as Record<string, unknown>;
    for (const k of ['fuel', 'o2', 'cda', 'n2'] as const) {
      const v = c[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out.calc[k] = v;
    }
  }
  return out;
}

export function emptyProgress(): Progress {
  return { v: 1, completed: {}, best: {}, srs: {}, prefs: sanitizePrefs(null) };
}

function sanitize(raw: unknown): Progress {
  const p = emptyProgress();
  if (!raw || typeof raw !== 'object') return p;
  const o = raw as Record<string, unknown>;
  if (o.completed && typeof o.completed === 'object') {
    for (const [k, v] of Object.entries(o.completed as Record<string, unknown>)) if (typeof v === 'number') p.completed[k] = v;
  }
  if (o.best && typeof o.best === 'object') {
    for (const [k, v] of Object.entries(o.best as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        const { correct, total } = v as Record<string, unknown>;
        if (typeof correct === 'number' && typeof total === 'number' && total > 0) p.best[k] = { correct, total };
      }
    }
  }
  p.srs = sanitizeSrs(o.srs);
  p.prefs = sanitizePrefs(o.prefs);
  return p;
}

function readStore(): Progress {
  try {
    const s = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!s) return emptyProgress();
    return sanitize(JSON.parse(s));
  } catch {
    return emptyProgress();
  }
}

function writeStore(p: Progress): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // 저장 못 해도 이번 세션은 메모리 사본으로 이어 간다.
  }
}

let current: Progress | null = null;
const listeners = new Set<() => void>();

export function getProgress(): Progress {
  if (!current) current = readStore();
  return current;
}

export function updateProgress(fn: (p: Progress) => Progress): Progress {
  let next: Progress;
  try {
    next = fn(getProgress());
  } catch {
    return getProgress();
  }
  current = next;
  writeStore(next);
  for (const l of listeners) {
    try { l(); } catch { /* 구독자 오류가 저장을 막지 않게 */ }
  }
  return next;
}

export function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, getProgress, getProgress);
}

export function markCompleted(lessonId: string, correct: number, total: number, now = Date.now()): void {
  updateProgress((p) => {
    const prev = p.best[lessonId];
    const better = !prev || (total > 0 && correct / total > prev.correct / prev.total);
    return {
      ...p,
      completed: p.completed[lessonId] ? p.completed : { ...p.completed, [lessonId]: now },
      best: better && total > 0 ? { ...p.best, [lessonId]: { correct, total } } : p.best,
    };
  });
}

export function setLevel(level: Level): void {
  updateProgress((p) => ({ ...p, prefs: { ...p.prefs, level } }));
}

export function setCalcInputs(calc: CalcInputs): void {
  updateProgress((p) => ({ ...p, prefs: { ...p.prefs, calc: sanitizePrefs({ calc }).calc } }));
}

/** 시험용 — 메모리 사본을 버리고 저장소에서 다시 읽게 한다. */
export function _resetForTest(): void { current = null; }

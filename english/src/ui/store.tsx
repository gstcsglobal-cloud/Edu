// 화면 쪽 상태 — 엔진의 순수 함수로 새 상태를 만들고, 바뀔 때마다 localStorage 에 «바로» 저장한다.
// 여러 창(탭)이 열려 있으면: 저장 직전에 저장된 rev 를 보고, 다른 창이 먼저 썼으면 그 상태를 읽어 «같은 변경 함수»를 다시 돌린다
// (엔진 함수는 순수하니 다시 돌려도 안전 — 오래된 창이 승인된 장부를 덮어쓰지 않는다). 다른 창이 쓰면 storage 이벤트로 따라 읽는다.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Profile } from '../engine/types';
import { load, save, saveChecked, storedRev, type StorageLike, STORAGE_KEY } from '../engine/store';
import { content } from '../content/index';
import { buildBank, type Bank } from '../engine/bank';
import { getProfile } from '../engine/profile';
import { clockTrust, observeClock, setServerTime, type Trust } from '../engine/clock';
import { setSoundOn } from './sfx';

type Ctx = {
  state: AppState;
  /** 새 상태를 «바로» 계산·저장해 돌려준다. 변경 함수는 다른 창과 겹치면 한 번 더 돌 수 있다 — 밖의 값을 «누적»하지 말고 «대입»만 할 것 */
  update: (fn: (s: AppState) => AppState) => AppState;
  /** 통째로 바꾸기(백업 가져오기·초기화) — 다른 창의 저장 위에 그대로 쓴다 */
  replace: (s: AppState) => void;
  profile: Profile | undefined;
  bank: Bank;
  loadError?: string;
  /** 부모 모드 잠금 해제 — 부모 화면을 떠나거나, 앱이 가려지거나, 2분 동안 손대지 않으면 다시 잠긴다 */
  parentOk: boolean;
  setParentOk: (v: boolean) => void;
  /** 기기 시계를 믿을 수 있나(지금 시각 기준) */
  clock: Trust;
};

const StoreCtx = createContext<Ctx | null>(null);

const NOOP: StorageLike = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const storage = (): StorageLike => {
  try { return window.localStorage ?? NOOP; } catch { return NOOP; }
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const first = useRef<{ state: AppState; error?: string } | null>(null);
  if (!first.current) first.current = load(storage());
  const [state, setState] = useState<AppState>(first.current.state);
  const latest = useRef<AppState>(first.current.state);
  const [parentOk, setParentOk] = useState(false);
  const bank = useMemo(() => buildBank(content()), []);

  useEffect(() => { setSoundOn(state.settings.sound); }, [state.settings.sound]);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    const st = storage();
    const now = new Date();
    let next = observeClock(fn(latest.current), now);
    try {
      let out = saveChecked(st, next, latest.current.rev);
      if (!out.ok) {
        // 다른 창이 먼저 썼다 — 그 상태 위에서 다시 계산(여기서 던지면 부른 쪽이 오류로 보여 준다)
        const fresh = load(st).state;
        next = observeClock(fn(fresh), now);
        out = saveChecked(st, next, storedRev(st));
      }
      if (out.ok) next = out.state;
    } catch { /* 저장 공간이 꽉 찼을 때 — 화면은 계속 */ }
    latest.current = next;
    setState(next);
    return next;
  }, []);
  const replace = useCallback((s: AppState) => {
    const st = storage();
    const next = { ...s, rev: Math.max(s.rev, storedRev(st)) + 1 };
    try { save(st, next); } catch { /* 위와 같음 */ }
    latest.current = next;
    setState(next);
  }, []);

  // 다른 창이 저장하면 따라 읽는다
  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || e.newValue === null) return;
      const fresh = load(storage()).state;
      if (fresh.rev === latest.current.rev) return;
      latest.current = fresh;
      setState(fresh);
    };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);

  // 온라인이면 서버 Date 머리글과 기기 시계를 대조(2시간 넘게 다르면 코인이 쉰다) · 앱이 가려지면 부모 모드 잠금
  useEffect(() => {
    let alive = true;
    const check = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      try {
        const r = await fetch(window.location.href.split('#')[0], { method: 'HEAD', cache: 'no-store' });
        const d = r.headers.get('date');
        const server = d ? new Date(d) : null;
        if (alive && server && Number.isFinite(server.getTime())) update((s) => setServerTime(s, server, new Date()));
      } catch { /* 오프라인 — 대조 없이 */ }
    };
    const vis = () => {
      if (document.visibilityState === 'hidden') setParentOk(false);
      else void check();
    };
    void check();
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; document.removeEventListener('visibilitychange', vis); };
  }, [update]);

  const value: Ctx = {
    state, update, replace, bank, parentOk, setParentOk,
    profile: getProfile(state, state.activeId),
    loadError: first.current.error,
    clock: clockTrust(state, new Date())
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider 밖');
  return c;
}

/** 문제 은행에서 SRS 열쇠의 월드·존재 여부 — applyRound 에 넘겨 «수준 아래 월드»·«빠진 열쇠»를 가린다 */
export function roundCtx(bank: Bank) {
  return {
    worldOf: (k: string) => bank.byKey.get(k)?.item.world,
    known: (k: string) => bank.byKey.has(k)
  };
}

/** 검사용 표시(정답 칸에 data-correct) — localStorage['eq.test'] = '1' 일 때만 */
export const testMode = (() => {
  try { return window.localStorage.getItem('eq.test') === '1'; } catch { return false; }
})();
export const tc = (correct: boolean) => (testMode ? { 'data-correct': correct ? '1' : '0' } : {});

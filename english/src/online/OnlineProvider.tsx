// 온라인 가족 연동의 화면 쪽 상태. 로그인한 적이 없는 기기에서는 아무것도 하지 않는다(supabase-js 도 내려받지 않음) —
// 그래서 «로그인 없이 쓰기»는 지금과 똑같이 돈다.
// 로그인한 기기: 앱을 열 때·인터넷이 돌아올 때·앱으로 돌아올 때·장부가 늘 때(3초 뒤)·1분마다 동기화.
// 부모 폰: 용돈 요청 표를 Realtime 으로 지켜보고 «기다리는 요청 N» 배지를 띄운다.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../ui/store';
import { dayKey } from '../engine/time';
import { AUTH_STORAGE_KEY, SYNC_KEY, isAuthReturn } from './config';
import { getClient, NetError, type FamilyApi, type OnlineClient, type Overview, type ServerRequest } from './api';
import { applyProfiles, collectEvents, flush, freshMeta, mergeProfile, parseMeta, syncStates, type SyncMeta } from './sync';
import { applyServerSettings, sameMoneySettings } from './family';

export type OnlineStatus = 'off' | 'loading' | 'signedOut' | 'signedIn' | 'error';

type Ctx = {
  status: OnlineStatus;
  email: string | null;
  /** 비밀번호 재설정 메일에서 돌아왔다 — 새 비밀번호를 받는 화면 */
  recovery: boolean;
  /** 가입 확인 메일에서 돌아왔다(로그인 화면에 안내) */
  confirmed: boolean;
  meta: SyncMeta;
  overview: Overview | null;
  requests: ServerRequest[];
  pendingCount: number;
  syncing: boolean;
  online: boolean;
  /** 온라인 모듈 깨우기(가족 계정 화면을 열 때) */
  start: () => Promise<OnlineClient | null>;
  client: OnlineClient | null;
  api: FamilyApi | null;
  setMeta: (m: SyncMeta) => void;
  syncNow: () => Promise<void>;
  refresh: () => Promise<void>;
  clearRecovery: () => void;
  /** 이 아이가 가족 계정과 이어져 있나(이어져 있으면 돈 화면은 서버 숫자) */
  linkedFor: (pid: string | undefined) => boolean;
};

const OnlineCtx = createContext<Ctx | null>(null);

const ls = () => { try { return window.localStorage; } catch { return null; } };
const readMeta = () => parseMeta(ls()?.getItem(SYNC_KEY) ?? null);
const writeMeta = (m: SyncMeta) => { try { ls()?.setItem(SYNC_KEY, JSON.stringify(m)); } catch { /* 꽉 참 */ } };
/** 앱을 열 때 온라인 모듈을 깨울까 — 로그인 기록이 있거나, 메일 링크에서 돌아왔거나, 이어진 기기 */
export function shouldBoot(): boolean {
  const st = ls();
  if (!st) return false;
  return isAuthReturn() || !!st.getItem(AUTH_STORAGE_KEY) || readMeta().linked;
}

export function OnlineProvider({ children }: { children: ReactNode }) {
  const { state, update } = useStore();
  const [status, setStatus] = useState<OnlineStatus>('off');
  const [email, setEmail] = useState<string | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [meta, setMetaState] = useState<SyncMeta>(() => (ls() ? readMeta() : freshMeta()));
  const [overview, setOverview] = useState<Overview | null>(null);
  const [requests, setRequests] = useState<ServerRequest[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(typeof navigator === 'undefined' || navigator.onLine !== false);
  const [client, setClient] = useState<OnlineClient | null>(null);
  const metaRef = useRef(meta);
  const stateRef = useRef(state);
  stateRef.current = state;
  const busy = useRef(false);
  const booting = useRef<Promise<OnlineClient | null> | null>(null);

  const setMeta = useCallback((m: SyncMeta) => { metaRef.current = m; writeMeta(m); setMetaState(m); }, []);

  const refresh = useCallback(async () => {
    const c = await getClient().catch(() => null);
    if (!c) return;
    try {
      const [ov, rq] = await Promise.all([c.api.rpc<Overview>('family_overview'), c.api.requests(30)]);
      setOverview(ov);
      setRequests(rq);
      // 가족 설정(돈 규칙)을 이 기기 설정에도 — 이어진 기기만
      if (metaRef.current.linked && ov.settings) {
        const cur = stateRef.current.settings;
        const next = applyServerSettings(cur, ov.settings);
        if (!sameMoneySettings(cur, next)) update((s) => ({ ...s, settings: applyServerSettings(s.settings, ov.settings!) }));
      }
    } catch { /* 오프라인 — 마지막 값 그대로 */ }
  }, [update]);

  const syncNow = useCallback(async () => {
    if (busy.current || !metaRef.current.linked) return;
    const c = await getClient().catch(() => null);
    if (!c || !(await c.session())) return;
    busy.current = true;
    setSyncing(true);
    try {
      let m = collectEvents(stateRef.current, metaRef.current, dayKey(new Date()));
      setMeta(m);
      const f = await flush(c.api, m);
      m = f.meta;
      setMeta(m);
      if (!f.offline) {
        const r = await syncStates(c.api, stateRef.current, m);
        // 동기화하는 동안 아이가 더 공부했을 수 있다 — 지금 상태와 한 번 더 합쳐서 넣는다(합치기는 줄이지 않는다)
        if (r.profiles.length) update((s) => applyProfiles(s, r.profiles.map((mp) => { const cur = s.profiles.find((x) => x.id === mp.id); return cur ? mergeProfile(cur, mp) : mp; })));
        m = { ...r.meta, lastSync: new Date().toISOString(), lastError: m.lastError };
        setMeta(m);
      }
    } catch (e) {
      setMeta({ ...metaRef.current, lastError: e instanceof NetError ? 'offline' : e instanceof Error ? e.message : String(e) });
    } finally {
      busy.current = false;
      setSyncing(false);
    }
    await refresh();
  }, [refresh, setMeta, update]);

  const start = useCallback(() => {
    if (booting.current) return booting.current;
    setStatus((s) => (s === 'off' ? 'loading' : s));
    booting.current = (async () => {
      try {
        const ret = new URLSearchParams(window.location.search);
        const kind = ret.get('eqauth');
        const errDesc = ret.get('error_description');
        const c = await getClient();
        setClient(c);
        c.onAuth((ev, em) => {
          if (ev === 'PASSWORD_RECOVERY') { setRecovery(true); if (!window.location.hash.startsWith('#/family')) window.location.hash = '#/family'; }
          if (ev === 'SIGNED_OUT') { setEmail(null); setStatus('signedOut'); setOverview(null); setRequests([]); return; }
          if (em) { setEmail(em); setStatus('signedIn'); }
        });
        const s = await c.session();
        if (kind === 'reset' && s) setRecovery(true);
        if (kind === 'confirm') setConfirmed(true);
        // 메일 링크의 ?code=… 를 주소창에서 지운다(새로 고침 때 다시 쓰지 않게) — 해시(#/…)는 그대로
        if (kind || errDesc || ret.get('code')) {
          const hash = kind ? '#/family' : window.location.hash;
          window.history.replaceState(null, '', window.location.pathname + hash);
          if (kind) window.dispatchEvent(new HashChangeEvent('hashchange'));
        }
        setEmail(s?.email ?? null);
        setStatus(s ? 'signedIn' : 'signedOut');
        return c;
      } catch {
        booting.current = null;
        setStatus('error');
        return null;
      }
    })();
    return booting.current;
  }, []);

  // 앱을 열 때 — 깨울 까닭이 있으면
  useEffect(() => { if (shouldBoot()) void start(); }, [start]);

  // 로그인되면: 동기화 + 요청 표 지켜보기
  useEffect(() => {
    if (status !== 'signedIn' || !client) return;
    void syncNow().then(() => refresh());
    const stop = client.watchRequests(() => { void refresh(); });
    const tick = window.setInterval(() => { if (document.visibilityState !== 'hidden') void syncNow(); }, 60_000);
    const vis = () => { if (document.visibilityState === 'visible') void syncNow(); };
    document.addEventListener('visibilitychange', vis);
    return () => { stop(); window.clearInterval(tick); document.removeEventListener('visibilitychange', vis); };
  }, [status, client, syncNow, refresh]);

  // 인터넷 연결 변화
  useEffect(() => {
    const on = () => { setOnline(true); if (status === 'signedIn') void syncNow(); else if (shouldBoot() && status === 'error') void start(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, [status, syncNow, start]);

  // 장부가 늘거나 진도가 바뀌면 3초 뒤에(여러 번 바뀌어도 한 번)
  const lastLen = state.ledger.length;
  useEffect(() => {
    if (status !== 'signedIn' || !meta.linked) return;
    const t = window.setTimeout(() => { void syncNow(); }, 3000);
    return () => window.clearTimeout(t);
  }, [lastLen, state.rev, status, meta.linked, syncNow]);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  // 부모 폰의 «알림» — 탭 제목에도 숫자
  useEffect(() => {
    const base = '영어 모험';
    document.title = status === 'signedIn' && pendingCount ? `(${pendingCount}) ${base}` : base;
  }, [pendingCount, status]);

  const linkedFor = useCallback((pid: string | undefined) => !!pid && meta.linked && status === 'signedIn' && !!meta.profiles[pid], [meta, status]);

  const value = useMemo<Ctx>(() => ({
    status, email, recovery, confirmed, meta, overview, requests, pendingCount, syncing, online, start, client, api: client?.api ?? null,
    setMeta, syncNow, refresh, clearRecovery: () => setRecovery(false), linkedFor
  }), [status, email, recovery, confirmed, meta, overview, requests, pendingCount, syncing, online, start, client, setMeta, syncNow, refresh, linkedFor]);
  return <OnlineCtx.Provider value={value}>{children}</OnlineCtx.Provider>;
}

/** 공급자 밖(검사·미리보기)에서도 부를 수 있는 판 — 없으면 null */
export function useOnlineOpt(): Ctx | null { return useContext(OnlineCtx); }

/** 이어진 아이의 «쓸 수 있는 코인»(서버) — 아직 모르면 null */
export function serverAvailable(on: Ctx | null, pid: string | undefined): number | null {
  if (!on || !on.linkedFor(pid)) return null;
  const k = on.overview?.profiles?.find((x) => x.id === pid);
  return k ? Math.max(0, k.balance - k.locked) : null;
}

export function useOnline(): Ctx {
  const c = useContext(OnlineCtx);
  if (!c) throw new Error('OnlineProvider 밖');
  return c;
}

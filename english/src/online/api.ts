// 서버와 말하는 얇은 층. supabase-js 는 «필요할 때만» 내려받는다(dynamic import) — 로그인하지 않은 기기는 지금처럼 그대로 돈다.
// 동기화 논리(sync.ts)는 FamilyApi 만 본다: 검사에서는 가짜 api 를 끼운다.
import { SUPABASE_URL, SUPABASE_KEY, AUTH_STORAGE_KEY } from './config';

/** 인터넷이 없거나 서버에 닿지 못함 — 대기열을 그대로 두고 나중에 다시 */
export class NetError extends Error {}
/** 서버가 받아서 거절함(권한·형식) — 다시 보내도 같다 */
export class ServerError extends Error {
  constructor(msg: string, public code = '') { super(msg); }
}

export type Json = Record<string, unknown>;
export type ServerProfile = {
  id: string; name: string; avatar: string; grade: number; wonPerCoin: number | null; payoutCapWon: number | null;
  balance: number; locked: number; weekPaidWon: number; cap: number; masteredToday: number;
};
export type Overview = {
  family: string | null; today?: string; pin?: boolean; recovery?: boolean; pinFails?: number;
  settings?: { wonPerCoin?: number; minRequestCoins?: number; dailyCoinCap?: number };
  profiles?: ServerProfile[];
};
export type ServerRequest = {
  id: string; profile_id: string; coins: number; won: number; rate: number;
  status: 'pending' | 'held' | 'approved' | 'rejected' | 'cancelled';
  created_at: string; decided_at: string | null; message: string | null; paid_coins: number | null; paid_won: number | null; seen: boolean;
};
export type ServerLedger = { seq: number; profile_id: string; type: 'earn' | 'payout' | 'correction' | 'migration'; reason: string | null; coins: number; won: number | null; note: string | null; at: string; day: string };
export type ServerState = { profile_id: string; rev: number; state: unknown; updated_at?: string };

export interface FamilyApi {
  rpc<T = Json>(fn: string, args?: Json): Promise<T>;
  states(): Promise<ServerState[]>;
  requests(limit?: number): Promise<ServerRequest[]>;
  ledger(profileId: string, limit?: number): Promise<ServerLedger[]>;
}

export type AuthEvent = 'SIGNED_IN' | 'SIGNED_OUT' | 'PASSWORD_RECOVERY' | 'TOKEN_REFRESHED' | 'USER_UPDATED' | 'INITIAL_SESSION' | string;
export interface OnlineClient {
  api: FamilyApi;
  session(): Promise<{ email: string } | null>;
  onAuth(cb: (ev: AuthEvent, email: string | null) => void): () => void;
  signUp(email: string, password: string, redirectTo: string): Promise<{ needsConfirm: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  resetPassword(email: string, redirectTo: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  /** 용돈 요청 표가 바뀌면 cb(Realtime) — 끊을 함수를 돌려준다 */
  watchRequests(cb: () => void): () => void;
}

const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/** supabase-js 오류 → NetError / ServerError */
export function classify(err: { message?: string; code?: string; status?: number; name?: string } | null | undefined): Error {
  const msg = err?.message ?? '알 수 없는 오류';
  if (offline() || /fetch|network|Load failed|NetworkError|timed? ?out/i.test(msg) || err?.name === 'AuthRetryableFetchError' || err?.status === 0) return new NetError(msg);
  return new ServerError(msg, err?.code ?? '');
}

/** 로그인·가입 오류를 아이 부모가 읽을 한국어로 */
export function authMessage(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (e instanceof NetError) return '인터넷에 연결되지 않았어요. 연결을 확인하고 다시 해 주세요.';
  if (/Invalid login credentials/i.test(m)) return '이메일 또는 비밀번호가 맞지 않아요.';
  if (/Email not confirmed/i.test(m)) return '아직 이메일 확인 전이에요. 메일함의 확인 링크를 누른 뒤 다시 로그인해 주세요(스팸함도 확인).';
  if (/already registered|already been registered/i.test(m)) return '이미 가입된 이메일이에요. «로그인»으로 들어가 주세요.';
  if (/Password should be|weak/i.test(m)) return '비밀번호가 너무 쉬워요. 8자 이상, 숫자와 글자를 섞어 주세요.';
  if (/rate limit|too many/i.test(m)) return '잠시 뒤에 다시 해 주세요(메일을 너무 자주 보냈어요).';
  if (/invalid.*email|Unable to validate email/i.test(m)) return '이메일 주소 형식을 확인해 주세요.';
  return `문제가 생겼어요: ${m}`;
}

let clientP: Promise<OnlineClient> | null = null;

/** supabase-js 를 내려받아 클라이언트를 만든다(한 번만) */
export function getClient(): Promise<OnlineClient> {
  if (!clientP) clientP = makeClient().catch((e) => { clientP = null; throw e; });
  return clientP;
}

async function makeClient(): Promise<OnlineClient> {
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: AUTH_STORAGE_KEY }
  });
  const call = async <T,>(p: PromiseLike<{ data: unknown; error: { message?: string; code?: string } | null }>): Promise<T> => {
    let r: { data: unknown; error: { message?: string; code?: string } | null };
    try { r = await p; } catch (e) { throw classify(e as Error); }
    if (r.error) throw classify(r.error);
    return r.data as T;
  };
  const authCall = async (p: Promise<{ error: { message?: string; status?: number; name?: string } | null }>) => {
    let r: { error: { message?: string; status?: number; name?: string } | null };
    try { r = await p; } catch (e) { throw classify(e as Error); }
    if (r.error) throw classify(r.error);
  };
  const api: FamilyApi = {
    rpc: (fn, args) => call(sb.rpc(fn, args ?? {})),
    states: () => call(sb.from('profile_state').select('profile_id, rev, state, updated_at')),
    requests: (limit = 30) => call(sb.from('allowance_request').select('*').order('created_at', { ascending: false }).limit(limit)),
    ledger: (pid, limit = 40) => call(sb.from('ledger').select('seq, profile_id, type, reason, coins, won, note, at, day').eq('profile_id', pid).order('seq', { ascending: false }).limit(limit))
  };
  return {
    api,
    async session() {
      const { data } = await sb.auth.getSession();
      return data.session ? { email: data.session.user.email ?? '' } : null;
    },
    onAuth(cb) {
      const { data } = sb.auth.onAuthStateChange((ev, s) => { setTimeout(() => cb(ev, s?.user.email ?? null), 0); });
      return () => data.subscription.unsubscribe();
    },
    async signUp(email, password, redirectTo) {
      let r;
      try { r = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } }); } catch (e) { throw classify(e as Error); }
      if (r.error) throw classify(r.error);
      // 확인 메일을 쓰는 설정이면 세션이 없다. 이미 있는 이메일이면 identities 가 비어 온다(보안상 오류를 내지 않음)
      if (r.data.user && (r.data.user.identities?.length ?? 1) === 0) throw new ServerError('already registered');
      return { needsConfirm: !r.data.session };
    },
    signIn: (email, password) => authCall(sb.auth.signInWithPassword({ email, password })),
    signOut: () => authCall(sb.auth.signOut({ scope: 'local' })),
    resetPassword: (email, redirectTo) => authCall(sb.auth.resetPasswordForEmail(email, { redirectTo })),
    updatePassword: (password) => authCall(sb.auth.updateUser({ password })),
    watchRequests(cb) {
      const ch = sb.channel(`eq-req-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'allowance_request' }, () => cb())
        .subscribe();
      return () => { void sb.removeChannel(ch); };
    }
  };
}

// 가족 계정(온라인 연동) — #/family
//  · 로그인 전: 로그인 / 가입(확인 메일) / 비밀번호 찾기. 로그인 없이 쓰는 기기는 이 화면에 오지 않는 한 지금과 똑같다.
//  · 로그인 뒤: «이 기기» 잇기(기록 올리기 · 아이 불러오기) · 동기화 상태 · «부모 화면»(#/family/parent, 서버 PIN).
// 가족 계정은 «아빠 이메일 하나». 아이 폰에는 아빠가 한 번 로그인해 주고, 아이는 프로필(별명)만 고른다.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../ui/store';
import { Btn, Emoji, TopBar } from '../ui/kit';
import { go } from '../ui/router';
import { useOnline } from '../online/OnlineProvider';
import { authMessage, type ServerLedger, type ServerProfile, type ServerRequest } from '../online/api';
import { redirectUrl, MIGRATE_MAX } from '../online/config';
import { adoptFromServer, uploadDevice, uploadPlan, type UploadLine } from '../online/family';
import { freshMeta, fromServer, newId } from '../online/sync';
import { PIN_RE, makeRecoveryCode } from '../engine/pin';
import { weeklyReport } from '../engine/report';
import { freshState, SETTING_RANGE } from '../engine/store';
import { reasonLabel } from '../engine/wallet';
import { NumField, PARENT_IDLE_MS } from './Parent';
import type { Profile } from '../engine/types';

const won = (n: number) => `${n.toLocaleString()}원`;
const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

/** 서버 PIN 확인 결과 → 한국어 */
export function pinError(r: { error?: string; fails?: number; wait_ms?: number }): string {
  if (r.error === 'locked') return `PIN 을 여러 번 틀려서 잠겼어요 — ${Math.ceil((r.wait_ms ?? 0) / 1000)}초 뒤에 다시 해 주세요.`;
  if (r.error === 'pin') return `PIN 이 달라요${r.fails ? `(${r.fails}번째)` : ''}. 5번 틀리면 잠시 잠겨요.`;
  if (r.error === 'no-pin') return '아직 가족 PIN 이 없어요. 먼저 PIN 을 정해 주세요.';
  if (r.error === 'format') return 'PIN 은 숫자 4–6자리예요.';
  return r.error ? `처리하지 못했어요(${r.error})` : '';
}

export function Family({ sub }: { sub?: string }) {
  const on = useOnline();
  useEffect(() => { void on.start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (on.recovery) return <NewPassword />;
  if (on.status === 'off' || on.status === 'loading') return <Shell><p className="muted center">연결하는 중…</p></Shell>;
  if (on.status === 'error') return (
    <Shell>
      <div className="note warn">온라인 기능을 불러오지 못했어요. 인터넷 연결을 확인해 주세요. 로그인 없이 쓰는 기능은 그대로 돼요.</div>
      <Btn onClick={() => window.location.reload()}>다시 해 보기</Btn>
    </Shell>
  );
  if (on.status === 'signedOut') return <Login />;
  if (sub === 'parent') return <ParentOnline />;
  return <FamilyHome />;
}

function Shell({ children, title = '👨‍👩‍👧 가족 계정', back = '#/' }: { children: ReactNode; title?: string; back?: string }) {
  return (
    <div className="screen family">
      <TopBar title={title} back={back} right={<span />} />
      {children}
    </div>
  );
}

/** 복구 코드는 서버에 «XXXX-XXXX-XXXX»(대문자)로 저장된다 — 소문자·띄어쓰기·대시 없이 적어도 맞게 */
export function normRecovery(c: string): string {
  const x = c.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return x.length === 12 ? `${x.slice(0, 4)}-${x.slice(4, 8)}-${x.slice(8)}` : c.trim().toUpperCase();
}

// ── 로그인 · 가입 · 비밀번호 찾기 ──
function Login() {
  const on = useOnline();
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState<{ kind: 'good' | 'warn'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true); setMsg(null);
    try { await fn(); } catch (e) { setMsg({ kind: 'warn', text: authMessage(e) }); } finally { setBusy(false); }
  };
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const submit = () => run(async () => {
    const c = on.client!;
    if (!okEmail) { setMsg({ kind: 'warn', text: '이메일 주소를 확인해 주세요.' }); return; }
    if (mode === 'reset') {
      // 재설정 메일 링크는 서버 주소 설정(대시보드) 없이는 이 앱으로 돌아오지 않는다 — 로그인된 다른 기기에서 바꾸게 안내한다.
      setMsg({ kind: 'warn', text: '비밀번호를 잊었다면: 이미 로그인된 다른 기기(아이 폰 등)에서 «가족 계정 → 🔑 비밀번호 바꾸기»로 새로 정해 주세요. 로그인된 기기가 하나도 없으면 개발 담당에게 알려 주세요.' });
      return;
    }
    if (pw.length < 8) { setMsg({ kind: 'warn', text: '비밀번호는 8자 이상이에요.' }); return; }
    if (mode === 'up') {
      if (pw !== pw2) { setMsg({ kind: 'warn', text: '두 번 적은 비밀번호가 달라요.' }); return; }
      const r = await c.signUp(email.trim(), pw, redirectUrl('confirm'));
      if (r.needsConfirm) {
        // 서버가 가입 즉시 확인 처리한다(마이그레이션 04) — 메일 링크를 기다리지 않고 바로 로그인한다.
        // 확인 메일이 와도 누르지 않아도 된다.
        try { await c.signIn(email.trim(), pw); return; } catch { /* 아래 안내로 */ }
        setMsg({ kind: 'good', text: '가입했어요. «로그인» 탭에서 같은 이메일·비밀번호로 로그인해 주세요(확인 메일은 누르지 않아도 돼요).' });
        setMode('in'); setPw2('');
      }
      return;
    }
    await c.signIn(email.trim(), pw);
  });
  return (
    <Shell>
      <div className="note">
        <b>가족 계정</b>은 아빠·엄마의 이메일 하나로 만들어요. 아이 폰에도 같은 계정으로 «한 번만» 로그인해 두면, 아이는 별명만 골라 공부하고
        용돈 요청은 부모 폰으로 와요. 폰을 바꿔도 기록이 남아요.
      </div>
      {on.confirmed && <div className="note good">✅ 이메일 확인 링크를 눌렀어요. 이제 로그인해 주세요.</div>}
      {!on.online && <div className="note warn">인터넷에 연결되어 있지 않아요.</div>}
      <div className="tabs">
        {([['in', '로그인'], ['up', '처음 가입'], ['reset', '비밀번호 찾기']] as const).map(([k, l]) => (
          <button key={k} className={mode === k ? 'on' : ''} onClick={() => { setMode(k); setMsg(null); }} data-testid={`auth-${k}`}>{l}</button>
        ))}
      </div>
      <form className="card col" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <label className="col">이메일(부모님)
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="auth-email" />
        </label>
        {mode !== 'reset' && (
          <label className="col">비밀번호{mode === 'up' ? '(8자 이상)' : ''}
            <input type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} data-testid="auth-pw" />
          </label>
        )}
        {mode === 'up' && (
          <label className="col">비밀번호 한 번 더
            <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} data-testid="auth-pw2" />
          </label>
        )}
        <Btn big type="submit" disabled={busy} data-testid="auth-submit">{busy ? '…' : mode === 'in' ? '로그인' : mode === 'up' ? '가입하기' : '재설정 메일 보내기'}</Btn>
      </form>
      {msg && <div className={`note ${msg.kind}`} data-testid="auth-msg">{msg.text}</div>}
      {mode === 'up' && <p className="muted small">아이 이름·실명은 서버에 올리지 않아요. 아이는 별명(8자)과 이모지로만 구분해요.</p>}
      <p className="muted small center">로그인하지 않아도 이 기기 안에서는 지금처럼 다 쓸 수 있어요.</p>
    </Shell>
  );
}

function NewPassword({ onDone }: { onDone?: () => void } = {}) {
  const on = useOnline();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState<{ kind: 'good' | 'warn'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (pw.length < 8) { setMsg({ kind: 'warn', text: '비밀번호는 8자 이상이에요.' }); return; }
    if (pw !== pw2) { setMsg({ kind: 'warn', text: '두 번 적은 비밀번호가 달라요.' }); return; }
    setBusy(true);
    try {
      const c = on.client ?? (await on.start());
      await c!.updatePassword(pw);
      setMsg({ kind: 'good', text: '✅ 새 비밀번호로 바꿨어요.' });
      setTimeout(() => (onDone ? onDone() : on.clearRecovery()), 1200);
    } catch (e) { setMsg({ kind: 'warn', text: authMessage(e) }); } finally { setBusy(false); }
  };
  return (
    <Shell>
      <h3>새 비밀번호 정하기</h3>
      <form className="card col" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <label className="col">새 비밀번호(8자 이상)<input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        <label className="col">한 번 더<input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
        <Btn big type="submit" disabled={busy}>바꾸기</Btn>
      </form>
      {msg && <div className={`note ${msg.kind}`}>{msg.text}</div>}
    </Shell>
  );
}

// ── 로그인한 뒤: 이 기기 ──
function FamilyHome() {
  const on = useOnline();
  const { state, update } = useStore();
  const [msg, setMsg] = useState<{ kind: 'good' | 'warn'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const ov = on.overview;
  const kids = ov?.profiles ?? [];
  const linked = on.meta.linked;
  const pull = async () => {
    if (busy || !on.api) return;
    setBusy(true); setMsg(null);
    try {
      await on.api.rpc('ensure_family');
      const [o, states] = await Promise.all([on.api.rpc<NonNullable<typeof ov>>('family_overview'), on.api.states()]);
      let added: string[] = [];
      let meta = on.meta;
      update((s) => { const r = adoptFromServer(s, on.meta, o, states, new Date()); added = r.added; meta = r.meta; return r.state; });
      on.setMeta(meta);
      setMsg({ kind: 'good', text: added.length ? `✅ ${added.join(', ')} 기록을 받았어요.` : '✅ 이 기기를 가족 계정과 이었어요.' });
      void on.syncNow();
    } catch (e) { setMsg({ kind: 'warn', text: authMessage(e) }); } finally { setBusy(false); }
  };
  const unlink = () => {
    if (!confirm('이 기기의 연결을 끊을까요? 이 기기 안의 기록은 그대로 남고, 서버로 보내지 않은 것은 다음에 다시 이을 때 보내지지 않아요.')) return;
    on.setMeta({ ...freshMeta(), linked: false });
  };
  if (changingPw) return <NewPassword onDone={() => setChangingPw(false)} />;
  return (
    <Shell>
      <div className="row between">
        <span className="small">로그인: <b>{on.email}</b></span>
        <Btn variant="ghost" onClick={() => setChangingPw(true)} data-testid="change-pw">🔑 비밀번호 바꾸기</Btn>
        <Btn variant="ghost" onClick={() => { if (confirm('이 기기에서 로그아웃할까요? 이 기기의 기록은 남아요.')) void on.client?.signOut(); }} data-testid="logout">로그아웃</Btn>
      </div>
      <button className="card parent-entry" onClick={() => go('#/family/parent')} data-testid="family-parent">
        <h3>👨 부모 화면 {on.pendingCount > 0 && <span className="badge-dot" data-testid="pending-badge">{on.pendingCount}</span>}</h3>
        <p className="muted small">아이들의 용돈 요청 승인 · 주간 리포트 · 돈 규칙(가족 PIN 필요)</p>
      </button>

      <section className="card">
        <h3>📱 이 기기</h3>
        {linked ? (
          <>
            <p className="note good">✅ 가족 계정과 이어져 있어요. 아이 기록은 자동으로 서버에 보관돼요.</p>
            <div className="small">
              마지막 동기화 {on.meta.lastSync ? when(on.meta.lastSync) : '아직'} · 보낼 것 {on.meta.queue.length}건
              {on.meta.lastError === 'offline' && ' · 인터넷이 돌아오면 보내요'}
              {on.meta.lastError && on.meta.lastError !== 'offline' && ` · ⚠️ ${on.meta.lastError}`}
              {on.meta.dropped > 0 && ` · 서버가 받지 않은 것 ${on.meta.dropped}건`}
            </div>
            <div className="row wrap">
              <Btn variant="soft" onClick={() => void on.syncNow()} disabled={on.syncing} data-testid="sync-now">{on.syncing ? '동기화 중…' : '지금 동기화'}</Btn>
              <Btn variant="soft" onClick={pull} disabled={busy}>가족 계정의 아이 불러오기</Btn>
              {state.profiles.some((p) => !on.meta.profiles[p.id]) && <Btn variant="soft" onClick={() => setUploading(true)}>이 기기 아이 올리기</Btn>}
              <Btn variant="ghost" onClick={unlink}>연결 끊기</Btn>
            </div>
          </>
        ) : (
          <>
            <p className="small">이 기기를 가족 계정과 이으면 아이 기록이 서버에 보관되고, 용돈 요청이 부모 폰으로 가요.</p>
            {state.profiles.length > 0 && <Btn big onClick={() => setUploading(true)} data-testid="upload-open">⬆️ 이 기기 기록을 가족 계정으로 올리기</Btn>}
            <Btn variant="soft" onClick={pull} disabled={busy} data-testid="pull">⬇️ 가족 계정의 아이 불러오기{kids.length ? `(${kids.map((k) => k.name).join(', ')})` : ''}</Btn>
            <p className="muted small">부모 폰은 잇지 않아도 돼요 — 위의 «부모 화면»만 쓰면 돼요.</p>
          </>
        )}
      </section>
      {uploading && <Upload onDone={(t) => { setUploading(false); if (t) setMsg({ kind: 'good', text: t }); }} />}
      {msg && <div className={`note ${msg.kind}`} data-testid="family-msg">{msg.text}</div>}
      {kids.length > 0 && (
        <section className="card">
          <h3>가족 계정의 아이</h3>
          {kids.map((k) => <div key={k.id} className="row between"><span>{k.avatar} {k.name} · {k.grade}학년</span><span className="small">🪙 {k.balance - k.locked}</span></div>)}
        </section>
      )}
    </Shell>
  );
}

/** 이 기기 기록 올리기 — 가족 PIN(처음이면 정하기) → 아이마다 등록 + 코인 «옮김»(상한 500) */
function Upload({ onDone }: { onDone: (msg?: string) => void }) {
  const on = useOnline();
  const { state } = useStore();
  const hasPin = !!on.overview?.pin;
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [lines, setLines] = useState<UploadLine[] | null>(null);
  const plan = uploadPlan({ ...state, profiles: state.profiles.filter((p) => !on.meta.profiles[p.id]) });
  const go2 = async () => {
    if (busy || !on.api) return;
    setErr('');
    if (!PIN_RE.test(pin)) { setErr('PIN 은 숫자 4–6자리예요.'); return; }
    if (!hasPin && pin !== pin2) { setErr('두 번 적은 PIN 이 달라요.'); return; }
    setBusy(true);
    try {
      await on.api.rpc('ensure_family');
      let fresh: string | null = null;
      if (!hasPin) {
        fresh = makeRecoveryCode();
        const r = await on.api.rpc<{ ok: boolean; error?: string }>('set_pin', { p_old: null, p_new: pin, p_recovery: fresh });
        if (!r.ok) { setErr(pinError(r)); return; }
      } else {
        const r = await on.api.rpc<{ ok: boolean; error?: string }>('verify_pin', { p_pin: pin });
        if (!r.ok) { setErr(pinError(r)); return; }
      }
      const only = { ...state, profiles: state.profiles.filter((p) => !on.meta.profiles[p.id]) };
      const r = await uploadDevice(on.api, only, on.meta, pin, { settings: hasPin ? undefined : state.settings });
      on.setMeta(r.meta);
      setLines(r.lines);
      if (fresh) setCode(fresh);
      void on.syncNow();
    } catch (e) { setErr(authMessage(e)); } finally { setBusy(false); }
  };
  if (lines) return (
    <section className="card" data-testid="upload-done">
      <h3>⬆️ 올렸어요</h3>
      {lines.map((l) => <div key={l.id} className="small">{l.name}: 코인 {l.granted ?? 0}개 옮김{l.local > MIGRATE_MAX ? `(이 기기 ${l.local}개 중 상한 ${MIGRATE_MAX})` : ''}{l.error ? ` · ⚠️ ${l.error}` : ''}</div>)}
      {code && <div className="note warn">🔑 가족 PIN 복구 코드: <b data-testid="family-recovery">{code}</b><br />PIN 을 잊었을 때 필요해요. 지금 적어 두세요(다시 보여 주지 않아요).</div>}
      <Btn onClick={() => onDone('✅ 이 기기 기록을 가족 계정으로 올렸어요.')}>확인</Btn>
    </section>
  );
  return (
    <section className="card" data-testid="upload">
      <h3>⬆️ 이 기기 기록 올리기</h3>
      <p className="small">아이마다 프로필·진도를 올리고, 이 기기의 코인은 «옮김» 한 줄로 서버 장부에 적어요(아이마다 최대 {MIGRATE_MAX}코인, 한 번만 · 부모 화면에 보여요).</p>
      <ul className="small">{plan.map((l) => <li key={l.id}>{l.name}: 이 기기 코인 {l.local} → 옮김 {l.carry}</li>)}</ul>
      <label className="col">{hasPin ? '가족 PIN' : '가족 PIN 정하기(숫자 4–6자리)'}
        <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} data-testid="upload-pin" />
      </label>
      {!hasPin && <label className="col">한 번 더<input type="password" inputMode="numeric" value={pin2} onChange={(e) => setPin2(e.target.value)} data-testid="upload-pin2" /></label>}
      {err && <div className="note warn">{err}</div>}
      <div className="row">
        <Btn onClick={go2} disabled={busy} data-testid="upload-go">{busy ? '올리는 중…' : '올리기'}</Btn>
        <Btn variant="ghost" onClick={() => onDone()}>그만두기</Btn>
      </div>
    </section>
  );
}

// ── 부모 화면(서버) ──
function ParentOnline() {
  const on = useOnline();
  const [pin, setPin] = useState<string | null>(null);
  const last = useRef(Date.now());
  // 2분 동안 손대지 않으면 잠근다(PIN 은 메모리에만)
  useEffect(() => {
    if (!pin) return;
    const touch = () => { last.current = Date.now(); };
    const evs = ['pointerdown', 'keydown', 'scroll'] as const;
    evs.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const vis = () => { if (document.visibilityState === 'hidden') setPin(null); };
    document.addEventListener('visibilitychange', vis);
    const t = setInterval(() => { if (Date.now() - last.current > PARENT_IDLE_MS) setPin(null); }, 5000);
    return () => { evs.forEach((e) => window.removeEventListener(e, touch)); document.removeEventListener('visibilitychange', vis); clearInterval(t); };
  }, [pin]);
  useEffect(() => { void on.refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!pin) return <ServerPinGate onOk={setPin} />;
  return <ParentBoard pin={pin} lock={() => setPin(null)} />;
}

function ServerPinGate({ onOk }: { onOk: (pin: string) => void }) {
  const on = useOnline();
  const hasPin = on.overview ? !!on.overview.pin : true;
  const [mode, setMode] = useState<'pin' | 'recover'>('pin');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [rec, setRec] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<{ code: string; pin: string } | null>(null);
  const submit = async () => {
    if (busy || !on.api) return;
    setErr('');
    if (!PIN_RE.test(pin)) { setErr('PIN 은 숫자 4–6자리예요.'); return; }
    setBusy(true);
    try {
      await on.api.rpc('ensure_family');
      if (!hasPin || mode === 'recover') {
        if (pin !== pin2) { setErr('두 번 적은 PIN 이 달라요.'); return; }
        const code = makeRecoveryCode();
        const r = mode === 'recover'
          ? await on.api.rpc<{ ok: boolean; error?: string }>('reset_pin', { p_recovery: normRecovery(rec), p_new: pin, p_new_recovery: code })
          : await on.api.rpc<{ ok: boolean; error?: string }>('set_pin', { p_old: null, p_new: pin, p_recovery: code });
        if (!r.ok) { setErr(r.error === 'recovery' ? '복구 코드가 달라요.' : r.error === 'no-recovery' ? '복구 코드가 없는 가족 계정이에요.' : pinError(r)); return; }
        await on.refresh();
        setShown({ code, pin });
        return;
      }
      const r = await on.api.rpc<{ ok: boolean; error?: string; fails?: number; wait_ms?: number }>('verify_pin', { p_pin: pin });
      if (!r.ok) { setErr(pinError(r)); setPin(''); return; }
      onOk(pin);
    } catch (e) { setErr(authMessage(e)); } finally { setBusy(false); }
  };
  if (shown) return (
    <Shell title="👨 부모 화면" back="#/family">
      <div className="note warn">🔑 가족 PIN 복구 코드: <b data-testid="family-recovery">{shown.code}</b><br />PIN 을 잊었을 때 필요해요. 지금 적어 두세요(다시 보여 주지 않아요).</div>
      <Btn onClick={() => onOk(shown.pin)}>적어 뒀어요</Btn>
    </Shell>
  );
  return (
    <Shell title="👨 부모 화면" back="#/family">
      <form className="card col" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <h3>{!hasPin ? '가족 PIN 정하기' : mode === 'recover' ? '복구 코드로 PIN 다시 정하기' : '가족 PIN'}</h3>
        {!hasPin && <p className="small muted">아이 기기와 따로, 서버에 저장되는 가족 PIN 이에요. 용돈 승인·돈 규칙을 바꿀 때 써요.</p>}
        {mode === 'recover' && <input placeholder="복구 코드(XXXX-XXXX-XXXX)" value={rec} onChange={(e) => setRec(e.target.value)} />}
        <input type="password" inputMode="numeric" autoComplete="off" placeholder={!hasPin || mode === 'recover' ? '새 PIN(숫자 4–6자리)' : 'PIN'} value={pin} onChange={(e) => setPin(e.target.value)} data-testid="server-pin" />
        {(!hasPin || mode === 'recover') && <input type="password" inputMode="numeric" placeholder="한 번 더" value={pin2} onChange={(e) => setPin2(e.target.value)} data-testid="server-pin2" />}
        <Btn big type="submit" disabled={busy} data-testid="server-pin-ok">{busy ? '…' : '확인'}</Btn>
        {hasPin && <Btn variant="ghost" type="button" onClick={() => { setMode(mode === 'pin' ? 'recover' : 'pin'); setErr(''); }}>{mode === 'pin' ? 'PIN 을 잊었어요' : 'PIN 으로 열기'}</Btn>}
      </form>
      {err && <div className="note warn" data-testid="server-pin-err">{err}</div>}
    </Shell>
  );
}

function ParentBoard({ pin, lock }: { pin: string; lock: () => void }) {
  const on = useOnline();
  const [tab, setTab] = useState<'req' | 'kids' | 'set'>('req');
  const ov = on.overview;
  const pending = on.requests.filter((r) => r.status === 'pending' || r.status === 'held');
  return (
    <div className="screen parent">
      <TopBar title="👨 부모 화면" back="#/family" right={<Btn variant="ghost" onClick={() => { lock(); go('#/family'); }}>잠그기</Btn>} />
      {(ov?.pinFails ?? 0) > 0 && <div className="small muted">지금까지 PIN 실패 {ov?.pinFails}회(서버 기록)</div>}
      <div className="tabs">
        {([['req', `💌 요청${pending.length ? ` ${pending.length}` : ''}`], ['kids', '👧 아이별'], ['set', '⚙️ 돈 규칙']] as const).map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} data-testid={`optab-${k}`}>{l}</button>
        ))}
      </div>
      {tab === 'req' && <OnlineRequests pin={pin} />}
      {tab === 'kids' && <OnlineKids pin={pin} />}
      {tab === 'set' && <OnlineSettings pin={pin} />}
    </div>
  );
}

function OnlineRequests({ pin }: { pin: string }) {
  const on = useOnline();
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const kids = new Map((on.overview?.profiles ?? []).map((k) => [k.id, k]));
  const open = on.requests.filter((r) => r.status === 'pending' || r.status === 'held');
  const done = on.requests.filter((r) => !(r.status === 'pending' || r.status === 'held')).slice(0, 8);
  const act = async (r: ServerRequest, d: 'approve' | 'hold' | 'reject', extra: { coins?: number; reprice?: boolean; message?: string } = {}) => {
    if (busy || !on.api) return;
    setBusy(true); setErr('');
    try {
      const res = await on.api.rpc<{ ok: boolean; error?: string; room_won?: number; fails?: number; wait_ms?: number }>('decide_request', {
        p_id: r.id, p_decision: d, p_pin: pin, p_message: extra.message ?? msg[r.id] ?? '', p_coins: extra.coins ?? null, p_reprice: !!extra.reprice
      });
      if (!res.ok) {
        setErr(res.error === 'weekly-cap' ? `이번 주 지급 상한을 넘어요 — ${won(res.room_won ?? 0)}까지 줄 수 있어요. 일부만 주거나 «다음 주로» 보류해 주세요.`
          : res.error === 'funds' ? '아이 잔액이 모자라요.' : res.error === 'status' ? '이미 처리한 요청이에요.' : pinError(res));
      }
      await on.refresh();
    } catch (e) { setErr(authMessage(e)); } finally { setBusy(false); }
  };
  return (
    <div className="pad">
      {err && <div className="note warn" data-testid="decide-err">{err}</div>}
      {open.length === 0 && <p className="muted">기다리는 요청이 없어요.</p>}
      {open.map((r) => {
        const k = kids.get(r.profile_id);
        const room = k ? Math.max(0, k.cap - k.weekPaidWon) : 0;
        const rateNow = k?.wonPerCoin ?? on.overview?.settings?.wonPerCoin ?? r.rate;
        const part = Math.min(r.coins, Math.floor(room / (r.rate || 1)));
        return (
          <section key={r.id} className="card req" data-testid="online-req">
            <h3>{k?.avatar} {k?.name ?? '?'} · {r.coins}코인 → <b>{won(r.won)}</b> {r.status === 'held' && <span className="chip">보류 중</span>}</h3>
            <div className="small muted">요청 {when(r.created_at)} · 잔액 {k?.balance ?? '?'}코인 · 이번 주 지급 {won(k?.weekPaidWon ?? 0)} / 상한 {won(k?.cap ?? 0)}</div>
            {r.rate !== rateNow && <div className="note small">요청 당시 1코인 = {r.rate}원 · 지금 {rateNow}원</div>}
            <input placeholder="한 줄 메시지(선택)" maxLength={120} value={msg[r.id] ?? ''} onChange={(e) => setMsg({ ...msg, [r.id]: e.target.value })} />
            <div className="row wrap">
              <Btn variant="ok" disabled={busy || r.won > room} onClick={() => act(r, 'approve')} data-testid="online-approve">승인</Btn>
              {r.rate !== rateNow && <Btn variant="soft" disabled={busy} onClick={() => act(r, 'approve', { reprice: true })}>지금 환율로 승인</Btn>}
              {r.won > room && part > 0 && <Btn variant="soft" disabled={busy} onClick={() => act(r, 'approve', { coins: part })}>일부만({part}코인 = {won(part * r.rate)})</Btn>}
              {r.status !== 'held' && <Btn variant="soft" disabled={busy} onClick={() => act(r, 'hold', { message: msg[r.id] || (r.won > room ? '다음 주에 줄게요' : '') })}>{r.won > room ? '다음 주로' : '보류'}</Btn>}
              <Btn variant="danger" disabled={busy} onClick={() => act(r, 'reject')}>거절</Btn>
            </div>
          </section>
        );
      })}
      {done.length > 0 && <h4>최근 처리</h4>}
      {done.map((r) => (
        <div key={r.id} className="small">
          {kids.get(r.profile_id)?.name} · {r.coins}코인 · {r.status === 'approved' ? `✅ 승인 ${won(r.paid_won ?? r.won)}${r.paid_coins && r.paid_coins < r.coins ? `(${r.paid_coins}코인만)` : ''}` : r.status === 'cancelled' ? '↩️ 아이가 거둠' : '❌ 거절'}{r.message ? ` · «${r.message}»` : ''} · {when(r.decided_at)}
        </div>
      ))}
    </div>
  );
}

function OnlineKids({ pin }: { pin: string }) {
  const on = useOnline();
  const [states, setStates] = useState<Map<string, Profile>>(new Map());
  const [ledgers, setLedgers] = useState<Record<string, ServerLedger[]>>({});
  const [corr, setCorr] = useState<Record<string, { coins: string; note: string }>>({});
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!on.api) return;
    void on.api.states().then((rows) => {
      const m = new Map<string, Profile>();
      for (const r of rows) { const p = fromServer(r.state, r.profile_id); if (p) m.set(r.profile_id, p); }
      setStates(m);
    }).catch(() => {});
  }, [on.api, on.overview]);
  const kids = on.overview?.profiles ?? [];
  if (!kids.length) return <p className="pad muted">가족 계정에 아이가 없어요. 아이 기기에서 «이 기기 기록을 가족 계정으로 올리기»를 해 주세요.</p>;
  const showLedger = async (k: ServerProfile) => {
    if (!on.api) return;
    if (ledgers[k.id]) { const { [k.id]: _x, ...rest } = ledgers; void _x; setLedgers(rest); return; }
    try { setLedgers({ ...ledgers, [k.id]: await on.api.ledger(k.id, 40) }); } catch (e) { setErr(authMessage(e)); }
  };
  const money = async (k: ServerProfile, patch: { grade?: number; wonPerCoin?: number | null; cap?: number | null }) => {
    if (!on.api) return;
    setErr('');
    try {
      const r = await on.api.rpc<{ ok: boolean; error?: string }>('set_profile_money', {
        p_pin: pin, p_id: k.id, p_grade: patch.grade ?? k.grade,
        p_won_per_coin: patch.wonPerCoin === undefined ? k.wonPerCoin : patch.wonPerCoin, p_payout_cap_won: patch.cap === undefined ? k.payoutCapWon : patch.cap
      });
      if (!r.ok) setErr(pinError(r));
      await on.refresh();
    } catch (e) { setErr(authMessage(e)); }
  };
  const correct = async (k: ServerProfile) => {
    const c = corr[k.id] ?? { coins: '', note: '' };
    const n = Math.trunc(Number(c.coins));
    if (!n || !c.note.trim()) { setErr('정정 코인(0 아님)과 이유를 적어 주세요.'); return; }
    try {
      const r = await on.api!.rpc<{ ok: boolean; error?: string }>('add_correction', { p_pin: pin, p_profile: k.id, p_coins: n, p_note: c.note.trim() });
      if (!r.ok) setErr(r.error === 'funds' ? '잔액보다 많이 뺄 수 없어요.' : pinError(r));
      else setCorr({ ...corr, [k.id]: { coins: '', note: '' } });
      await on.refresh();
      if (ledgers[k.id]) setLedgers({ ...ledgers, [k.id]: await on.api!.ledger(k.id, 40) });
    } catch (e) { setErr(authMessage(e)); }
  };
  const now = new Date();
  return (
    <div className="pad">
      {err && <div className="note warn">{err}</div>}
      {kids.map((k) => {
        const p = states.get(k.id);
        const rep = p ? weeklyReport({ ...freshState(), profiles: [p] }, k.id, now) : null;
        const max = rep ? Math.max(1, ...rep.days.map((d) => d.answered)) : 1;
        const c = corr[k.id] ?? { coins: '', note: '' };
        return (
          <section key={k.id} className="card" data-testid="online-kid">
            <h3>{k.avatar} {k.name} <span className="muted small">{k.grade}학년</span></h3>
            <div className="mini-report">
              <span>🪙 잔액 {k.balance}{k.locked ? `(요청 중 ${k.locked})` : ''}</span><span>💵 이번 주 {won(k.weekPaidWon)} / {won(k.cap)}</span><span>🌱 오늘 익힘 코인 {k.masteredToday}</span>
            </div>
            {rep ? (
              <>
                <div className="mini-report">
                  <span>📅 {rep.studyDays}/7일</span><span>✏️ {rep.answered}문제</span><span>🎯 {Math.round(rep.accuracy * 100)}%</span>
                  <span>🌱 이번 주 익힘 {rep.learned}</span><span>📚 총 {rep.mastered}</span><span>⏱ {rep.minutes}분</span><span>🔥 {p!.streak.count}일</span>
                </div>
                <div className="week-bars">
                  {rep.days.map((d) => (
                    <div key={d.day} className="wb"><div className="wb-bar" style={{ height: `${(d.answered / max) * 60}px` }} title={`${d.answered}문제`} />{d.adventure ? '✅' : '·'}<small>{'일월화수목금토'[new Date(d.day + 'T12:00').getDay()]}</small></div>
                  ))}
                </div>
              </>
            ) : <p className="muted small">아직 진도 기록이 올라오지 않았어요.</p>}
            <label className="row between">학년
              <select value={k.grade} onChange={(e) => void money(k, { grade: Number(e.target.value) })}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => <option key={g} value={g}>{g <= 6 ? `${g}학년` : `중${g - 6}`}</option>)}
              </select>
            </label>
            <label className="row between">이 아이 환율(1코인 = ?원, 비우면 가족 기본)
              <input type="number" min={1} max={1000} defaultValue={k.wonPerCoin ?? ''} onBlur={(e) => void money(k, { wonPerCoin: e.target.value.trim() ? Math.round(Number(e.target.value)) : null })} style={{ width: 90 }} />
            </label>
            <label className="row between">주간 지급 상한(원, 비우면 학년 기본)
              <input type="number" min={0} max={1000000} step={500} defaultValue={k.payoutCapWon ?? ''} onBlur={(e) => void money(k, { cap: e.target.value.trim() ? Math.round(Number(e.target.value)) : null })} style={{ width: 110 }} />
            </label>
            <div className="label">코인 정정(서버 장부에 «정정»으로 남아요)</div>
            <div className="row">
              <input type="number" placeholder="±코인" value={c.coins} onChange={(e) => setCorr({ ...corr, [k.id]: { ...c, coins: e.target.value } })} style={{ width: 90 }} />
              <input placeholder="이유" value={c.note} onChange={(e) => setCorr({ ...corr, [k.id]: { ...c, note: e.target.value } })} />
              <Btn variant="soft" onClick={() => void correct(k)}>기록</Btn>
            </div>
            <Btn variant="ghost" onClick={() => void showLedger(k)}>{ledgers[k.id] ? '장부 접기' : '📒 서버 장부 보기'}</Btn>
            {ledgers[k.id] && <ServerLedgerList rows={ledgers[k.id]} />}
          </section>
        );
      })}
    </div>
  );
}

export function ServerLedgerList({ rows }: { rows: ServerLedger[] }) {
  if (!rows.length) return <p className="muted small">아직 기록이 없어요.</p>;
  const label = (e: ServerLedger) => e.type === 'earn' ? reasonLabel[e.reason ?? ''] ?? '받음' : e.type === 'payout' ? '용돈' : e.type === 'migration' ? '옛 기록 옮김' : '정정';
  return (
    <ul className="ledger" data-testid="server-ledger">
      {rows.map((e) => (
        <li key={e.seq} className={e.coins < 0 ? 'out' : 'in'}>
          <span>{e.day.slice(5)}</span>
          <span>{label(e)}{e.won ? ` ${won(e.won)}` : ''}{e.note && e.type !== 'earn' ? ` · ${e.note}` : ''}</span>
          <b>{e.coins > 0 ? '+' : ''}{e.coins}</b>
        </li>
      ))}
    </ul>
  );
}

function OnlineSettings({ pin }: { pin: string }) {
  const on = useOnline();
  const sv = on.overview?.settings ?? {};
  const [v, setV] = useState({ wonPerCoin: sv.wonPerCoin ?? 10, minRequestCoins: sv.minRequestCoins ?? 100, dailyCoinCap: sv.dailyCoinCap ?? 30 });
  const [msg, setMsg] = useState<{ kind: 'good' | 'warn'; text: string } | null>(null);
  const [np, setNp] = useState({ a: '', b: '' });
  const save = async () => {
    try {
      const r = await on.api!.rpc<{ ok: boolean; error?: string }>('set_settings', { p_pin: pin, p_settings: v });
      setMsg(r.ok ? { kind: 'good', text: '✅ 저장했어요. 아이 기기에도 다음 동기화 때 적용돼요.' } : { kind: 'warn', text: pinError(r) });
      await on.refresh();
    } catch (e) { setMsg({ kind: 'warn', text: authMessage(e) }); }
  };
  const changePin = async () => {
    if (!PIN_RE.test(np.a) || np.a !== np.b) { setMsg({ kind: 'warn', text: '새 PIN 은 숫자 4–6자리, 두 번 같게 적어 주세요.' }); return; }
    try {
      const r = await on.api!.rpc<{ ok: boolean; error?: string }>('set_pin', { p_old: pin, p_new: np.a });
      setMsg(r.ok ? { kind: 'good', text: '✅ 가족 PIN 을 바꿨어요. 다시 열 때 새 PIN 을 써 주세요.' } : { kind: 'warn', text: pinError(r) });
      setNp({ a: '', b: '' });
    } catch (e) { setMsg({ kind: 'warn', text: authMessage(e) }); }
  };
  return (
    <div className="pad">
      <section className="card">
        <h3>🪙 가족 돈 규칙(서버)</h3>
        <label className="row between">1코인 = ?원<NumField value={v.wonPerCoin} min={SETTING_RANGE.wonPerCoin[0]} max={SETTING_RANGE.wonPerCoin[1]} onCommit={(x) => setV({ ...v, wonPerCoin: x })} /></label>
        <label className="row between">요청 최소 코인<NumField value={v.minRequestCoins} min={SETTING_RANGE.minRequestCoins[0]} max={SETTING_RANGE.minRequestCoins[1]} onCommit={(x) => setV({ ...v, minRequestCoins: x })} /></label>
        <label className="row between">하루 익힘 코인 상한<NumField value={v.dailyCoinCap} min={SETTING_RANGE.dailyCoinCap[0]} max={SETTING_RANGE.dailyCoinCap[1]} onCommit={(x) => setV({ ...v, dailyCoinCap: x })} /></label>
        <Btn onClick={() => void save()} data-testid="online-settings-save">저장</Btn>
        <p className="muted small">밤 잠금·권장 시간·소리는 기기마다 «부모 모드 → 설정»에서 정해요.</p>
      </section>
      <section className="card">
        <h3>🔐 가족 PIN 바꾸기</h3>
        <input type="password" inputMode="numeric" placeholder="새 PIN" value={np.a} onChange={(e) => setNp({ ...np, a: e.target.value })} />
        <input type="password" inputMode="numeric" placeholder="한 번 더" value={np.b} onChange={(e) => setNp({ ...np, b: e.target.value })} />
        <Btn variant="soft" onClick={() => void changePin()}>바꾸기</Btn>
      </section>
      {msg && <div className={`note ${msg.kind}`}>{msg.text}</div>}
    </div>
  );
}

// ── 아이 돈 화면(이어진 아이) — 잔액·요청은 서버 ──
export function MoneyOnline({ pid }: { pid: string }) {
  const on = useOnline();
  const { profile } = useStore();
  const [coins, setCoins] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<ServerLedger[] | null>(null);
  const k = on.overview?.profiles?.find((x) => x.id === pid);
  const min = on.overview?.settings?.minRequestCoins ?? 100;
  const rate = k?.wonPerCoin ?? on.overview?.settings?.wonPerCoin ?? 10;
  const avail = k ? Math.max(0, k.balance - k.locked) : 0;
  const open = on.requests.find((r) => r.profile_id === pid && (r.status === 'pending' || r.status === 'held'));
  const fresh = on.requests.find((r) => r.profile_id === pid && !r.seen && (r.status === 'approved' || r.status === 'rejected'));
  const want = coins ?? min;
  useEffect(() => {
    if (!on.api) return;
    void on.api.ledger(pid, 40).then(setRows).catch(() => {});
  }, [on.api, pid, on.overview]);
  const request = async () => {
    if (busy || !on.api) return;
    setBusy(true); setErr('');
    try {
      await on.syncNow(); // 방금 번 코인부터 보내고
      const r = await on.api.rpc<{ ok: boolean; error?: string; min?: number; available?: number }>('request_allowance', { p_id: newId(), p_profile: pid, p_coins: want });
      if (!r.ok) setErr(r.error === 'funds' ? `코인이 모자라요(쓸 수 있는 코인 ${r.available ?? 0})` : r.error === 'pending' ? '이미 기다리는 요청이 있어요' : r.error === 'min' ? `${r.min ?? min}코인부터 요청할 수 있어요` : r.error === 'no-pin' ? '부모님이 먼저 «가족 계정 → 부모 화면»에서 PIN 을 정해야 해요' : `요청하지 못했어요(${r.error})`);
      await on.refresh();
    } catch (e) { setErr(authMessage(e)); } finally { setBusy(false); }
  };
  const cancel = async (id: string) => {
    if (!on.api || !confirm('요청을 거둘까요? 코인은 그대로 돌아와요.')) return;
    try { await on.api.rpc('cancel_request', { p_id: id }); await on.refresh(); } catch (e) { setErr(authMessage(e)); }
  };
  const seen = async (r: ServerRequest) => { try { await on.api?.rpc('mark_seen', { p_id: r.id }); await on.refresh(); } catch { /* 다음에 */ } };
  const steps = [min, min * 2, min * 5, min * 10].filter((v, i, a) => a.indexOf(v) === i);
  return (
    <div className="screen">
      <TopBar title="용돈" right={<span className="wallet-mini"><span data-testid="coins">🪙 {avail}</span></span>} />
      <div className="note small">☁️ 가족 계정과 이어져 있어요 — 코인은 서버 장부 기준이에요{on.meta.queue.length ? ` · 보낼 기록 ${on.meta.queue.length}건` : ''}{!on.online ? ' · 지금은 인터넷이 없어서 요청은 나중에' : ''}</div>
      <div className="wallet-big">
        <div><Emoji e="🪙" size={44} /><b data-testid="coin-balance">{k ? avail : '…'}</b><small>쓸 수 있는 코인</small></div>
        <div><b>{(avail * rate).toLocaleString()}원어치</b>{k && k.locked > 0 && <small data-testid="coin-locked">요청 중 {k.locked}코인</small>}</div>
      </div>
      {fresh && (
        <div className={`note ${fresh.status === 'approved' ? 'good' : 'warn'}`} data-testid="request-result">
          {fresh.status === 'approved' ? `🎉 ${won(fresh.paid_won ?? fresh.won)} 용돈이 승인됐어요!` : '요청이 이번엔 거절됐어요.'}
          {fresh.message && <div className="bubble who-B">{fresh.message}</div>}
          <Btn variant="soft" onClick={() => void seen(fresh)}>확인</Btn>
        </div>
      )}
      {open ? (
        <section className="card req pending" data-testid="pending">
          <h3>{open.status === 'held' ? '⏸️ 보류 중' : '⏳ 부모님 폰으로 보냈어요'}</h3>
          <p><b>{open.coins}코인 → {won(open.won)}</b></p>
          {open.message && <div className="bubble who-B">{open.message}</div>}
          <Btn variant="ghost" onClick={() => void cancel(open.id)} data-testid="cancel-request">요청 거두기</Btn>
        </section>
      ) : (
        <section className="card">
          <h3>💌 용돈 요청하기</h3>
          <div className="chips">
            {steps.map((v) => <button key={v} className={`chip big ${want === v ? 'on' : ''}`} onClick={() => setCoins(v)} disabled={v > avail}>{v}코인</button>)}
          </div>
          <div className="row center"><b className="big">{want}코인 = {won(want * rate)}</b></div>
          <Btn big onClick={() => void request()} disabled={busy || !on.online || avail < min || want > avail} data-testid="request">{busy ? '보내는 중…' : '부모님께 요청하기'}</Btn>
          {avail < min && <p className="muted small">{min}코인부터 요청할 수 있어요. 오늘의 모험을 끝내면 코인이 생겨요!</p>}
        </section>
      )}
      {err && <div className="note warn">{err}</div>}
      <section className="card">
        <h3>📒 장부</h3>
        {rows ? <ServerLedgerList rows={rows} /> : <p className="muted small">불러오는 중…</p>}
      </section>
      <div className="center"><Btn variant="ghost" onClick={() => go('#/family/parent')} data-testid="to-parent">🔒 부모 화면</Btn></div>
      {profile && <p className="muted small center">{profile.name}의 진도는 이 기기와 서버에 함께 저장돼요.</p>}
    </div>
  );
}

// 부모 모드 — PIN(PBKDF2+솔트, 실패 잠금, 복구 코드) · 용돈 승인/보류/거절/일부·다음 주로 · 아이별 리포트·학년·환율·상한·월드·정정 ·
// 설정 · 시계 재설정 · 장부(+감사) · 백업·초기화. 부모 화면을 떠나거나 앱이 가려지거나 2분 동안 손대지 않으면 다시 잠긴다.
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../ui/store';
import { Btn, Emoji, TopBar } from '../ui/kit';
import { go } from '../ui/router';
import { useOnline } from '../online/OnlineProvider';
import { makePinRecord, verifyPin, PIN_RE, setPin, isLegacyPin, guardFail, guardLocked, guardOk, guardWaitMs, makeRecoveryCode, makeRecoveryRecord, verifyRecovery } from '../engine/pin';
import { decide, paidThisWeek, payoutCapFor, payoutRoom, rateFor, checkReceipt, defaultPayoutCap, isOpen, AllowanceError, type Decision, type DecideOpts } from '../engine/allowance';
import { weeklyReport } from '../engine/report';
import { balance, available, addCorrection, appendLedger, auditLedger, typeLabel, reasonLabel, COIN } from '../engine/wallet';
import { resetClock } from '../engine/clock';
import { updateProfile, getProfile } from '../engine/profile';
import { WORLDS } from '../engine/bank';
import { unlockedWorlds } from '../engine/progress';
import { exportBackup, importBackup, freshState, PROFILE_RANGE, SETTING_RANGE } from '../engine/store';
import { dayKey } from '../engine/time';
import type { AppState, Settings } from '../engine/types';

export const PARENT_IDLE_MS = 2 * 60 * 1000;
/** PIN 을 맞힌 순간의 «지난번 이후 실패 수» — 부모 화면 위에 한 번 보여 준다 */
let failNotice = 0;

export function Parent() {
  const { parentOk } = useStore();
  return parentOk ? <ParentPanel /> : <PinGate />;
}

const fmtDate = (iso?: string) => { const d = iso ? new Date(iso) : null; return d && !Number.isNaN(d.getTime()) && d.getFullYear() > 1970 ? d.toLocaleDateString('ko-KR') : '모름'; };

/** PIN 문 — 처음이면 정하기(+복구 코드 한 번 보여 줌), 아니면 확인. onOk 를 주면 부모 모드 대신 그 일만 연다(새 친구 만들기 등). */
export function PinGate({ onOk, title = '부모 모드', back = '#/', why }: { onOk?: () => void; title?: string; back?: string; why?: string }) {
  const { state, update, setParentOk } = useStore();
  const [pin, setPinText] = useState('');
  const [pin2, setPin2] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'pin' | 'recover'>('pin');
  const [shown, setShown] = useState<string | null>(null); // 새 복구 코드(한 번만)
  const setup = !state.pin;
  const ok = () => { if (onOk) onOk(); else setParentOk(true); };
  const locked = () => {
    const g = state.pinGuard;
    if (!guardLocked(g, Date.now())) return false;
    setErr(`잠시 잠겼어요 — ${Math.ceil(guardWaitMs(g, Date.now()) / 1000)}초 뒤에 다시`);
    return true;
  };
  const fail = (msg: string) => {
    const s = update((st) => ({ ...st, pinGuard: guardFail(st.pinGuard, Date.now()) }));
    setPinText(''); setCode('');
    setErr(guardLocked(s.pinGuard, Date.now()) ? `${s.pinGuard.fails}번 틀렸어요 — ${Math.ceil(guardWaitMs(s.pinGuard, Date.now()) / 1000)}초 동안 잠겨요` : msg);
  };
  const submit = async () => {
    if (busy) return;
    setErr('');
    if (setup || mode === 'recover') {
      if (!PIN_RE.test(pin)) { setErr('새 PIN 은 숫자 4–6자리'); return; }
      if (pin !== pin2) { setErr('두 번 적은 PIN 이 달라요'); return; }
    }
    setBusy(true);
    try {
      if (setup) {
        const fresh = makeRecoveryCode();
        const rec = { ...(await makePinRecord(pin)), recovery: await makeRecoveryRecord(fresh) };
        update((s) => setPin(s, rec, new Date(), 'set'));
        setShown(fresh);
        return;
      }
      if (locked()) return;
      if (mode === 'recover') {
        if (!(await verifyRecovery(code, state.pin?.recovery))) { fail('복구 코드가 달라요'); return; }
        const fresh = makeRecoveryCode();
        const rec = { ...(await makePinRecord(pin)), recovery: await makeRecoveryRecord(fresh) };
        update((s) => setPin(s, rec, new Date(), 'recover'));
        setShown(fresh);
        return;
      }
      if (await verifyPin(pin, state.pin)) {
        failNotice = state.pinGuard.sinceOk;
        const upgrade = isLegacyPin(state.pin) ? await makePinRecord(pin) : null;
        update((s) => {
          const t = { ...s, pinGuard: guardOk(s.pinGuard) };
          return upgrade ? setPin(t, upgrade, new Date(), 'upgrade') : t;
        });
        ok();
      } else fail('PIN 이 달라요');
    } finally { setBusy(false); }
  };
  if (shown) return (
    <div className="screen parent">
      <TopBar title={title} back={null} right={<span />} />
      <div className="form narrow">
        <Emoji e="🗝️" size={56} />
        <p><b>복구 코드</b> — PIN 을 잊었을 때 딱 한 번 쓰는 코드예요. 지금 종이에 적어 두세요. 다시 보여 주지 않아요(기기에는 암호화된 값만 남아요).</p>
        <div className="big center" data-testid="recovery-code" style={{ fontFamily: 'monospace', fontSize: 24, letterSpacing: 2 }}>{shown}</div>
        <Btn big onClick={() => { setShown(null); ok(); }} data-testid="recovery-ok">적어 뒀어요</Btn>
      </div>
    </div>
  );
  return (
    <div className="screen parent">
      <TopBar title={title} back={back} right={<span />} />
      <div className="form narrow">
        <Emoji e="🔒" size={56} />
        {why && <p className="note">{why}</p>}
        <p>{setup ? '처음이에요. 부모 PIN(숫자 4–6자리)을 정해 주세요. 이 기기 안에만 «암호화된 값»으로 저장돼요.' : mode === 'recover' ? '복구 코드와 새 PIN 을 적어 주세요.' : 'PIN 을 입력해 주세요.'}</p>
        {mode === 'recover' && <input autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} placeholder="복구 코드(예: ABCD-EFGH-JKMN)" data-testid="recovery-input" />}
        <input type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} onChange={(e) => setPinText(e.target.value.replace(/\D/g, ''))} placeholder={setup || mode === 'recover' ? '새 PIN' : 'PIN'} data-testid="pin" onKeyDown={(e) => e.key === 'Enter' && submit()} />
        {(setup || mode === 'recover') && <input type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} placeholder="PIN 한 번 더" data-testid="pin2" />}
        {err && <div className="note warn">{err}</div>}
        <Btn big onClick={submit} disabled={busy} data-testid="pin-ok">{setup ? 'PIN 정하기' : mode === 'recover' ? '새 PIN 으로' : '열기'}</Btn>
        {!setup && state.pin?.recovery && (
          <Btn variant="ghost" onClick={() => { setMode(mode === 'pin' ? 'recover' : 'pin'); setErr(''); setPinText(''); setPin2(''); }}>{mode === 'pin' ? 'PIN 을 잊었어요' : 'PIN 으로 열기'}</Btn>
        )}
      </div>
    </div>
  );
}

type Tab = 'req' | 'kids' | 'set' | 'ledger' | 'backup';

function ParentPanel() {
  const { state, setParentOk, clock } = useStore();
  const pending = state.requests.filter(isOpen).length;
  const [tab, setTab] = useState<Tab>('req');
  const [notice, setNotice] = useState(failNotice);
  const lastActive = useRef(Date.now());
  // 2분 동안 손대지 않으면 잠근다(아이에게 폰을 돌려주고 잊어도)
  useEffect(() => {
    failNotice = 0;
    const touch = () => { lastActive.current = Date.now(); };
    const evs = ['pointerdown', 'keydown', 'scroll'] as const;
    evs.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const t = setInterval(() => {
      if (Date.now() - lastActive.current > PARENT_IDLE_MS) { setParentOk(false); go('#/'); }
    }, 5000);
    return () => { evs.forEach((e) => window.removeEventListener(e, touch)); clearInterval(t); };
  }, [setParentOk]);
  return (
    <div className="screen parent">
      <TopBar title="👨 부모 모드" back={null} right={<Btn variant="ghost" onClick={() => { setParentOk(false); go('#/'); }} data-testid="parent-exit">잠그기</Btn>} />
      {notice > 0 && <div className="note warn">🔐 지난번 이후 PIN 실패 {notice}회가 있었어요. <Btn variant="ghost" onClick={() => setNotice(0)}>확인</Btn></div>}
      {!clock.ok && <ClockWarn />}
      <FamilyLinkNote />
      <div className="tabs scroll">
        {([['req', `💌 요청${pending ? ` ${pending}` : ''}`], ['kids', '👧 아이별'], ['set', '⚙️ 설정'], ['ledger', '📒 장부'], ['backup', '💾 백업']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} data-testid={`ptab-${k}`}>{l}</button>
        ))}
      </div>
      {tab === 'req' && <Requests />}
      {tab === 'kids' && <Kids />}
      {tab === 'set' && <SettingsForm />}
      {tab === 'ledger' && <Ledger />}
      {tab === 'backup' && <Backup />}
    </div>
  );
}

/** 가족 계정과 이어진 기기면 — 용돈 요청·돈 규칙은 서버(«가족 계정 → 부모 화면»)에서 */
function FamilyLinkNote() {
  const on = useOnline();
  if (on.status !== 'signedIn') return <div className="small muted">👨‍👩‍👧 여러 기기·부모 폰으로 쓰려면 <a href="#/family" onClick={(e) => { e.preventDefault(); go('#/family'); }}>가족 계정</a>(선택)</div>;
  return (
    <div className="note" data-testid="family-link-note">
      ☁️ 가족 계정({on.email})에 로그인한 기기예요.{on.meta.linked ? ' 이어진 아이의 용돈 요청·잔액·돈 규칙은 «가족 계정 → 부모 화면»에서 다뤄요(여기 장부는 이 기기의 기록).' : ''}
      <Btn variant="soft" onClick={() => go('#/family/parent')}>부모 화면{on.pendingCount ? ` (${on.pendingCount})` : ''}</Btn>
    </div>
  );
}

function ClockWarn() {
  const { state, update, clock } = useStore();
  return (
    <div className="note warn" data-testid="clock-warn">
      ⏰ 기기 시계가 이상해요({clock.reason === 'server' ? '인터넷 시각과 2시간 넘게 달라요' : `전에 본 시각 ${new Date(state.clock.maxAt).toLocaleString('ko-KR')}보다 이르게 돌아갔어요`}).
      코인·승인이 멈춰 있어요. 시계를 바로 맞춘 뒤 눌러 주세요.
      <Btn variant="soft" onClick={() => { if (confirm(`지금 기기 시각(${new Date().toLocaleString('ko-KR')})이 맞나요? 기준을 지금으로 바꾸고 장부에 기록해요.`)) update((s) => resetClock(s, new Date())); }} data-testid="clock-reset">시계 재설정</Btn>
    </div>
  );
}

function Requests() {
  const { state, update, clock } = useStore();
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [err, setErr] = useState('');
  const [receipt, setReceipt] = useState('');
  const [openIssues, setOpenIssues] = useState(false);
  const now = new Date();
  const list = state.requests.filter(isOpen);
  const done = state.requests.filter((r) => !isOpen(r)).slice(-8).reverse();
  const issues = auditLedger(state, now);
  const act = (id: string, d: Decision, opts?: DecideOpts, message?: string) => {
    setErr('');
    try { update((s) => decide(s, id, d, message ?? msg[id] ?? '', new Date(), opts)); }
    catch (e) { setErr(e instanceof AllowanceError ? e.message : String(e)); }
  };
  const rc = receipt.trim() ? checkReceipt(state, receipt) : null;
  return (
    <div className="pad">
      <div className="muted small">이 기기 날짜 <b>{dayKey(now)}</b> {now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} · 시계 {clock.ok ? '정상' : '⚠️ 이상'} · PIN 설정일 {fmtDate(state.pin?.setAt)}</div>
      {err && <div className="note warn">{err}</div>}
      {list.length === 0 && <p className="muted">기다리는 요청이 없어요.</p>}
      {list.map((r) => {
        const p = getProfile(state, r.profileId);
        const rep = weeklyReport(state, r.profileId, now);
        const rateNow = rateFor(state, r.profileId);
        const cap = payoutCapFor(state, r.profileId);
        const paid = paidThisWeek(state, now, r.profileId);
        const room = payoutRoom(state, r.profileId, now);
        const partCoins = Math.min(r.coins, Math.floor(room / (r.rate || 1)));
        const mine = issues.filter((x) => !x.pid || x.pid === r.profileId);
        return (
          <section key={r.id} className="card req" data-testid="parent-req">
            <h3>{p?.avatar} {p?.name ?? '?'} · {r.coins}코인 → <b>{r.won.toLocaleString()}원</b> {r.status === 'held' && <span className="chip">보류 중</span>}</h3>
            <div className="small muted">요청 {new Date(r.createdAt).toLocaleString('ko-KR')} · 프로필 만든 날 {fmtDate(p?.createdAt)}</div>
            {mine.length > 0 && (
              <div className="note warn" style={{ color: '#c92a2a' }} data-testid="audit-warn">
                🚩 장부 이상 {mine.length}건 <Btn variant="ghost" onClick={() => setOpenIssues(!openIssues)}>{openIssues ? '접기' : '자세히'}</Btn>
                {openIssues && <ul className="small">{mine.slice(0, 20).map((x, k) => <li key={k}>{x.msg}</li>)}</ul>}
              </div>
            )}
            <div className="mini-report">
              <span>📅 학습일 {rep.studyDays}/7</span><span>🌱 새로 익힘 {rep.learned}</span><span>🎯 정답률 {Math.round(rep.accuracy * 100)}%</span><span>⏱ {rep.minutes}분</span>
            </div>
            <div className="small">이번 주 {p?.name} 지급 {paid.toLocaleString()}원 / 상한 {cap.toLocaleString()}원</div>
            {r.rate !== rateNow && <div className="note small">요청 당시 1코인 = {r.rate}원 · 지금 {rateNow}원 → 지금 환율이면 {Math.round(r.coins * rateNow).toLocaleString()}원</div>}
            <input placeholder="한 줄 메시지(선택)" value={msg[r.id] ?? ''} onChange={(e) => setMsg({ ...msg, [r.id]: e.target.value })} maxLength={120} data-testid="req-msg" />
            <div className="row wrap">
              <Btn variant="ok" onClick={() => act(r.id, 'approve')} disabled={r.won > room} data-testid="approve">승인{r.rate !== rateNow ? `(당시 환율)` : ''}</Btn>
              {r.rate !== rateNow && <Btn variant="soft" onClick={() => act(r.id, 'approve', { reprice: true })}>지금 환율로 승인</Btn>}
              {r.won > room && partCoins > 0 && <Btn variant="soft" onClick={() => act(r.id, 'approve', { coins: partCoins })}>일부만({partCoins}코인 = {Math.round(partCoins * r.rate).toLocaleString()}원)</Btn>}
              {r.status !== 'held' && <Btn variant="soft" onClick={() => act(r.id, 'hold', undefined, msg[r.id] || (r.won > room ? '다음 주에 줄게요' : ''))}>{r.won > room ? '다음 주로' : '보류'}</Btn>}
              <Btn variant="danger" onClick={() => act(r.id, 'reject')}>거절</Btn>
            </div>
            {r.won > room && <div className="muted small">이번 주 상한까지 {room.toLocaleString()}원 남았어요</div>}
          </section>
        );
      })}
      <h4>📨 받은 요청서 확인</h4>
      <p className="muted small">메신저로 받은 요청서 글을 붙여 넣으면 «장부 #번호 · 해시»가 이 기기 장부와 맞는지 봐요.</p>
      <textarea rows={2} value={receipt} onChange={(e) => setReceipt(e.target.value)} placeholder="받은 요청서 글" />
      {rc && <div className={`note ${rc === 'ok' ? 'good' : 'warn'}`}>{rc === 'ok' ? '✅ 이 기기 장부와 맞아요' : rc === 'mismatch' ? '⚠️ 이 기기 장부와 달라요(장부가 바뀌었거나 다른 기기)' : '«장부 #번호 · 해시» 줄을 찾지 못했어요'}</div>}
      {done.length > 0 && <h4>최근 처리</h4>}
      {done.map((r) => (
        <div key={r.id} className="small">
          {getProfile(state, r.profileId)?.name} · {r.coins}코인 · {r.status === 'approved' ? `✅ 승인 ${(r.paidWon ?? r.won).toLocaleString()}원${r.paidCoins && r.paidCoins < r.coins ? `(${r.paidCoins}코인만)` : ''}` : r.status === 'cancelled' ? '↩️ 아이가 거둠' : '❌ 거절'}{r.message ? ` · «${r.message}»` : ''}{r.deviceDay ? ` · ${r.deviceDay}` : ''}
        </div>
      ))}
    </div>
  );
}

function Kids() {
  const { state, update, bank } = useStore();
  const [corr, setCorr] = useState<Record<string, { coins: string; note: string }>>({});
  const [err, setErr] = useState('');
  const now = new Date();
  if (!state.profiles.length) return <p className="pad muted">아이 프로필이 없어요.</p>;
  const setNum = (pid: string, key: 'wonPerCoin' | 'payoutCapWon', v: string) => {
    const [min, max] = PROFILE_RANGE[key];
    const n = Number(v);
    update((s) => updateProfile(s, pid, (x) => {
      const y = { ...x };
      if (v.trim() === '' || !Number.isFinite(n)) delete y[key];
      else y[key] = Math.max(min, Math.min(max, Math.round(n)));
      return y;
    }));
  };
  return (
    <div className="pad">
      {err && <div className="note warn">{err}</div>}
      {state.profiles.map((p) => {
        const rep = weeklyReport(state, p.id, now);
        const max = Math.max(1, ...rep.days.map((d) => d.answered));
        const open = unlockedWorlds(p, bank);
        const c = corr[p.id] ?? { coins: '', note: '' };
        return (
          <section key={p.id} className="card" data-testid="kid-report">
            <h3>{p.avatar} {p.name} <span className="muted small">{p.grade}학년 · 시작 W{p.startWorld} · 난이도 {p.difficulty} · 만든 날 {fmtDate(p.createdAt)}</span></h3>
            <div className="mini-report">
              <span>📅 {rep.studyDays}/7일</span><span>✏️ {rep.answered}문제</span><span>🎯 {Math.round(rep.accuracy * 100)}%</span>
              <span>🌱 이번 주 익힘 {rep.learned}</span><span>📚 총 {rep.mastered}</span><span>⏱ {rep.minutes}분</span><span>🪙 +{rep.coins}</span><span>🔥 {p.streak.count}일</span>
            </div>
            <div className="week-bars">
              {rep.days.map((d) => (
                <div key={d.day} className="wb"><div className="wb-bar" style={{ height: `${(d.answered / max) * 60}px` }} title={`${d.answered}문제`} />{d.adventure ? '✅' : '·'}<small>{'일월화수목금토'[new Date(d.day + 'T12:00').getDay()]}</small></div>
              ))}
            </div>
            <div className="small">코인 잔액 {balance(state, p.id)} (쓸 수 있는 {available(state, p.id)})</div>
            <label className="row between">학년(부모가 정해요)
              <select value={p.grade} onChange={(e) => update((s) => updateProfile(s, p.id, (x) => ({ ...x, grade: Number(e.target.value) })))} data-testid="kid-grade">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => <option key={g} value={g}>{g <= 6 ? `${g}학년` : `중${g - 6}`}</option>)}
              </select>
            </label>
            <label className="row between">이 아이 환율(1코인 = ?원)
              <input type="number" min={1} max={1000} placeholder={`${state.settings.wonPerCoin}(기본)`} value={p.wonPerCoin ?? ''} onChange={(e) => setNum(p.id, 'wonPerCoin', e.target.value)} style={{ width: 100 }} />
            </label>
            <label className="row between">주간 지급 상한(원)
              <input type="number" min={0} max={1000000} step={500} placeholder={`${defaultPayoutCap(p.grade).toLocaleString()}(학년 기본)`} value={p.payoutCapWon ?? ''} onChange={(e) => setNum(p.id, 'payoutCapWon', e.target.value)} style={{ width: 120 }} />
            </label>
            <div className="label">월드 열기</div>
            <div className="chips">
              {WORLDS.map((w) => {
                const manual = p.unlocked.includes(w.no);
                const on = open.includes(w.no);
                return (
                  <button key={w.no} className={`chip ${on ? 'on' : ''}`} title={manual ? '부모가 엶' : ''}
                    onClick={() => update((s) => updateProfile(s, p.id, (x) => ({ ...x, unlocked: manual ? x.unlocked.filter((n) => n !== w.no) : [...x.unlocked, w.no] })))}>
                    {w.emoji} W{w.no}{manual ? ' 🔑' : ''}
                  </button>
                );
              })}
            </div>
            <label className="row">시작 월드
              <select value={p.startWorld} onChange={(e) => update((s) => updateProfile(s, p.id, (x) => ({ ...x, startWorld: Number(e.target.value) })))}>
                {WORLDS.map((w) => <option key={w.no} value={w.no}>W{w.no} {w.name}</option>)}
              </select>
            </label>
            <div className="muted small">학년·시작 월드 아래 월드는 별만 받고 익힘 코인은 없어요(쉬운 것 되풀이 막기).</div>
            <div className="label">코인 정정(장부에 «정정»으로 남아요)</div>
            <div className="row">
              <input type="number" placeholder="±코인" value={c.coins} onChange={(e) => setCorr({ ...corr, [p.id]: { ...c, coins: e.target.value } })} style={{ width: 90 }} />
              <input placeholder="이유" value={c.note} onChange={(e) => setCorr({ ...corr, [p.id]: { ...c, note: e.target.value } })} />
              <Btn variant="soft" onClick={() => {
                setErr('');
                try { update((s) => addCorrection(s, p.id, Math.trunc(Number(c.coins)), c.note, new Date())); setCorr({ ...corr, [p.id]: { coins: '', note: '' } }); }
                catch (e) { setErr((e as Error).message); }
              }}>기록</Btn>
            </div>
            <div className="row">
              <Btn variant="danger" onClick={() => {
                if (!confirm(`${p.name}의 학습 기록(복습·펫·별)을 지울까요? 코인 장부와 «이미 코인을 받은 단어» 목록은 남아요(다시 익혀도 코인은 다시 안 나와요).`)) return;
                update((s) => updateProfile(s, p.id, (x) => ({ ...x, srs: {}, stats: {}, stars: 0, starsTotal: 0, pet: { ...x.pet, xp: 0 }, badges: [], bests: {}, placementDone: false, streak: { count: 0, best: 0 } })));
              }}>학습 기록 초기화</Btn>
              <Btn variant="danger" onClick={() => {
                if (!confirm(`${p.name} 프로필을 지울까요? (장부 기록은 남아요)`)) return;
                update((s) => ({ ...s, profiles: s.profiles.filter((x) => x.id !== p.id), activeId: s.activeId === p.id ? undefined : s.activeId }));
              }}>프로필 삭제</Btn>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/**
 * 숫자 칸 — 치는 동안은 글자 그대로 두고(지우고 «20»을 치면 «120»이 되던 문제), 칸을 떠나거나 Enter 일 때 범위로 맞춰 저장한다.
 */
export function NumField({ value, min, max, step = 1, testid, onCommit, width = 100 }: { value: number; min: number; max: number; step?: number; testid?: string; onCommit: (v: number) => void; width?: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const v = Number(draft);
    if (draft.trim() !== '' && Number.isFinite(v)) onCommit(Math.max(min, Math.min(max, Math.round(v))));
    setDraft(null);
  };
  return (
    <input type="number" inputMode="numeric" min={min} max={max} step={step} value={draft ?? String(value)} data-testid={testid} style={{ width }}
      onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { commit(); (e.target as HTMLInputElement).blur(); } }} />
  );
}

function SettingsForm() {
  const { state, update, clock } = useStore();
  const s = state.settings;
  const [curPin, setCurPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [msg, setMsg] = useState('');
  const pending = state.requests.filter(isOpen).length;
  const set = (patch: Partial<Settings>) => update((st) => ({ ...st, settings: { ...st.settings, ...patch } }));
  const num = (label: string, key: keyof typeof SETTING_RANGE, step = 1, unit = '') => {
    const [min, max] = SETTING_RANGE[key];
    return (
      <label className="row between">{label}
        <span><NumField value={s[key]} min={min} max={max} step={step} testid={`set-${key}`} onCommit={(v) => set({ [key]: v } as Partial<Settings>)} /> {unit}</span>
      </label>
    );
  };
  return (
    <div className="pad form">
      {num('1코인 =', 'wonPerCoin', 1, '원')}
      {pending > 0 && <div className="note warn small">기다리는 요청 {pending}건은 «요청 당시 환율»로 승인돼요. 바꾼 환율로 주려면 승인할 때 «지금 환율로 승인».</div>}
      <div className="muted small">→ {s.minRequestCoins}코인 = {(s.minRequestCoins * s.wonPerCoin).toLocaleString()}원(아이별 환율은 «아이별»에서)</div>
      {num('요청 최소 단위', 'minRequestCoins', 10, '코인')}
      <div className="muted small">💡 «용돈 날»(예: 일요일 저녁)을 정해 그때 한 번에 요청하게 하면 좋아요.</div>
      {num('익힘 코인 하루 상한', 'dailyCoinCap', 5, '코인')}
      <div className="muted small">→ 익힘 코인 하루 최대 {s.dailyCoinCap}코인 = {(s.dailyCoinCap * s.wonPerCoin).toLocaleString()}원 · 그 밖에 완주 {COIN.adventure}·복습 완료 {COIN.reviewDone}(하루 한 번), 주간 도전 {COIN.weekly}(주 한 번), 7일 연속 {COIN.streak7}</div>
      <div className="muted small">주간 지급 상한은 아이마다(«아이별» — 학년 기본 6학년 {defaultPayoutCap(6).toLocaleString()}원 · 3학년 {defaultPayoutCap(3).toLocaleString()}원)</div>
      {num('하루 권장 시간', 'recommendedMinutes', 5, '분')}
      {num('가족 퀘스트 목표', 'familyGoalStars', 50, '별')}
      <label className="toggle"><input type="checkbox" checked={s.nightLock.enabled} onChange={(e) => set({ nightLock: { ...s.nightLock, enabled: e.target.checked } })} /> 밤 시간 잠금(놀이 잠금, 복습은 가능)</label>
      <label className="row between">시작 <input type="time" value={s.nightLock.start} onChange={(e) => set({ nightLock: { ...s.nightLock, start: e.target.value } })} /></label>
      <label className="row between">끝 <input type="time" value={s.nightLock.end} onChange={(e) => set({ nightLock: { ...s.nightLock, end: e.target.value } })} /></label>
      <label className="toggle"><input type="checkbox" checked={s.sound} onChange={(e) => set({ sound: e.target.checked })} /> 효과음</label>
      <div className="label">기기 시계</div>
      <div className="small">지금 {new Date().toLocaleString('ko-KR')} · {clock.ok ? '정상' : '⚠️ 이상'}{state.clock.anomalies.length ? ` · 이상 기록 ${state.clock.anomalies.length}건(마지막 ${new Date(state.clock.anomalies[state.clock.anomalies.length - 1].at).toLocaleString('ko-KR')})` : ''}</div>
      <Btn variant="soft" onClick={() => { if (confirm(`지금 기기 시각(${new Date().toLocaleString('ko-KR')})이 맞나요? 기준을 지금으로 바꾸고 장부에 기록해요.`)) update((st) => resetClock(st, new Date())); }}>시계 재설정</Btn>
      <div className="label">PIN 바꾸기</div>
      <div className="row">
        <input type="password" inputMode="numeric" maxLength={6} value={curPin} onChange={(e) => setCurPin(e.target.value.replace(/\D/g, ''))} placeholder="지금 PIN" data-testid="cur-pin" />
        <input type="password" inputMode="numeric" maxLength={6} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} placeholder="새 PIN" />
        <Btn variant="soft" onClick={async () => {
          if (guardLocked(state.pinGuard, Date.now())) { setMsg('잠시 잠겼어요 — 나중에 다시'); return; }
          if (!(await verifyPin(curPin, state.pin))) { update((st) => ({ ...st, pinGuard: guardFail(st.pinGuard, Date.now()) })); setCurPin(''); setMsg('지금 PIN 이 달라요'); return; }
          if (!PIN_RE.test(newPin)) { setMsg('새 PIN 은 숫자 4–6자리'); return; }
          const rec = await makePinRecord(newPin);
          update((st) => setPin(st, rec, new Date(), 'change'));
          setCurPin(''); setNewPin(''); setMsg('PIN 을 바꿨어요(장부에 기록)');
        }}>바꾸기</Btn>
      </div>
      {msg && <div className="note">{msg}</div>}
    </div>
  );
}

function Ledger() {
  const { state } = useStore();
  const [who, setWho] = useState('');
  const rows = state.ledger.filter((e) => !who || e.profileId === who || (e.type === 'audit' && !e.profileId)).slice().reverse();
  const name = (id: string) => (id ? getProfile(state, id)?.name ?? '(지운 프로필)' : '—');
  const issues = auditLedger(state, new Date());
  return (
    <div className="pad">
      <p className="muted small">장부는 지울 수 없어요. 고칠 일이 있으면 «아이별 → 코인 정정»으로 새 줄을 남겨요. 줄마다 앞 줄을 잇는 확인 값이 붙어 있어 손으로 고치면 드러나요.</p>
      {issues.length > 0 && (
        <div className="note warn" style={{ color: '#c92a2a' }} data-testid="ledger-audit">🚩 장부 이상 {issues.length}건
          <ul className="small">{issues.slice(0, 30).map((x, k) => <li key={k}>{x.msg}</li>)}</ul>
        </div>
      )}
      <div className="chips">
        <button className={`chip ${!who ? 'on' : ''}`} onClick={() => setWho('')}>모두</button>
        {state.profiles.map((p) => <button key={p.id} className={`chip ${who === p.id ? 'on' : ''}`} onClick={() => setWho(p.id)}>{p.avatar} {p.name}</button>)}
      </div>
      <table className="table" data-testid="ledger">
        <thead><tr><th>#</th><th>날짜</th><th>아이</th><th>종류</th><th>코인</th><th>원</th><th>메모</th></tr></thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.seq} data-type={e.type}>
              <td title={e.h}>{e.seq}</td><td>{e.day.slice(5)}</td><td>{name(e.profileId)}</td>
              <td>{e.type === 'earn' ? reasonLabel[e.reason ?? ''] ?? typeLabel.earn : typeLabel[e.type]}</td>
              <td className={e.coins < 0 ? 'neg' : 'pos'}>{e.type === 'audit' ? '' : `${e.coins > 0 ? '+' : ''}${e.coins}`}</td>
              <td>{e.won ? e.won.toLocaleString() : ''}</td><td>{e.note ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="muted">기록이 없어요.</p>}
      <div className="small">지급 합계 {state.ledger.filter((e) => e.type === 'payout' && (!who || e.profileId === who)).reduce((a, e) => a + (e.won ?? 0), 0).toLocaleString()}원</div>
    </div>
  );
}

function Backup() {
  const { state, replace, setParentOk } = useStore();
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const code = exportBackup(state);
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([code], { type: 'application/json' }));
    a.download = `english-quest-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const restore = (t: string) => {
    try {
      const s: AppState = importBackup(t, state);
      // 가져오기 전에 보여 준다 — 아이별 잔액과 장부 이상
      const bal = s.profiles.map((p) => `${p.name} ${balance(s, p.id)}코인`).join(' · ') || '프로필 없음';
      const iss = auditLedger(s, new Date()).length;
      if (!confirm(`백업(프로필 ${s.profiles.length}개 · 장부 ${s.ledger.length}줄)\n잔액: ${bal}${iss ? `\n⚠️ 장부 이상 ${iss}건` : ''}\n${!JSON.parse(t).state?.pin && state.pin ? '백업에 PIN 이 없어 이 기기 PIN 을 그대로 써요.\n' : ''}지금 기록을 이 백업으로 바꿀까요?`)) return;
      const now = new Date();
      replace(appendLedger(s, { at: now.toISOString(), day: dayKey(now), profileId: '', type: 'audit', coins: 0, note: '백업 가져옴' }));
      setMsg('백업을 불러왔어요');
    } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <div className="pad form">
      <h3>💾 백업 코드 내보내기</h3>
      <p className="muted small">기기를 바꾸거나 브라우저 기록을 지우기 전에 받아 두세요. 서버로 보내지 않아요.</p>
      <div className="row">
        <Btn onClick={download}>파일로 받기</Btn>
        <Btn variant="soft" onClick={async () => { try { await navigator.clipboard.writeText(code); setMsg('복사했어요'); } catch { setMsg('복사가 안 되면 아래 칸을 길게 눌러 복사해요'); } }}>복사</Btn>
      </div>
      <textarea readOnly value={code} rows={3} onFocus={(e) => e.currentTarget.select()} />
      <h3>📥 가져오기</h3>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="백업 코드를 붙여 넣어요" />
      <div className="row">
        <Btn variant="soft" onClick={() => restore(text)} disabled={!text.trim()}>붙여 넣은 코드로</Btn>
        <label className="btn btn-ghost">파일 고르기<input type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) restore(await f.text()); }} /></label>
      </div>
      {msg && <div className="note">{msg}</div>}
      <h3>🧨 모두 초기화</h3>
      <Btn variant="danger" onClick={() => {
        if (prompt('모든 프로필·장부·설정·PIN 을 지워요. 계속하려면 «초기화» 라고 적어 주세요') !== '초기화') return;
        replace(freshState()); setParentOk(false); go('#/');
      }}>모두 지우기</Btn>
    </div>
  );
}

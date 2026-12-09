// 상점(별) · 용돈(코인 → 원화 요청 · 장부).
import { useState } from 'react';
import { useStore } from '../ui/store';
import { Btn, Emoji, TopBar, Modal } from '../ui/kit';
import { SHOP, buy, equip, shopItem } from '../engine/shop';
import { updateProfile } from '../engine/profile';
import { dayKey } from '../engine/time';
import { balance, available, ledgerOf, typeLabel, reasonLabel, cappedOn } from '../engine/wallet';
import { createRequest, cancelRequest, openRequest, toWon, rateFor, requestText, AllowanceError } from '../engine/allowance';
import { petEmoji } from '../engine/pet';
import { sfx } from '../ui/sfx';
import { go } from '../ui/router';
import { useOnline } from '../online/OnlineProvider';
import { MoneyOnline } from './Family';

export function Shop() {
  const { profile, update } = useStore();
  const [msg, setMsg] = useState<string | null>(null);
  if (!profile) return null;
  const doBuy = (id: string) => {
    let res: ReturnType<typeof buy> | null = null;
    update((s) => updateProfile(s, profile.id, (p) => { res = buy(p, id, dayKey(new Date())); return res.profile; }));
    const r = res as ReturnType<typeof buy> | null;
    if (!r?.ok) { sfx.wrong(); setMsg(r?.reason === 'stars' ? '별이 조금 모자라요. 놀이터에서 모아 봐요! ⭐' : '이미 가지고 있어요'); return; }
    sfx.coin();
    const it = shopItem(id)!;
    setMsg(it.kind === 'food' ? (r.evolved ? `✨ ${profile.pet.name}가 자랐어요!` : `${it.emoji} 냠냠! 맛있어요`) : `${it.emoji} ${it.name}을(를) 샀어요!`);
  };
  const wear = (id: string | undefined, slot: 'hat' | 'theme') => update((s) => updateProfile(s, profile.id, (p) => equip(p, id, slot)));
  return (
    <div className="screen">
      <TopBar title="상점" />
      <div className="note">⭐ 별로만 사요. 🪙 코인은 용돈이라 여기서 쓰지 않아요.</div>
      <div className="island small"><Emoji e={petEmoji(profile.pet)} size={64} className="bob" /><b>⭐ {profile.stars}</b></div>
      {(['food', 'hat', 'theme'] as const).map((k) => (
        <section key={k}>
          <h3 className="shelf-h">{k === 'food' ? '🍪 펫 간식' : k === 'hat' ? '🎩 모자' : '🎨 테마 색'}</h3>
          <div className="shop">
            {SHOP.filter((i) => i.kind === k).map((i) => {
              const owned = i.kind !== 'food' && (profile.inventory.includes(i.id) || i.price === 0);
              const on = (k === 'hat' && profile.equipped.hat === i.id) || (k === 'theme' && (profile.equipped.theme ?? 'theme-sky') === i.id);
              return (
                <div key={i.id} className={`shop-item ${on ? 'on' : ''}`}>
                  <Emoji e={i.emoji} size={40} />
                  <b>{i.name}</b>
                  {owned
                    ? <Btn variant={on ? 'ok' : 'soft'} onClick={() => wear(on && k === 'hat' ? undefined : i.id, k === 'hat' ? 'hat' : 'theme')}>{on ? '쓰는 중' : '쓰기'}</Btn>
                    : <Btn variant="primary" onClick={() => doBuy(i.id)} disabled={profile.stars < i.price}>⭐ {i.price}</Btn>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      {msg && <Modal onClose={() => setMsg(null)}><div className="center col"><h3>{msg}</h3><Btn onClick={() => setMsg(null)}>좋아요</Btn></div></Modal>}
    </div>
  );
}

export function Money() {
  const { profile } = useStore();
  const on = useOnline();
  // 가족 계정과 이어진 아이는 잔액·요청이 서버 기준(부모 폰으로 간다)
  if (profile && on.linkedFor(profile.id)) return <MoneyOnline pid={profile.id} />;
  return <MoneyLocal />;
}

function MoneyLocal() {
  const { profile, state, update } = useStore();
  const [coins, setCoins] = useState(state.settings.minRequestCoins);
  const [err, setErr] = useState('');
  const [made, setMade] = useState(false);
  if (!profile) return null;
  const avail = available(state, profile.id);
  /** 기다리는 요청에 묶인 코인(위 «쓸 수 있는 코인»과 윗줄 🪙 이 같은 수가 되게 따로 보인다) */
  const locked = Math.max(0, balance(state, profile.id) - avail);
  const open = openRequest(state, profile.id);
  const min = state.settings.minRequestCoins;
  const steps = [min, min * 2, min * 5, min * 10].filter((v, i, a) => a.indexOf(v) === i);
  const ledger = ledgerOf(state, profile.id).filter((e) => e.type !== 'audit').slice().reverse();
  const won = (c: number) => toWon(state, c, profile.id);
  const request = () => {
    setErr('');
    try {
      update((s) => createRequest(s, profile.id, coins, new Date()).state);
      sfx.coin();
      setMade(true);
    } catch (e) { setErr(e instanceof AllowanceError ? e.message : String(e)); }
  };
  const share = async () => {
    const r = openRequest(state, profile.id);
    if (!r) return;
    const text = requestText(state, r, profile.name);
    try {
      if (navigator.share) await navigator.share({ title: '영어 모험 용돈 요청', text });
      else { await navigator.clipboard.writeText(text); setErr('요청서를 복사했어요 — 메신저에 붙여 넣어 보내요'); }
    } catch { /* 취소 */ }
  };
  return (
    <div className="screen">
      <TopBar title="용돈" />
      <div className="wallet-big">
        <div><Emoji e="🪙" size={44} /><b data-testid="coin-balance">{avail}</b><small>쓸 수 있는 코인</small></div>
        <div><b>{won(avail).toLocaleString()}원어치</b>{locked > 0 && <small data-testid="coin-locked">요청 중 {locked}코인</small>}</div>
      </div>
      <div className="muted center small">오늘 익힘 코인 {cappedOn(state, profile.id, dayKey(new Date()))} / {state.settings.dailyCoinCap} · 1코인은 {rateFor(state, profile.id)}원이에요</div>
      {!state.pin && <div className="note warn" data-testid="no-pin">🔒 부모님이 먼저 PIN 을 정해요 — «부모 모드»에서 PIN 을 정하면 용돈을 요청할 수 있어요.</div>}

      {open ? (
        <section className="card req pending" data-testid="pending">
          <h3>{open.status === 'held' ? '⏸️ 보류 중' : '⏳ 기다리는 중'}</h3>
          <p><b>{open.coins}코인 → {open.won.toLocaleString()}원</b></p>
          {open.message && <div className="bubble who-B">{open.message}</div>}
          <Btn variant="soft" onClick={share}>📤 아빠·엄마에게 보내기</Btn>
          <p className="muted small">부모님이 이 기기에서 «부모 모드»로 승인해 주세요.</p>
          <Btn variant="ghost" onClick={() => { if (confirm('요청을 거둘까요? 코인은 그대로 돌아와요.')) update((s) => cancelRequest(s, open.id, new Date())); }} data-testid="cancel-request">요청 거두기</Btn>
        </section>
      ) : (
        <section className="card">
          <h3>💌 용돈 요청하기</h3>
          <div className="chips">
            {steps.map((v) => <button key={v} className={`chip big ${coins === v ? 'on' : ''}`} onClick={() => setCoins(v)} disabled={v > avail} data-testid={`req-${v}`}>{v}코인</button>)}
          </div>
          <div className="row center">
            <Btn variant="ghost" onClick={() => setCoins(Math.max(min, coins - min))}>－</Btn>
            <b className="big">{coins}코인 = {won(coins).toLocaleString()}원</b>
            <Btn variant="ghost" onClick={() => setCoins(Math.min(Math.max(min, avail), coins + min))}>＋</Btn>
          </div>
          <Btn big onClick={request} disabled={!state.pin || avail < min || coins > avail} data-testid="request">요청서 만들기</Btn>
          {avail < min && <p className="muted small">{min}코인부터 요청할 수 있어요. 오늘의 모험을 끝내면 코인이 생겨요!</p>}
        </section>
      )}
      {err && <div className="note">{err}</div>}
      {made && open && <div className="note good">요청서를 만들었어요! 📤 버튼으로 보내 보세요.</div>}

      <section className="card">
        <h3>📒 장부</h3>
        {ledger.length === 0 ? <p className="muted">아직 기록이 없어요.</p> : (
          <ul className="ledger" data-testid="kid-ledger">
            {ledger.slice(0, 40).map((e) => (
              <li key={e.seq} className={e.coins < 0 ? 'out' : 'in'}>
                <span>{e.day.slice(5)}</span>
                <span>{e.type === 'earn' ? reasonLabel[e.reason ?? ''] ?? '받음' : typeLabel[e.type]}{e.won ? ` ${e.won.toLocaleString()}원` : ''}{e.note && e.type !== 'earn' ? ` · ${e.note}` : ''}</span>
                <b>{e.coins > 0 ? '+' : ''}{e.coins}</b>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="center"><Btn variant="ghost" onClick={() => go('#/parent')} data-testid="to-parent">🔒 부모 모드</Btn></div>
    </div>
  );
}

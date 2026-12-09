// 내 섬 — 오늘의 모험 버튼 · 펫 · 별/코인 · 연속일 · 월드 지도 · 가족 퀘스트.
import { useEffect, useState } from 'react';
import { useStore } from '../ui/store';
import { Btn, Emoji, Bar, Modal } from '../ui/kit';
import { go } from '../ui/router';
import { available } from '../engine/wallet';
import { petEmoji, petProgress, petStage, STAGE_NAMES } from '../engine/pet';
import { liveStreak, weeklyAvailable } from '../engine/round';
import { dayKey } from '../engine/time';
import { dueIds } from '../engine/srs';
import { unlockedWorlds, worldMastery, currentWorld, WARMUP_MAX } from '../engine/progress';
import { WORLDS } from '../engine/bank';
import { dayStat } from '../engine/profile';
import { familyProgress } from '../engine/family';
import { isNightLocked, minutesToday } from '../engine/report';
import { shopItem } from '../engine/shop';
import { setRate } from '../ui/speech';
import { sfx } from '../ui/sfx';

export function Home() {
  const { profile, state, bank, update, clock } = useStore();
  const now = new Date();
  const today = dayKey(now);
  const [petPop, setPetPop] = useState(false);
  useEffect(() => { if (profile) setRate(profile.prefs.rate); }, [profile?.prefs.rate]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!profile) return null;
  const st = liveStreak(profile, today);
  const due = dueIds(profile.srs, today).filter((k) => bank.byKey.has(k)).length;
  const doneToday = !!dayStat(profile, today).adventure;
  const open = unlockedWorlds(profile, bank);
  const cur = currentWorld(profile, bank);
  const fam = familyProgress(state, now);
  const night = isNightLocked(state.settings, now);
  const mins = minutesToday(state, profile.id, now);
  const decided = state.requests.find((r) => r.profileId === profile.id && (r.status === 'approved' || r.status === 'rejected' || r.status === 'held') && r.seen === false);
  const hat = profile.equipped.hat ? shopItem(profile.equipped.hat)?.emoji : undefined;

  return (
    <div className="screen home">
      <header className="home-top">
        <button className="me" onClick={() => go('#/')} aria-label="프로필 바꾸기">
          <span className="avatar-wrap"><Emoji e={profile.avatar} size={40} />{hat && <span className="hat">{hat}</span>}</span>
          <b className="me-name">{profile.name}</b>
        </button>
        <div className="wallet-mini">
          <span className={`flame ${st.atRisk ? 'risk' : ''}`} title="연속일">🔥 {st.count}{st.shieldLeft ? ' 🛡️' : ''}</span>
          <span data-testid="stars">⭐ {profile.stars}</span>
          <span data-testid="coins">🪙 {available(state, profile.id)}</span>
        </div>
      </header>

      <div className="island">
        <button className={`pet ${petPop ? 'happy' : ''}`} onClick={() => { setPetPop(true); sfx.pop(); setTimeout(() => setPetPop(false), 600); }} aria-label="펫">
          <Emoji e={petEmoji(profile.pet)} size={88} className="bob" />
        </button>
        <div className="pet-info">
          <b>{profile.pet.name}</b> <span className="muted">{STAGE_NAMES[petStage(profile.pet.xp)]}</span>
          <Bar value={petProgress(profile.pet.xp)} color="#ffb703" label="펫 성장" />
          <span className="muted small">{profile.pet.fedDay === today ? '배불러요 😋' : '간식이 먹고 싶어요 🍪'}</span>
        </div>
      </div>

      {night && <div className="note warn">🌙 밤 시간이에요. 놀이는 쉬고, 복습만 할 수 있어요.</div>}
      {!clock.ok && <div className="note warn" data-testid="clock-warn">⏰ 기기 시계가 이상해요 — 코인은 쉬고 별은 받아요. 부모님께 «시계 재설정»을 부탁해요</div>}
      {mins >= state.settings.recommendedMinutes && <div className="note">⏰ 오늘 권장 시간({state.settings.recommendedMinutes}분)을 다 했어요. 눈도 쉬어 줘요!</div>}

      <button className={`big-cta ${doneToday ? 'done' : ''}`} onClick={() => go('#/adventure')} data-testid="adventure">
        <span className="cta-emoji">{doneToday ? '✅' : '🗺️'}</span>
        <span className="cta-text"><b>{doneToday ? '오늘의 모험 완료!' : '오늘의 모험'}</b><small>{doneToday ? (due ? `복습 ${due}개 더 할 수 있어요` : '내일 또 만나요') : `복습 ${Math.min(due, WARMUP_MAX)} · 새로 배우기 · 놀이 · 보스`}</small></span>
      </button>

      <nav className="menu">
        <MenuBtn e="🎮" t="놀이터" to="#/play" lock={night} id="m-play" />
        <MenuBtn e="📚" t="이야기" to="#/books" lock={night} id="m-books" />
        <MenuBtn e="🃏" t="도감" to="#/dex" id="m-dex" />
        <MenuBtn e="🛍️" t="상점" to="#/shop" id="m-shop" />
        <MenuBtn e="🪙" t="용돈" to="#/money" id="m-money" />
        <MenuBtn e="⚙️" t="설정" to="#/settings" id="m-settings" />
      </nav>

      {weeklyAvailable(profile, now) && (
        <button className="banner" onClick={() => go('#/weekly')}>🗓️ 일요일 주간 도전! 20문제 · 80 % 넘으면 🪙50</button>
      )}

      <section className="card">
        <h3>👨‍👩‍👧‍👦 가족 퀘스트</h3>
        <p className="muted small">이번 주 우리 가족 별 합계 {fam.goal.toLocaleString()}개 모으기 — 함께 해요!</p>
        <Bar value={fam.ratio} color="#43aa8b" />
        <div className="small">{fam.n.toLocaleString()} / {fam.goal.toLocaleString()} {fam.claimed ? '🏅 달성!' : ''} {state.family.badges ? `· 가족 배지 ${state.family.badges}개` : ''}</div>
      </section>

      <section className="card">
        <h3>🗺️ 모험 지도</h3>
        <div className="worlds">
          {WORLDS.map((w) => {
            const unlocked = open.includes(w.no);
            const m = worldMastery(profile, bank, w.no);
            return (
              <div key={w.no} className={`world ${unlocked ? '' : 'locked'} ${w.no === cur ? 'cur' : ''}`}>
                <Emoji e={unlocked ? w.emoji : '🔒'} size={30} />
                <div className="world-t"><b>W{w.no} {w.name}</b><small>{w.desc}{m.total ? ` · ${m.mastered}/${m.total}` : ' · 준비 중'}</small>
                  {unlocked && m.total > 0 && <Bar value={m.mastered / m.total} />}</div>
                {w.no === cur && <span className="here">📍</span>}
              </div>
            );
          })}
        </div>
      </section>

      {decided && (
        <Modal onClose={() => update((s) => ({ ...s, requests: s.requests.map((r) => (r.id === decided.id ? { ...r, seen: true } : r)) }))}>
          <div className="center col">
            <Emoji e={decided.status === 'approved' ? '🎉' : decided.status === 'held' ? '⏳' : '💌'} size={72} />
            <h2>{decided.status === 'approved' ? `용돈 ${(decided.paidWon ?? decided.won).toLocaleString()}원 승인!` : decided.status === 'held' ? '조금만 기다려 줘' : '이번에는 다음에'}</h2>
            {decided.message && <div className="bubble who-B"><b>아빠·엄마:</b> {decided.message}</div>}
            <Btn big onClick={() => update((s) => ({ ...s, requests: s.requests.map((r) => (r.id === decided.id ? { ...r, seen: true } : r)) }))}>확인</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function MenuBtn({ e, t, to, lock, id }: { e: string; t: string; to: string; lock?: boolean; id: string }) {
  return (
    <button className={`menu-btn ${lock ? 'locked' : ''}`} onClick={() => !lock && go(to)} data-testid={id} aria-disabled={lock}>
      <Emoji e={lock ? '🌙' : e} size={36} /><span>{t}</span>
    </button>
  );
}

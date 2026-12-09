// 시작 — 프로필 고르기 · 새 친구 만들기 · 수준 확인 퀴즈.
import { useMemo, useRef, useState } from 'react';
import { useStore } from '../ui/store';
import { Btn, Emoji, TopBar } from '../ui/kit';
import { go } from '../ui/router';
import { AVATARS, NAME_MAX, newProfile, addProfile, updateProfile } from '../engine/profile';
import { PET_KINDS, petEmoji } from '../engine/pet';
import type { PetKind } from '../engine/types';
import { buildPlacement, scorePlacement, type PlacementResult } from '../engine/progress';
import { makeRng } from '../engine/rng';
import { QuizCard } from '../games/QuizCard';
import { WORLDS } from '../engine/bank';
import { Bar } from '../ui/kit';
import { sfx } from '../ui/sfx';
import { PinGate } from './Parent';
import { useOnline } from '../online/OnlineProvider';

export function ProfilePick() {
  const { state, update, loadError } = useStore();
  const on = useOnline();
  const pickP = (id: string) => {
    const s = update((st) => ({ ...st, activeId: id }));
    const p = s.profiles.find((x) => x.id === id)!;
    go(p.placementDone ? '#/home' : '#/placement');
  };
  return (
    <div className="screen start">
      <div className="hero">
        <Emoji e="🏝️" size={72} className="bob" />
        <h1>영어 모험</h1>
        <p className="muted">English Quest</p>
      </div>
      {loadError && <div className="note warn">{loadError}</div>}
      <div className="profiles">
        {state.profiles.map((p) => (
          <button key={p.id} className="profile-card" onClick={() => pickP(p.id)} data-testid="profile">
            <Emoji e={p.avatar} size={56} />
            <b>{p.name}</b>
            <span className="muted">{p.grade}학년 · {petEmoji(p.pet)}</span>
          </button>
        ))}
        {state.profiles.length < 6 && (
          <button className="profile-card add" onClick={() => go('#/new')} data-testid="new-profile">
            <span className="plus">＋</span><b>새 친구</b>
          </button>
        )}
      </div>
      <div className="center row wrap">
        <Btn variant="ghost" onClick={() => go('#/parent')} data-testid="parent-entry">🔒 부모 모드</Btn>
        <Btn variant="ghost" onClick={() => go(on.status === 'signedIn' && on.pendingCount ? '#/family/parent' : '#/family')} data-testid="family-entry">
          👨‍👩‍👧 가족 계정{on.status === 'signedIn' && on.pendingCount > 0 && <span className="badge-dot" data-testid="pending-badge">{on.pendingCount}</span>}
        </Btn>
      </div>
    </div>
  );
}

export function NewProfile() {
  const { update, state } = useStore();
  // PIN 이 정해진 뒤에는 «새 친구»도 부모와 함께(아이가 새 프로필로 처음부터 코인을 다시 모으는 길 막기 · 학년은 부모가)
  const [allowed, setAllowed] = useState(!state.pin);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(3);
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [pet, setPet] = useState<PetKind>('dragon');
  const [petName, setPetName] = useState('');
  const [err, setErr] = useState('');
  if (!allowed) return <PinGate title="새 친구" why="새 친구는 부모님과 함께 만들어요" onOk={() => setAllowed(true)} />;
  const create = () => {
    try {
      const p = newProfile({ name, grade, avatar, pet, petName }, new Date());
      update((s) => addProfile(s, p));
      sfx.win();
      go('#/placement');
    } catch (e) { setErr((e as Error).message); }
  };
  return (
    <div className="screen">
      <TopBar title="새 친구" back="#/" right={<span />} />
      <div className="form">
        <label>이름(별명도 좋아요)
          <input value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder="예: Mina" data-testid="name" />
        </label>
        <div className="label">학년</div>
        <div className="chips">
          {[1, 2, 3, 4, 5, 6, 7].map((g) => <button key={g} className={`chip big ${grade === g ? 'on' : ''}`} onClick={() => setGrade(g)} data-testid={`grade-${g}`}>{g <= 6 ? `${g}학년` : '중학생'}</button>)}
        </div>
        <div className="label">내 얼굴</div>
        <div className="avatars">
          {AVATARS.map((a) => <button key={a} className={`avatar ${avatar === a ? 'on' : ''}`} onClick={() => setAvatar(a)} aria-label={a}><Emoji e={a} size={36} /></button>)}
        </div>
        <div className="label">함께 자랄 알 고르기</div>
        <div className="pets">
          {(Object.keys(PET_KINDS) as PetKind[]).map((k) => (
            <button key={k} className={`petpick ${pet === k ? 'on' : ''}`} onClick={() => setPet(k)}>
              <Emoji e="🥚" size={40} /><span className="muted">{PET_KINDS[k].label} → <Emoji e={PET_KINDS[k].stages[4]} size={18} /></span>
            </button>
          ))}
        </div>
        <label>펫 이름<input value={petName} maxLength={10} onChange={(e) => setPetName(e.target.value)} placeholder="몽이" /></label>
        {err && <div className="note warn">{err}</div>}
        <Btn big onClick={create} disabled={!name.trim()} data-testid="create">만들기 ✨</Btn>
      </div>
    </div>
  );
}

export function Placement() {
  const { profile, bank, update } = useStore();
  const rng = useMemo(() => makeRng(), []);
  const qs = useMemo(() => buildPlacement(bank, rng), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'result'>('intro');
  const [i, setI] = useState(0);
  const results = useRef<PlacementResult[]>([]);
  const [world, setWorld] = useState(1);
  if (!profile) return null;
  const done = (w: number) => {
    update((s) => updateProfile(s, profile.id, (p) => ({ ...p, startWorld: w, placementDone: true })));
    setWorld(w);
    setPhase('result');
  };
  if (phase === 'intro') return (
    <div className="screen">
      <TopBar title="수준 확인" back={null} right={<span />} />
      <div className="adv-intro">
        <Emoji e="🧭" size={80} className="bob" />
        <h2>{profile.name}, 어디서 시작할까?</h2>
        <p>문제 {qs.length}개를 풀면 딱 맞는 곳에서 모험을 시작해요. 몰라도 괜찮아요!</p>
        <Btn big onClick={() => setPhase('quiz')} data-testid="placement-start">시작하기</Btn>
        <Btn variant="ghost" onClick={() => done(profile.startWorld)} data-testid="placement-skip">건너뛰기(학년에 맞게)</Btn>
      </div>
    </div>
  );
  if (phase === 'result') {
    const W = WORLDS[world - 1];
    return (
      <div className="screen">
        <TopBar title="수준 확인" back={null} right={<span />} />
        <div className="adv-intro pop-in">
          <Emoji e={W.emoji} size={90} />
          <h2>W{W.no} {W.name}에서 출발!</h2>
          <p className="muted">{W.desc} · 부모님이 나중에 바꿀 수 있어요</p>
          <Btn big onClick={() => go('#/home')} data-testid="placement-go">내 섬으로 🏝️</Btn>
        </div>
      </div>
    );
  }
  const cur = qs[i];
  return (
    <div className="screen">
      <TopBar title={`수준 확인 ${i + 1}/${qs.length}`} back={null} right={<span />} />
      <Bar value={i / qs.length} />
      {cur && (
        <QuizCard q={cur.q} koHints={profile.prefs.koHints} showKo={profile.prefs.showKo} difficulty={2}
          onAnswer={(ok) => {
            results.current.push({ level: cur.level, correct: ok, sentence: cur.sentence });
            if (i + 1 >= qs.length) done(scorePlacement(results.current, profile.grade));
            else setI(i + 1);
          }} />
      )}
      <div className="center"><Btn variant="ghost" onClick={() => done(scorePlacement(results.current, profile.grade))}>여기까지 할래요</Btn></div>
    </div>
  );
}

// 화면 조각 — 배우기 카드(글자·단어·파닉스·패턴·문법), 한 판 결과.
import { useEffect, useState } from 'react';
import type { Item } from '../engine/bank';
import type { Bank } from '../engine/bank';
import type { RoundSummary } from '../engine/round';
import { Btn, Burst, Emoji, Hint, SayBtn, PicOrText } from '../ui/kit';
import { speak, speakSeq } from '../ui/speech';
import { sfx } from '../ui/sfx';
import { useStore } from '../ui/store';
import { petEmoji } from '../engine/pet';

/** 새로 배우기 — 한 장씩 넘기며 듣고 본다 */
export function LearnCards({ items, bank, onDone }: { items: Item[]; bank: Bank; onDone: () => void }) {
  const { profile } = useStore();
  const [i, setI] = useState(0);
  const it = items[i];
  useEffect(() => {
    if (!it) return;
    const t = setTimeout(() => {
      const parts: { text: string; lang: 'en' | 'ko' }[] = [];
      if (profile?.prefs.koHints && i === 0) parts.push({ text: '새로 배울 거예요. 잘 듣고 따라 해 봐요.', lang: 'ko' });
      parts.push({ text: it.say, lang: 'en' });
      if (it.word?.ex) parts.push({ text: it.word.ex.en, lang: 'en' });
      speakSeq(parts);
    }, 250);
    return () => clearTimeout(t);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!it) return null;
  const unit = it.phonics ? bank.phonics.find((u) => u.id === it.phonics) : undefined;
  return (
    <div className="learn">
      <div className="dots">{items.map((_, k) => <span key={k} className={`dot ${k <= i ? 'on' : ''}`} />)}</div>
      <div className="learn-card pop-in" key={it.id}>
        {it.type === 'letter' && it.letter && (
          <>
            <div className="letters-big"><span>{it.letter.upper}</span><span>{it.letter.lower}</span></div>
            <div className="row center gap">
              <SayBtn text={it.say} size="lg" />
              <span className="muted">이름 {it.letter.nameKo ?? it.letter.name} · 소리 {it.letter.sound}{it.letter.soundKo ? ` (${it.letter.soundKo})` : ''}</span>
            </div>
            {(it.letter.examples?.length ? it.letter.examples : it.emoji ? [{ en: it.example ?? '', ko: '', emoji: it.emoji }] : []).slice(0, 2).map((e, k) => (
              <button key={k} className="example" onClick={() => speak(e.en)}><PicOrText emoji={e.emoji} text={e.en} size={44} /><b>{e.en}</b><span>{e.ko}</span></button>
            ))}
            {it.letter.tipKo && <div className="tip">💡 {it.letter.tipKo}</div>}
          </>
        )}
        {it.type === 'word' && (
          <>
            {unit && i === 0 && <div className="unit-head">🧩 {unit.title} <span className="chips">{unit.graphemes.map((g) => <span key={g} className="chip">{g}</span>)}</span></div>}
            <PicOrText emoji={it.emoji} text={it.en} size={110} />
            <div className="word-en">{it.en} <SayBtn text={it.say} size="lg" /></div>
            <div className="word-ko">{it.ko}</div>
            {it.word?.ex && <button className="example" onClick={() => speak(it.word!.ex!.en)}>🗨️ <b>{it.word.ex.en}</b><span>{it.word.ex.ko}</span></button>}
            {unit && i === items.length - 1 && unit.sentences?.length ? (
              <div className="sentences"><div className="muted">읽어 볼까요?</div>{unit.sentences.map((s, k) => <button key={k} className="example" onClick={() => speak(s.en)}>📖 <b>{s.en}</b><span>{s.ko}</span></button>)}</div>
            ) : null}
            {unit?.tipKo && <div className="tip">💡 {unit.tipKo}</div>}
          </>
        )}
        {it.type === 'pattern' && it.pattern && (
          <>
            <div className="unit-head">💬 {it.pattern.title}</div>
            {it.pattern.frame?.length ? <div className="frame">{it.pattern.frame.map((f, k) => <div key={k}>{renderFrame(f)}</div>)}</div> : null}
            <div className="bubbles">
              {it.pattern.model.map((m, k) => (
                <button key={k} className={`bubble who-${m.who ?? (k % 2 ? 'B' : 'A')}`} onClick={() => speak(m.en)}>
                  <span className="who">{m.who ?? (k % 2 ? 'B' : 'A')}</span><b>{m.en}</b><span>{m.ko}</span>
                </button>
              ))}
            </div>
            {it.pattern.slots?.map((s) => <div key={s.name} className="slotline"><span className="chip">{s.name}</span> {s.options.map((o) => <button key={o} className="chip soft" onClick={() => speak(o)}>{o}</button>)}</div>)}
            <div className="tip">💡 {it.pattern.noteKo}</div>
          </>
        )}
        {it.type === 'grammar' && it.grammar && (
          <>
            <div className="unit-head">🏰 {it.grammar.title}</div>
            <ul className="explain">{it.grammar.explainKo.map((e, k) => <li key={k}>{e}</li>)}</ul>
            {it.grammar.examples.map((m, k) => <button key={k} className="example" onClick={() => speak(m.en)}>🗨️ <b>{m.en}</b><span>{m.ko}</span></button>)}
            {it.grammar.mistakes?.length ? (
              <div className="mistakes">
                <div className="muted">이렇게 틀리기 쉬워요</div>
                {it.grammar.mistakes.map((m, k) => (
                  <div key={k} className="mistake"><s>❌ {m.wrong}</s><b>⭕ {m.right}</b><span>{m.ko}</span></div>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
      <div className="row center">
        {i > 0 && <Btn variant="ghost" onClick={() => setI(i - 1)}>← 앞</Btn>}
        {i < items.length - 1
          ? <Btn big onClick={() => setI(i + 1)} data-testid="learn-next">다음 →</Btn>
          : <Btn big variant="ok" onClick={onDone} data-testid="learn-done">알겠어요! ✅</Btn>}
      </div>
    </div>
  );
}

function renderFrame(f: string) {
  return f.split(/(\{[^}]+\})/g).map((part, k) =>
    part.startsWith('{') ? <span key={k} className="slot-hole">{part.slice(1, -1)}</span> : <span key={k}>{part}</span>
  );
}

/** 한 판 결과 — 별·코인·새 기록·배지·펫 진화 */
export function RoundEnd({ summary, title = '잘했어요!', extra, actions }: { summary: RoundSummary; title?: string; extra?: React.ReactNode; actions: React.ReactNode }) {
  const { profile } = useStore();
  const [b, setB] = useState(0);
  useEffect(() => {
    setB(1);
    if (summary.coins) sfx.coin(); else sfx.win();
    if (summary.evolved) setTimeout(() => sfx.levelUp(), 500);
    const pct = summary.total ? Math.round((summary.correct / summary.total) * 100) : 0;
    if (profile?.prefs.koHints) setTimeout(() => speak(summary.total ? `${summary.total}개 중에 ${summary.correct}개 맞혔어요!` : '잘했어요!', { lang: 'ko' }), 300);
    void pct;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const praise = summary.total && summary.correct / summary.total >= 0.9 ? '최고예요! 🏆' : summary.total && summary.correct / summary.total >= 0.7 ? '아주 잘했어요! 🎉' : '끝까지 했어요! 💪';
  return (
    <div className="roundend pop-in" data-testid="round-end">
      <Burst trigger={b} emojis={['⭐', '🎉', '✨', '🪙']} />
      <h2>{title}</h2>
      <div className="praise">{praise}</div>
      {summary.total > 0 && <div className="score">{summary.correct} / {summary.total} 맞힘</div>}
      <div className="rewards">
        <div className="reward"><Emoji e="⭐" size={40} /><b>+{summary.stars}</b><span>별</span></div>
        {summary.coins > 0 && <div className="reward"><Emoji e="🪙" size={40} /><b>+{summary.coins}</b><span>코인</span></div>}
      </div>
      {summary.untrusted && <div className="note warn">⏰ 기기 시계가 이상해서 코인은 쉬어요(별은 받았어요). 부모님께 «시계 재설정»을 부탁해요</div>}
      {summary.coinsVoided && <div className="note warn">🐢 너무 빨리 눌렀어요. 천천히 생각하면서 해 보자! (이번 판 코인 없음)</div>}
      {summary.capped && <div className="note">오늘 코인은 다 모았어요! 별은 계속 모을 수 있어요 ⭐</div>}
      {summary.newlyMastered.length > 0 && <div className="note good">🌱 {summary.newlyMastered.length}개를 완전히 익혔어요! 도감에 카드가 생겼어요</div>}
      {summary.newBest && <div className="note good">🏅 새 기록!</div>}
      {summary.evolved && profile && <div className="note good evolve">✨ {profile.pet.name}가 자랐어요! <Emoji e={petEmoji(profile.pet)} size={40} /></div>}
      {summary.badges.map((bd) => <div key={bd.id} className="note good">{bd.emoji} 배지 «{bd.name}» — {bd.desc}</div>)}
      {summary.family && <div className="note good">👨‍👩‍👧‍👦 가족 퀘스트 달성! 모두에게 별 보너스</div>}
      {extra}
      <div className="row center">{actions}</div>
    </div>
  );
}

export function Empty({ emoji = '🚧', text, children }: { emoji?: string; text: string; children?: React.ReactNode }) {
  return <div className="empty"><Emoji e={emoji} size={56} /><p>{text}</p>{children}</div>;
}

export { Hint };

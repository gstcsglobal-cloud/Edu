// 문제 여러 장을 차례로 — 콤보·덤 별·진행 막대·반짝 효과. 보스전·스피드 퀴즈·복습·문장 기차·철자 블록이 이걸 쓴다.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { GQ } from '../engine/questions';
import type { Answer } from '../engine/round';
import { QuizCard } from './QuizCard';
import { Bar, Burst, Emoji } from '../ui/kit';
import { petEmoji } from '../engine/pet';
import { sfx } from '../ui/sfx';
import { useStore } from '../ui/store';

export type GameResult = { answers: Answer[]; score: number; bonusStars: number; bossWon?: boolean; bossId?: string };

/** 문제가 뜬 뒤 이 시간 안의 누름은 받지 않는다(앞 문제를 누르던 손가락이 다음 문제를 «찍는» 것 막기) */
export const INPUT_LOCK_MS = 250;

/**
 * 한 판의 답 기록 — 끝내지 않고 나가면(뒤로 가기·다른 놀이) 그때까지의 답을 onQuit 으로 넘긴다.
 * 그래서 «틀리면 나가기»로 틀린 답(1칸으로 내려감)을 지우는 길이 없다. 끝낼 때는 finished.current = true 를 «먼저».
 */
export function useAnswerLog(onQuit?: (answers: Answer[]) => void) {
  const answers = useRef<Answer[]>([]);
  const finished = useRef(false);
  const quit = useRef(onQuit);
  quit.current = onQuit;
  useEffect(() => () => {
    if (!finished.current && answers.current.length) quit.current?.([...answers.current]);
  }, []);
  return { answers, finished };
}

export type QuizRunProps = {
  questions: GQ[];
  onDone: (r: GameResult) => void;
  retryOnWrong?: boolean;
  train?: boolean;
  /** 위에 그릴 것(몬스터 등) — 지금까지의 맞힘 수·콤보를 받는다 */
  header?: (s: { correct: number; combo: number; index: number; lastHit: number; lastMiss: number }) => ReactNode;
  /** 정해진 수가 끝나도 멈추지 않을 때(스피드 퀴즈) */
  more?: () => GQ;
  stopped?: boolean;
  /** 끝내지 않고 나갈 때 그때까지의 답 */
  onQuit?: (answers: Answer[]) => void;
};

export function QuizRun({ questions, onDone, retryOnWrong, train, header, more, stopped, onQuit }: QuizRunProps) {
  const { profile } = useStore();
  const [list, setList] = useState(questions);
  const [i, setI] = useState(0);
  const [combo, setCombo] = useState(0);
  const [burst, setBurst] = useState(0);
  const [lastHit, setLastHit] = useState(0);
  const [lastMiss, setLastMiss] = useState(0);
  const { answers, finished: done } = useAnswerLog(onQuit);
  const firstTry = useRef(new Set<string>());
  const bonus = useRef(0);
  const correctN = useRef(0);
  const q = list[i];

  const end = () => {
    if (done.current) return;
    done.current = true;
    onDone({ answers: answers.current, score: correctN.current, bonusStars: bonus.current });
  };

  const onAnswer = (ok: boolean, ms: number) => {
    if (done.current || !q) return;
    // 같은 문제의 첫 답만 기록(다시 공격은 기록하지 않는다)
    if (!firstTry.current.has(q.key)) {
      firstTry.current.add(q.key);
      answers.current.push({ itemId: q.itemId, correct: ok, ms });
    } else if (ok) {
      // 다시 공격해서 맞힘 — 별 반쪽(SRS·코인은 첫 답 «틀림» 그대로)
      const a = [...answers.current].reverse().find((x) => x.itemId === q.itemId && !x.correct);
      if (a) a.retryOk = true;
    }
    if (ok) {
      correctN.current++;
      const c = combo + 1;
      setCombo(c);
      setLastHit((x) => x + 1);
      if (c >= 3) { sfx.combo(c); if (c % 3 === 0) bonus.current++; } else sfx.correct();
      setBurst((b) => b + 1);
      const next = i + 1;
      if (next >= list.length) {
        if (more && !stopped) { setList((l) => [...l, more()]); setI(next); }
        else end();
      } else setI(next);
    } else {
      sfx.wrong();
      setCombo(0);
      setLastMiss((x) => x + 1);
      if (!retryOnWrong) {
        const next = i + 1;
        if (next >= list.length) {
          if (more && !stopped) { setList((l) => [...l, more()]); setI(next); }
          else end();
        } else setI(next);
      }
    }
  };

  useEffect(() => { if (stopped) end(); }, [stopped]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return null;
  return (
    <div className="quizrun">
      {header ? header({ correct: correctN.current, combo, index: i, lastHit, lastMiss }) : (
        <Bar value={more ? 0 : i / list.length} label="진행" />
      )}
      {combo >= 3 && <div className="combo" key={combo}>🔥 {combo} 콤보!</div>}
      {profile && <PetCheer emoji={petEmoji(profile.pet)} combo={combo} hit={lastHit} />}
      <div className="quiz-wrap">
        <Burst trigger={burst} />
        <QuizCard q={q} onAnswer={onAnswer} koHints={!!profile?.prefs.koHints} showKo={!!profile?.prefs.showKo}
          difficulty={profile?.difficulty ?? 2} retryOnWrong={retryOnWrong} train={train} />
      </div>
    </div>
  );
}

const CHEERS = ['잘한다!', '최고야!', '멋져!', '계속 가자!', '대단해!'];
/** 펫이 옆에서 응원 — 맞힐 때 폴짝, 콤보(3 이상)면 말풍선 */
export function PetCheer({ emoji, combo, hit }: { emoji: string; combo: number; hit: number }) {
  return (
    <div className={`pet-cheer ${combo >= 3 ? 'combo-on' : ''}`} aria-hidden>
      {combo >= 3 && <span className="cheer-bubble" key={`b${combo}`}>{CHEERS[combo % CHEERS.length]}</span>}
      <span className={hit ? 'cheer-jump' : ''} key={`j${hit}`}><Emoji e={emoji} size={combo >= 3 ? 44 : 36} /></span>
    </div>
  );
}

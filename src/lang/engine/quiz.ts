// 문항 만들기 — 카드(글자·단어)를 «고르기 문제»로 바꾸고, 레슨을 화면 순서(배우기 → 확인)로 펼친다.
// 보기는 같은 레슨 → 같은 단원 → 같은 언어 순으로 모자라면 넓혀 고른다. 무작위는 씨앗을 받아 시험에서 재현된다.
import type { Item, Lesson, QuizItem, ScriptItem, VocabItem } from '../schema';

export type Rng = () => number;

/** 씨앗 있는 난수(mulberry32) */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(xs: readonly T[], rng: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 정답 + 겹치지 않는 오답 n-1 개, 섞어서. 후보가 모자라면 있는 만큼. */
export function makeChoices(answer: string, pools: ReadonlyArray<readonly string[]>, n: number, rng: Rng): string[] {
  const picked: string[] = [];
  const seen = new Set([answer]);
  for (const pool of pools) {
    for (const c of shuffle(pool, rng)) {
      if (picked.length >= n - 1) break;
      if (!c || seen.has(c)) continue;
      seen.add(c);
      picked.push(c);
    }
  }
  const out = [...picked];
  out.splice(Math.floor(rng() * (out.length + 1)), 0, answer);
  return out;
}

export interface ChoiceQ {
  itemId: string;
  /** 크게 보일 글 */
  prompt?: string;
  promptReading?: string;
  /** prompt 가 외국어면 true(글꼴·음성) */
  promptTarget: boolean;
  /** 문제와 함께 들려줄 글(외국어) */
  audio?: string;
  /** 답한 뒤에 들려줄 글 — 소리가 곧 정답인 문제(글자 읽기)용 */
  revealAudio?: string;
  q: string;
  choices: string[];
  answer: string;
  /** 보기가 외국어면 true */
  choicesTarget: boolean;
  explain?: string;
}

export type CardMode = 'meaning' | 'reverse' | 'listen';

/** 카드 → 고르기 문제. pools: 보기 후보 카드(가까운 것부터). */
export function cardQuestion(item: ScriptItem | VocabItem, mode: CardMode, pools: ReadonlyArray<readonly Item[]>, rng: Rng): ChoiceQ {
  if (item.type === 'script') {
    const same = (x: Item): x is ScriptItem => x.type === 'script' && (x.set ?? '') === (item.set ?? '');
    if (mode === 'listen' && !item.noListen) {
      return {
        itemId: item.id, audio: item.say ?? item.char, promptTarget: true,
        q: '들린 소리의 글자는?', answer: item.char, choicesTarget: true,
        choices: makeChoices(item.char, pools.map((p) => p.filter(same).map((x) => x.char)), 4, rng),
        explain: item.mnemonic,
      };
    }
    return {
      itemId: item.id, prompt: item.char, promptTarget: true, revealAudio: item.say ?? item.char,
      q: '이 글자의 소리는?', answer: item.answer, choicesTarget: false,
      choices: makeChoices(item.answer, pools.map((p) => p.filter(same).map((x) => x.answer)), 4, rng),
      explain: item.mnemonic,
    };
  }
  const vocab = (x: Item): x is VocabItem => x.type === 'vocab';
  if (mode === 'reverse') {
    return {
      itemId: item.id, prompt: item.ko, promptTarget: false,
      q: '알맞은 말은?', answer: item.term, choicesTarget: true,
      choices: makeChoices(item.term, pools.map((p) => p.filter(vocab).map((x) => x.term)), 4, rng),
      explain: item.reading ? `${item.term} (${item.reading}) — ${item.ko}` : `${item.term} — ${item.ko}`,
    };
  }
  return {
    itemId: item.id, prompt: mode === 'listen' ? undefined : item.term, promptReading: mode === 'listen' ? undefined : item.reading,
    promptTarget: true, audio: item.term,
    q: mode === 'listen' ? '들린 말의 뜻은?' : '뜻은?', answer: item.ko, choicesTarget: false,
    choices: makeChoices(item.ko, pools.map((p) => p.filter(vocab).map((x) => x.ko)), 4, rng),
    explain: item.reading ? `${item.term} (${item.reading})` : item.term,
  };
}

export type Step =
  | { kind: 'learn'; item: ScriptItem | VocabItem }
  | { kind: 'card'; item: ScriptItem | VocabItem; q: ChoiceQ }
  | { kind: 'item'; item: Item };

const CHUNK = 5;

/** 레슨 → 화면 순서. 카드는 다섯 장씩 «배우기» 뒤에 섞어서 «확인». 다른 문항은 자리 그대로. */
export function buildSteps(lesson: Lesson, widerPools: ReadonlyArray<readonly Item[]>, rng: Rng): Step[] {
  const steps: Step[] = [];
  const pools = [lesson.items, ...widerPools];
  let run: Array<ScriptItem | VocabItem> = [];
  let k = 0;
  const flush = () => {
    if (!run.length) return;
    for (const it of run) steps.push({ kind: 'learn', item: it });
    for (const it of shuffle(run, rng)) {
      const mode: CardMode = it.type === 'script' ? (k++ % 3 === 2 ? 'listen' : 'meaning') : (['meaning', 'listen', 'reverse'] as const)[k++ % 3];
      steps.push({ kind: 'card', item: it, q: cardQuestion(it, mode, pools, rng) });
    }
    run = [];
  };
  for (const it of lesson.items) {
    if (it.type === 'script' || it.type === 'vocab') {
      run.push(it);
      if (run.length >= CHUNK) flush();
    } else {
      flush();
      steps.push({ kind: 'item', item: it });
    }
  }
  flush();
  return steps;
}

/** 복습 문제 — 카드는 고르기 문제로, 고정 문항은 그대로. */
export function reviewStep(item: QuizItem, pools: ReadonlyArray<readonly Item[]>, rng: Rng): Step {
  if (item.type === 'script' || item.type === 'vocab') {
    const modes: CardMode[] = item.type === 'script' ? ['meaning', 'listen'] : ['meaning', 'listen', 'reverse'];
    return { kind: 'card', item, q: cardQuestion(item, modes[Math.floor(rng() * modes.length)], pools, rng) };
  }
  return { kind: 'item', item };
}

/** 레슨에서 복습 상자로 보낼 문항 id */
export function srsIdsOf(lesson: Lesson): string[] {
  return lesson.items.filter((it) => it.type === 'script' || it.type === 'vocab').map((it) => it.id);
}

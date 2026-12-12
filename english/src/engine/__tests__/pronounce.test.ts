// 발음 놀이(발음 챌린지 계단 · 억양 세계여행) — 단계 진행 · 개인 최고 · 목소리 찾기 · «별만» 경제.
import { describe, it, expect } from 'vitest';
import { pronounce } from '../../content/pronounce';
import {
  speechScore, passMark, stepPassed, ladderRound, recordStep, countPlay, ladderStars, ladderShare, LADDER_TOP,
  voiceFor, detectAccents, accentQuizReady, accentQuiz, wordDiffQuiz, isTwisterStep, LADDER_STEPS, type VoiceLike
} from '../pronounce';
import { applyRound } from '../round';
import { balance, COIN } from '../wallet';
import { getProfile } from '../profile';
import { fillProfile } from '../store';
import { mergeProfile } from '../../online/sync';
import { makeRng } from '../rng';
import { STARS_ONLY, type AppState } from '../types';
import { D, stateWithKids } from './helpers';

const c = pronounce();

describe('발음 점수', () => {
  it('들린 낱말 비율 — 후보 중 가장 좋은 것, 대소문자·문장부호 무시', () => {
    expect(speechScore(['red lorry yellow lorry'], 'Red lorry, yellow lorry!')).toBe(1);
    expect(speechScore(['red yellow', 'red lorry yellow'], 'Red lorry, yellow lorry')).toBe(0.75);
    expect(speechScore([], 'hello')).toBe(0);
  });
  it('잰말놀이는 같은 낱말의 «개수»까지 센다(한 번 말하고 넷을 다 받지 못하게)', () => {
    expect(speechScore(['toy boat'], 'toy boat toy boat')).toBe(0.5);
  });
  it('잰말놀이 계단(5·6)은 기준이 느슨하다 — 같은 점수가 4계단(문장)에선 탈락, 5계단에선 통과', () => {
    expect(passMark(5)).toBeLessThan(passMark(4));
    expect(stepPassed([0.7, 0.7], 4)).toBe(false);
    expect(stepPassed([0.7, 0.7], 5)).toBe(true);
    expect(stepPassed([], 1)).toBe(false);
  });
});

describe('발음 챌린지 계단', () => {
  it('계단은 6개 · 우리 이름(🐣 소리 알 … 🐉 혀꼬임 드래곤) · 잰말놀이 계단의 줄은 모두 잰말놀이', () => {
    expect(LADDER_TOP).toBe(6);
    expect(LADDER_STEPS.map((s) => s.step)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(LADDER_STEPS[0].name).toBe('소리 알');
    expect(LADDER_STEPS[5].name).toBe('혀꼬임 드래곤');
    for (const st of c.steps) for (const it of st.items) expect(!!it.twister, it.id).toBe(isTwisterStep(st.step));
  });
  it('1단계는 소리 짝꿍(듣고 고르기), 2단계부터 따라 말하기 — 학년에 따라 문제 수', () => {
    const r1 = ladderRound(c, 1, 3, makeRng(1));
    expect(r1).toHaveLength(2);
    expect(r1.every((q) => q.kind === 'pair')).toBe(true);
    expect(ladderRound(c, 4, 6, makeRng(1))).toHaveLength(3);
  });
  it('3학년은 짧은 줄(level 1)만, 6학년은 긴 줄도 — 여러 시드로', () => {
    const lv = (g: number) => new Set(Array.from({ length: 40 }, (_, i) => ladderRound(c, 6, g, makeRng(i + 1)))
      .flat().map((q) => (q.kind === 'say' ? q.item.level : 0)));
    expect([...lv(3)]).toEqual([1]);
    expect(lv(6).has(2)).toBe(true);
  });
  it('모든 학년 · 모든 단계에 문제가 있다', () => {
    for (const g of [1, 3, 4, 5, 6]) for (let st = 1; st <= LADDER_TOP; st++) expect(ladderRound(c, st, g, makeRng(st)).length, `${g}학년 ${st}단계`).toBeGreaterThan(0);
  });
  it('개인 최고는 단계마다 «더 높을 때만» 바뀌고, 꼭대기는 통과한 단계만 올린다', () => {
    let p = getProfile(stateWithKids(), 'mina')!;
    let r = recordStep(p, 2, 0.6, false);
    expect(r).toMatchObject({ newBest: true, newTop: false });
    p = r.profile;
    expect(p.ladder).toMatchObject({ top: 0, acc: { 2: 60 } });
    r = recordStep(p, 2, 0.9, true); p = r.profile;
    expect(r).toMatchObject({ newBest: true, newTop: true });
    r = recordStep(p, 2, 0.7, true); p = r.profile;
    expect(r).toMatchObject({ newBest: false, newTop: false });
    expect(p.ladder).toMatchObject({ top: 2, acc: { 2: 90 } });
    r = recordStep(p, 1, 1, true); p = r.profile; // 낮은 단계를 다시 통과해도 꼭대기는 내려가지 않는다
    expect(p.ladder!.top).toBe(2);
    p = countPlay(countPlay(p));
    expect(p.ladder!.plays).toBe(2);
  });
  it('별 계산과 도전 글', () => {
    expect(ladderStars(3, false)).toBe(6);
    expect(ladderStars(6, true)).toBe(17);
    expect(ladderShare('Mina', 3)).toContain('3계단');
    expect(ladderShare('Mina', 6)).toContain('혀꼬임 드래곤');
    expect(ladderShare('Mina', 6)).not.toMatch(/TOP|랭킹/);
  });
  it('기록은 불러올 때 다듬고(fillProfile), 두 기기는 «더 높은 쪽»으로 합친다(mergeProfile)', () => {
    const base = getProfile(stateWithKids(), 'mina')!;
    const dirty = fillProfile({ ...base, ladder: { top: 99, acc: { 3: 250, 7: 50, x: 1 }, plays: -4 } } as unknown as Record<string, unknown>);
    expect(dirty.ladder).toEqual({ top: 6, acc: { 3: 100 }, plays: 0 });
    expect(fillProfile({ ...base, ladder: 'oops' } as unknown as Record<string, unknown>).ladder).toBeUndefined();
    const a = { ...base, ladder: { top: 3, acc: { 1: 80, 3: 50 }, plays: 4 } };
    const b = { ...base, ladder: { top: 5, acc: { 1: 60, 3: 90, 5: 70 }, plays: 2 } };
    expect(mergeProfile(a, b).ladder).toEqual({ top: 5, acc: { 1: 80, 3: 90, 5: 70 }, plays: 4 });
  });
});

const V = (lang: string, name = lang, localService = false): VoiceLike => ({ lang, name, localService });

describe('억양 찾기(가짜 목소리)', () => {
  it('기기에 있는 억양만, 내용 순서대로 — en_GB 같은 밑줄 표기도', () => {
    const voices = [V('ko-KR'), V('en_GB', 'Brit'), V('en-US', 'net'), V('en-US', 'local', true), V('fr-FR')];
    const found = detectAccents(voices, c.accents);
    expect(found.map((f) => f.accent.lang)).toEqual(['en-US', 'en-GB']);
    expect(found[0].voice.name).toBe('local'); // 같은 지역이면 기기 안 목소리 먼저
    expect(accentQuizReady(found)).toBe(true);
    expect(accentQuiz(found, c.sentences, 4, makeRng(3)).every((q) => q.options.includes(q.answer) && q.options.length === 2)).toBe(true);
  });
  it('억양이 하나뿐이면 듣기 퀴즈는 닫힌다(낱말 퀴즈는 그대로)', () => {
    const found = detectAccents([V('en-US'), V('en'), V('ko-KR')], c.accents);
    expect(found).toHaveLength(1);
    expect(accentQuizReady(found)).toBe(false);
    expect(accentQuiz(found, c.sentences, 4, makeRng(1))).toEqual([]);
    expect(detectAccents([], c.accents)).toEqual([]);
    const wq = wordDiffQuiz(c.words, 5, makeRng(2));
    expect(wq).toHaveLength(5);
    for (const q of wq) expect(q.options).toContain(q.diff[q.ask]);
  });
  it('다른 언어 목소리는 지역이 달라도 같은 언어면 쓴다(allowBase) — 억양 찾기에선 쓰지 않는다', () => {
    expect(voiceFor([V('es-MX')], 'es-ES')).toBeUndefined();
    expect(voiceFor([V('es-MX')], 'es-ES', true)?.lang).toBe('es-MX');
  });
});

describe('발음 놀이는 «별만» — 코인·익힘·복습 완료 없음', () => {
  /** 어제 처음 본 항목 → 오늘 맞히면 «처음 익힘»이 될 상태 */
  const ids = ['w0', 'w1', 'w2', 'w3'];
  const learned = (): AppState => applyRound(stateWithKids(), 'mina', { kind: 'learn', answers: ids.map((itemId) => ({ itemId, correct: true })) }, D('2026-03-02')).state;
  const answers = ids.map((itemId) => ({ itemId, correct: true, ms: 2500 }));

  it('대조: 보통 놀이(pop)는 같은 판에 코인이 나온다', () => {
    const r = applyRound(learned(), 'mina', { kind: 'pop', answers, completed: true }, D('2026-03-03'));
    expect(r.summary.coins).toBe(ids.length * COIN.mastered + COIN.reviewDone);
  });

  for (const kind of STARS_ONLY) {
    it(`${kind}: 같은 답을 넘겨도 코인 0 · SRS·익힘·장부 그대로 · 별은 준다`, () => {
      const s0 = learned();
      const p0 = getProfile(s0, 'mina')!;
      const r = applyRound(s0, 'mina', { kind, answers, bonusStars: 6, score: 3, completed: true }, D('2026-03-03'));
      const p1 = getProfile(r.state, 'mina')!;
      expect(r.summary.coins).toBe(0);
      expect(r.summary.newlyMastered).toEqual([]);
      expect(r.summary.stars).toBeGreaterThan(0);
      expect(p1.stars).toBeGreaterThan(p0.stars);
      expect(p1.srs).toEqual(p0.srs);
      expect(p1.coinedKeys ?? []).toEqual(p0.coinedKeys ?? []);
      expect(r.state.ledger).toEqual(s0.ledger);
      expect(balance(r.state, 'mina')).toBe(balance(s0, 'mina'));
    });
  }
});

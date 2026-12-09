import { describe, it, expect } from 'vitest';
import { applyRound, completeAdventure, completeWeekly, updateStreak, liveStreak } from '../round';
import { awardCoins, balance, isTapFlagged, earnedOn, COIN } from '../wallet';
import { getProfile } from '../profile';
import { D, stateWithKids } from './helpers';
import type { AppState } from '../types';

const ids = (n: number, p = 'w') => Array.from({ length: n }, (_, i) => `${p}${i}`);
const slow = (itemIds: string[], correct = true) => itemIds.map((itemId) => ({ itemId, correct, ms: 2500 }));
const fast = (itemIds: string[], correct = true) => itemIds.map((itemId) => ({ itemId, correct, ms: 150 }));

/** 어제 처음 본 항목들 → 오늘 맞히면 «처음 익힘» */
function learnedYesterday(s: AppState, pid: string, items: string[]) {
  return applyRound(s, pid, { kind: 'learn', answers: items.map((itemId) => ({ itemId, correct: true })) }, D('2026-03-02')).state;
}

describe('코인 규칙', () => {
  it('새 항목을 처음 익히면 1개당 2코인(+ 그 판으로 복습을 다 끝냈으면 복습 완료 10)', () => {
    let s = learnedYesterday(stateWithKids(), 'mina', ids(5));
    const r = applyRound(s, 'mina', { kind: 'pop', answers: slow(ids(5)) }, D('2026-03-03'));
    expect(r.summary.newlyMastered).toHaveLength(5);
    expect(r.summary.coins).toBe(5 * COIN.mastered + COIN.reviewDone);
    s = r.state;
    expect(s.ledger.filter((e) => e.reason === 'mastered').reduce((a, e) => a + e.coins, 0)).toBe(10);
    expect(getProfile(s, 'mina')!.coinedKeys).toEqual(ids(5));
    expect(balance(s, 'jun')).toBe(0);
  });

  it('이미 익힌·쉬운 것을 반복하면 코인 0(별만)', () => {
    let s = learnedYesterday(stateWithKids(), 'mina', ids(5));
    s = applyRound(s, 'mina', { kind: 'pop', answers: slow(ids(5)) }, D('2026-03-03')).state;
    const before = balance(s, 'mina');
    for (let i = 0; i < 5; i++) {
      const r = applyRound(s, 'mina', { kind: 'pop', answers: slow(ids(5)) }, D('2026-03-03', `1${i}:00`));
      expect(r.summary.coins).toBe(0);
      expect(r.summary.stars).toBeGreaterThan(0);
      s = r.state;
    }
    expect(balance(s, 'mina')).toBe(before);
  });

  it('너무 빠른 답(0.4초 미만)이 반복되면 그 판 코인 없음 — 음성 대조: 같은 판을 천천히 풀면 코인이 나온다', () => {
    const s = learnedYesterday(stateWithKids(), 'mina', ids(5));
    const tapped = applyRound(s, 'mina', { kind: 'pop', answers: fast(ids(5)) }, D('2026-03-03'));
    expect(tapped.summary.coinsVoided).toBe(true);
    expect(tapped.summary.coins).toBe(0);
    expect(balance(tapped.state, 'mina')).toBe(0);
    // 음성 대조(negative control): 빠르기만 다르고 나머지는 같은 판 → 코인이 «나와야» 한다. 이게 0 이면 위 검사는 의미가 없다.
    const control = applyRound(s, 'mina', { kind: 'pop', answers: slow(ids(5)) }, D('2026-03-03'));
    expect(control.summary.coinsVoided).toBe(false);
    expect(control.summary.coins).toBe(5 * COIN.mastered + COIN.reviewDone);
  });

  it('빠른 답 판정은 «반복»일 때만(한두 번은 봐 준다)', () => {
    expect(isTapFlagged([...fast(['a', 'b']), ...slow(ids(8))])).toBe(false);
    expect(isTapFlagged([...fast(['a', 'b', 'c']), ...slow(ids(3))])).toBe(true);
    expect(isTapFlagged([{ ms: undefined }])).toBe(false); // 시간 없는 답(짝 맞추기 등)은 판정 밖
  });

  it('하루 상한(기본 30)은 «익힘» 코인에만 — 넘는 몫은 잘리고, 다음 날 다시 열린다 · 완주·주간 보너스는 상한 밖', () => {
    let s = stateWithKids();
    const a = awardCoins(s, 'mina', 'mastered', 20, D('2026-03-03'));
    const b = awardCoins(a.state, 'mina', 'mastered', 20, D('2026-03-03', '11:00'));
    expect(b.granted).toBe(10);
    expect(b.capped).toBe(true);
    const c = awardCoins(b.state, 'mina', 'adventure', 10, D('2026-03-03', '12:00'));
    expect(c.granted).toBe(10);
    s = c.state;
    expect(earnedOn(s, 'mina', '2026-03-03')).toBe(40);
    expect(awardCoins(s, 'mina', 'mastered', 10, D('2026-03-03', '13:00')).granted).toBe(0);
    expect(awardCoins(s, 'mina', 'mastered', 10, D('2026-03-04')).granted).toBe(10);
    // 부모가 바꾼 상한도 익힘에만
    const s2 = { ...stateWithKids(), settings: { ...stateWithKids().settings, dailyCoinCap: 20 } };
    expect(awardCoins(s2, 'jun', 'weekly', 50, D('2026-03-03')).granted).toBe(50);
    expect(awardCoins(s2, 'jun', 'mastered', 50, D('2026-03-03')).granted).toBe(20);
  });

  it('틀리거나 쉬어도 코인은 줄지 않는다(장부에 음수 «받음» 없음)', () => {
    let s = learnedYesterday(stateWithKids(), 'mina', ids(5));
    s = applyRound(s, 'mina', { kind: 'pop', answers: slow(ids(5)) }, D('2026-03-03')).state;
    const before = balance(s, 'mina');
    s = applyRound(s, 'mina', { kind: 'battle', answers: slow(ids(5), false) }, D('2026-03-05')).state;
    // 다 틀려도 복습을 «다 했으면» 복습 완료 10 은 받는다(노력 보상) — 줄어드는 일은 없다
    expect(balance(s, 'mina')).toBeGreaterThanOrEqual(before);
    expect(s.ledger.every((e) => e.type !== 'earn' || e.coins > 0)).toBe(true);
    expect(awardCoins(s, 'mina', 'mastered', -5, D('2026-03-05')).granted).toBe(0);
  });

  it('오늘의 모험 완주 10코인은 하루 한 번, 판이 모두 빨랐으면(flagged) 없음', () => {
    let s = stateWithKids();
    const a = completeAdventure(s, 'jun', D('2026-03-03'), false);
    expect(a.summary.coins).toBe(COIN.adventure);
    const b = completeAdventure(a.state, 'jun', D('2026-03-03', '18:00'), false);
    expect(b.summary.coins).toBe(0);
    s = completeAdventure(stateWithKids(), 'jun', D('2026-03-03'), true).state;
    expect(balance(s, 'jun')).toBe(0);
  });

  it('7일 연속이면 30코인 보너스', () => {
    let s = stateWithKids();
    let total = 0;
    for (let i = 0; i < 7; i++) {
      const r = completeAdventure(s, 'jun', D(`2026-03-0${i + 2}`), false);
      s = r.state; total += r.summary.coins;
      if (i === 6) expect(r.summary.streakBonus).toBe(true);
    }
    expect(getProfile(s, 'jun')!.streak.count).toBe(7);
    expect(total).toBe(7 * COIN.adventure + COIN.streak7);
  });

  it('주간 도전 — 일요일 20문제 80 % 이상이면 주 1회 50코인', () => {
    const sun = D('2026-03-08');
    const r = completeWeekly(stateWithKids(), 'jun', 16, 20, sun, false);
    expect(r.passed).toBe(true);
    expect(r.coins).toBe(50);
    expect(completeWeekly(r.state, 'jun', 20, 20, sun, false).coins).toBe(0);
    expect(completeWeekly(stateWithKids(), 'jun', 15, 20, sun, false).coins).toBe(0);
  });
});

describe('연속일과 방패', () => {
  const base = getProfile(stateWithKids(), 'mina')!;
  it('하루 빠지면 이번 주 방패 1개로 유지, 두 번째는 끊김', () => {
    let p = updateStreak(base, '2026-03-02').profile; // 월
    p = updateStreak(p, '2026-03-03').profile;
    const sh = updateStreak(p, '2026-03-05'); // 수요일 건너뜀
    expect(sh.shieldUsed).toBe(true);
    expect(sh.profile.streak.count).toBe(3);
    const again = updateStreak(sh.profile, '2026-03-07'); // 같은 주 또 건너뜀
    expect(again.shieldUsed).toBe(false);
    expect(again.profile.streak.count).toBe(1);
    expect(again.profile.streak.best).toBe(3);
  });
  it('다음 주에는 방패가 다시 생긴다', () => {
    let p = updateStreak(base, '2026-03-06').profile;
    p = updateStreak(p, '2026-03-08', ).profile; // 토요일 건너뜀(같은 주, 방패 사용)
    const next = updateStreak(p, '2026-03-10'); // 다음 주 월 건너뜀
    expect(next.shieldUsed).toBe(true);
    expect(liveStreak(next.profile, '2026-03-11').count).toBe(3);
  });
});

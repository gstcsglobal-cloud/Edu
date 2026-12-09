// 놀이 시험(play-test) 지적의 회귀 검사 — 소리 조각 · 수준 확인 바닥/천장 · 주간 도전 «코인 없는 까닭» · 다시 찾은 답 별 · 깜짝 상자
import { describe, it, expect } from 'vitest';
import { segment } from '../phonemes';
import { scorePlacement, buildPlacement } from '../progress';
import { applyRound, completeWeekly, openChest, chestReady, stampWeek, completeAdventure, WEEKLY_N } from '../round';
import { getProfile } from '../profile';
import { balance } from '../wallet';
import { buildBank } from '../bank';
import { buildContent, SEED } from '../../content/index';
import { makeRng } from '../rng';
import { stateWithKids, D } from './helpers';

const bank = buildBank(buildContent(SEED));
const sounds = (w: string) => segment(w).map((g) => `${g.g}:${g.say}`).join(' ');

describe('소리 조각 — 글자 이름이 아니라 소리', () => {
  it('짧은 모음·자음은 소리 철자로(글자 이름 «see·tee» 가 아님)', () => {
    expect(sounds('cat')).toBe('c:kuh a:aah t:tuh');
    expect(segment('cat').map((g) => g.say)).not.toContain('c');
  });
  it('두 글자 한 소리(sh·ck·ng)', () => {
    expect(sounds('ship')).toBe('sh:shh i:ih p:puh');
    expect(sounds('duck')).toBe('d:duh u:uh ck:kuh');
    expect(sounds('ring')).toBe('r:rrr i:ih ng:ng');
  });
  it('마법의 e — 앞 모음은 길게, 끝 e 는 소리 없음', () => {
    expect(sounds('cake')).toBe('c:kuh a:ay k:kuh e:');
    expect(sounds('bike')).toBe('b:buh i:eye k:kuh e:');
    expect(segment('cake')[3].kind).toBe('silent');
  });
  it('모음 짝·r 모음·igh', () => {
    expect(sounds('rain')).toBe('r:rrr ai:ay n:nnn');
    expect(sounds('night')).toBe('n:nnn igh:eye t:tuh');
    expect(sounds('car')).toBe('c:kuh ar:ar');
    expect(sounds('tree')).toBe('t:tuh r:rrr ee:ee');
  });
  it('끝의 y — 한 음절은 «eye», 두 음절은 «ee»', () => {
    expect(sounds('my')).toBe('m:mmm y:eye');
    expect(sounds('happy')).toBe('h:huh a:aah pp:puh y:ee');
  });
  it('이어 붙이면 단어 글자가 그대로(조각을 잃지 않는다)', () => {
    for (const w of ['frog', 'shell', 'night', 'cake', 'queen', 'fish', 'boat']) expect(segment(w).map((g) => g.g).join('')).toBe(w);
  });
});

describe('수준 확인 — 단어만으로 W6 에 가지 않는다 · 학년 바닥', () => {
  const r = (level: number, correct: boolean, sentence = false) => ({ level, correct, sentence });
  const vocabAllRight = [1, 2, 3, 4, 5, 6].flatMap((l) => (l >= 4 ? [r(l, true), r(l, true), r(l, false, true)] : [r(l, true), r(l, true)]));
  it('3학년: 단어는 다 맞혔지만 문장은 다 틀림 → W4(문장이 막은 곳)', () => {
    expect(scorePlacement(vocabAllRight, 3)).toBe(4);
  });
  it('3–4학년은 W5 이상의 문장을 맞혀야 W6 — 아니면 W5 까지', () => {
    const allButHigh = [1, 2, 3, 4, 5, 6].flatMap((l) => [r(l, true), r(l, true), ...(l >= 4 ? [r(l, l === 4, true)] : [])]);
    expect(scorePlacement(allButHigh, 3)).toBe(5);
    const all = [1, 2, 3, 4, 5, 6].flatMap((l) => [r(l, true), r(l, true), ...(l >= 4 ? [r(l, true, true)] : [])]);
    expect(scorePlacement(all, 3)).toBe(6);
  });
  it('6학년이 다 틀려도 W2 부터(W1 알파벳으로 내려가지 않음)', () => {
    expect(scorePlacement([1, 2, 3].flatMap((l) => [r(l, false), r(l, false)]), 6)).toBe(2);
    expect(scorePlacement([r(1, false), r(1, false)], 3)).toBe(1);
  });
  it('퀴즈는 레벨 4–6 에 문장(패턴·문법) 문제를 넣는다(있을 때)', () => {
    const qs = buildPlacement(bank, makeRng(3));
    for (const lv of [4, 5, 6]) {
      const hasSentenceItems = bank.items.some((it) => it.world === lv && (it.type === 'pattern' || it.type === 'grammar'));
      if (hasSentenceItems) expect(qs.some((q) => q.level === lv && q.sentence)).toBe(true);
    }
  });
});

describe('주간 도전 — 통과했는데 코인이 없으면 까닭을 돌려준다', () => {
  const sunday = D('2026-03-08', '15:00');
  it('너무 빨리 누름 → reason fast', () => {
    const w = completeWeekly(stateWithKids(), 'jun', WEEKLY_N, WEEKLY_N, sunday, true);
    expect(w.passed).toBe(true);
    expect(w.coins).toBe(0);
    expect(w.reason).toBe('fast');
  });
  it('두 번째 통과 → already · 정상 통과 → 코인, 까닭 없음', () => {
    const a = completeWeekly(stateWithKids(), 'jun', WEEKLY_N, WEEKLY_N, sunday, false);
    expect(a.coins).toBe(50);
    expect(a.reason).toBeUndefined();
    const b = completeWeekly(a.state, 'jun', WEEKLY_N, WEEKLY_N, D('2026-03-08', '16:00'), false);
    expect(b.reason).toBe('already');
  });
  it('일요일이 아니면 → day · 통과 못 하면 까닭 없음', () => {
    expect(completeWeekly(stateWithKids(), 'jun', WEEKLY_N, WEEKLY_N, D('2026-03-09'), false).reason).toBe('day');
    expect(completeWeekly(stateWithKids(), 'jun', 3, WEEKLY_N, sunday, false).reason).toBeUndefined();
  });
});

describe('별 — 다시 찾은 답은 반쪽 · 끝낸 판은 적어도 1개', () => {
  const wrongRetry = (n: number) => Array.from({ length: n }, (_, i) => ({ itemId: `x${i}`, correct: false, ms: 2000, retryOk: true }));
  it('첫 답은 틀렸지만 다시 찾은 4개 → 별 2(SRS 는 «틀림» 그대로, 코인 없음)', () => {
    const { state, summary } = applyRound(stateWithKids(), 'mina', { kind: 'pop', answers: wrongRetry(4), completed: true }, D('2026-03-03'));
    expect(summary.stars).toBe(2);
    expect(summary.coins).toBe(0);
    expect(getProfile(state, 'mina')!.srs.x0.box).toBeLessThanOrEqual(1);
  });
  it('다 틀린 판도 끝까지 했으면 별 1 — 중간에 나간 판은 0', () => {
    const allWrong = [{ itemId: 'a', correct: false, ms: 2000 }, { itemId: 'b', correct: false, ms: 2000 }];
    expect(applyRound(stateWithKids(), 'mina', { kind: 'pop', answers: allWrong, completed: true }, D('2026-03-03')).summary.stars).toBe(1);
    expect(applyRound(stateWithKids(), 'mina', { kind: 'pop', answers: allWrong }, D('2026-03-03')).summary.stars).toBe(0);
  });
  it('보스를 이기면 도감 «보스 카드»(한 번만)', () => {
    const ans = [{ itemId: 'a', correct: true, ms: 2000 }];
    let s = applyRound(stateWithKids(), 'mina', { kind: 'battle', answers: ans, bossWon: true, bossId: 'b-octo', completed: true }, D('2026-03-03')).state;
    s = applyRound(s, 'mina', { kind: 'battle', answers: ans, bossWon: true, bossId: 'b-octo', completed: true }, D('2026-03-04')).state;
    expect(getProfile(s, 'mina')!.bossDex).toEqual(['b-octo']);
  });
});

describe('깜짝 상자 · 도장판 — 별 경제 안에서만', () => {
  it('모험을 끝낸 날 하루 한 번 · 코인은 건드리지 않는다', () => {
    const day = '2026-03-03';
    let s = stateWithKids();
    expect(chestReady(getProfile(s, 'mina')!, day)).toBe(false);
    s = completeAdventure(s, 'mina', D(day)).state;
    const coins = balance(s, 'mina');
    expect(chestReady(getProfile(s, 'mina')!, day)).toBe(true);
    const o = openChest(s, 'mina', day, 0.9);
    expect(o.prize).toEqual({ kind: 'stars', n: expect.any(Number) });
    expect(getProfile(o.state, 'mina')!.stars).toBeGreaterThan(getProfile(s, 'mina')!.stars);
    expect(balance(o.state, 'mina')).toBe(coins);
    expect(openChest(o.state, 'mina', day, 0.9).prize).toBeNull();
  });
  it('드물게 모자·테마(가지지 않은 것)', () => {
    const day = '2026-03-03';
    const s = completeAdventure(stateWithKids(), 'mina', D(day)).state;
    const o = openChest(s, 'mina', day, 0.01);
    expect(o.prize?.kind).toBe('item');
    const id = (o.prize as { id: string }).id;
    expect(getProfile(o.state, 'mina')!.inventory).toContain(id);
  });
  it('도장판은 최근 7일, 모험 한 날에 도장', () => {
    let s = stateWithKids();
    s = completeAdventure(s, 'mina', D('2026-03-03')).state;
    s = completeAdventure(s, 'mina', D('2026-03-05')).state;
    const w = stampWeek(getProfile(s, 'mina')!, '2026-03-05');
    expect(w).toHaveLength(7);
    expect(w[6]).toEqual({ day: '2026-03-05', done: true });
    expect(w.filter((d) => d.done).map((d) => d.day)).toEqual(['2026-03-03', '2026-03-05']);
  });
});

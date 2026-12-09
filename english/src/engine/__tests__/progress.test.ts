import { describe, it, expect } from 'vitest';
import { buildContent, SEED } from '../../content/index';
import { buildBank } from '../bank';
import { planAdventure, scorePlacement, buildPlacement, unlockedWorlds, newLearning } from '../progress';
import { adapt, optionCount } from '../adaptive';
import { questionFor, distractors } from '../questions';
import { makeRng } from '../rng';
import { getProfile, updateProfile } from '../profile';
import { stateWithKids } from './helpers';
import { isOrderCorrect, canBuild } from '../order';
import { isNightLocked } from '../report';
import { DEFAULT_SETTINGS } from '../types';
import { buy } from '../shop';
import { petStage } from '../pet';
import { checkFamily, FAMILY_BONUS_STARS } from '../family';
import { weekKey } from '../time';

const bank = buildBank(buildContent(SEED));

describe('수준 확인 · 진도', () => {
  it('아래 레벨부터 통과한 만큼 시작 월드가 올라간다', () => {
    const r = (lv: number, c: boolean) => ({ level: lv, correct: c });
    expect(scorePlacement([r(1, false), r(1, false)])).toBe(1);
    expect(scorePlacement([r(1, true), r(1, true), r(2, true), r(2, false), r(3, true), r(3, true)])).toBe(2);
    expect(scorePlacement([1, 2, 3, 4, 5, 6].flatMap((l) => [r(l, true), r(l, true)]))).toBe(6);
  });
  it('퀴즈는 레벨마다 문제를 낸다', () => {
    const qs = buildPlacement(bank, makeRng(1));
    expect(new Set(qs.map((q) => q.level)).size).toBeGreaterThanOrEqual(4);
    for (const { q } of qs) if (q.options) expect(q.answer).toBeLessThan(q.options.length);
  });
  it('3학년은 알파벳 5글자부터, 모험 계획은 보스 3–8문제', () => {
    const s = stateWithKids();
    const mina = getProfile(s, 'mina')!;
    const l = newLearning(mina, bank)!;
    expect(l.kind).toBe('letters');
    expect(l.items).toHaveLength(5);
    const plan = planAdventure(mina, bank, '2026-03-03', makeRng(2));
    expect(plan.boss.length).toBeGreaterThanOrEqual(3);
    expect(plan.boss.length).toBeLessThanOrEqual(8);
  });
  it('부모가 연 월드는 열린다', () => {
    const s = updateProfile(stateWithKids(), 'mina', (p) => ({ ...p, unlocked: [5] }));
    expect(unlockedWorlds(getProfile(s, 'mina')!, bank)).toContain(5);
  });
});

describe('적정 난이도 70–85 %', () => {
  it('너무 쉬우면 올리고, 어려우면 내린다', () => {
    let a = { difficulty: 2, recent: [] as boolean[], sinceChange: 0 };
    a = adapt(a, Array(10).fill(true));
    expect(a.difficulty).toBe(3);
    a = adapt(a, Array(10).fill(false));
    expect(a.difficulty).toBe(2);
  });
  it('목표 구간 안이면 그대로', () => {
    const a = adapt({ difficulty: 3, recent: [], sinceChange: 0 }, [true, true, true, false, true, true, true, false, true, true]); // 80 %
    expect(a.difficulty).toBe(3);
  });
  it('보기 수가 난이도를 따른다 · 오답 보기는 정답과 겹치지 않는다', () => {
    expect(optionCount(1)).toBeLessThan(optionCount(5));
    const it0 = bank.words[0];
    const ds = distractors(bank, it0, 4, makeRng(3));
    expect(ds.every((d) => d.en !== it0.en && d.ko !== it0.ko)).toBe(true);
    for (const it of bank.items) {
      const q = questionFor(bank, it, 3, makeRng(it.id.length));
      if (q.options) {
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(new Set(q.options.map((o) => o.text + (o.emoji ?? ''))).size).toBe(q.options.length);
      }
      if (q.kind === 'order') expect(canBuild(q.tokens!, q.answerText!)).toBe(true);
    }
  });
});

describe('그 밖의 규칙', () => {
  it('문장 기차 채점 — 정답·다른 정답·대소문자', () => {
    expect(isOrderCorrect(['I', 'can', 'swim', '.'], 'I can swim.')).toBe(true);
    expect(isOrderCorrect(['can', 'I', 'swim', '.'], 'I can swim.')).toBe(false);
    expect(isOrderCorrect(['Can', 'I', 'swim', '?'], 'I can swim.', ['Can I swim?'])).toBe(true);
  });
  it('밤 잠금 — 21:30–07:00 (자정 넘김)', () => {
    expect(isNightLocked(DEFAULT_SETTINGS, new Date('2026-03-02T22:00:00'))).toBe(true);
    expect(isNightLocked(DEFAULT_SETTINGS, new Date('2026-03-02T06:59:00'))).toBe(true);
    expect(isNightLocked(DEFAULT_SETTINGS, new Date('2026-03-02T07:00:00'))).toBe(false);
    expect(isNightLocked({ ...DEFAULT_SETTINGS, nightLock: { ...DEFAULT_SETTINGS.nightLock, enabled: false } }, new Date('2026-03-02T23:00:00'))).toBe(false);
  });
  it('상점 — 별로만, 모자라면 못 산다, 먹이는 펫을 키운다', () => {
    const p = { ...getProfile(stateWithKids(), 'mina')!, stars: 100 };
    expect(buy(p, 'hat-crown', '2026-03-02').ok).toBe(false);
    const r = buy(p, 'food-cake', '2026-03-02');
    expect(r.ok).toBe(true);
    expect(r.profile.stars).toBe(70);
    expect(r.profile.pet.xp).toBeGreaterThan(p.pet.xp);
    expect(petStage(0)).toBe(0);
    expect(petStage(5000)).toBe(4);
  });
  it('가족 퀘스트 — 두 아이 별 합계로 한 번만 보상(코인 아님)', () => {
    let s = stateWithKids();
    const wk = weekKey('2026-03-04');
    s = { ...s, profiles: s.profiles.map((p, i) => ({ ...p, starsWeek: { week: wk, n: i ? 400 : 600 } })) };
    const now = new Date('2026-03-04T10:00:00');
    const r = checkFamily(s, now);
    expect(r.reached).toBe(true);
    expect(r.state.profiles.every((p) => p.stars === FAMILY_BONUS_STARS)).toBe(true);
    expect(r.state.ledger).toHaveLength(0);
    expect(checkFamily(r.state, now).reached).toBe(false);
  });
});

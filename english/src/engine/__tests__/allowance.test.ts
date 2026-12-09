import { describe, it, expect } from 'vitest';
import { createRequest, decide, AllowanceError, paidThisWeek, toWon } from '../allowance';
import { awardCoins, balance, available, addCorrection } from '../wallet';
import { updateProfile } from '../profile';
import { D, stateWithKids, withPin } from './helpers';

function rich() {
  let s = withPin(stateWithKids());
  s = { ...s, settings: { ...s.settings, minRequestCoins: 10 } };
  for (let d = 2; d <= 6; d++) s = awardCoins(s, 'mina', 'adventure', 10, D(`2026-03-0${d}`)).state;
  return addCorrection(s, 'mina', 250, '시험용 잔액', D('2026-03-06')); // 300코인
}

describe('용돈 요청 · 승인 · 장부', () => {
  it('원화 미리 보기 — 기본 10코인 = 100원 · 아이별 환율', () => {
    expect(toWon(stateWithKids(), 10)).toBe(100);
    const s = updateProfile(stateWithKids(), 'jun', (p) => ({ ...p, wonPerCoin: 20 }));
    expect(toWon(s, 10, 'jun')).toBe(200);
    expect(toWon(s, 10, 'mina')).toBe(100);
  });
  it('요청하면 코인이 잠기고, 승인하면 장부에 «용돈» 한 줄(−코인, +원)', () => {
    let s = rich();
    const { state, request } = createRequest(s, 'mina', 100, D('2026-03-06'), 'r1');
    s = state;
    expect(request.won).toBe(1000);
    expect(available(s, 'mina')).toBe(200);
    expect(balance(s, 'mina')).toBe(300);
    const before = s.ledger.slice();
    s = decide(s, 'r1', 'approve', '잘했어!', D('2026-03-06', '20:00'));
    expect(balance(s, 'mina')).toBe(200);
    const last = s.ledger[s.ledger.length - 1];
    expect(last).toMatchObject({ type: 'payout', coins: -100, won: 1000, requestId: 'r1', note: '잘했어!' });
    // 장부는 덧붙이기만: 앞부분은 그대로, 항목은 얼어 있다
    expect(s.ledger.slice(0, before.length)).toEqual(before);
    expect(Object.isFrozen(last)).toBe(true);
    expect(s.requests[0]).toMatchObject({ status: 'approved', message: '잘했어!' });
  });
  it('최소 단위·잔액·중복 요청을 막는다', () => {
    const s = rich();
    expect(() => createRequest(s, 'mina', 5, D('2026-03-06'))).toThrow(AllowanceError);
    expect(() => createRequest(s, 'mina', 400, D('2026-03-06'))).toThrow(/모자라/);
    const one = createRequest(s, 'mina', 50, D('2026-03-06')).state;
    expect(() => createRequest(one, 'mina', 50, D('2026-03-06'))).toThrow(/이미/);
  });
  it('보류는 잠금 유지, 거절은 잠금 해제(코인은 그대로)', () => {
    let s = createRequest(rich(), 'mina', 100, D('2026-03-06'), 'r1').state;
    s = decide(s, 'r1', 'hold', '주말에 보자', D('2026-03-06'));
    expect(available(s, 'mina')).toBe(200);
    s = decide(s, 'r1', 'reject', '다음에', D('2026-03-07'));
    expect(available(s, 'mina')).toBe(300);
    expect(balance(s, 'mina')).toBe(300);
    expect(() => decide(s, 'r1', 'approve', '', D('2026-03-07'))).toThrow(/이미/);
  });
  it('주간 지급 상한(아이별) — 넘는 승인은 막고, 다음 주에는 된다', () => {
    let s = rich();
    s = updateProfile(s, 'mina', (p) => ({ ...p, payoutCapWon: 1500 }));
    s = decide(createRequest(s, 'mina', 100, D('2026-03-06', '12:00'), 'a').state, 'a', 'approve', '', D('2026-03-06', '12:00'));
    expect(paidThisWeek(s, D('2026-03-07'))).toBe(1000);
    expect(paidThisWeek(s, D('2026-03-07'), 'jun')).toBe(0);
    s = createRequest(s, 'mina', 100, D('2026-03-07'), 'b').state;
    expect(() => decide(s, 'b', 'approve', '', D('2026-03-07'))).toThrow(/상한/);
    s = decide(s, 'b', 'approve', '', D('2026-03-09')); // 다음 주 월요일
    expect(balance(s, 'mina')).toBe(100);
  });
  it('정정은 부모만, 이유 필수, 음수 잔액 금지', () => {
    const s = rich();
    expect(() => addCorrection(s, 'mina', -10, '', D('2026-03-06'))).toThrow();
    expect(() => addCorrection(s, 'mina', -301, '실수', D('2026-03-06'))).toThrow();
    const t = addCorrection(s, 'mina', -20, '중복 지급 정정', D('2026-03-06', '12:00'));
    expect(balance(t, 'mina')).toBe(280);
    expect(t.ledger.length).toBe(s.ledger.length + 1);
  });
});

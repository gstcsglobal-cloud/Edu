// 온라인 동기화 — 가짜 서버(FamilyApi)로: 사건 줄 세우기 · 다시 보내도 한 번 · 끊기면 남김 · 진도 합치기 · rev 충돌 · 새 기기 받기 · 올리기
import { describe, it, expect } from 'vitest';
import { collectEvents, flush, freshMeta, linkProfile, mergeProfile, mergeCard, parseMeta, syncStates, profileHash, type SyncMeta } from '../sync';
import { adoptFromServer, uploadDevice, uploadPlan } from '../family';
import { NetError, ServerError, type FamilyApi, type Json, type ServerState, type Overview } from '../api';
import { appendLedger } from '../../engine/wallet';
import { updateProfile, getProfile } from '../../engine/profile';
import { stateWithKids, D } from '../../engine/__tests__/helpers';
import type { AppState, Profile, SrsCard } from '../../engine/types';

const TODAY = '2026-03-04';
const card = (p: Partial<SrsCard>): SrsCard => ({ box: 1, due: TODAY, seen: 1, correct: 1, wrong: 0, lapses: 0, mastered: false, first: '2026-03-01', last: '2026-03-01', ...p });

/** 서버 흉내 — earn 은 사건 id 로 한 번만(결과 다시 줌), 익힘은 열쇠마다 한 번 · 하루 30, 모험은 하루 한 번. put_state 는 rev 검사. */
function fakeServer(opts: { failAfter?: number; reject?: string } = {}) {
  const events = new Map<string, Json>();
  const coined = new Set<string>();
  const once = new Set<string>();
  const ledger: { profile: string; reason: string; coins: number; day: string }[] = [];
  const states = new Map<string, { rev: number; state: unknown }>();
  let calls = 0;
  const log: { fn: string; args: Json }[] = [];
  const api: FamilyApi = {
    async rpc<T>(fn: string, args: Json = {}): Promise<T> {
      log.push({ fn, args });
      if (fn === 'earn') {
        calls++;
        if (opts.failAfter !== undefined && calls > opts.failAfter) throw new NetError('Failed to fetch');
        if (opts.reject && args.p_reason === opts.reject) throw new ServerError('bad-reason');
        const id = String(args.p_event);
        if (events.has(id)) return { ...events.get(id), replay: true } as T;
        const pid = String(args.p_profile), reason = String(args.p_reason), day = String(args.p_day);
        let granted = 0;
        if (reason === 'mastered') {
          const used = ledger.filter((l) => l.profile === pid && l.day === day && l.reason === 'mastered').reduce((a, l) => a + l.coins, 0);
          const fresh = (args.p_keys as string[]).filter((k) => !coined.has(`${pid}|${k}`));
          const take = Math.min(fresh.length, Math.floor(Math.max(0, 30 - used) / 2));
          fresh.slice(0, take).forEach((k) => coined.add(`${pid}|${k}`));
          granted = take * 2;
        } else if (reason === 'adventure' || reason === 'reviewDone') {
          const k = `${pid}|${reason}|${day}`;
          if (!once.has(k)) { once.add(k); granted = 10; }
        }
        if (granted) ledger.push({ profile: pid, reason, coins: granted, day });
        const res = { granted };
        events.set(id, res);
        return res as T;
      }
      if (fn === 'put_state') {
        const pid = String(args.p_profile);
        const cur = states.get(pid);
        if (!cur) { states.set(pid, { rev: 1, state: args.p_state }); return { ok: true, rev: 1 } as T; }
        if (cur.rev !== args.p_base_rev) return { ok: false, error: 'conflict', rev: cur.rev, state: cur.state } as T;
        states.set(pid, { rev: cur.rev + 1, state: args.p_state });
        return { ok: true, rev: cur.rev + 1 } as T;
      }
      if (fn === 'migrate_coins') {
        const c = Math.min(500, Number(args.p_coins));
        ledger.push({ profile: String(args.p_profile), reason: 'migration', coins: c, day: TODAY });
        return { ok: true, granted: c } as T;
      }
      return { ok: true } as T;
    },
    async states(): Promise<ServerState[]> { return [...states].map(([profile_id, v]) => ({ profile_id, rev: v.rev, state: v.state })); },
    async requests() { return []; },
    async ledger() { return []; }
  };
  const total = (pid: string) => ledger.filter((l) => l.profile === pid).reduce((a, l) => a + l.coins, 0);
  return { api, ledger, states, log, total, events };
}

let n = 0;
const ids = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;

/** Mina 를 이은 기기 — 이은 뒤에 «오늘의 모험»과 새 익힘 열쇠 3개 */
function linkedWithWork(): { s: AppState; meta: SyncMeta } {
  let s = stateWithKids();
  const mina = getProfile(s, 'mina')!;
  let meta = linkProfile({ ...freshMeta(), linked: true }, s, mina, 0);
  s = appendLedger(s, { at: D(TODAY).toISOString(), day: TODAY, profileId: 'mina', type: 'earn', coins: 10, reason: 'adventure' });
  s = appendLedger(s, { at: D(TODAY).toISOString(), day: TODAY, profileId: 'mina', type: 'earn', coins: 6, reason: 'mastered', note: '3개' });
  s = updateProfile(s, 'mina', (p) => ({ ...p, coinedKeys: ['w:cat', 'w:dog', 'w:sun'], stats: { [TODAY]: { answered: 12, correct: 10, learned: 3, newSeen: 3, ms: 60000, coins: 16, stars: 5, adventure: true } } }));
  meta = { ...meta };
  return { s, meta };
}

describe('사건 줄 세우기', () => {
  it('잇지 않은 기기는 아무것도 보내지 않는다(로그인 없이 쓰기 그대로)', () => {
    const { s } = linkedWithWork();
    expect(collectEvents(s, freshMeta(), TODAY, ids).queue).toEqual([]);
  });
  it('공부한 날 → 익힘(열쇠) → 모험 순서 · 같은 것은 두 번 줄 세우지 않는다', () => {
    const { s, meta } = linkedWithWork();
    const m = collectEvents(s, meta, TODAY, ids);
    expect(m.queue.map((e) => e.reason)).toEqual(['day', 'mastered', 'adventure']);
    expect(m.queue[1].keys).toEqual(['w:cat', 'w:dog', 'w:sun']);
    expect(m.queue.every((e) => e.profile === 'mina')).toBe(true); // Jun 은 잇지 않았다
    const again = collectEvents(s, m, TODAY, ids);
    expect(again.queue).toHaveLength(3);
  });
  it('이을 때의 장부·열쇠는 다시 보내지 않는다(옮김 한 줄로 갈음)', () => {
    let s = stateWithKids();
    s = appendLedger(s, { at: D('2026-03-01').toISOString(), day: '2026-03-01', profileId: 'mina', type: 'earn', coins: 10, reason: 'adventure' });
    s = updateProfile(s, 'mina', (p) => ({ ...p, coinedKeys: ['old:1', 'old:2'] }));
    const meta = linkProfile({ ...freshMeta(), linked: true }, s, getProfile(s, 'mina')!, 0);
    expect(collectEvents(s, meta, TODAY, ids).queue).toEqual([]);
  });
  it('연속 보너스는 맨 뒤(서버가 «공부한 날»을 먼저 알아야 7일을 센다)', () => {
    let { s, meta } = linkedWithWork();
    s = appendLedger(s, { at: D(TODAY).toISOString(), day: TODAY, profileId: 'mina', type: 'earn', coins: 30, reason: 'streak7' });
    s = appendLedger(s, { at: D(TODAY).toISOString(), day: TODAY, profileId: 'mina', type: 'earn', coins: 10, reason: 'reviewDone' });
    const q = collectEvents(s, meta, TODAY, ids).queue.map((e) => e.reason);
    expect(q[0]).toBe('day');
    expect(q[q.length - 1]).toBe('streak7');
  });
  it('익힘 열쇠는 200개씩 나눠 싣는다', () => {
    let { s, meta } = linkedWithWork();
    s = updateProfile(s, 'mina', (p) => ({ ...p, coinedKeys: Array.from({ length: 450 }, (_, i) => `k${i}`) }));
    const q = collectEvents(s, meta, TODAY, ids).queue.filter((e) => e.reason === 'mastered');
    expect(q.map((e) => e.keys!.length)).toEqual([200, 200, 50]);
  });
});

describe('보내기 — 다시 보내도 한 번 · 끊기면 남긴다', () => {
  it('모두 보내면 대기열이 빈다 · 서버 잔액 = 모험 10 + 익힘 6', async () => {
    const { s, meta } = linkedWithWork();
    const srv = fakeServer();
    const r = await flush(srv.api, collectEvents(s, meta, TODAY, ids));
    expect(r.meta.queue).toEqual([]);
    expect(r.granted).toBe(16);
    expect(srv.total('mina')).toBe(16);
  });
  it('중간에 인터넷이 끊기면 거기서 멈추고 남은 사건은 그대로(같은 id)', async () => {
    const { s, meta } = linkedWithWork();
    const q = collectEvents(s, meta, TODAY, ids);
    const srv = fakeServer({ failAfter: 1 });
    const r = await flush(srv.api, q);
    expect(r.offline).toBe(true);
    expect(r.meta.queue.map((e) => e.id)).toEqual(q.queue.slice(1).map((e) => e.id));
    expect(r.meta.lastError).toBe('offline');
  });
  it('저장 전에 앱이 꺼져 같은 대기열을 두 번 보내도 서버는 한 번만 센다', async () => {
    const { s, meta } = linkedWithWork();
    const q = collectEvents(s, meta, TODAY, ids);
    const srv = fakeServer();
    await flush(srv.api, q);
    const again = await flush(srv.api, q); // 같은 uuid 그대로
    expect(srv.total('mina')).toBe(16);
    expect(again.granted).toBe(16); // 다시 받은 «결과»일 뿐 — 장부는 그대로
    expect(srv.ledger).toHaveLength(2);
  });
  it('서버가 거절한 사건은 버리고 센다(대기열이 막히지 않게)', async () => {
    const { s, meta } = linkedWithWork();
    const srv = fakeServer({ reject: 'day' });
    const r = await flush(srv.api, collectEvents(s, meta, TODAY, ids));
    expect(r.meta.queue).toEqual([]);
    expect(r.meta.dropped).toBe(1);
    expect(srv.total('mina')).toBe(16);
  });
});

describe('진도 합치기', () => {
  it('카드: 마지막으로 본 날이 늦은 쪽 · 같으면 높은 칸 · 익힘·희귀는 한쪽이라도', () => {
    expect(mergeCard(card({ box: 4, last: '2026-03-01' }), card({ box: 2, last: '2026-03-03' })).box).toBe(2);
    expect(mergeCard(card({ box: 2, last: '2026-03-03' }), card({ box: 3, last: '2026-03-03' })).box).toBe(3);
    const m = mergeCard(card({ mastered: true, masteredAt: '2026-03-02', last: '2026-03-01' }), card({ last: '2026-03-04', rare: true, first: '2026-02-20' }));
    expect(m.mastered).toBe(true);
    expect(m.masteredAt).toBe('2026-03-02');
    expect(m.rare).toBe(true);
    expect(m.first).toBe('2026-02-20');
  });
  it('모으는 것은 합집합, 통계는 큰 쪽, 한 값은 더 최근 기기 쪽, 돈 칸은 이 기기 그대로', () => {
    const s = stateWithKids();
    const base = getProfile(s, 'mina')!;
    const phone: Profile = { ...base, srs: { 'w:cat': card({ box: 3, last: '2026-03-02' }) }, coinedKeys: ['w:cat'], badges: ['first'], stars: 40, starsTotal: 100,
      stats: { '2026-03-02': { answered: 10, correct: 8, learned: 1, newSeen: 2, ms: 1000, coins: 2, stars: 3 } }, pet: { ...base.pet, xp: 50 }, wonPerCoin: 20, streak: { count: 2, best: 5, last: '2026-03-02' } };
    const tablet: Profile = { ...base, srs: { 'w:dog': card({ box: 2, last: '2026-03-04' }) }, coinedKeys: ['w:dog'], badges: ['streak3'], stars: 7, starsTotal: 90,
      stats: { '2026-03-02': { answered: 4, correct: 4, learned: 0, newSeen: 1, ms: 5000, coins: 0, stars: 1, adventure: true }, '2026-03-04': { answered: 6, correct: 6, learned: 1, newSeen: 1, ms: 900, coins: 2, stars: 2 } },
      pet: { ...base.pet, xp: 20 }, streak: { count: 1, best: 3, last: '2026-03-04' } };
    const m = mergeProfile(phone, tablet);
    expect(Object.keys(m.srs).sort()).toEqual(['w:cat', 'w:dog']);
    expect(m.coinedKeys.sort()).toEqual(['w:cat', 'w:dog']);
    expect(m.badges.sort()).toEqual(['first', 'streak3']);
    expect(m.stats['2026-03-02']).toMatchObject({ answered: 10, ms: 5000, adventure: true });
    expect(m.stars).toBe(7); // 태블릿이 더 최근(03-04)
    expect(m.starsTotal).toBe(100);
    expect(m.pet.xp).toBe(50);
    expect(m.streak).toMatchObject({ count: 1, best: 5 });
    expect(m.wonPerCoin).toBe(20); // local(phone) 쪽
    // 대칭: 어느 기기에서 합쳐도 모으는 것은 같다
    expect(Object.keys(mergeProfile(tablet, phone).srs).sort()).toEqual(['w:cat', 'w:dog']);
  });
});

describe('진도 덩어리 올리기·받기(rev)', () => {
  it('처음은 올리고, 바뀐 게 없으면 다시 올리지 않는다', async () => {
    const { s, meta } = linkedWithWork();
    const srv = fakeServer();
    const a = await syncStates(srv.api, s, meta);
    expect(a.pushed).toBe(1);
    expect(srv.states.get('mina')!.rev).toBe(1);
    const b = await syncStates(srv.api, s, a.meta);
    expect(b.pushed).toBe(0);
  });
  it('다른 기기가 먼저 올렸으면 받아서 합치고(카드 둘 다) 합친 것을 올린다', async () => {
    const { s, meta } = linkedWithWork();
    const srv = fakeServer();
    const a = await syncStates(srv.api, s, meta);
    // 다른 기기가 rev 2 로 올림(새 카드)
    const other = { ...getProfile(s, 'mina')!, srs: { 'w:dog': card({ box: 3, last: '2026-03-05' }) }, coinedKeys: ['w:dog'] };
    srv.states.set('mina', { rev: 2, state: other });
    // 이 기기도 그 사이에 새 카드
    const mine = updateProfile(s, 'mina', (p) => ({ ...p, srs: { 'w:cat': card({ box: 2, last: '2026-03-04' }) } }));
    const b = await syncStates(srv.api, mine, a.meta);
    expect(b.pulled).toBe(1);
    expect(b.profiles).toHaveLength(1);
    expect(Object.keys(b.profiles[0].srs).sort()).toEqual(['w:cat', 'w:dog']);
    const saved = srv.states.get('mina')!;
    expect(saved.rev).toBe(3);
    expect(Object.keys((saved.state as Profile).srs).sort()).toEqual(['w:cat', 'w:dog']);
    expect(b.meta.profiles.mina.rev).toBe(3);
  });
  it('올리는 순간 rev 가 어긋나면(conflict) 서버 것과 합쳐 다시 올린다', async () => {
    const { s, meta } = linkedWithWork();
    const srv = fakeServer();
    const a = await syncStates(srv.api, s, meta);
    const mine = updateProfile(s, 'mina', (p) => ({ ...p, badges: ['mine'] }));
    // states() 가 옛 rev 를 보여 준 뒤 다른 기기가 끼어든다
    const realStates = srv.api.states;
    srv.api.states = async () => { const r = await realStates(); srv.states.set('mina', { rev: 2, state: { ...getProfile(s, 'mina')!, badges: ['theirs'] } }); return r; };
    const b = await syncStates(srv.api, mine, a.meta);
    expect((srv.states.get('mina')!.state as Profile).badges.sort()).toEqual(['mine', 'theirs']);
    expect(b.meta.profiles.mina.rev).toBe(3);
    expect(b.profiles[0].badges.sort()).toEqual(['mine', 'theirs']);
  });
});

describe('새 기기 받기 · 이 기기 올리기', () => {
  it('없는 아이는 서버 진도로 만들고, 있는 아이는 잇기만(rev -1 → 다음 동기화가 합침) · 가족 돈 규칙 적용', () => {
    const s = stateWithKids(); // mina, jun 이 이미 있음
    const remote = { ...getProfile(s, 'mina')!, id: 'yuna', name: 'Yuna', coinedKeys: ['w:a'], stars: 12 };
    const ov: Overview = {
      family: 'f', settings: { wonPerCoin: 20, minRequestCoins: 50, dailyCoinCap: 40 },
      profiles: [
        { id: 'yuna', name: 'Yuna', avatar: '🐰', grade: 4, wonPerCoin: null, payoutCapWon: null, balance: 0, locked: 0, weekPaidWon: 0, cap: 3000, masteredToday: 0 },
        { id: 'mina', name: 'Mina', avatar: '🦊', grade: 3, wonPerCoin: null, payoutCapWon: null, balance: 0, locked: 0, weekPaidWon: 0, cap: 3000, masteredToday: 0 }
      ]
    };
    const r = adoptFromServer(s, freshMeta(), ov, [{ profile_id: 'yuna', rev: 5, state: remote }], D(TODAY));
    expect(r.added).toEqual(['Yuna']);
    const y = getProfile(r.state, 'yuna')!;
    expect(y.stars).toBe(12);
    expect(y.avatar).toBe('🐰');
    expect(r.meta.linked).toBe(true);
    expect(r.meta.profiles.yuna).toMatchObject({ rev: 5, sentKeys: ['w:a'] });
    expect(r.meta.profiles.mina.rev).toBe(-1);
    expect(r.meta.profiles.jun).toBeUndefined();
    expect(r.state.settings).toMatchObject({ wonPerCoin: 20, minRequestCoins: 50, dailyCoinCap: 40 });
    // 받은 아이는 이미 익힌 열쇠를 다시 보내지 않는다
    expect(collectEvents(r.state, r.meta, TODAY, ids).queue.filter((e) => e.profile === 'yuna')).toEqual([]);
  });
  it('올리기: 코인은 «옮김»(아이마다 최대 500) · 그 뒤의 일만 사건으로', async () => {
    let s = stateWithKids();
    for (let i = 0; i < 70; i++) s = appendLedger(s, { at: D('2026-03-01').toISOString(), day: '2026-03-01', profileId: 'mina', type: 'earn', coins: 10, reason: 'adventure' });
    s = updateProfile(s, 'mina', (p) => ({ ...p, coinedKeys: ['old:1'] }));
    expect(uploadPlan(s).find((l) => l.id === 'mina')).toMatchObject({ local: 700, carry: 500 });
    const srv = fakeServer();
    const r = await uploadDevice(srv.api, s, freshMeta(), '2468', { settings: s.settings });
    expect(r.meta.linked).toBe(true);
    expect(r.lines.find((l) => l.id === 'mina')).toMatchObject({ carry: 500, granted: 500 });
    expect(srv.log.filter((x) => x.fn === 'migrate_coins').map((x) => x.args.p_profile)).toEqual(['mina']); // Jun 은 0코인 — 옮길 것 없음
    expect(srv.log.filter((x) => x.fn === 'upsert_profile')).toHaveLength(2);
    expect(r.meta.profiles.mina.hash).toBeUndefined(); // 첫 동기화가 진도를 올린다
    expect(collectEvents(s, r.meta, TODAY, ids).queue).toEqual([]); // 옛 70번의 모험·옛 열쇠는 다시 안 감
  });
});

describe('저장된 동기화 상태 읽기', () => {
  it('깨진 값은 새로 시작', () => {
    expect(parseMeta('{bad')).toEqual(freshMeta());
    expect(parseMeta(JSON.stringify({ v: 9 }))).toEqual(freshMeta());
    expect(parseMeta(null)).toEqual(freshMeta());
  });
  it('해시는 내용이 같으면 같다', () => {
    const p = getProfile(stateWithKids(), 'mina')!;
    expect(profileHash(p)).toBe(profileHash(JSON.parse(JSON.stringify(p))));
  });
});

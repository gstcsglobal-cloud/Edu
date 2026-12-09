import { describe, it, expect } from 'vitest';
import { makePinRecord, verifyPin, hashPinLegacy } from '../pin';
import { migrate, freshState, exportBackup, importBackup, load, save, STORAGE_KEY } from '../store';
import { balance } from '../wallet';
import { STATE_VERSION } from '../types';
import { stateWithKids } from './helpers';

describe('부모 PIN', () => {
  it('솔트+PBKDF2 결과만 저장하고, 맞는 PIN 만 통과', async () => {
    const rec = await makePinRecord('2580', { salt: 'abc', iter: 1000 });
    expect(rec.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(rec)).not.toContain('2580');
    expect(await verifyPin('2580', rec)).toBe(true);
    expect(await verifyPin('2581', rec)).toBe(false);
    expect(await verifyPin('', rec)).toBe(false);
    expect(await verifyPin('2580', undefined)).toBe(false);
  });
  it('솔트가 다르면 해시가 다르다', async () => {
    expect(await hashPinLegacy('1234', 'a')).not.toBe(await hashPinLegacy('1234', 'b'));
    expect((await makePinRecord('1234', { salt: 'a', iter: 1000 })).hash).not.toBe((await makePinRecord('1234', { salt: 'b', iter: 1000 })).hash);
  });
  it('형식 밖 PIN 은 거절', async () => {
    await expect(makePinRecord('12')).rejects.toThrow();
    await expect(makePinRecord('abcd')).rejects.toThrow();
  });
});

describe('저장 · 버전 이전', () => {
  it('v0(코인이 프로필 숫자) → 장부 한 줄로 옮긴다', () => {
    const v0 = { profiles: [{ id: 'mina', name: 'Mina', avatar: '🦊', grade: 3, coins: 42, stars: 7 }] };
    const s = migrate(v0)!;
    expect(s.version).toBe(STATE_VERSION);
    expect(balance(s, 'mina')).toBe(42);
    expect(s.profiles[0].stars).toBe(7);
    expect(s.profiles[0].srs).toEqual({});
    expect(s.settings.dailyCoinCap).toBe(30);
    expect((s.profiles[0] as unknown as Record<string, unknown>).coins).toBeUndefined();
  });
  it('빠진 칸은 기본값으로 채운다', () => {
    const s = migrate({ version: 1, profiles: [{ id: 'x', name: 'Leo' }], settings: { wonPerCoin: 20 } })!;
    expect(s.settings.wonPerCoin).toBe(20);
    expect(s.settings.nightLock.start).toBe('21:30');
    expect(s.profiles[0].pet.kind).toBeTruthy();
  });
  it('더 새 버전은 덮어쓰지 않는다', () => {
    expect(migrate({ version: 99 })).toBeNull();
  });
  it('백업 코드 왕복', () => {
    const s = stateWithKids();
    const back = importBackup(exportBackup(s));
    expect(back.profiles.map((p) => p.name)).toEqual(['Mina', 'Jun']);
    expect(() => importBackup('{"app":"other"}')).toThrow();
    expect(() => importBackup('not json')).toThrow();
  });
  it('localStorage 저장·읽기, 깨진 저장은 옆에 보관', () => {
    const mem = new Map<string, string>();
    const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    save(st, stateWithKids());
    expect(load(st).state.profiles).toHaveLength(2);
    mem.set(STORAGE_KEY, '{broken');
    const r = load(st);
    expect(r.error).toBeTruthy();
    expect(r.state).toEqual(freshState());
    expect([...mem.keys()].some((k) => k.startsWith(`${STORAGE_KEY}.broken`))).toBe(true);
  });
});

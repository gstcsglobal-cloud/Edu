import { freshState } from '../store';
import { newProfile, addProfile } from '../profile';
import type { AppState } from '../types';

export const D = (s: string, hm = '10:00') => new Date(`${s}T${hm}:00`);
export function stateWithKids(): AppState {
  let s = freshState();
  s = addProfile(s, newProfile({ name: 'Mina', avatar: '🦊', grade: 3, pet: 'cat' }, D('2026-03-02'), 'mina'));
  s = addProfile(s, newProfile({ name: 'Jun', avatar: '🐼', grade: 6, pet: 'dragon' }, D('2026-03-02'), 'jun'));
  return s;
}
/** 부모 PIN 이 정해진 기기(해시는 검사용 가짜 — 요청서 만들기 조건만 채운다) */
export function withPin(s: AppState): AppState {
  return { ...s, pin: { salt: 'test', hash: '0'.repeat(64), algo: 'pbkdf2', iter: 1, setAt: '2026-01-01T00:00:00.000Z' } as AppState['pin'] };
}

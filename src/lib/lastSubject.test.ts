import { afterEach, describe, expect, it } from 'vitest';
import { LAST_SUBJECT_KEY, getLastSubject, resolveLast, setLastSubject } from './lastSubject';

const g = globalThis as { localStorage?: unknown };
afterEach(() => { delete g.localStorage; });

function memStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
}

describe('last subject', () => {
  it('resolves subjects and languages, rejects junk', () => {
    expect(resolveLast('elec')?.href).toBe('#/s/elec');
    expect(resolveLast('lang/ja')?.href).toBe('#/lang/ja');
    for (const bad of [null, 42, '', 'nope', 'lang/xx', '__proto__']) expect(resolveLast(bad)).toBeUndefined();
  });

  it('round-trips through storage and ignores unknown keys', () => {
    const s = memStore();
    g.localStorage = s;
    setLastSubject('chem');
    expect(getLastSubject()?.key).toBe('chem');
    setLastSubject('nope');
    expect(s.m.get(LAST_SUBJECT_KEY)).toBe('chem');
    s.m.set(LAST_SUBJECT_KEY, '{broken');
    expect(getLastSubject()).toBeUndefined();
  });

  it('never throws when storage throws', () => {
    g.localStorage = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    expect(() => setLastSubject('math')).not.toThrow();
    expect(getLastSubject()).toBeUndefined();
  });
});

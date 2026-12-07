import { describe, expect, it } from 'vitest';
import { filterByLevel, levelRank, maxLevel, nextLevelReveal } from './level';

const items = [{}, { level: 'basic' }, { level: 'deep' }, { level: 'expert' }, { level: 'weird' }, { level: 'deep' }];

describe('level stairs', () => {
  it('missing or unknown level counts as basic', () => {
    expect(levelRank(undefined)).toBe(0);
    expect(levelRank('weird')).toBe(0);
    expect(levelRank('expert')).toBe(2);
  });
  it('filters cumulatively', () => {
    expect(filterByLevel(items, 'basic')).toHaveLength(3);
    expect(filterByLevel(items, 'deep')).toHaveLength(5);
    expect(filterByLevel(items, 'expert')).toHaveLength(6);
  });
  it('next reveal counts only the next step, skipping empty steps', () => {
    expect(nextLevelReveal(items, 'basic')).toEqual({ level: 'deep', count: 2 });
    expect(nextLevelReveal(items, 'deep')).toEqual({ level: 'expert', count: 1 });
    expect(nextLevelReveal(items, 'expert')).toBeNull();
    expect(nextLevelReveal([{}, { level: 'expert' }], 'basic')).toEqual({ level: 'expert', count: 1 });
    expect(nextLevelReveal([{}], 'basic')).toBeNull();
  });
  it('maxLevel', () => {
    expect(maxLevel('basic', 'deep')).toBe('deep');
    expect(maxLevel('expert', 'deep')).toBe('expert');
  });
});

import { describe, expect, it } from 'vitest';
import { certCounts } from './cert';

describe('cert ladder', () => {
  it('orders by ladder, unknown last, counts per label', () => {
    const qs = [
      { cert: ['산업안전기사 · 화학설비 안전'] },
      { cert: ['화공기사 · 공업합성/반응운전', '가스기사 · 연소공학'] },
      { cert: ['가스기사 · 연소공학'] },
      { cert: ['대기환경기사 · 연소공학', '대기관리기술사'] },
      { cert: ['위험물산업기사 · 일반화학'] },
      { cert: ['가스산업기사 · 연소공학'] },
      {},
    ];
    expect(certCounts(qs).map((c) => c.label)).toEqual([
      '위험물산업기사 · 일반화학', '가스산업기사 · 연소공학', '가스기사 · 연소공학', '대기환경기사 · 연소공학',
      '화공기사 · 공업합성/반응운전', '대기관리기술사', '산업안전기사 · 화학설비 안전',
    ]);
    expect(certCounts(qs).find((c) => c.label.startsWith('가스기사'))?.count).toBe(2);
  });
});

describe('cert ranks outside the chemistry ladder', () => {
  it('puts other exams after the ladder, by grade (기능사 → 산업기사 → 기사)', () => {
    const qs = [
      { cert: ['일반기계기사 · 재료역학'] },
      { cert: ['전기산업기사 · 회로이론'] },
      { cert: ['전기기능사 · 전기이론'] },
      { cert: ['화공안전기술사'] },
    ];
    expect(certCounts(qs).map((c) => c.label)).toEqual([
      '화공안전기술사', '전기기능사 · 전기이론', '전기산업기사 · 회로이론', '일반기계기사 · 재료역학',
    ]);
  });
});

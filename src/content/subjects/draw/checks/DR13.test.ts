// DR13 스크러버 P&ID 통독 — 흐름을 거슬러 차압을 더하는 압력 이어 붙이기와 갈래 유량 맞춤을 다시 계산해 JSON 의 계산 줄·정답과 대조
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR13');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR13 에 «${s}» 없음`).toBe(true);
const kr = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US'); // 본문은 유니코드 빼기(−)와 천 단위 쉼표

// P(상류) = P(하류) + ΔP — 팬 앞 계기만 잇는다
const up = (down: number, ...dps: number[]) => dps.reduce((p, d) => p + d, down);

describe('DR13 압력 이어 붙이기', () => {
  it('핵심 한 줄 예: −1,200 + 150 = −1,050 Pa', () => {
    expect(up(-1200, 150)).toBe(-1050);
    has(`데미스터 입구 = ${kr(-1200)} + 150 = ${kr(-1050)} Pa`);
  });
  it('풀이 ①: 타워 입구 −600 Pa, 앞 구간 300 Pa → 500 Pa (+200)', () => {
    const towerIn = up(-1200, 150, 450);
    expect(towerIn).toBe(-600);
    const seg0 = -300 - towerIn, seg1 = -100 - towerIn;
    expect([seg0, seg1, seg1 - seg0]).toEqual([300, 500, 200]);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['데미스터 입구 = −1,200 + 150 = −1,050 Pa', '타워 입구 = −1,050 + 450 = −600 Pa', '인렛 ~ 타워 입구 차압 = −300 − (−600) = 300 Pa', '−100 − (−600) = 500 Pa → 300 Pa 에서 200 Pa 늘었다']) expect(c).toContain(s);
    has('−1,200 + 150 + 450 = −600 Pa. 인렛 −300 Pa → 그 앞 구간 300 Pa');
  });
  it('q5: −1,000 + 200 + 300 = −500 Pa (오답 −1,500 · −800 · +500)', () => {
    expect(kr(up(-1000, 200, 300)) + ' Pa').toBe(correct(quiz(L, 'DR13-q5')));
    expect([-1000 - 200 - 300, up(-1000, 200), 1000 - 500]).toEqual([-1500, -800, 500]);
    const opts = quiz(L, 'DR13-q5').options.map((o) => o.text);
    expect(opts).toEqual(['−1,500 Pa', '−500 Pa', '−800 Pa', '+500 Pa']);
    has('−1,000 + 200 + 300 = −500 Pa');
  });
});

describe('DR13 갈래 유량', () => {
  it('풀이 ②: 55 − (20 + 30) = 5 L/min, 9.1 %', () => {
    expect(55 - (20 + 30)).toBe(5);
    expect(((5 / 55) * 100).toFixed(1)).toBe('9.1');
    const c = text(card(L, '풀이 ②'));
    for (const s of ['갈래 합 = 20 + 30 = 50 L/min', '나머지 = 55 − 50 = 5 L/min', '비율 = 5 ÷ 55 × 100 = 9.1 %']) expect(c).toContain(s);
    has('55 − (20 + 30) = 5 L/min');
  });
  it('유량계 셋이 각자 ±1 L/min → 나머지는 최악 ±3 L/min', () => {
    expect(1 + 1 + 1).toBe(3);
    has('±1 L/min 씩 틀릴 수 있다면, 빼고 더해 얻은 5 L/min 은 최악의 경우 ±3 L/min');
  });
  it('q6: 48 − (18 + 25) = 5 L/min (오답 43 · 91 · 0)', () => {
    expect(`${48 - (18 + 25)} L/min`).toBe(correct(quiz(L, 'DR13-q6')));
    expect([18 + 25, 48 + 18 + 25]).toEqual([43, 91]);
    has('48 − (18 + 25) = 5 L/min');
  });
});

describe('DR13 태그와 경로 (DR12 와 같은 가상 P&ID)', () => {
  it('DR12 태그를 같은 뜻으로 다시 쓴다', () => {
    for (const t of ['FSL-101', 'TSHH-102', 'BE-001', 'PDIT-201', 'LSLL-301', 'LT-301', 'P-301']) has(t);
    has('PDIT-201(데미스터 차압)');
    has('«XV-001» 하나로 줄여 그렸던 연료 차단');
  });
  it('부압 상실 = 압력이 0 쪽으로 오름 → H', () => {
    expect(-200 > -1200).toBe(true);
    expect(correct(quiz(L, 'DR13-q4'))).toContain('0 쪽으로 올라갈 때');
  });
  it('가스 경로 순서 정답', () => {
    expect(correct(quiz(L, 'DR13-q1'))).toBe('인렛 → 버너 → 반응실 → 퀜치 → 습식 타워 → 데미스터 → 배기');
  });
});

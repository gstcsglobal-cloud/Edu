// DR12 P&ID — ISA-5.1 태그 해독기와 4–20 mA 수위 환산을 다시 만들어 JSON 의 풀이·정답과 대조
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR12');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR12 에 «${s}» 없음`).toBe(true);

// ISA-5.1 글자표(이 레슨이 쓰는 부분만): 첫 글자 = 측정 변수, 수식 D, 뒤 = 기능, 끝 H/L/HH/LL
const FIRST: Record<string, string> = { P: '압력', T: '온도', F: '유량', L: '수위', A: '분석', B: '버너·연소', S: '속도', Z: '위치', H: '손' };
const FUNC: Record<string, string> = { I: '지시', T: '전송', C: '제어', E: '감지 소자', S: '스위치', A: '경보', V: '밸브', R: '기록', Y: '변환' };
function decode(tag: string) {
  const [letters, loop] = tag.split('-');
  const m = /^([A-Z])(D?)([A-Z]*?)(HH|LL|H|L)?$/.exec(letters)!;
  return { variable: FIRST[m[1]], diff: m[2] === 'D', funcs: [...m[3]].map((c) => FUNC[c]), limit: m[4] ?? '', loop };
}

describe('DR12 태그 해독', () => {
  it('풀이 ② 다섯 태그', () => {
    expect(decode('PDIT-201')).toEqual({ variable: '압력', diff: true, funcs: ['지시', '전송'], limit: '', loop: '201' });
    expect(decode('TSHH-102')).toEqual({ variable: '온도', diff: false, funcs: ['스위치'], limit: 'HH', loop: '102' });
    expect(decode('BE-001')).toEqual({ variable: '버너·연소', diff: false, funcs: ['감지 소자'], limit: '', loop: '001' });
    expect(decode('FCV-401')).toEqual({ variable: '유량', diff: false, funcs: ['제어', '밸브'], limit: '', loop: '401' });
    expect(decode('LAL-301')).toEqual({ variable: '수위', diff: false, funcs: ['경보'], limit: 'L', loop: '301' });
    const c = text(card(L, '풀이 ②'));
    for (const s of ['PDIT-201: P 압력 · D 차 · I 지시 · T 전송', 'TSHH-102: T 온도 · S 스위치 · HH 매우 높음', 'BE-001: B 버너·연소 · E 감지 소자', 'FCV-401: F 유량 · C 제어 · V 밸브', 'LAL-301: L 수위 · A 경보 · L 낮음']) expect(c).toContain(s);
  });
  it('퀴즈 정답이 해독기와 맞다', () => {
    expect(decode('PT-101')).toMatchObject({ variable: '압력', funcs: ['전송'] });
    expect(correct(quiz(L, 'DR12-q1'))).toBe('압력 전송기, 루프 101');
    expect(decode('LSLL-301')).toMatchObject({ variable: '수위', funcs: ['스위치'], limit: 'LL' });
    expect(correct(quiz(L, 'DR12-q2'))).toBe('수위 스위치 저저(매우 낮음)');
    expect(decode('FSL-101')).toMatchObject({ variable: '유량', funcs: ['스위치'], limit: 'L', loop: '101' });
    expect(correct(quiz(L, 'DR12-q4'))).toBe('현장에 있는 퀜치 물 유량 낮음 스위치, 루프 101');
    expect(decode('PDIT-201')).toMatchObject({ diff: true, funcs: ['지시', '전송'] });
    expect(correct(quiz(L, 'DR12-q7'))).toBe('차압 지시 전송기, 루프 201');
  });
  it('자리가 뜻을 바꾼다: PT ≠ TP', () => {
    expect(decode('PT-1').variable).toBe('압력');
    expect(decode('TP-1').variable).toBe('온도');
    has('PT 는 «압력(P)을 전송(T)», TP 는 «온도(T)의 시험 측정점(P, test point)»');
  });
});

describe('DR12 수위 ↔ 4–20 mA', () => {
  const mm = (pct: number, span: number) => pct * span;
  const mA = (pct: number) => 4 + 16 * pct;
  it('풀이 ①: 0–800 mm, LSLL 15 % → 120 mm · 6.4 mA, LSL 25 % → 200 mm · 8.0 mA', () => {
    expect([mm(0.15, 800), mA(0.15).toFixed(1), mm(0.25, 800), mA(0.25).toFixed(1)]).toEqual([120, '6.4', 200, '8.0']);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['0.15 × 800 mm = 120 mm', '4 + 16 × 0.15 = 4 + 2.4 = 6.4 mA', '0.25 × 800 mm = 200 mm', '4 + 16 × 0.25 = 4 + 4.0 = 8.0 mA']) expect(c).toContain(s);
  });
  it('q5: 0–600 mm, 20 % → 120 mm · 7.2 mA (오답 3.2 · 4.0 · 480/16.8)', () => {
    expect(correct(quiz(L, 'DR12-q5'))).toBe(`${mm(0.2, 600)} mm · ${mA(0.2).toFixed(1)} mA`);
    expect([(16 * 0.2).toFixed(1), (20 * 0.2).toFixed(1), mm(0.8, 600), mA(0.8).toFixed(1)]).toEqual(['3.2', '4.0', 480, '16.8']);
    has('0.20 × 600 = 120 mm, 4 + 16 × 0.20 = 7.2 mA');
  });
  it('정리 카드의 한 줄', () => {
    has('LSLL: 0–800 mm 의 15 % → 120 mm, 전류 4 + 16 × 0.15 = 6.4 mA');
  });
});

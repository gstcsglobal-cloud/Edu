import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF02');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF02 에 «${s}» 없음`).toBe(true);

/** 두 법의 정의를 식으로 — 풀이 ②와 q4 를 이 함수로 다시 판정한다 */
interface Case { deaths: number; injuredSameAccident: { months: number }[]; simultaneous: number; illnessSameAgent1y: number }
const oshaSerious = (c: Case) => c.deaths >= 1 || c.injuredSameAccident.filter((i) => i.months >= 3).length >= 2 || c.simultaneous >= 10;
const sapaSerious = (c: Case) => c.deaths >= 1 || c.injuredSameAccident.filter((i) => i.months >= 6).length >= 2 || c.illnessSameAgent1y >= 3;

describe('SF02 법과 제도 — 숫자·판정 검산', () => {
  it('SDS 16개 항목 · GHS 그림 9가지 · PSM 12개 요소(목록 실제로 12개)', () => {
    has('**16개 항목**'); has('**그림 표지는 9가지**');
    const psm = text(card(l, '공정안전관리'));
    const items = psm.match(/\d+\. [^0-9\n]+/g) ?? [];
    expect(items.length).toBe(12);
    expect(psm).toContain('**12개 요소**');
    for (const n of ['2 유해성·위험성', '4 응급조치 요령', '7 취급 및 저장 방법', '8 노출 방지 및 개인 보호구', '10 안정성 및 반응성']) has(n);
  });

  it('정의 숫자: 산업안전보건법 1명 · 3개월 2명 동시 · 10명 동시 / 중대재해처벌법 1명 · 6개월 2명 · 1년 3명', () => {
    const t = text(card(l, '두 법의 정의'));
    for (const s of ['사망자 **1명** 이상', '**3개월** 이상', '**동시에 2명**', '**동시에 10명**', '**6개월** 이상', '**2명** 이상', '1년 안에 3명', '2022년 1월 27일']) expect(t).toContain(s);
  });

  it('풀이 ②: (가) 둘 다 · (나) 산안법만(4개월) · (다) 중처법만', () => {
    const ga: Case = { deaths: 1, injuredSameAccident: [], simultaneous: 1, illnessSameAgent1y: 0 };
    const na: Case = { deaths: 0, injuredSameAccident: [{ months: 4 }, { months: 4 }], simultaneous: 2, illnessSameAgent1y: 0 };
    const da: Case = { deaths: 0, injuredSameAccident: [], simultaneous: 1, illnessSameAgent1y: 3 };
    expect([oshaSerious(ga), sapaSerious(ga)]).toEqual([true, true]);
    expect([oshaSerious(na), sapaSerious(na)]).toEqual([true, false]);
    expect([oshaSerious(da), sapaSerious(da)]).toEqual([false, true]);
    const ans = card(l, '풀이 ②').answer!;
    expect(ans).toContain('(가) 둘 다 ○'); expect(ans).toContain('(나) 산업안전보건법만 ○(4개월 < 6개월)'); expect(ans).toContain('(다) 중대재해처벌법만 ○');
    // q4 도 같은 사례(4개월 2명)
    expect(correct(quiz(l, 'SF02-q4'))).toContain('산업안전보건법 중대재해에 해당하고, 중대재해처벌법 중대산업재해에는 해당하지 않는다');
  });

  it('q2: 응급조치 = 4번', () => {
    expect(correct(quiz(l, 'SF02-q2'))).toBe('4번 응급조치 요령');
  });
});

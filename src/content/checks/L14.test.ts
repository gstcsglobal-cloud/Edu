import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { R } from '../../engine';

const { lesson, text } = load('L14');
/** 아레니우스 비: k(T2)/k(T1) = exp[(Ea/R)(1/T1 − 1/T2)] (A 일정). */
const ratio = (Ea: number, T1: number, T2: number) => Math.exp((Ea / R) * (1 / T1 - 1 / T2));
const R4 = 8.314; // 본문 예제가 쓰는 4자리 R

describe('L14 반응 속도 — 숫자 검산', () => {
  it('Ea 50 kJ/mol: 25→35 °C 1.92배, 1,000→1,010 K 1.06배; Ea 100: 3.70배', () => {
    expect(fmt(ratio(50000, 298.15, 308.15), 2)).toBe('1.92');
    expect(fmt(ratio(50000, 1000, 1010), 2)).toBe('1.06');
    expect(fmt(ratio(100000, 298.15, 308.15), 2)).toBe('3.70');
    shows(text, '**1.92**'); shows(text, '**1.06**'); shows(text, '**3.70배**');
    answerHas(lesson, 'L14-q5', '1.06');
    shows(text, fmt((50000 / R) * (1 / 1000 - 1 / 1010), 4)); // 0.0595 (q5 해설)
  });

  it('예제 ①·q4: 300→310 K 2배 → Ea ≈ 53.6 kJ/mol (오답 155·23.3)', () => {
    const d = 1 / 300 - 1 / 310;
    expect(fmt(d * 1e4, 4)).toBe('1.0753');
    const Ea = (R4 * Math.log(2)) / d;
    expect(Math.round(Ea / 100) * 100).toBe(53600);
    exampleHas(lesson, '활성화 에너지 구하기', '53,600');
    exampleHas(lesson, '활성화 에너지 구하기', '0.6931');
    answerHas(lesson, 'L14-q4', '53.6');
    optionHas(lesson, 'L14-q4', 2, String(Math.round((R4 * 2) / d / 1000))); // 155
    optionHas(lesson, 'L14-q4', 3, fmt((R4 * Math.log10(2)) / d / 1000, 1)); // 23.3
    expect(Math.abs((R * Math.log(2)) / d - Ea)).toBeLessThan(10); // R 자릿수와 무관
  });

  it('예제 ②: Ea 80 kJ/mol, 300→400 K → 약 3,000배 (2¹⁰ ≈ 1,000)', () => {
    expect(Math.round(80000 / R4)).toBe(9622);
    const x = (80000 / R4) * (1 / 300 - 1 / 400);
    expect(fmt(x, 2)).toBe('8.02');
    const r = Math.exp(x);
    expect(r).toBeGreaterThan(2900);
    expect(r).toBeLessThan(3100);
    expect(2 ** 10).toBe(1024);
    exampleHas(lesson, '100 K', '9,622');
    exampleHas(lesson, '100 K', '3,000');
    expect(Math.round((400 / 300 - 1) * 100)).toBe(33);
  });

  it('GRI-Mech 3.0 활성화 에너지 cal→kJ: 17,041 cal ≈ 71 kJ, 70 cal ≈ 0.3 kJ', () => {
    expect(Math.round(17041 * 4.184 / 1000)).toBe(71);
    expect(fmt(70 * 4.184 / 1000, 1)).toBe('0.3');
    shows(text, '71 kJ/mol'); shows(text, '0.3 kJ/mol');
  });

  it('메탄 자연발화온도 표기 규약: 약 537 °C(NFPA; 문헌에 따라 600 °C 안팎까지) — 옛 «540~600 °C» 없음', () => {
    shows(text, '약 537 °C(NFPA; 문헌에 따라 600 °C 안팎까지)');
    expect(text).not.toContain('540~600');
  });
});

// «왜?» 꼬리물기(CONTENT_GUIDE §7)에 새로 쓴 숫자
type WhyNode = { q: string; a: string; more?: WhyNode[] };
const whyAll = (ws: WhyNode[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyAll(w.more)]);
const whysOf = (l: typeof lesson) => l.cards.flatMap((c) => whyAll((c as { whys?: WhyNode[] }).whys)).join('\n');

describe('L14 «왜?» 숫자 검산', () => {
  const W = whysOf(lesson);
  const has = (s: string) => expect(W.includes(s), `whys 에 «${s}» 없음`).toBe(true);
  it('1/T 의 상대 변화: 300→310 K 약 3.2 %, 1,000→1,010 K 약 1 %', () => {
    const rel = (T1: number, T2: number) => (1 / T1 - 1 / T2) / (1 / T1);
    expect(fmt(rel(300, 310) * 100, 1)).toBe('3.2');
    expect(Math.round(rel(1000, 1010) * 100)).toBe(1);
    has('약 3.2 % 바뀌지만'); has('약 1 %만 바뀌어요');
    // 같은 10 K 라도 고온에서 효과가 작다는 결론이 본문(1.92 vs 1.06)과 같은 방향인지
    expect(ratio(50000, 300, 310)).toBeGreaterThan(ratio(50000, 1000, 1010));
  });
  it('본문 값 인용: 0.3 mJ, 537 °C', () => {
    has('0.3 mJ'); has('537 °C');
  });
});

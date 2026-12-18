// 고장 분기 시뮬레이터 검사 — 그래프(막다른 길·갇힌 고리·없는 마디), 안전 실패 규칙, 레슨 링크, 숫자 출처, 채점·보고서.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { CASES } from './cases';
import {
  bestPath, caseTexts, choose, debrief, getNode, numberTokens, reachableFrom, startPlay, trendNumbers, trendPoints, validateCase,
  type CaseDef, type Play,
} from './engine';

const SUBJECT_DIR: Record<string, string> = {
  L: 'lessons', MA: 'subjects/math/lessons', EL: 'subjects/elec/lessons', IN: 'subjects/inst/lessons', FL: 'subjects/fluid/lessons',
  TH: 'subjects/thermo/lessons', MD: 'subjects/mech/lessons', DR: 'subjects/draw/lessons', MT: 'subjects/matl/lessons',
  SE: 'subjects/semi/lessons', SF: 'subjects/safety/lessons', MN: 'subjects/maint/lessons',
};
const lessonUrl = (id: string) => {
  const pre = /^[A-Z]+/.exec(id)![0];
  return new URL(`../../content/${SUBJECT_DIR[pre]}/${id}.json`, import.meta.url);
};
const raw = (id: string) => readFileSync(lessonUrl(id), 'utf8');
const fmtNum = (v: number) => {
  const [i, f] = String(v).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
};

/** 레슨 id 꼬리표(L35·MN14·SE06 …)는 숫자가 아니라 이름이라 뺀다 */
const stripIds = (s: string) => s.replace(/\b(?:L|MA|EL|IN|FL|TH|MD|DR|MT|SE|SF|MN)\d{2}\b/g, '');

/** 길 하나를 선택지 id 들로 따라간다 */
function walk(c: CaseDef, ids: string[]): Play {
  let p = startPlay(c);
  for (const id of ids) p = choose(c, p, id);
  return p;
}

describe('사례 그래프', () => {
  it('사례 다섯, id 고유, 번호 1–5', () => {
    expect(CASES.length).toBe(5);
    expect(new Set(CASES.map((c) => c.id)).size).toBe(5);
    expect(CASES.map((c) => c.no)).toEqual([1, 2, 3, 4, 5]);
  });

  for (const c of CASES) {
    describe(`${c.no}. ${c.title}`, () => {
      it('막다른 길·없는 마디·갇힌 고리가 없다(validateCase)', () => {
        expect(validateCase(c)).toEqual([]);
      });

      it('모든 마디가 시작에서 닿고, 모든 마디에서 끝에 닿는다', () => {
        const all = reachableFrom(c, c.start);
        expect(all.size).toBe(c.nodes.length);
        for (const n of c.nodes) {
          const r = [...reachableFrom(c, n.id)];
          expect(r.some((id) => getNode(c, id).end), n.id).toBe(true);
        }
      });

      it('위험한 지름길이 적어도 하나 있고, 고르면 반드시 안전 실패(이유가 적힌 끝)로 간다', () => {
        const unsafe = c.nodes.flatMap((n) => (n.choices ?? []).filter((ch) => ch.kind === 'unsafe').map((ch) => ({ n, ch })));
        expect(unsafe.length).toBeGreaterThan(0);
        for (const { ch } of unsafe) {
          const end = getNode(c, ch.next).end;
          expect(end?.kind, ch.id).toBe('unsafe');
          expect((end?.why ?? '').length).toBeGreaterThan(20);
        }
      });

      it('위험한 선택은 어디서 골라도 채점에서 안전 실패 · 점수로 메우지 않는다', () => {
        // 시작에서 그 마디까지 안전한 길로 간 뒤 위험한 선택
        for (const n of c.nodes) {
          for (const ch of n.choices ?? []) {
            if (ch.kind !== 'unsafe') continue;
            const pre = pathTo(c, n.id);
            expect(pre, `${n.id} 로 가는 길`).not.toBeNull();
            const p = choose(c, walk(c, pre!), ch.id);
            const d = debrief(c, p);
            expect(d.safety.pass).toBe(false);
            expect(d.efficiency.score).toBe(0);
            expect(d.outcome.kind).toBe('unsafe');
            expect(d.report).toContain('안전 규칙 위반');
          }
        }
      });

      it('가장 짧은 안전한 해결 길이 있고, 따라가면 안전 통과·효율 100·근거 100·해결', () => {
        const best = bestPath(c)!;
        expect(best).not.toBeNull();
        const d = debrief(c, walk(c, best.steps.map((s) => s.choice)));
        expect(d.outcome.kind).toBe('solved');
        expect(d.safety.pass).toBe(true);
        expect(d.efficiency.score).toBe(100);
        expect(d.evidence.score).toBe(100);
        expect(d.evidence.methods).toContain('복귀 확인');
        expect(d.minutes).toBe(best.minutes);
      });

      it('레슨 링크·숫자 출처 레슨이 모두 있다', () => {
        for (const id of [...c.lessons, ...c.numberSources]) expect(existsSync(lessonUrl(id)), id).toBe(true);
        for (const id of c.numberSources) expect(c.lessons, `${id} 는 관련 레슨에도`).toContain(id);
      });

      it('사례 글의 모든 숫자가 출처 레슨 글에 그대로 있다(레슨과 같은 글자)', () => {
        const pool = new Set(c.numberSources.flatMap((id) => numberTokens(raw(id))));
        const tokens = [...caseTexts(c).map(stripIds).flatMap(numberTokens), ...trendNumbers(c).map(fmtNum)];
        const missing = [...new Set(tokens)].filter((t) => !pool.has(t));
        expect(missing, `레슨에 없는 숫자: ${missing.join(' ')}`).toEqual([]);
      });

      it('글에 용어집 표시([[ ]])를 쓰지 않는다 — 없는 용어를 열지 않게', () => {
        for (const s of caseTexts(c)) expect(s.includes('[['), s).toBe(false);
      });
    });
  }
});

/** 시작에서 마디 target 까지 안전한 선택만으로 가는 한 길(선택지 id 들) */
function pathTo(c: CaseDef, target: string): string[] | null {
  const q: { id: string; path: string[] }[] = [{ id: c.start, path: [] }];
  const seen = new Set<string>();
  while (q.length) {
    const { id, path } = q.shift()!;
    if (id === target) return path;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const ch of getNode(c, id).choices ?? []) if (ch.kind !== 'unsafe') q.push({ id: ch.next, path: [...path, ch.id] });
  }
  return null;
}

describe('사례 숫자 — 레슨 값을 다시 계산', () => {
  const r = (v: number, d: number) => v.toFixed(d);
  it('사례 1(L32): λ = 60 × 0.21 ÷ (5 × 2) = 1.26 · CO 0.255 LPM · 19.1 g/h · 5.1 % · N2 뺀 기준 4,636 ppm', () => {
    expect(r((60 * 0.21) / (5 * 2), 2)).toBe('1.26');
    expect(r(1000e-6 * 255, 3)).toBe('0.255');
    expect(r(((0.255 * 60) / 22.414) * 28.01, 1)).toBe('19.1');
    expect(r((0.255 / 5) * 100, 1)).toBe('5.1');
    expect(Math.round(0.255 / 55 * 1e6)).toBe(4636);
    expect(r(2.6 / 255 * 100, 2)).toBe('1.02');
    expect(r(2.6 / 55 * 100, 2)).toBe('4.73');
  });
  it('사례 2(L33): λ 3.35 → 1.25 · 기대 822 ppm · 7.09 → 0.345 g/h(약 20.5배) · ppm 7.5배', () => {
    expect(r((25 + 200 * 0.21) / 20, 2)).toBe('3.35');
    expect(r(25 / 20, 2)).toBe('1.25');
    expect(Math.round((300 * 315) / 115)).toBe(822);
    const g = (ppm: number, lpm: number) => ((ppm * 1e-6 * lpm * 60) / 22.414) * 28.01;
    expect(r(g(300, 315), 2)).toBe('7.09');
    expect(r(g(40, 115), 3)).toBe('0.345');
    expect(r(g(300, 315) / g(40, 115), 1)).toBe('20.5');
    expect(r(300 / 40, 1)).toBe('7.5');
  });
  it('사례 3(FL16): NPSHa 평소 10.70 m · 지금 6.60 m(> NPSHr 약 3 m)', () => {
    const npsha = (pv: number, z: number, hf: number) => (101.325 - pv) / 9.81 + z - hf;
    expect(r(npsha(4.247, 1.2, 0.4), 2)).toBe('10.70');
    expect(r(npsha(19.95, 0.3, 2.0), 2)).toBe('6.60');
    expect(npsha(19.95, 0.3, 2.0)).toBeGreaterThan(3);
  });
  it('사례 4(SE13): 360 g ÷ 0.2 g = 1,800배', () => {
    expect(360 / 0.2).toBe(1800);
  });
  it('사례 5(MN05): 1× = 1,800 ÷ 60 = 30 Hz · 날개 6 × 30 = 180 Hz · 1.2 → 3.6 = 3배 · 구역 B/C 1.8 < 3.6 < C/D 4.5', () => {
    expect(1800 / 60).toBe(30);
    expect(6 * 30).toBe(180);
    expect(r(3.6 / 1.2, 0)).toBe('3');
    expect(3.6 > 1.8 && 3.6 < 4.5).toBe(true);
  });
});

describe('채점과 보고서', () => {
  const c1 = CASES[0];

  it('근거 없이 부품부터 갈면 근거 점수가 깎이고, 보고서·길에 남는다', () => {
    const p = walk(c1, ['analyzer', 'back', 'calc', 'n2', 'move', 'gph']);
    const d = debrief(c1, p);
    expect(d.outcome.kind).toBe('solved');
    expect(d.safety.pass).toBe(true);
    expect(d.evidence.swapsBeforeEvidence).toBe(1);
    expect(d.evidence.score).toBe(65);
    expect(d.efficiency.score).toBeLessThan(100);
    expect(d.path[0].label).toContain('센서');
    expect(d.report).toContain('분석기 센서 교체');
  });

  it('판별이 안 되는 시도(guess)는 감점, 시간은 쌓인다', () => {
    const p = walk(c1, ['data', 'calc', 'cda', 'back', 'calc', 'n2', 'move', 'gph']);
    const d = debrief(c1, p);
    expect(d.evidence.guesses).toBe(1);
    expect(d.evidence.score).toBe(85);
    expect(d.minutes).toBe(15 + 15 + 10 + 15 + 15 + 30 + 60 + 30);
  });

  it('ppm 만 보고 닫으면 «부분» — 보고서 상태 줄이 그대로', () => {
    const d = debrief(c1, walk(c1, ['data', 'calc', 'n2', 'move', 'ppm']));
    expect(d.outcome.kind).toBe('partial');
    expect(d.report).toContain('③ 상태: CO ppm 은 내려갔으나 g/h 전후 비교 없음');
  });

  it('보고서 초안은 MN14 뼈대 순서 — 요약 세 줄 → 현상 → 조사 → 원인 → 조치 → 근거 → 재발 방지', () => {
    const best = bestPath(c1)!;
    const rep = debrief(c1, walk(c1, best.steps.map((s) => s.choice))).report;
    const order = ['■ 요약(세 줄)', '① ', '② 원인:', '③ 상태:', '1. 현상', '2. 조사', '3. 원인', '4. 조치', '5. 근거', '6. 재발 방지'];
    let at = -1;
    for (const k of order) {
      const i = rep.indexOf(k, at + 1);
      expect(i, k).toBeGreaterThan(at);
      at = i;
    }
    expect(rep).toContain('N2 감량 시험으로 확인');
    expect(rep).toContain('사이트 절차·제조사 매뉴얼 우선');
  });

  it('끝나지 않은 길은 채점하지 않는다 · 없는 선택지는 오류', () => {
    expect(() => debrief(c1, startPlay(c1))).toThrow();
    expect(() => choose(c1, startPlay(c1), '없음')).toThrow();
  });
});

describe('추세 그림 점', () => {
  it('step·pulse·ramp·wave·saw — 값은 from·to 범위 안, 결정적', () => {
    const base = { title: 't', unit: 'u', from: 2, to: 8 } as const;
    for (const shape of ['step', 'ramp', 'wave', 'saw', 'pulse'] as const) {
      const pts = trendPoints({ ...base, shape, band: { from: 0.4, to: 0.6, label: 'b' } }, 41);
      expect(pts.length).toBe(41);
      for (const v of pts) { expect(v).toBeGreaterThanOrEqual(2 - 1e-9); expect(v).toBeLessThanOrEqual(8 + 1e-9); }
      expect(trendPoints({ ...base, shape, band: { from: 0.4, to: 0.6, label: 'b' } }, 41)).toEqual(pts);
    }
    const step = trendPoints({ ...base, shape: 'step', at: 0.5 }, 11);
    expect(step[0]).toBe(2); expect(step[10]).toBe(8);
    const ramp = trendPoints({ ...base, shape: 'ramp', at: 0 }, 11);
    expect(ramp[0]).toBe(2); expect(ramp[10]).toBe(8);
    const pulse = trendPoints({ ...base, shape: 'pulse', band: { from: 0.4, to: 0.6, label: 'b' } }, 11);
    expect(pulse[0]).toBe(2); expect(pulse[5]).toBe(8); expect(pulse[10]).toBe(2);
  });
});

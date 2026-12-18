// 재료 실험실 — 탭마다 그 레슨의 풀이·퀴즈 숫자를 도구 모듈이 그대로 다시 내는지 본다.
import { describe, expect, it } from 'vitest';
import { boltClass, boltLoad, carbonEq, decode } from './symbol';
import { concentrate, GRADES, pren, prenCalc } from './pren';
import { FC, micro, region, lever } from './fec';
import { judge, vtablePick, hotNotes } from './select';
import { compSet, fit, squeeze, swell } from './elast';
import { areaEffect, cell, G_PER_MA_YEAR, makeRound, metal, MM_PER_UA } from './galv';
import { FORMS, makeQuiz } from './forms';
import { coupon, lifeCalc, parabolic, pitting } from './life';
import { allowable, expansion, factorAt, pnFromSdr } from './derate';
import { plateMass, yearCost } from './compare';
import { rng } from './fmt';

const ok = <T extends { ok: boolean }>(r: T) => { expect(r.ok).toBe(true); return r as Extract<T, { ok: true }>; };

describe('symbol — MT05·MT02', () => {
  it('기호 문법: SCM440 · SM45C · SS275(KS 항복) · SS400(JIS 인장) · 1045 · 4140 · STS316L', () => {
    const a = ok(decode('SCM440'));
    expect(a.what).toBe('크롬–몰리브덴강');
    expect(a.lines.join()).toContain('탄소 약 0.4 %');
    expect(a.peers).toContain('AISI 4140');
    expect(ok(decode('sm45c')).lines[0]).toContain('탄소 약 0.45 %');
    expect(ok(decode('S45C')).std).toBe('JIS');
    expect(ok(decode('SS275')).lines[0]).toContain('최소 항복 강도 275 MPa');
    expect(ok(decode('SS 400')).lines[0]).toContain('최소 인장 강도 400 MPa');
    expect(ok(decode('AISI 1045')).lines.join()).toContain('탄소강');
    expect(ok(decode('4140')).what).toBe('Cr–Mo 강');
    const s = ok(decode('STS316L'));
    expect(s.lines.join()).toContain('L = 저탄소');
    expect(s.peers).toContain('EN 1.4404');
    expect(ok(decode('1.4301')).what).toContain('304');
    expect(ok(decode('42CrMo4')).peers).toContain('SCM440(KS·JIS)');
    expect(ok(decode('2205')).what).toBe('듀플렉스 스테인리스');
    expect(ok(decode('ASTM A312 TP316L')).lines[0]).toContain('배관');
    expect(decode('XYZ123').ok).toBe(false);
  });

  it('볼트 표시: A4-80 = 316 계열·800 MPa · A2-70 = 304 · B7 · 10.9 → 1,000 / 900 MPa', () => {
    const a = ok(decode('A4-80'));
    expect(a.lines.join()).toContain('316 계열');
    expect(a.lines.join()).toContain('800 MPa');
    expect(ok(decode('a2–70')).lines[0]).toContain('304 계열');
    expect(ok(decode('B7')).lines[0]).toContain('Cr–Mo');
    expect(boltClass('10.9')).toEqual({ Rm: 1000, Re: 900 });
    expect(ok(decode('8.8')).lines[1]).toContain('640 MPa');
    expect(decode('7.7').ok).toBe(false);
  });

  it('풀이 ① M12 A4-80 → 67,440 N · A2-70 59,010 N · 함정 90,478 N(1.34배) · q5 59.0 kN', () => {
    const a = ok(boltLoad('M12', 800, 'A4-80'));
    expect(a.F).toBeCloseTo(67440, 6);
    expect(Math.round(a.Fnom)).toBe(90478);
    expect(a.ratio.toFixed(2)).toBe('1.34');
    expect(a.steps[2]).toContain('67,440 N ≈ 67.4 kN');
    const b = ok(boltLoad('M12', 700, 'A2-70'));
    expect(b.F).toBeCloseTo(59010, 6);
    expect((b.F / 1000).toFixed(1)).toBe('59.0');
  });

  it('풀이 ② 탄소 당량 0.293 · 0.775 · q6 0.49', () => {
    const z = { Cr: 0, Mo: 0, V: 0, Ni: 0, Cu: 0 };
    expect(ok(carbonEq({ ...z, C: 0.16, Mn: 0.8 })).CE.toFixed(3)).toBe('0.293');
    const s = ok(carbonEq({ ...z, C: 0.4, Mn: 0.75, Cr: 1.05, Mo: 0.2 }));
    expect(s.CE.toFixed(3)).toBe('0.775');
    expect(s.easy).toBe(false);
    expect(ok(carbonEq({ C: 0.18, Mn: 1.2, Cr: 0.3, Mo: 0.1, V: 0, Ni: 0.3, Cu: 0.15 })).CE.toFixed(2)).toBe('0.49');
  });
});

describe('pren — MT06·MT14', () => {
  it('304 19.0 · 316L 24.73 · 2205 35.78 · 2507 42.52 · q4 35.8', () => {
    const want: Record<string, string> = { '304': '19.00', '316L': '24.73', '2205': '35.78', '2507': '42.52' };
    for (const g of GRADES) expect(pren(g.Cr, g.Mo, g.N).toFixed(2)).toBe(want[g.id]);
    const r = ok(prenCalc(22.5, 3.2, 0.17));
    expect(r.P.toFixed(1)).toBe('35.8');
    expect(r.steps[2]).toContain('22.5 + 10.56 + 2.72 = 35.78');
    expect(ok(prenCalc(25, 4, 0.27)).band).toContain('슈퍼');
  });

  it('농축: 200 mg/L·5 % → 4,000(20배) · q5 150 → 3,000 · MT14 pH 3.00 → 1.70, 3.70 ×25 → 2.30', () => {
    const a = ok(concentrate(200, 0.05));
    expect(a.c2).toBeCloseTo(4000, 9);
    expect(a.factor).toBeCloseTo(20, 9);
    expect(ok(concentrate(150, 0.05)).c2).toBeCloseTo(3000, 9);
    expect(ok(concentrate(0, 0.05, 3)).pH2!.toFixed(2)).toBe('1.70');
    expect(ok(concentrate(0, 1 / 25, 3.7)).pH2!.toFixed(2)).toBe('2.30');
    expect(concentrate(100, 0).ok).toBe(false);
  });
});

describe('fec — MT03', () => {
  it('풀이 ① 0.40 %C: 펄라이트 0.507 · 초석 페라이트 0.493 · 검산 0.40', () => {
    const m = micro(0.4, 700);
    expect(region(0.4, 700)).toBe('fp');
    expect(m.pearlite.toFixed(3)).toBe('0.507');
    expect(m.ferrite.toFixed(3)).toBe('0.493');
    expect(m.steps[1]).toContain('0.38 ÷ 0.75 = 0.507');
    expect(m.steps[3]).toContain('= 0.4 %C');
  });
  it('q4 0.20 → 24 % · q5 1.0 → 초석 시멘타이트 3.9 % · 펄라이트 속 페라이트 0.887', () => {
    expect((micro(0.2, 650).pearlite * 100).toFixed(0)).toBe('24');
    const m = micro(1.0, 650);
    expect(region(1.0, 650)).toBe('pc');
    expect((m.cementite * 100).toFixed(1)).toBe('3.9');
    expect(lever(FC.E, FC.A, FC.CM).toFixed(3)).toBe('0.887');
    expect(micro(0.77, 650).steps[1]).toContain('5.9 ÷ 6.65 = 0.887');
  });
  it('영역: 912 °C·0 %C 위는 γ, 0.40 %C 760 °C 는 α + γ, 1.5 %C 900 °C 는 γ + Fe3C, 공석 727 °C 선', () => {
    expect(region(0, 950)).toBe('g');
    expect(region(0.4, 760)).toBe('ag');
    expect(region(0.4, 850)).toBe('g');
    expect(region(1.5, 900)).toBe('gc');
    expect(region(1.5, 1100)).toBe('g');
    expect(region(0.01, 800)).toBe('a');
    expect(region(0.77, 726)).toBe('p');
  });
});

describe('select — MT09·MT07', () => {
  const v = (T: number, c: Parameters<typeof judge>[1]) => Object.fromEntries(judge(T, c).map((x) => [x.m.id, x.worst]));
  it('풀이 ① 70 °C: PVC 온도 탈락, PP·PVDF 통과', () => {
    const r = v(70, []);
    expect(r.pvc).toBe('x');
    expect(r.pp).toBe('o');
    expect(r.pvdf).toBe('o');
  });
  it('약품 칸: PP+산화제 × · PVDF+알칼리 △ · 티타늄+HF × · 스테인리스+HCl × · Ni–Cu 합금+HF ○ · 알루미늄+NaOH × · 구리+NH3 × · 유리+HF ×', () => {
    expect(v(40, ['ox']).pp).toBe('x');
    expect(v(40, ['naoh']).pvdf).toBe('c');
    const hf = v(40, ['hf']);
    expect(hf.ti).toBe('x'); expect(hf.monel).toBe('o'); expect(hf.glass).toBe('x'); expect(hf.ss).toBe('x');
    expect(v(40, ['hcl']).nimocr).toBe('o');
    expect(v(40, ['naoh']).al).toBe('x');
    expect(v(40, ['nh3']).cu).toBe('x');
    expect(v(40, ['nh3']).pp).toBe('n'); // 레슨에 없는 칸은 지어내지 않는다
    expect(v(350, ['cl']).duplex).toBe('x');
    expect(hotNotes(800, ['hf']).join()).toContain('MoF6');
  });
  it('풀이 ② 가상 표: 네 운전 모두 × 없는 재질은 PFA 하나', () => {
    expect(vtablePick([0, 1, 2, 3]).filter((r) => r.worst !== 'x').map((r) => r.name)).toEqual(['PFA']);
    expect(vtablePick([2]).filter((r) => r.worst !== 'x').map((r) => r.name)).toEqual(['PP', 'PFA']);
  });
});

describe('elast — MT10', () => {
  it('찌그러짐 3.53/2.80 → 20.7 % · q4 5.33/4.30 → 19.3 %', () => {
    expect(ok(squeeze(3.53, 2.8)).s.toFixed(1)).toBe('20.7');
    expect(ok(squeeze(5.33, 4.3)).s.toFixed(1)).toBe('19.3');
  });
  it('풀이 ① 압축 영구 변형 65.9 % (함정 16.4 %) · q5 40 %', () => {
    const r = ok(compSet(3.53, 2.95, 2.65));
    expect(r.cs.toFixed(1)).toBe('65.9');
    expect(r.pressed.toFixed(1)).toBe('24.9');
    expect(r.steps[4]).toContain('16.4 %');
    expect(ok(compSet(2.62, 2.36, 1.97)).cs.toFixed(0)).toBe('40');
  });
  it('풀이 ② 부피 18 % → 지름 ×1.0567 → 3.73 mm · 24.9 % · 함정 4.17 mm', () => {
    const r = ok(swell(3.53, 2.8, 18));
    expect(r.k.toFixed(4)).toBe('1.0567');
    expect(r.d2.toFixed(2)).toBe('3.73');
    expect(r.s2.toFixed(1)).toBe('24.9');
    expect(r.steps[3]).toContain('4.17 mm');
  });
  it('호환표: NH3 → FKM ×·EPDM ○ · 기름 + NH3 → 모든 줄 ○ 는 FFKM 뿐', () => {
    const a = Object.fromEntries(fit(['amine']).map((x) => [x.id, x.worst]));
    expect(a.fkm).toBe('x'); expect(a.epdm).toBe('o');
    const b = fit(['oil', 'amine']).filter((x) => x.worst === 'o').map((x) => x.id);
    expect(b).toEqual(['ffkm']);
    expect(fit(['oil'], 180).find((x) => x.id === 'nbr')!.tempOk).toBe(false);
  });
});

describe('galv — MT12', () => {
  it('전지 전압 0.78 · 0.32 · 1.10 V', () => {
    expect(ok(cell('cu', 'fe')).V.toFixed(2)).toBe('0.78');
    expect(ok(cell('fe', 'zn')).anode).toBe('아연');
    expect(ok(cell('fe', 'zn')).V.toFixed(2)).toBe('0.32');
    expect(ok(cell('zn', 'cu')).V.toFixed(2)).toBe('1.10');
  });
  it('패러데이 1 mA·1년 = 9.13 g · 1 µA/cm² = 0.0116 mm/년 · 경우 A 0.0023 · 경우 B 5.8 · 약 2,500배', () => {
    expect(G_PER_MA_YEAR.toFixed(2)).toBe('9.13');
    expect(MM_PER_UA.toFixed(4)).toBe('0.0116');
    const A = ok(areaEffect(10, 500)), B = ok(areaEffect(500, 10));
    expect(A.ia).toBeCloseTo(0.2, 9);
    expect(A.rate!.toFixed(4)).toBe('0.0023');
    expect(B.ia).toBeCloseTo(500, 9);
    expect(B.rate!.toFixed(1)).toBe('5.8');
    expect(Math.round(B.ia / A.ia)).toBe(2500);
    expect(B.danger).toBe(true); expect(A.danger).toBe(false);
  });
  it('게임: 서로 다른 무리, 애노드는 활성 쪽, 넓이 다름', () => {
    const r = rng(7);
    for (let i = 0; i < 200; i++) {
      const q = makeRound(r);
      expect(Math.abs(metal(q.a).rank - metal(q.b).rank)).toBeGreaterThanOrEqual(2);
      expect(metal(q.anode).rank).toBe(Math.min(metal(q.a).rank, metal(q.b).rank));
      expect(q.areaA).not.toBe(q.areaB);
    }
  });
});

describe('forms — MT13', () => {
  it('퀴즈: 카드 8장, 보기 4개 중 정답 하나, 정답 자리가 섞인다', () => {
    const pos = new Set<number>();
    for (let s = 1; s <= 20; s++) {
      for (const q of makeQuiz(rng(s))) {
        expect(q.options).toHaveLength(4);
        expect(q.options.filter((o) => o.id === q.card.id)).toHaveLength(1);
        expect(new Set(q.options.map((o) => o.id)).size).toBe(4);
        pos.add(q.options.findIndex((o) => o.id === q.card.id));
      }
    }
    expect(pos.size).toBe(4);
    expect(new Set(FORMS.map((c) => c.id)).size).toBe(FORMS.length);
  });
});

describe('life — MT13·MT15·MT12', () => {
  it('MT13 풀이 ② 6.0 → 5.4(3년), 최소 3.0: 0.2 mm/년 · 12년 · 6년 · 함정 15년', () => {
    const r = ok(lifeCalc([{ t: 0, x: 6.0 }, { t: 3, x: 5.4 }], 3.0));
    expect(r.rate.toFixed(1)).toBe('0.2');
    expect(r.life).toBeCloseTo(12, 9);
    expect(r.next).toBeCloseTo(6, 9);
    expect(r.steps.at(-1)).toContain('= 15년');
  });
  it('MT13 q6 8.0 → 6.8(4년), 최소 4.4 → 8년', () => {
    expect(ok(lifeCalc([{ t: 0, x: 8.0 }, { t: 4, x: 6.8 }], 4.4)).life.toFixed(1)).toBe('8.0');
  });
  it('MT15 풀이 ②: 두 점 0.60 · 3.5년 · 최소제곱 −0.592 · 3.5년 · 1.75년', () => {
    const r = ok(lifeCalc([{ t: 0, x: 6.0 }, { t: 0.5, x: 5.68 }, { t: 1.0, x: 5.42 }, { t: 1.5, x: 5.1 }], 3.0));
    expect(r.r2.toFixed(2)).toBe('0.60');
    expect(r.life2.toFixed(1)).toBe('3.5');
    expect(r.life2 / 2).toBeCloseTo(1.75, 9);
    expect(r.fit!.b.toFixed(3)).toBe('-0.592');
    expect(r.lifeL!.toFixed(1)).toBe('3.5');
    expect(r.steps.join('\n')).toContain('−0.74 ÷ 1.25');
  });
  it('MT13 풀이 ① 공식 계수 25 · 150년 vs 6년 · 기본 카드 20', () => {
    const r = ok(pitting(0.02, 1, 0.5, 3.0));
    expect(r.pf).toBeCloseTo(25, 9);
    expect(r.tAvg).toBeCloseTo(150, 9);
    expect(r.tPit).toBeCloseTo(6, 9);
    expect(ok(pitting(0.04, 1, 0.8, 3)).pf).toBeCloseTo(20, 9);
  });
  it('MT12 풀이 ① 쿠폰 0.116 mm/년 · 25.9년 · 함정 116 · q5 0.178', () => {
    const r = ok(coupon(0.15, 7.87, 20, 720, 3.0));
    expect(r.rate.toFixed(3)).toBe('0.116');
    expect(r.years!.toFixed(0)).toBe('26');
    expect(r.steps[0]).toContain('13,140');
    expect(r.steps[1]).toContain('113,328');
    expect(ok(coupon(0.4, 7.87, 25, 1000)).rate.toFixed(3)).toBe('0.178');
  });
  it('MT15 포물선: 100 h 10 µm → 400 h 20 µm · 풀이 ① k 0.625 → 4,000 h 50 µm, 9,000 h 75 µm', () => {
    expect(ok(parabolic(100, 10, 400)).x).toBeCloseTo(20, 9);
    const r = ok(parabolic(1000, 25, 4000));
    expect(r.k).toBeCloseTo(0.625, 12);
    expect(r.x).toBeCloseTo(50, 9);
    expect(r.lin).toBeCloseTo(100, 9);
    expect(ok(parabolic(1000, 25, 9000)).x).toBeCloseTo(75, 9);
  });
});

describe('derate — MT08·MT09', () => {
  it('MT08 풀이 ① PE100 SDR11 → PN 16 · 40 °C × 0.74 = 11.84 bar · 함정 20 / 14.5 · q4 SDR17 → 10', () => {
    const p = ok(pnFromSdr(10, 1.25, 11));
    expect(p.PN).toBeCloseTo(16, 9);
    expect(p.steps[2]).toContain('= 20 bar');
    expect(p.steps[3]).toContain('= 14.5 bar');
    expect(ok(allowable(16, [{ T: 40, k: 0.74 }], 40, undefined)).Pa.toFixed(2)).toBe('11.84');
    expect(ok(pnFromSdr(10, 1.25, 17)).PN).toBeCloseTo(10, 9);
  });
  it('MT09 풀이 ① 70 °C·4 bar: PP 5.0(1.25배) · PVDF 9.6(2.4배) · PVC 온도 탈락 · q4 4.5 < 5 · 기본 8.8 · 7', () => {
    const pp = ok(allowable(10, [{ T: 70, k: 0.5 }], 70, 4, { name: 'PP', lim: [80, 100] }));
    expect(pp.Pa).toBeCloseTo(5, 9); expect(pp.margin).toBeCloseTo(1.25, 9); expect(pp.pass).toBe(true);
    const pv = ok(allowable(16, [{ T: 70, k: 0.6 }], 70, 4, { name: 'PVDF', lim: [120, 140] }));
    expect(pv.Pa).toBeCloseTo(9.6, 9); expect(pv.margin).toBeCloseTo(2.4, 9);
    const pvc = ok(allowable(10, [{ T: 70, k: 0.5 }], 70, 4, { name: 'PVC', lim: [60, 60] }));
    expect(pvc.overTemp).toBe(true); expect(pvc.pass).toBe(false);
    const q4 = ok(allowable(10, [{ T: 60, k: 0.45 }], 60, 5));
    expect(q4.Pa).toBeCloseTo(4.5, 9); expect(q4.pass).toBe(false);
    expect(ok(allowable(16, [{ T: 80, k: 0.55 }], 80, undefined)).Pa).toBeCloseTo(8.8, 9);
    expect(ok(allowable(10, [{ T: 40, k: 0.7 }], 40, undefined)).Pa).toBeCloseTo(7, 9);
  });
  it('표 사이는 직선, 표 밖은 «자료 없음»', () => {
    expect(factorAt([{ T: 40, k: 0.8 }, { T: 60, k: 0.6 }], 50)).toBeCloseTo(0.7, 12);
    expect(factorAt([{ T: 40, k: 0.8 }], 30)).toBeCloseTo(0.9, 12);
    expect(Number.isNaN(factorAt([{ T: 40, k: 0.8 }], 50))).toBe(true);
    expect(allowable(10, [{ T: 40, k: 0.8 }], 50, 4).ok).toBe(false);
  });
  it('선팽창: PP 10 m·40 K → 60 mm · 강 4.8 mm · q5 6 m·50 K → 45 mm', () => {
    expect(ok(expansion(1.5e-4, 10000, 40)).dL).toBeCloseTo(60, 9);
    expect(ok(expansion(1.2e-5, 10000, 40)).dL).toBeCloseTo(4.8, 9);
    expect(ok(expansion(1.5e-4, 6000, 50)).dL).toBeCloseTo(45, 9);
  });
});

describe('compare — MT07', () => {
  it('풀이 ① 1.0 m × 0.5 m × 4 mm → 2,000 cm³ · Ti 9.0 · 316L 16.0 · C-276 17.8 kg · 함정 90.2 kg · q5 13.3 kg', () => {
    const r = ok(plateMass(1000, 500, 4));
    expect(r.V).toBeCloseTo(2000, 9);
    const kg = Object.fromEntries(r.rows.map((x) => [x.name, x.kg]));
    expect(kg['티타늄'].toFixed(2)).toBe('9.02');
    expect(kg['316L'].toFixed(1)).toBe('16.0');
    expect(kg['C-276 류'].toFixed(2)).toBe('17.78');
    expect(r.trap).toContain('90.2 kg');
    const q5 = ok(plateMass(600, 500, 5));
    expect(q5.rows.find((x) => x.name === 'C-276 류')!.kg.toFixed(1)).toBe('13.3');
  });
  it('풀이 ② 316L 5.0 vs C-276 3.25 → 0.65(35 % 적다) · q7 9.0 vs 4.0', () => {
    const r = ok(yearCost([{ name: '316L', part: 1, months: 6 }, { name: 'C-276 류', part: 5, months: 24 }], 1.5));
    expect(r.rows.map((x) => x.total)).toEqual([5, 3.25]);
    expect(r.steps[2]).toContain('0.65 → 약 35 % 적다');
    const q = ok(yearCost([{ name: '316L', part: 1, months: 4 }, { name: 'C-276 류', part: 6, months: 24 }], 2));
    expect(q.rows.map((x) => x.total)).toEqual([9, 4]);
  });
});

// 공정·배기 실험실 — 계산 한 곳(화면 없음). 숫자는 SE 레슨의 풀이와 같은 글자로 맞춘다(semilab.test.ts 가 대조).
// 원자량은 IUPAC 2021 약식값(CONTENT_GUIDE §4) — SiO2 60.083 · HF 20.006 · NaOH 39.997(레슨 «40.00») · CaF2 78.074.
import { pfcOf, type PfcId } from '../../engine';

export const AW = {
  H: 1.008, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Na: 22.99, Al: 26.982, Si: 28.085,
  P: 30.974, S: 32.06, Cl: 35.45, Ca: 40.078, Ti: 47.867, As: 74.922, Br: 79.904, W: 183.84,
} as const;
const A = AW;
export const M = {
  SiO2: A.Si + 2 * A.O, HF: A.H + A.F, HCl: A.H + A.Cl, NaOH: A.Na + A.O + A.H,
  As2O3: 2 * A.As + 3 * A.O, P2O5: 2 * A.P + 5 * A.O, B2O3: 2 * A.B + 3 * A.O, Al2O3: 2 * A.Al + 3 * A.O,
  CaF2: A.Ca + 2 * A.F, CaOH2: A.Ca + 2 * (A.O + A.H), CaCl2: A.Ca + 2 * A.Cl, CO2: A.C + 2 * A.O, CH4: A.C + 4 * A.H,
} as const;

/** 표준 상태 몰부피 [L/mol] — 0 °C 22.414, 20 °C 24.055(SE03 풀이 ①) */
export const VM = { c0: 22.414, c20: 24.055 } as const;
export type Basis = keyof typeof VM;

export interface Fail { ok: false; errors: string[] }
const fail = (...errors: string[]): Fail => ({ ok: false, errors });
const fin = (...x: number[]) => x.every(Number.isFinite);

/** 화면 숫자: 소수 d 자리, 천 단위 쉼표, 음수는 진짜 빼기 */
export function f(v: number, d = 2): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(d));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: d });
  return r < 0 ? `−${s}` : s;
}
/** 유효숫자 n 자리 */
export function g(v: number, n = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-4 && a < 1e9) return f(v, Math.min(9, Math.max(0, n - 1 - Math.floor(Math.log10(a)))));
  const [m, e] = v.toExponential(n - 1).split('e');
  return `${m.replace('-', '−')}×10^${Number(e)}`;
}

// ── ① 파우더·산 생성량 (SE03·SE04·SE05·SE06·SE11) ─────────────────────────
export interface Product { name: string; M: number; n: number }
export interface Source {
  id: string; label: string; eq: string; lessons: string[];
  solid?: Product; acid?: Product; note?: string;
}
/** 가스 1 mol 이 끝까지 반응(분해)했을 때 남는 고체·산 — 레슨에 적힌 반응식만 */
export const SOURCES: readonly Source[] = [
  { id: 'SiH4', label: 'SiH4 실레인', eq: 'SiH4 + 2 O2 → SiO2 + 2 H2O', lessons: ['SE03'], solid: { name: 'SiO2', M: M.SiO2, n: 1 } },
  { id: 'TEOS', label: 'TEOS (기화한 양)', eq: 'Si(OC2H5)4 → SiO2 + CO2 + H2O', lessons: ['SE03'], solid: { name: 'SiO2', M: M.SiO2, n: 1 }, note: 'Si 원자 1개 → SiO2 1개. CO2·H2O 는 따로 세지 않았어요.' },
  { id: 'SiH2Cl2', label: 'SiH2Cl2 DCS', eq: 'SiH2Cl2 + O2 → SiO2 + 2 HCl', lessons: ['SE05'], solid: { name: 'SiO2', M: M.SiO2, n: 1 }, acid: { name: 'HCl', M: M.HCl, n: 2 } },
  { id: 'SiF4', label: 'SiF4 사불화규소', eq: 'SiF4 + 2 H2O → SiO2 + 4 HF', lessons: ['SE04'], solid: { name: 'SiO2', M: M.SiO2, n: 1 }, acid: { name: 'HF', M: M.HF, n: 4 }, note: '실제로는 HF 일부가 H2SiF6 가 돼요 — «모두 HF» 는 단순화한 상한(SE04).' },
  { id: 'WF6', label: 'WF6 육불화텅스텐', eq: 'WF6 + 3 H2 → W + 6 HF (또는 WF6 + 3 H2O → WO3 + 6 HF)', lessons: ['SE03', 'SE02'], acid: { name: 'HF', M: M.HF, n: 6 }, note: '어느 길로 가든 F 원자 6개 → HF 6개(SE03 풀이 ②). 고체(W·WO3)는 길마다 달라 세지 않았어요.' },
  { id: 'BCl3', label: 'BCl3 삼염화붕소', eq: 'BCl3 + 3 H2O → B(OH)3 + 3 HCl', lessons: ['SE02'], acid: { name: 'HCl', M: M.HCl, n: 3 } },
  { id: 'TiCl4', label: 'TiCl4 사염화타이타늄', eq: '6 TiCl4 + 8 NH3 → 6 TiN + 24 HCl + N2', lessons: ['SE03'], acid: { name: 'HCl', M: M.HCl, n: 4 }, note: 'TiN 은 챔버 막이라 스크러버 고체로 세지 않았어요. NH3 와 만나면 NH4Cl 흰 가루도 생겨요.' },
  { id: 'Cl2', label: 'Cl2 염소', eq: 'Cl → HCl (H 충분 시)', lessons: ['SE11'], acid: { name: 'HCl', M: M.HCl, n: 2 } },
  { id: 'NF3', label: 'NF3 삼불화질소', eq: '4 NF3 + 3 CH4 + 3 O2 → 2 N2 + 12 HF + 3 CO2', lessons: ['SE06', 'SE11'], acid: { name: 'HF', M: M.HF, n: 3 } },
  { id: 'F2', label: 'F2 불소', eq: 'F2 + H2 → 2 HF', lessons: ['SE06'], acid: { name: 'HF', M: M.HF, n: 2 } },
  { id: 'CF4', label: 'CF4 사불화탄소', eq: 'CF4 + 2 H2O → CO2 + 4 HF', lessons: ['SE11'], acid: { name: 'HF', M: M.HF, n: 4 }, note: '분해된 몫만 HF 가 돼요 — «반응 비율»에 DRE 를 넣어요.' },
  { id: 'C2F6', label: 'C2F6 육불화에탄', eq: 'F 원자 6개 → HF 최대 6개', lessons: ['SE11'], acid: { name: 'HF', M: M.HF, n: 6 }, note: '분해된 몫만 — 부산물 CF4 로 다시 붙은 F 는 HF 가 아니에요(SE09).' },
  { id: 'CHF3', label: 'CHF3 삼불화메탄', eq: 'F 원자 3개 → HF 최대 3개', lessons: ['SE11'], acid: { name: 'HF', M: M.HF, n: 3 } },
  { id: 'SF6', label: 'SF6 육불화황', eq: 'F 원자 6개 → HF 최대 6개', lessons: ['SE11'], acid: { name: 'HF', M: M.HF, n: 6 }, note: 'S 는 SOx 로 가요(따로 세지 않았어요).' },
  { id: 'AsH3', label: 'AsH3 아르신', eq: '2 AsH3 + 3 O2 → As2O3 + 3 H2O', lessons: ['SE05'], solid: { name: 'As2O3', M: M.As2O3, n: 0.5 }, note: '독성 가스는 없어져도 비소 가루(As2O3)는 독성 물질 — 세정수·파우더로 따라가요.' },
  { id: 'PH3', label: 'PH3 포스핀', eq: '2 PH3 + 4 O2 → P2O5 + 3 H2O', lessons: ['SE05'], solid: { name: 'P2O5', M: M.P2O5, n: 0.5 } },
  { id: 'B2H6', label: 'B2H6 디보레인', eq: 'B2H6 + 3 O2 → B2O3 + 3 H2O', lessons: ['SE05'], solid: { name: 'B2O3', M: M.B2O3, n: 1 } },
  { id: 'TMA', label: 'TMA (기화한 양)', eq: '2 Al(CH3)3 + 3 H2O → Al2O3 + 6 CH4', lessons: ['SE03'], solid: { name: 'Al2O3', M: M.Al2O3, n: 0.5 } },
];
export const sourceOf = (id: string) => SOURCES.find((s) => s.id === id);

export interface PowderRow { id: string; flow: number; unit: 'slm' | 'sccm'; minutes: number; reactPct: number }
export interface PowderOk {
  ok: true; steps: string[];
  rows: { id: string; mol: number; solidG: number; solidName?: string; acidMol: number; acidG: number; acidName?: string }[];
  solidG: number; hfMol: number; hclMol: number; hfG: number; hclG: number; naohG: number;
}
/** 가스 여러 줄 → 고체 g, 산 mol·g, 중화 NaOH g(HF·HCl 1 mol ↔ NaOH 1 mol) */
export function powder(rows: PowderRow[], basis: Basis): PowderOk | Fail {
  if (!rows.length) return fail('가스를 한 줄 이상 넣어 주세요.');
  const vm = VM[basis];
  const steps: string[] = [];
  const out: PowderOk['rows'] = [];
  for (const r of rows) {
    const s = sourceOf(r.id);
    if (!s) return fail(`모르는 가스: ${r.id}`);
    if (!fin(r.flow, r.minutes, r.reactPct)) return fail(`${s.id}: 빈 칸이나 숫자가 아닌 칸이 있어요.`);
    if (r.flow < 0 || r.minutes < 0) return fail(`${s.id}: 유량·시간은 0 이상이어야 해요.`);
    if (r.reactPct < 0 || r.reactPct > 100) return fail(`${s.id}: 반응 비율은 0 ~ 100 % 예요.`);
    const slm = r.unit === 'sccm' ? r.flow / 1000 : r.flow;
    const L = slm * r.minutes;
    const mol = (L / vm) * (r.reactPct / 100);
    steps.push(`${s.id}: ${g(slm)} L/min × ${g(r.minutes)} min = ${g(L)} L → ÷ ${vm} = ${g(L / vm)} mol${r.reactPct < 100 ? ` × ${g(r.reactPct)} % 반응 = ${g(mol)} mol` : ''}`);
    const row = { id: s.id, mol, solidG: 0, acidMol: 0, acidG: 0 } as PowderOk['rows'][number];
    if (s.solid) {
      row.solidName = s.solid.name;
      row.solidG = mol * s.solid.n * s.solid.M;
      steps.push(`  ${s.solid.name} = ${g(mol)} × ${s.solid.n} × ${g(s.solid.M, 5)} g/mol = ${g(row.solidG)} g`);
    }
    if (s.acid) {
      row.acidName = s.acid.name;
      row.acidMol = mol * s.acid.n;
      row.acidG = row.acidMol * s.acid.M;
      steps.push(`  ${s.acid.name} = ${g(mol)} × ${s.acid.n} = ${g(row.acidMol)} mol × ${g(s.acid.M, 5)} = ${g(row.acidG)} g`);
    }
    out.push(row);
  }
  const sum = (k: 'solidG') => out.reduce((a, r) => a + r[k], 0);
  const hfMol = out.filter((r) => r.acidName === 'HF').reduce((a, r) => a + r.acidMol, 0);
  const hclMol = out.filter((r) => r.acidName === 'HCl').reduce((a, r) => a + r.acidMol, 0);
  const naohG = (hfMol + hclMol) * M.NaOH;
  if (hfMol + hclMol > 0) steps.push(`중화 NaOH = (HF ${g(hfMol)} + HCl ${g(hclMol)}) mol × ${g(M.NaOH, 5)} g/mol = ${g(naohG)} g (이론, 100 % 기준)`);
  return { ok: true, steps, rows: out, solidG: sum('solidG'), hfMol, hclMol, hfG: hfMol * M.HF, hclG: hclMol * M.HCl, naohG };
}

// ── ② 세정 주기 HF 부하 (SE06) ─────────────────────────────────────────
export interface CleanIn { nf3: number; cleanMin: number; periodMin: number; toHfPct: number; basis: Basis }
export interface CleanOk { ok: true; steps: string[]; hfG: number; naohG: number; avg: number; peak: number; ratio: number; ch4Min: number; perDay: number; hfDay: number; naohDay: number }
export function cleanLoad(i: CleanIn): CleanOk | Fail {
  if (!fin(i.nf3, i.cleanMin, i.periodMin, i.toHfPct)) return fail('빈 칸이나 숫자가 아닌 칸이 있어요.');
  if (i.nf3 < 0 || i.cleanMin <= 0 || i.periodMin <= 0) return fail('NF3 유량은 0 이상, 세정 시간·주기는 0 보다 커야 해요.');
  if (i.cleanMin > i.periodMin) return fail('세정 시간이 주기보다 길 수 없어요.');
  if (i.toHfPct < 0 || i.toHfPct > 100) return fail('HF 로 가는 비율은 0 ~ 100 % 예요.');
  const vm = VM[i.basis];
  const L = i.nf3 * i.cleanMin, mol = L / vm, hfMol = mol * 3 * (i.toHfPct / 100);
  const hfG = hfMol * M.HF, naohG = hfMol * M.NaOH;
  const avg = hfG / i.periodMin, peak = hfG / i.cleanMin, ratio = i.periodMin / i.cleanMin;
  const perDay = 1440 / i.periodMin;
  const steps = [
    `NF3 부피 = ${g(i.nf3)} L/min × ${g(i.cleanMin)} min = ${g(L)} L → ÷ ${vm} = ${g(mol)} mol`,
    `F 원자 = HF 몰 = ${g(mol)} × 3${i.toHfPct < 100 ? ` × ${g(i.toHfPct)} %` : ''} = ${g(hfMol)} mol → × ${M.HF.toFixed(3)} = ${g(hfG)} g`,
    `NaOH = HF 와 같은 몰 = ${g(hfMol)} × ${M.NaOH.toFixed(3)} = ${g(naohG)} g (이론)`,
    `평균 = ${g(hfG)} g ÷ ${g(i.periodMin)} min = ${g(avg)} g/min · 봉우리 = ${g(hfG)} ÷ ${g(i.cleanMin)} = ${g(peak)} g/min`,
    `봉우리 ÷ 평균 = 주기 ÷ 세정 시간 = ${g(i.periodMin)} ÷ ${g(i.cleanMin)} = ${g(ratio)}배`,
    `H 장부상 최소 CH4 = NF3 × 3 ÷ 4 = ${g(i.nf3)} × 0.75 = ${g(i.nf3 * 0.75)} SLM (4 NF3 + 3 CH4 + 3 O2 → 2 N2 + 12 HF + 3 CO2)`,
  ];
  return { ok: true, steps, hfG, naohG, avg, peak, ratio, ch4Min: i.nf3 * 0.75, perDay, hfDay: hfG * perDay, naohDay: naohG * perDay };
}
/** 그림용: 시간(분) → HF 발생 속도(g/min). 각 주기 앞머리에 세정. */
export function cleanRate(t: number, c: { cleanMin: number; periodMin: number; peak: number }): number {
  const ph = ((t % c.periodMin) + c.periodMin) % c.periodMin;
  return ph < c.cleanMin ? c.peak : 0;
}

// ── ③ 방식 선택 도우미 (SE07) ─────────────────────────────────────────
export type Method = 'wet' | 'burn' | 'heater' | 'plasma' | 'adsorb';
export type Cond = 'pfc' | 'pyro' | 'hydride' | 'acid' | 'powder' | 'nofuel' | 'lowwater' | 'lowpower' | 'nox';
export type Verdict = 'good' | 'care' | 'bad';
export const METHODS: readonly { id: Method; label: string; uses: string; leaves: string }[] = [
  { id: 'wet', label: '습식', uses: '물·NaOH·펌프 전력', leaves: '불소·염이 든 폐수, 슬러지' },
  { id: 'burn', label: '연소식', uses: 'LNG·O2(또는 CDA)·물', leaves: 'CO2(연료), NOx·CO, 산성 폐수, 파우더' },
  { id: 'heater', label: '히터식', uses: '전력·물', leaves: '산성 폐수·파우더, 히터 소모' },
  { id: 'plasma', label: '플라스마식', uses: '큰 전력·물(또는 수증기)', leaves: '산성 폐수, 전극·토치 소모' },
  { id: 'adsorb', label: '흡착식(건식)', uses: '흡착제', leaves: '사용한 흡착제(폐기물)' },
];
export const CONDS: readonly { id: Cond; label: string }[] = [
  { id: 'pfc', label: 'PFC(CF4·C2F6·SF6 등)를 분해해야 한다' },
  { id: 'pyro', label: 'SiH4·H2 같은 자연발화성·가연성 가스가 많다' },
  { id: 'hydride', label: '독성 수소화물(AsH3·PH3)이 적은 유량으로 온다' },
  { id: 'acid', label: '물에 녹는 산성 가스(HF·HCl·SiF4·BCl3)가 있다' },
  { id: 'powder', label: '가루(SiO2 등)가 많이 생긴다' },
  { id: 'nofuel', label: 'LNG 공급이 없거나 연료 사용이 까다롭다' },
  { id: 'lowwater', label: '물·폐수 처리 용량이 작다' },
  { id: 'lowpower', label: '전력 용량이 빠듯하다' },
  { id: 'nox', label: 'NOx·CO 배출 관리가 빠듯하다' },
];
type Rule = Partial<Record<Method, [Verdict, string]>>;
/** 조건 → 방식별 판정과 이유. 이유 글은 SE05·SE07 본문에 적힌 것만. */
export const RULES: Record<Cond, Rule> = {
  pfc: {
    wet: ['bad', 'PFC 는 물에 거의 안 녹고 물과 반응하지 않아 그대로 지나가요(SE07).'],
    burn: ['good', '충분히 뜨거우면 CF4 까지 분해해요(대략 1,200~1,400 °C 이상, L28).'],
    heater: ['care', 'CF4 를 높게 분해하기엔 온도가 모자란 경우가 많아요 — 장비 사양 확인(SE07).'],
    plasma: ['good', '연료 없이 CF4 같은 깨기 어려운 가스에 유리해요(SE07).'],
    adsorb: ['care', '레슨이 다루는 흡착 용도는 적은 유량의 독성 가스예요(SE05·SE07) — PFC 분해 수단으로 다루지 않았어요.'],
  },
  pyro: {
    burn: ['good', '통제된 불꽃에서 태우는 편이 안전하고, H2 가 많은 에피 배기에 잘 맞아요(SE05·SE07).'],
    heater: ['good', 'SiH4·NH3 처럼 비교적 잘 깨지는 가스에 써요(SE07).'],
    wet: ['care', '습식의 대상은 물에 녹거나 물과 반응하는 가스예요. H2 는 연소나 N2 희석으로 다뤄요(SE05).'],
  },
  hydride: {
    adsorb: ['good', '유량이 작고 독성이 강한 이온 주입·확산 배기에 많이 써요. 물·연료가 필요 없어요 — 파과 관리가 핵심(SE05).'],
    burn: ['care', '산화로 없애지만 비소 산화물이 파우더·세정수로 가서 정비·폐수 쪽 노출 관리가 커져요(SE05).'],
    wet: ['bad', 'AsH3·PH3 는 물에 잘 녹지 않아 습식만으로는 부족해요(SE05).'],
  },
  acid: {
    wet: ['good', '물에 잘 녹거나 물과 반응하는 가스에 강해요(SE07).'],
    burn: ['care', '뒤에 습식이 붙어야 생긴 산(HF·HCl)을 받아요(Burn-Wet).'],
    heater: ['care', '뒤에 습식이 붙어야 생긴 산을 받아요.'],
    plasma: ['care', '뒤에 습식이 붙어야 생긴 산을 받아요.'],
  },
  powder: {
    wet: ['good', '가루 일부도 씻겨요(SE07).'],
    burn: ['care', '인렛·반응실에 가루가 쌓여 막혀요 — 막힘 관리·정비 주기(SE10).'],
    heater: ['care', '반응실에 가루가 쌓여요 — 정비 주기를 같이 봐요(SE10).'],
  },
  nofuel: {
    burn: ['bad', 'LNG 와 O2·CDA 가 있어야 하는 방식이에요(SE07).'],
    plasma: ['good', '연료 없이 돌아요 — 연료 제약이 있는 해외 팹의 후보(SE07).'],
    heater: ['good', '불꽃·연료가 없어요(SE07).'],
  },
  lowwater: {
    wet: ['care', '물·NaOH 를 쓰고 폐수가 나와요 — 폐수 처리 능력을 먼저 확인(SE07).'],
    adsorb: ['good', '물·연료가 필요 없어요(SE05).'],
  },
  lowpower: {
    plasma: ['care', '큰 전력과 전극·토치 소모품이 들어요(SE07).'],
    heater: ['care', '전력으로 데우는 방식이에요(SE07).'],
  },
  nox: {
    burn: ['care', '연료가 들고 NOx·CO 같은 부산물이 생겨요(SE07·SE11).'],
  },
};
const RANK: Record<Verdict, number> = { good: 0, care: 1, bad: 2 };
export interface MethodScore { id: Method; verdict: Verdict | 'none'; goods: number; reasons: { cond: Cond; v: Verdict; why: string }[] }
/** 고른 조건마다 방식별 판정을 모아, «안 맞음»이 하나라도 있으면 안 맞음, 아니면 «주의», 맞음만 있으면 맞음. */
export function chooseMethods(conds: Cond[]): MethodScore[] {
  const res = METHODS.map((m) => {
    const reasons = conds.flatMap((c) => {
      const r = RULES[c][m.id];
      return r ? [{ cond: c, v: r[0], why: r[1] }] : [];
    });
    const worst = reasons.reduce<Verdict | 'none'>((w, r) => (w === 'none' || RANK[r.v] > RANK[w] ? r.v : w), 'none');
    return { id: m.id, verdict: worst, goods: reasons.filter((r) => r.v === 'good').length, reasons };
  });
  const key = (s: MethodScore) => (s.verdict === 'none' ? 1.5 : RANK[s.verdict]);
  return res.sort((a, b) => key(a) - key(b) || b.goods - a.goods);
}
/** 이어 붙인 두 단: 남는 몫이 곱해진다 η = 1 − (1 − η₁)(1 − η₂) (SE07) */
export function series(eta1Pct: number, eta2Pct: number, inPpm: number) {
  const pass = (1 - eta1Pct / 100) * (1 - eta2Pct / 100);
  return { eta: (1 - pass) * 100, pass, outPpm: inPpm * pass, wrong: (eta1Pct / 100) * (eta2Pct / 100) * 100 };
}
/** 메탄 1 LPM ≈ 0.597 kW (저위발열량, L13 · SE07 풀이 ②) */
export const KW_PER_LPM_CH4 = 0.597;

// ── ④ 단면도 계산 (SE08) ──────────────────────────────────────────────
/** 체류 시간 τ = V ÷ 실제 유량(반응실 온도로 고친 유량) */
export function residence(vL: number, slm: number, tC: number) {
  if (!fin(vL, slm, tC) || vL <= 0 || slm <= 0 || tC <= -273.15) return fail('부피·유량은 0 보다 크고 온도는 −273.15 °C 보다 높아야 해요.');
  const T = tC + 273.15;
  const actual = slm * T / 273.15;
  const tau = vL / (actual / 60);
  return {
    ok: true as const, actual, tau, wrong: vL / (slm / 60),
    steps: [
      `절대온도: ${f(tC, 2)} + 273.15 = ${f(T, 2)} K, 기준 273.15 K`,
      `실제 유량 = ${g(slm)} × ${f(T, 2)} ÷ 273.15 = ${g(actual)} L/min = ${g(actual / 60)} L/s`,
      `τ = ${g(vL)} L ÷ ${g(actual / 60)} L/s = ${g(tau, 3)} s`,
      `(함정) 온도를 안 고치면 ${g(slm)} ÷ 60 = ${g(slm / 60)} L/s → ${g(vL / (slm / 60), 3)} s`,
    ],
  };
}
/** 메탄을 이론 산소로 태울 때 O2 대 CDA(O2 21 %) — CDA 면 N2 가 더해진다 */
export function oxidizer(ch4: number, o2Frac = 0.21) {
  const o2 = ch4 * 2, cda = o2 / o2Frac;
  return { o2, cda, n2: cda - o2 };
}

// ── ⑤ 압력 추세 → 정비 예측 (SE10) ──────────────────────────────────
export interface TrendIn { d0: number; p0: number; d1: number; p1: number; alarm: number; margin: number }
export interface TrendOk { ok: true; slope: number; left: number; days: number; alarmDay: number; dueDay: number; steps: string[] }
export function trend(i: TrendIn): TrendOk | Fail {
  if (!fin(i.d0, i.p0, i.d1, i.p1, i.alarm, i.margin)) return fail('빈 칸이나 숫자가 아닌 칸이 있어요.');
  if (i.d1 <= i.d0) return fail('두 번째 날이 첫 날보다 뒤여야 해요.');
  const slope = (i.p1 - i.p0) / (i.d1 - i.d0);
  if (!(slope > 0)) return fail(`압력이 오르지 않아요(기울기 ${g(slope)} Pa/일) — 이 추세로는 경보에 닿지 않아요.`);
  const left = i.alarm - i.p1;
  if (left <= 0) return fail('이미 경보값에 닿았거나 넘었어요.');
  const days = left / slope, alarmDay = i.d1 + days, dueDay = alarmDay - i.margin;
  return {
    ok: true, slope, left, days, alarmDay, dueDay,
    steps: [
      `기울기 = (${f(i.p1, 1)} − (${f(i.p0, 1)})) ÷ (${g(i.d1)} − ${g(i.d0)}) = ${g(i.p1 - i.p0)} ÷ ${g(i.d1 - i.d0)} = ${g(slope)} Pa/일`,
      `남은 여유 = ${f(i.alarm, 1)} − (${f(i.p1, 1)}) = ${g(left)} Pa`,
      `남은 시간 = ${g(left)} ÷ ${g(slope)} = ${g(days)}일 → 경보 예상 ${g(alarmDay)}일차`,
      `정비 여유 ${g(i.margin)}일 → 늦어도 ${g(alarmDay)} − ${g(i.margin)} = ${g(dueDay)}일차까지 정비`,
    ],
  };
}
/** 압력 지도: 정비 직후·지금 네 점(P1→P4) → 구간 차압 비교, 가장 많이 커진 구간 */
export function pressureMap(base: number[], now: number[]) {
  if (base.length !== now.length || base.length < 2 || !fin(...base, ...now)) return fail('같은 개수의 압력을 모두 넣어 주세요.');
  const seg = base.slice(1).map((_, k) => {
    const b = base[k] - base[k + 1], n = now[k] - now[k + 1];
    return { k, base: b, now: n, ratio: b !== 0 ? n / b : NaN };
  });
  const worst = seg.reduce((w, s) => (s.ratio > w.ratio ? s : w), seg[0]);
  return { ok: true as const, seg, worst };
}

// ── ⑥ DRE (SE09) ────────────────────────────────────────────────────
export function dre(inAmt: number, outAmt: number) { return (1 - outAmt / inAmt) * 100; }
export interface TracerIn { gasIn: number; totalIn: number; tracer: number; tracerPpm: number; gasPpm: number }
export function tracerDre(i: TracerIn) {
  if (!fin(i.gasIn, i.totalIn, i.tracer, i.tracerPpm, i.gasPpm) || i.gasIn <= 0 || i.totalIn <= 0 || i.tracer <= 0 || i.tracerPpm <= 0 || i.gasPpm < 0)
    return fail('유량·농도는 0 보다 커야 해요(출구 가스 농도는 0 이상).');
  const qOut = i.tracer / (i.tracerPpm * 1e-6);
  const gasOut = qOut * i.gasPpm * 1e-6;
  const d = dre(i.gasIn, gasOut);
  const cIn = (i.gasIn / i.totalIn) * 1e6;
  const concOnly = (1 - i.gasPpm / cIn) * 100;
  return {
    ok: true as const, qOut, gasOut, dre: d, cIn, concOnly,
    steps: [
      `출구 유량 = 추적자 ÷ 출구 추적자 농도 = ${g(i.tracer)} ÷ (${g(i.tracerPpm)} × 10⁻⁶) = ${g(qOut)} SLM`,
      `나간 가스 = ${g(qOut)} × ${g(i.gasPpm)} × 10⁻⁶ = ${g(gasOut)} SLM`,
      `DRE = (1 − ${g(gasOut)} ÷ ${g(i.gasIn)}) × 100 % = ${f(d, 2)} %`,
      `(함정) 입구 농도 = ${g(i.gasIn)} ÷ ${g(i.totalIn)} × 10⁶ = ${g(cIn)} ppm → 농도만 비교 (1 − ${g(i.gasPpm)} ÷ ${g(cIn)}) × 100 = ${f(concOnly, 2)} % — 묽혀진 몫이 «분해»로 잘못 세졌어요`,
    ],
  };
}
/** 1차 반응·플러그 흐름: 통과율 = e^(−kτ). τ₁ 에서 DRE₁ → τ₂ 에서 DRE₂ */
export function dreTau(tau1: number, dre1Pct: number, tau2: number) {
  if (!fin(tau1, dre1Pct, tau2) || tau1 <= 0 || tau2 <= 0 || !(dre1Pct > 0 && dre1Pct < 100)) return fail('체류 시간은 0 보다 크고, DRE 는 0 과 100 % 사이로 넣어 주세요.');
  const p1 = 1 - dre1Pct / 100;
  const k = -Math.log(p1) / tau1;
  const p2 = Math.exp(-k * tau2);
  return {
    ok: true as const, k, p2, dre2: (1 - p2) * 100,
    steps: [
      `통과율 ${g(p1)} = e^(−k × ${g(tau1)}) → k = −ln(${g(p1)}) ÷ ${g(tau1)} = ${g(k, 3)} s⁻¹`,
      `새 통과율 = e^(−${g(k, 3)} × ${g(tau2)}) = ${g(p2, 3)}  (= ${g(p1)}^(${g(tau2)} ÷ ${g(tau1)}))`,
      `새 DRE = (1 − ${g(p2, 3)}) × 100 % = ${f((1 - p2) * 100, 1)} %`,
    ],
  };
}
/** 출구 «양»의 상대 불확도 ±u% → DRE 범위(입구 오차 무시) */
export function dreBand(drePct: number, uPct: number) {
  const p = 1 - drePct / 100;
  return { lo: (1 - p * (1 + uPct / 100)) * 100, hi: (1 - p * (1 - uPct / 100)) * 100 };
}

// ── ⑦ 상충 지도 (SE11) — 정성 ────────────────────────────────────────
export type Knob = 'temp' | 'dilute' | 'o2low' | 'ngas' | 'water';
export type Ind = 'dre' | 'nox' | 'co' | 'hf';
export const INDS: readonly { id: Ind; label: string; good: 'up' | 'down' }[] = [
  { id: 'dre', label: 'DRE(분해)', good: 'up' },
  { id: 'nox', label: 'NOx', good: 'down' },
  { id: 'co', label: 'CO', good: 'down' },
  { id: 'hf', label: '출구 HF·HCl', good: 'down' },
];
/** 손잡이를 «올렸을 때» 각 지표가 움직이는 방향(+1 오름, −1 내림, 0 거의 안 움직임). SE11 상충 지도 카드 그대로. */
export const KNOBS: readonly { id: Knob; label: string; up: string; down: string; oneSided?: boolean; eff: Record<Ind, -1 | 0 | 1>; why: string }[] = [
  { id: 'temp', label: '반응실 온도(연료)', up: '연료 ↑ · 온도 ↑', down: '연료 ↓ · 온도 ↓', eff: { dre: 1, nox: 1, co: -1, hf: 0 }, why: '온도 ↑: DRE ↑ · NOx ↑(열적) · CO ↓(CO → CO2 가 끝까지). 물 쪽 HF 는 거의 그대로.' },
  { id: 'dilute', label: 'N2·과잉 공기 희석', up: '희석 ↑', down: '희석 ↓', eff: { dre: -1, nox: -1, co: 1, hf: 0 }, why: '희석 ↑: 온도·체류 시간 ↓ → DRE ↓ · NOx ↓ · CO ↑.' },
  { id: 'o2low', label: '산소 부족(O2/CDA ↓)', up: '부족이 심해짐', down: '—', oneSided: true, eff: { dre: 0, nox: 0, co: 1, hf: 0 }, why: '산소 부족: CO ↑ · 그을음 위험. 다른 지표는 레슨이 방향을 정하지 않았어요(—).' },
  { id: 'ngas', label: 'N 든 공정 가스(NH3·NF3·N2O)', up: 'N 가스 ↑', down: 'N 가스 ↓', eff: { dre: 0, nox: 1, co: 0, hf: 0 }, why: 'N 이 든 공정 가스 ↑: NOx ↑(연료 NOx, L27).' },
  { id: 'water', label: '세정수 pH·순환 유량', up: 'pH·순환 ↑(회복)', down: 'pH ↓·순환 ↓', eff: { dre: 0, nox: 0, co: 0, hf: -1 }, why: '물 쪽 손잡이는 버너 숫자를 거의 건드리지 않고 출구 HF·HCl 만 움직여요: pH ↓·순환 ↓ → HF·HCl ↑.' },
];
/** 손잡이 값 v(−2 ~ +2) → 지표 수준(−2 ~ +2, 0 = 기준) */
export function tradeLevels(knob: Knob, v: number): Record<Ind, number> {
  const k = KNOBS.find((x) => x.id === knob)!;
  const vv = k.oneSided ? Math.max(0, v) : v;
  const out = {} as Record<Ind, number>;
  for (const i of INDS) out[i.id] = Math.max(-2, Math.min(2, k.eff[i.id] * vv)) || 0; // −0 을 0 으로
  return out;
}

// ── ⑧ 흡수 (SE12) ───────────────────────────────────────────────────
export function lg(liqLmin: number, gasSlm: number, tC: number, designLG: number) {
  if (!fin(liqLmin, gasSlm, tC, designLG) || liqLmin < 0 || gasSlm <= 0 || designLG <= 0) return fail('순환수는 0 이상, 가스·설계 L/G 는 0 보다 커야 해요.');
  const T = tC + 273.15, gas = (gasSlm * T / 273.15) / 1000;
  const ratio = liqLmin / gas, need = designLG * gas;
  return {
    ok: true as const, gas, ratio, need, frac: liqLmin / need,
    steps: [
      `실제 가스 = ${g(gasSlm)} × ${f(T, 2)} ÷ 273.15 = ${g(gas * 1000)} L/min = ${g(gas)} m³/min`,
      `L/G = ${g(liqLmin)} ÷ ${g(gas)} = ${g(ratio, 3)} L/m³`,
      `설계 순환수 = ${g(designLG)} × ${g(gas)} = ${g(need, 3)} L/min → 지금은 ${f((liqLmin / need) * 100, 0)} %`,
    ],
  };
}
/** 묽고 곧바로 중화되는 가스: NTU ≈ ln(입구/출구), Z = HTU × NTU */
export function towerHeight(removalPct: number, htu: number) {
  if (!fin(removalPct, htu) || !(removalPct > 0 && removalPct < 100) || htu <= 0) return fail('제거율은 0 과 100 % 사이, HTU 는 0 보다 커야 해요.');
  const ntu = Math.log(1 / (1 - removalPct / 100));
  return { ok: true as const, ntu, z: ntu * htu };
}

// ── ⑨ 적정 곡선 (SE13) ──────────────────────────────────────────────
export const KW = 1e-14;
export const PKA_HF = 3.17;
export type AcidKind = 'HCl' | 'HF';
/** 몰 기준 중화 비율 frac(NaOH mol ÷ 산 mol)에서 pH — 전하 수지 정확해(부피 변화·CO2 무시, 25 °C) */
export function titrPh(kind: AcidKind, C: number, frac: number): number {
  const Ka = 10 ** -PKA_HF;
  const Na = frac * C;
  const A = (h: number) => (kind === 'HCl' ? C : (C * Ka) / (Ka + h));
  const fn = (lh: number) => { const h = 10 ** lh; return h + Na - A(h) - KW / h; };
  let lo = -15, hi = 1;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (fn(mid) > 0) hi = mid; else lo = mid; }
  return -(lo + hi) / 2;
}
/** 목표 pH 까지의 중화 비율(닫힌 꼴): Na = A(H) + OH − H */
export function fracForPh(kind: AcidKind, C: number, ph: number): number {
  const Ka = 10 ** -PKA_HF, h = 10 ** -ph;
  const a = kind === 'HCl' ? C : (C * Ka) / (Ka + h);
  return (a + KW / h - h) / C;
}
/** 헨더슨–하셀바흐(레슨의 어림): pH = pKa + log(중화된 몫 ÷ 남은 몫) */
export const henderson = (fracPct: number) => PKA_HF + Math.log10(fracPct / (100 - fracPct));
/** pH a → b 에 드는 NaOH g (C mol/L, V L) */
export function doseBetween(kind: AcidKind, C: number, V: number, phA: number, phB: number) {
  const mol = (fracForPh(kind, C, phB) - fracForPh(kind, C, phA)) * C * V;
  return { mol, g: mol * M.NaOH };
}

// ── ⑩ CaF2 침전 (SE14·SE16) ─────────────────────────────────────────
export const KSP_CAF2 = 3.45e-11; // 25 °C, CRC — SE14
/** 순수한 물에 CaF2 포화: 4s³ = Ksp → [F⁻] = 2s */
export function caf2Pure(ksp = KSP_CAF2) {
  const s = Math.cbrt(ksp / 4);
  return { s, fMol: 2 * s, fMgL: 2 * s * A.F * 1000 };
}
/** 남은 Ca²⁺(mol/L) 가 있을 때 F⁻ = √(Ksp ÷ [Ca²⁺]) */
export function caf2WithCa(caMolL: number, ksp = KSP_CAF2) {
  const fMol = Math.sqrt(ksp / caMolL);
  return { fMol, fMgL: fMol * A.F * 1000 };
}
/** 전체 불소 중 F⁻ 몫(나머지는 HF) — pKa 3.17 */
export const fFree = (ph: number) => { const Ka = 10 ** -PKA_HF; return Ka / (Ka + 10 ** -ph); };
export function caf2Daily(m3: number, fMgL: number) {
  if (!fin(m3, fMgL) || m3 < 0 || fMgL < 0) return fail('유량·농도는 0 이상이어야 해요.');
  const F = m3 * fMgL / 1000; // kg
  const per = (Mx: number) => (F * Mx) / (2 * A.F);
  const r = { F, Ca: per(A.Ca), CaOH2: per(M.CaOH2), CaCl2: per(M.CaCl2), CaF2: per(M.CaF2) };
  return {
    ok: true as const, ...r,
    steps: [
      `F = ${g(m3)} m³ × ${g(fMgL)} g/m³ = ${g(F * 1000)} g = ${g(F)} kg`,
      `Ca²⁺ + 2 F⁻ → CaF2: F 2 mol(${f(2 * A.F, 3)} g) 당 Ca 1 mol(${A.Ca} g)`,
      `Ca = ${g(F)} × ${A.Ca} ÷ ${f(2 * A.F, 3)} = ${g(r.Ca)} kg · Ca(OH)2 = × ${f(M.CaOH2, 3)} ÷ ${f(2 * A.F, 3)} = ${g(r.CaOH2)} kg · CaCl2 = ${g(r.CaCl2)} kg`,
      `CaF2 = ${g(F)} × ${f(M.CaF2, 3)} ÷ ${f(2 * A.F, 3)} = ${g(r.CaF2)} kg (마른 무게)`,
    ],
  };
}
/** 보충수 칼슘이 불소 많은 순환수에서 거의 다 CaF2 로 나온다(SE16) */
export function makeupScale(caMgL: number, makeupLh: number) {
  const caGh = (caMgL * makeupLh) / 1000;
  const caf2Gh = (caGh * M.CaF2) / A.Ca;
  return { caGh, caf2Gh, caf2Gd: caf2Gh * 24 };
}

// ── ⑪ 슬러지 (SE15) ─────────────────────────────────────────────────
export function sludgeVol(v1: number, w1: number, w2: number) {
  if (!fin(v1, w1, w2) || v1 < 0 || !(w1 >= 0 && w1 < 100) || !(w2 >= 0 && w2 < 100)) return fail('부피는 0 이상, 함수율은 0 ~ 100 % 미만이에요.');
  if (w2 > w1) return fail('탈수 뒤 함수율이 탈수 전보다 클 수 없어요.');
  const v2 = (v1 * (100 - w1)) / (100 - w2);
  return {
    ok: true as const, v2, removed: v1 - v2, ratio: v2 / v1,
    steps: [
      `고체 무게는 그대로: V₁ × (100 − w₁) = V₂ × (100 − w₂)`,
      `V₂ = ${g(v1)} × (100 − ${g(w1)}) ÷ (100 − ${g(w2)}) = ${g(v1)} × ${g(100 - w1)} ÷ ${g(100 - w2)} = ${g(v2)} m³`,
      `빠진 물 = ${g(v1)} − ${g(v2)} = ${g(v1 - v2)} m³ · 부피 비 ${g(v2 / v1, 3)}(약 1/${g(v1 / v2, 3)})`,
    ],
  };
}
/** 마른 고체(kg) → 함수율 w 의 젖은 무게 */
export const wetMass = (dry: number, w: number) => dry / (1 - w / 100);
/** 표면 부하율 = Q ÷ A, 잡히는 몫(이상적) = 침강 속도 ÷ 표면 부하율(1 이 상한) */
export function surfaceLoad(qM3d: number, aM2: number, vsMh: number) {
  const q = qM3d / aM2; // m/일
  const qh = q / 24;
  return { q, qh, capture: Math.min(1, vsMh / qh) };
}

// ── ⑫ CO2 환산 (SE18·SE04·SE06) ─────────────────────────────────────
export type GwpId = PfcId;
export const gwpOf = (id: GwpId) => pfcOf(id).gwp100;
/** 몰질량: engine 의 원자 수 × 원자량 */
export function pfcMolar(id: GwpId) {
  const a = pfcOf(id).atoms;
  return a.C * A.C + a.H * A.H + a.F * A.F + a.N * A.N + a.S * A.S;
}
/** 유량(SLM) × 시간(min) → 질량(g) */
export const slmToG = (slm: number, minutes: number, Mx: number, basis: Basis = 'c0') => (slm * minutes / VM[basis]) * Mx;
/** IPCC 2006 Tier 2 꼴: 배출 = 투입 × (1 − 사용률) × (1 − 연결 × 가동 × DRE) (SE06·SE18) */
export function ipccEmit(inG: number, utilPct: number, connPct: number, uptimePct: number, drePct: number) {
  const pass = 1 - (connPct / 100) * (uptimePct / 100) * (drePct / 100);
  return { pass, out: inG * (1 - utilPct / 100) * pass };
}
/** 메탄 버너 연소 CO2: CH4 1 mol → CO2 1 mol */
export const burnerCo2Kg = (ch4Slm: number, minutes: number, basis: Basis = 'c0') => (ch4Slm * minutes / VM[basis]) * M.CO2 / 1000;
/** 습 → 건 → mg/Sm³ → g/h (SE18 풀이 ①) */
export function stackEmit(ppmWet: number, h2oPct: number, flowWetSm3h: number, Mx: number) {
  const dry = ppmWet / (1 - h2oPct / 100);
  const mg = (dry * Mx) / 22.414;
  const flowDry = flowWetSm3h * (1 - h2oPct / 100);
  return { dry, mg, flowDry, gh: (mg * flowDry) / 1000 };
}

// 측정 기록 템플릿 — SE17(배수 시료 «한 시료 한 줄») · SE18(배기 입·출구 — DRE 근거 묶음).
// 칸 이름과 묶음은 레슨 본문 글자 그대로다(SE17 «기록과 보고» 카드 · SE18 «고객 감사» · «같은 잣대» 카드).
// 화면은 이 파일만 부른다: 칸 정의 · 빠진 조건 알림 · 계산(SS·부하량·검량선·중복·회수율·DRE) · 글/CSV 로 내보내기.
import { dre, dreBand, f, g } from './calc';

export type RecKind = 'water' | 'gas';
export type Rec = Record<string, string>;
export interface Field {
  id: string;
  label: string;
  /** 'num' 은 숫자 칸, 'choice' 는 고르기, 'when' 은 날짜·시각 */
  type: 'text' | 'num' | 'choice' | 'when';
  unit?: string;
  options?: readonly string[];
  hint?: string;
}
export interface Group { id: string; title: string; fields: Field[] }

// ── 배수 시료(SE17) ─────────────────────────────────────────────────
export const W_TYPE = ['순간 시료', '복합 시료(시간 간격)', '복합 시료(유량 비례)'] as const;
export const W_ITEM = ['pH', '불소(F)', '부유 물질(SS)', 'COD', 'TOC', '전도도', '그 밖'] as const;
export const WATER: readonly Group[] = [
  { id: 'sample', title: '시료', fields: [
    { id: 'no', label: '시료 번호', type: 'text' },
    { id: 'at', label: '일시', type: 'when' },
    { id: 'spot', label: '자리(어느 꼭지)', type: 'text', hint: '예: 블로우다운 배출 꼭지' },
    { id: 'kind', label: '순간 / 복합', type: 'choice', options: W_TYPE },
    { id: 'period', label: '복합 시료의 기간·방식', type: 'text', hint: '예: 09–17시, 1시간마다 같은 양' },
    { id: 'by', label: '채취자', type: 'text' },
  ] },
  { id: 'op', title: '운전 상태', fields: [
    { id: 'opState', label: '블로우다운·세정 공정·약품 투입 상태', type: 'text', hint: '예: 블로우다운 열림, 챔버 세정 중' },
    { id: 'flow', label: '배수 유량', type: 'num', unit: 'm³/일' },
  ] },
  { id: 'field', title: '현장값', fields: [
    { id: 'ph', label: 'pH', type: 'num', unit: '' },
    { id: 'temp', label: '온도', type: 'num', unit: '°C' },
    { id: 'cond', label: '전도도', type: 'num', unit: 'μS/cm' },
    { id: 'condComp', label: '전도도 25 °C 보정', type: 'choice', options: ['보정함', '보정 안 함'] },
    { id: 'fField', label: '간이 F', type: 'num', unit: 'mg/L' },
    { id: 'fMethod', label: '간이 F 방법', type: 'choice', options: ['이온 선택 전극', '간이 키트', '그 밖'] },
    { id: 'tisab', label: 'TISAB', type: 'choice', options: ['넣음', '안 넣음'] },
  ] },
  { id: 'keep', title: '보관', fields: [
    { id: 'container', label: '용기', type: 'choice', options: ['폴리에틸렌 병', '유리병', '그 밖'] },
    { id: 'preserve', label: '보존', type: 'text', hint: '예: 차게 보관 — 항목별 방법은 공정시험기준 시료 보존 표' },
    { id: 'transport', label: '운반 시간', type: 'num', unit: 'h' },
    { id: 'handover', label: '인수인계(누가 언제 넘겼나)', type: 'text' },
  ] },
  { id: 'lab', title: '분석', fields: [
    { id: 'item', label: '항목', type: 'choice', options: W_ITEM },
    { id: 'labBy', label: '기관', type: 'text' },
    { id: 'method', label: '방법', type: 'text', hint: '예: 흡광 광도법, 이온 선택 전극, 이온 크로마토그래피' },
    { id: 'fForm', label: '불소: 전체 / 용존', type: 'choice', options: ['전체', '용존(거른 물)'] },
    { id: 'codType', label: 'COD 종류', type: 'choice', options: ['CODMn', 'CODCr'] },
    { id: 'dil', label: '희석 배수', type: 'num', unit: '배' },
    { id: 'range', label: '정량 범위', type: 'text' },
    { id: 'qc', label: '정도 관리 결과(바탕·중복·회수율)', type: 'text' },
  ] },
  { id: 'result', title: '결과', fields: [
    { id: 'value', label: '값', type: 'num' },
    { id: 'unit', label: '단위', type: 'choice', options: ['mg/L', 'pH', 'μS/cm', '그 밖'] },
    { id: 'permit', label: '허가 조건의 항목·단위와 비교', type: 'text' },
    { id: 'note', label: '비고(차이 원인 가설)', type: 'text' },
  ] },
];

// ── 배기 입·출구(SE18 «DRE 근거» · SE09) ─────────────────────────────
export const WETDRY = ['건가스', '습가스'] as const;
export const TBASIS = ['0 °C, 1 atm', '20 °C, 1 atm', '25 °C, 1 atm'] as const;
export const GAS: readonly Group[] = [
  { id: 'report', title: '측정 보고', fields: [
    { id: 'at', label: '일시', type: 'when' },
    { id: 'equip', label: '장비(내부 관리 번호)', type: 'text' },
    { id: 'target', label: '대상 가스', type: 'text', hint: '예: CF4' },
    { id: 'recipe', label: '공정 가스·유량·레시피 조건', type: 'text' },
    { id: 'opState', label: '운전 조건(버너 화력·N2 희석 — 운전 창)', type: 'text' },
  ] },
  { id: 'method', title: '방법', fields: [
    { id: 'protocol', label: '측정 프로토콜', type: 'text', hint: '예: 추적자 가스 + FTIR' },
    { id: 'simul', label: '입·출구 동시 측정', type: 'choice', options: ['동시', '따로(시각이 다름)'] },
    { id: 'line', label: '시료 라인·희석', type: 'text' },
  ] },
  { id: 'inst', title: '계기', fields: [
    { id: 'analyzer', label: '분석기', type: 'text', hint: '예: FTIR' },
    { id: 'cal', label: '교정 기록(표준 가스·일자)', type: 'text' },
    { id: 'flowBy', label: '유량 확인 방법', type: 'choice', options: ['추적자 가스', '유량계 실측', '설계값(측정 아님)'] },
  ] },
  { id: 'in', title: '입구', fields: [
    { id: 'inWet', label: '입구 농도 기준', type: 'choice', options: WETDRY },
    { id: 'inT', label: '입구 유량 기준 상태', type: 'choice', options: TBASIS },
    { id: 'qIn', label: '입구 유량', type: 'num', unit: 'SLM' },
    { id: 'cIn', label: '입구 대상 가스 농도', type: 'num', unit: 'ppm' },
  ] },
  { id: 'out', title: '출구', fields: [
    { id: 'outWet', label: '출구 농도 기준', type: 'choice', options: WETDRY },
    { id: 'outT', label: '출구 유량 기준 상태', type: 'choice', options: TBASIS },
    { id: 'qOut', label: '출구 유량', type: 'num', unit: 'SLM' },
    { id: 'cOut', label: '출구 대상 가스 농도', type: 'num', unit: 'ppm' },
    { id: 'belowLod', label: '출구가 검출 한계 미만', type: 'choice', options: ['아니오', '예'] },
    { id: 'lod', label: '검출 한계', type: 'num', unit: 'ppm' },
  ] },
  { id: 'calc', title: '계산·결과', fields: [
    { id: 'uOut', label: '출구 «양»의 상대 불확도 ±', type: 'num', unit: '%' },
    { id: 'o2', label: '표준 산소 보정', type: 'choice', options: ['해당 없음', '기준에 붙어 있음(건가스로 보정)'] },
    { id: 'avg', label: '평균 시간', type: 'text' },
    { id: 'raw', label: '원자료 위치', type: 'text' },
    { id: 'note', label: '비고', type: 'text' },
  ] },
];

export const groupsOf = (k: RecKind) => (k === 'water' ? WATER : GAS);
export const fieldsOf = (k: RecKind) => groupsOf(k).flatMap((gr) => gr.fields.map((fl) => ({ ...fl, group: gr.title })));

const num = (s: string | undefined) => {
  const t = (s ?? '').trim().replace(/,/g, '').replace(/[−–]/g, '-');
  return t === '' ? NaN : Number(t);
};
const has = (r: Rec, id: string) => (r[id] ?? '').trim() !== '';

// ── 빠진 조건 알림 ──────────────────────────────────────────────────
export interface Hint { level: 'need' | 'warn'; field?: string; text: string }

/** SE17: «언제·어디서·어떻게»를 함께 적는다 — 빠진 것과 레슨이 짚은 함정을 알린다 */
export function checkWater(r: Rec): Hint[] {
  const h: Hint[] = [];
  const need = (id: string, text: string) => { if (!has(r, id)) h.push({ level: 'need', field: id, text }); };
  need('no', '시료 번호가 없어요.');
  need('at', '일시가 없어요 — 같은 배수도 시간에 따라 바뀌어요.');
  need('spot', '자리(어느 꼭지)가 없어요.');
  need('kind', '순간 / 복합을 골라 주세요 — «그 순간» 값인지 «평균»에 가까운 값인지 갈려요.');
  if ((r.kind ?? '').startsWith('복합') && !has(r, 'period')) h.push({ level: 'need', field: 'period', text: '복합 시료는 기간·방식(시간 간격 / 유량 비례)을 적어요.' });
  need('by', '채취자가 없어요.');
  if (!has(r, 'opState')) h.push({ level: 'warn', field: 'opState', text: '그때의 운전 상태(블로우다운 열림, 세정 중 등)를 적어요 — 차이를 읽을 실마리예요.' });
  if (!has(r, 'ph') || !has(r, 'temp')) h.push({ level: 'warn', field: has(r, 'ph') ? 'temp' : 'ph', text: 'pH·온도는 현장에서 바로 재요 — 시간이 지나면 CO2 가 드나들고 온도가 바뀌어 값이 변해요.' });
  if (has(r, 'cond') && r.condComp !== '보정함') h.push({ level: 'warn', field: 'condComp', text: '전도도는 25 °C 보정 여부를 적어요.' });
  if (has(r, 'fField') && !has(r, 'tisab')) h.push({ level: 'warn', field: 'tisab', text: '간이 F 는 TISAB 를 넣었는지 적어요(전극 조건).' });
  if (has(r, 'fField') && !has(r, 'fMethod')) h.push({ level: 'warn', field: 'fMethod', text: '간이 F 의 방법을 적어요.' });
  const isF = r.item === '불소(F)' || has(r, 'fField');
  if (isF && r.container === '유리병') h.push({ level: 'warn', field: 'container', text: '불소 시료는 폴리에틸렌 병 — 유리는 불소와 반응·흡착할 수 있어요.' });
  if (!has(r, 'container')) h.push({ level: 'warn', field: 'container', text: '용기를 적어요.' });
  if (!has(r, 'preserve')) h.push({ level: 'warn', field: 'preserve', text: '보존 방법을 적어요 — 항목별 용기·보존·기간은 수질오염공정시험기준의 시료 보존 표.' });
  if (r.item === '불소(F)' && !has(r, 'fForm')) h.push({ level: 'need', field: 'fForm', text: '불소는 전체인지 용존(거른 물)인지 적어요 — 분석실 값과 간이 전극 값이 갈리는 첫 이유예요.' });
  if (r.item === 'COD' && !has(r, 'codType')) h.push({ level: 'need', field: 'codType', text: '«어느 COD 인지»(CODMn·CODCr) 적어요 — 산화제·온도·시간이 다르면 다른 값이에요.' });
  if (has(r, 'value')) {
    if (!has(r, 'item')) h.push({ level: 'need', field: 'item', text: '값이 무슨 항목인지 골라 주세요.' });
    if (!has(r, 'unit')) h.push({ level: 'need', field: 'unit', text: '값에 단위가 없어요.' });
    if (!has(r, 'method')) h.push({ level: 'need', field: 'method', text: '분석 방법이 없어요 — 방법이 다르면 다른 숫자예요.' });
    if (!has(r, 'dil')) h.push({ level: 'warn', field: 'dil', text: '희석 배수를 적어요(희석 안 했으면 1).' });
    if (!has(r, 'range')) h.push({ level: 'warn', field: 'range', text: '정량 범위를 적어요 — 범위 밖 숫자는 믿지 않아요(넘으면 희석).' });
    if (!has(r, 'qc')) h.push({ level: 'warn', field: 'qc', text: '정도 관리 결과(바탕·중복·회수율)를 적어요.' });
  }
  if (r.item === '불소(F)' && has(r, 'value') && has(r, 'fField') && num(r.value) !== num(r.fField))
    h.push({ level: 'warn', field: 'note', text: '현장 간이 F 와 분석 값이 달라요 — 같은 물인가 · 같은 «불소»(자유 F⁻ / 전체)인가 · 전극 조건 · 알갱이 · 희석·단위를 차례로 보고, 비고에 가설을 적어요. 법적 판단은 공인 방법 값이에요.' });
  return h;
}

/** SE18: DRE 근거는 «다시 만들 수 있는 묶음» — 기준·방법·계기·운전 조건이 빠지면 알린다 */
export function checkGas(r: Rec): Hint[] {
  const h: Hint[] = [];
  const need = (id: string, text: string) => { if (!has(r, id)) h.push({ level: 'need', field: id, text }); };
  need('at', '일시가 없어요.');
  need('equip', '어느 장비인지 적어요.');
  need('target', '대상 가스가 없어요.');
  need('recipe', '공정 가스·유량·레시피 조건을 적어요 — 다른 조건의 숫자는 그대로 못 써요.');
  need('opState', '운전 조건(버너 화력·N2 희석)을 적어요 — 지금 운전이 측정 때와 같은지 비교할 근거예요.');
  need('protocol', '측정 프로토콜(방법)을 적어요.');
  need('analyzer', '분석기를 적어요.');
  if (!has(r, 'cal')) h.push({ level: 'warn', field: 'cal', text: '분석기 교정 기록(표준 가스·일자)을 적어요.' });
  if (r.simul === '따로(시각이 다름)') h.push({ level: 'warn', field: 'simul', text: '입·출구를 따로 재면 그 사이 공정 부하가 바뀌었을 수 있어요 — 동시 측정이 원칙이에요.' });
  if (!has(r, 'simul')) h.push({ level: 'warn', field: 'simul', text: '입·출구를 동시에 쟀는지 적어요.' });
  if (!has(r, 'flowBy')) h.push({ level: 'need', field: 'flowBy', text: '유량을 어떻게 확인했는지 적어요 — DRE 는 «양»(유량 × 농도)으로 셈해요.' });
  if (r.flowBy === '설계값(측정 아님)') h.push({ level: 'warn', field: 'flowBy', text: '설계 유량은 측정이 아니에요 — 출구는 묽혀져 유량이 커지므로 추적자 가스 등으로 확인해요.' });
  need('inWet', '입구 농도가 습가스인지 건가스인지 적어요.');
  need('outWet', '출구 농도가 습가스인지 건가스인지 적어요.');
  need('inT', '입구 유량이 몇 °C 기준인지 적어요.');
  need('outT', '출구 유량이 몇 °C 기준인지 적어요.');
  if (has(r, 'inWet') && has(r, 'outWet') && r.inWet !== r.outWet) h.push({ level: 'need', field: 'outWet', text: '입구와 출구의 습/건 기준이 달라요 — 같은 잣대로 맞춘 뒤 비교해요(건 = 습 ÷ (1 − 수분 비율)).' });
  if (has(r, 'inT') && has(r, 'outT') && r.inT !== r.outT) h.push({ level: 'need', field: 'outT', text: '입구와 출구 유량의 기준 온도가 달라요 — 같은 기준 상태로 맞춘 뒤 비교해요.' });
  if (has(r, 'cOut') && !has(r, 'qOut')) h.push({ level: 'need', field: 'qOut', text: '출구 유량이 없어요 — 농도만 비교하면 묽혀진 몫이 «분해»로 잘못 세져요(SE09 풀이 ①).' });
  if (r.belowLod === '예' && !has(r, 'lod')) h.push({ level: 'need', field: 'lod', text: '검출 한계 미만이면 검출 한계 값을 적어요 — «0»으로 적으면 DRE 가 부풀어요.' });
  if (r.belowLod !== '예' && has(r, 'cOut') && num(r.cOut) === 0) h.push({ level: 'warn', field: 'belowLod', text: '출구 0 ppm 은 «검출 한계 미만(< 값)»으로 적어요.' });
  if (!has(r, 'uOut')) h.push({ level: 'warn', field: 'uOut', text: '불확도를 적어요 — DRE 가 높을수록 출구 측정이 전부예요.' });
  if (!has(r, 'avg')) h.push({ level: 'warn', field: 'avg', text: '평균 시간을 적어요.' });
  return h;
}
export const checkOf = (k: RecKind, r: Rec) => (k === 'water' ? checkWater(r) : checkGas(r));

// ── 계산 (SE17 공식 카드·풀이) ───────────────────────────────────────
export interface Fail { ok: false; errors: string[] }
const fail = (...errors: string[]): Fail => ({ ok: false, errors });
const fin = (...v: number[]) => v.every(Number.isFinite);

/** SS(mg/L) = (W₂ − W₁)[mg] × 1,000 ÷ V[mL] — 무게는 g 로 넣는다 */
export function ssMgL(w1g: number, w2g: number, vMl: number) {
  if (!fin(w1g, w2g, vMl) || vMl <= 0 || w1g <= 0) return fail('거름종이 무게와 시료 부피를 넣어 주세요(0 보다 크게).');
  if (w2g < w1g) return fail('말린 뒤 무게(W₂)가 처음 무게(W₁)보다 작아요 — 순서를 확인해요.');
  const dmg = (w2g - w1g) * 1000;
  const ss = dmg * 1000 / vMl;
  return { ok: true as const, ss, dmg, steps: [
    `무게 차 = (${g(w2g, 5)} − ${g(w1g, 5)}) g = ${g(dmg, 4)} mg`,
    `SS = ${g(dmg, 4)} mg × 1,000 ÷ ${g(vMl)} mL = ${g(ss, 4)} mg/L`,
  ] };
}

/** 하루 부하량 g/일 = mg/L × m³/일 */
export function loadGd(cMgL: number, qM3d: number) {
  if (!fin(cMgL, qM3d) || cMgL < 0 || qM3d < 0) return fail('농도와 배수량을 넣어 주세요(0 이상).');
  const gd = cMgL * qM3d;
  return { ok: true as const, gd, steps: [
    `부하량 = ${g(cMgL)} mg/L × ${g(qM3d)} m³/일 = ${g(gd, 4)} g/일 (= ${g(gd / 1000, 4)} kg/일)`,
    '1 m³ = 1,000 L, 1,000 mg = 1 g 이라 숫자가 그대로예요.',
  ] };
}

/** 검량선 A = a + b·C → 희석 시료 C → × 희석 배수 */
export function calib(a: number, b: number, abs: number, dil: number) {
  if (!fin(a, b, abs, dil) || b <= 0 || dil < 1) return fail('절편·기울기·흡광도·희석 배수를 넣어 주세요(기울기 > 0, 희석 ≥ 1).');
  const cd = (abs - a) / b;
  const c = cd * dil;
  return { ok: true as const, cd, c, steps: [
    `희석 시료 C = (${g(abs)} − ${g(a)}) ÷ ${g(b)} = ${g(abs - a, 4)} ÷ ${g(b)} = ${g(cd, 4)} mg/L`,
    `원래 시료 = ${g(cd, 4)} × ${g(dil)} = ${g(c, 4)} mg/L`,
    `(함정) 절편을 빼지 않으면 ${g(abs / b * dil, 3)} mg/L, 희석을 잊으면 ${g(cd, 4)} mg/L`,
  ] };
}

/** 중복 시료 상대 차이(평균 대비) */
export function dupDiff(x1: number, x2: number) {
  if (!fin(x1, x2) || x1 + x2 <= 0) return fail('두 값을 넣어 주세요.');
  const mean = (x1 + x2) / 2;
  const rel = Math.abs(x1 - x2) / mean * 100;
  return { ok: true as const, mean, rel, steps: [
    `평균 = (${g(x1)} + ${g(x2)}) ÷ 2 = ${g(mean, 4)}`,
    `상대 차이 = |${g(x1)} − ${g(x2)}| ÷ ${g(mean, 4)} × 100 = ${f(rel, 1)} %`,
  ] };
}

/** 첨가 회수율 = (첨가 후 − 첨가 전) ÷ 첨가량 × 100 (첨가로 늘어난 부피 무시) */
export function recovery(before: number, after: number, added: number) {
  if (!fin(before, after, added) || added <= 0) return fail('첨가 전·후 값과 첨가량을 넣어 주세요(첨가량 > 0).');
  const pct = (after - before) / added * 100;
  return { ok: true as const, pct, steps: [
    `회수율 = (${g(after)} − ${g(before)}) ÷ ${g(added)} × 100 = ${f(pct, 1)} %`,
    '판정은 방법·기관의 정도 관리 기준으로 — 범위 밖이면 방해 물질·전처리를 의심해요.',
  ] };
}

// ── DRE (SE09·SE18) — calc.ts 의 dre·dreBand 를 그대로 쓴다 ───────────
export interface DreOk { ok: true; inAmt: number; outAmt: number; dre: number; atLeast: boolean; band?: { lo: number; hi: number }; concOnly: number; steps: string[] }
export function recordDre(r: Rec): DreOk | Fail {
  const qIn = num(r.qIn), cIn = num(r.cIn), qOut = num(r.qOut);
  const lt = r.belowLod === '예';
  const cOut = lt ? num(r.lod) : num(r.cOut);
  if (has(r, 'inWet') && has(r, 'outWet') && r.inWet !== r.outWet) return fail('입·출구 농도의 습/건 기준이 달라 DRE 를 계산하지 않아요 — 같은 잣대로 맞춘 뒤 넣어 주세요.');
  if (has(r, 'inT') && has(r, 'outT') && r.inT !== r.outT) return fail('입·출구 유량의 기준 온도가 달라 DRE 를 계산하지 않아요 — 같은 기준 상태로 맞춘 뒤 넣어 주세요.');
  if (!fin(qIn, cIn) || qIn <= 0 || cIn <= 0) return fail('입구 유량과 농도를 넣어 주세요(0 보다 크게).');
  if (!Number.isFinite(qOut) || qOut <= 0) return fail('출구 유량을 넣어 주세요 — 농도만으로는 DRE 를 내지 않아요(묽혀진 몫이 «분해»로 세져요).');
  if (!Number.isFinite(cOut) || cOut < 0) return fail(lt ? '검출 한계 값을 넣어 주세요.' : '출구 농도를 넣어 주세요.');
  const inAmt = qIn * cIn * 1e-6;
  const outAmt = qOut * cOut * 1e-6;
  const d = dre(inAmt, outAmt);
  const concOnly = (1 - cOut / cIn) * 100;
  const u = num(r.uOut);
  const band = Number.isFinite(u) && u > 0 && !lt ? dreBand(d, u) : undefined;
  const steps = [
    `들어간 양 = ${g(qIn)} SLM × ${g(cIn)} × 10⁻⁶ = ${g(inAmt, 4)} SLM`,
    `나간 양 = ${g(qOut)} SLM × ${lt ? '< ' : ''}${g(cOut)} × 10⁻⁶ = ${lt ? '< ' : ''}${g(outAmt, 4)} SLM`,
    `DRE = (1 − ${g(outAmt, 4)} ÷ ${g(inAmt, 4)}) × 100 % = ${lt ? '≥ ' : ''}${f(d, 2)} %`,
  ];
  if (lt) steps.push('출구가 검출 한계 미만이라 검출 한계 값으로 셈한 «최소» DRE 예요 — «0»으로 넣지 않아요.');
  if (Math.abs(concOnly - d) > 0.005) steps.push(`(함정) 농도만 비교하면 (1 − ${g(cOut)} ÷ ${g(cIn)}) × 100 = ${f(concOnly, 2)} % — 유량 차이(묽힘)가 빠진 값이에요.`);
  if (band) steps.push(`출구 «양» ±${g(u)} % → DRE ${f(band.lo, 2)} ~ ${f(band.hi, 2)} % (입구 오차 무시)`);
  if (d < 0) steps.push('음수예요 — 무거운 PFC 처리에서 그 가스가 새로 생겼을 수 있어요. 0 으로 «정리»하지 않고 그대로 적어요(SE09).');
  return { ok: true, inAmt, outAmt, dre: d, atLeast: lt, band, concOnly, steps };
}

// ── 내보내기 ─────────────────────────────────────────────────────────
const shown = (fl: Field, v: string) => (v.trim() === '' ? '' : fl.unit ? `${v.trim()} ${fl.unit}` : v.trim());

/** 사람이 읽는 글 — 묶음별 «칸: 값», 빈 칸은 «(빈칸)», 끝에 계산·알림 */
export function toText(k: RecKind, r: Rec): string {
  const lines: string[] = [k === 'water' ? '[배수 측정 기록 — SE17]' : '[배기 입·출구 측정 기록 — SE18]'];
  for (const gr of groupsOf(k)) {
    lines.push(`■ ${gr.title}`);
    for (const fl of gr.fields) lines.push(`- ${fl.label}: ${shown(fl, r[fl.id] ?? '') || '(빈칸)'}`);
  }
  if (k === 'gas') {
    const d = recordDre(r);
    lines.push('■ DRE');
    lines.push(d.ok ? `- DRE(양 기준): ${d.atLeast ? '≥ ' : ''}${f(d.dre, 2)} %${d.band ? ` (${f(d.band.lo, 2)} ~ ${f(d.band.hi, 2)} %)` : ''}` : `- 계산 안 함: ${d.errors.join(' ')}`);
  }
  const hs = checkOf(k, r);
  if (hs.length) {
    lines.push('■ 확인할 것');
    for (const x of hs) lines.push(`- ${x.level === 'need' ? '[빠짐]' : '[확인]'} ${x.text}`);
  }
  return lines.join('\n');
}

const csvCell = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
/** 한 시료 한 줄 — 머리줄(칸 이름[단위]) + 값 줄. 스프레드시트에 붙여 쌓는다. */
export function toCsv(k: RecKind, r: Rec, withHeader = true): string {
  const fl = fieldsOf(k);
  const head = fl.map((x) => csvCell(x.unit ? `${x.label}[${x.unit}]` : x.label));
  const row = fl.map((x) => csvCell((r[x.id] ?? '').trim()));
  if (k === 'gas') {
    const d = recordDre(r);
    head.push('DRE[%]');
    row.push(d.ok ? `${d.atLeast ? '>=' : ''}${d.dre.toFixed(2)}` : ''); // 천 단위 쉼표가 칸을 가르지 않게 toFixed
  }
  return (withHeader ? head.join(',') + '\n' : '') + row.join(',');
}

/** 저장본 읽기 — 모르는 칸·글자가 아닌 값은 버린다 */
export function parseRec(k: RecKind, raw: string | null): Rec {
  if (!raw) return {};
  try {
    const o = JSON.parse(raw) as unknown;
    if (!o || typeof o !== 'object') return {};
    const ids = new Set(fieldsOf(k).map((x) => x.id));
    const out: Rec = {};
    for (const [key, v] of Object.entries(o as Record<string, unknown>)) if (ids.has(key) && typeof v === 'string') out[key] = v;
    return out;
  } catch { return {}; }
}

/** 레슨 예제 바로 넣기 */
export const WATER_SAMPLE: Rec = {
  no: 'W-001', at: '', spot: '블로우다운 배출 꼭지', kind: '순간 시료', by: '', opState: '블로우다운 열림', flow: '20',
  ph: '', temp: '', container: '폴리에틸렌 병', item: '불소(F)', fForm: '전체', method: '흡광 광도법', dil: '10', value: '12.5', unit: 'mg/L',
};
/** SE09 풀이 ①: 입구 200 SLM 중 CF4 1.0 SLM(5,000 ppm) · 출구 1,000 SLM(추적자) · CF4 50 ppm → 95.0 % */
export const GAS_SAMPLE: Rec = {
  target: 'CF4', protocol: '추적자 가스 + FTIR', analyzer: 'FTIR', flowBy: '추적자 가스', simul: '동시',
  inWet: '건가스', outWet: '건가스', inT: '0 °C, 1 atm', outT: '0 °C, 1 atm', qIn: '200', cIn: '5000', qOut: '1000', cOut: '50', belowLod: '아니오',
};

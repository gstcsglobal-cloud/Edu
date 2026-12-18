// 희석·혼합 계산기 — 계산은 이 파일 한 곳. 화면(index.tsx)은 여기 함수만 부른다.
// 네 가지 장부: ① 가스 희석(대상 가스의 «양» = 농도 × 유량은 섞어도 그대로, MA03)
// ② 두 흐름 섞기(농도는 양으로, 온도는 열용량 m·c 로 가중, MA20) ③ 수용액(wt% ↔ mol/L, C₁V₁ = C₂V₂, 중화 몰 대 몰, SE13)
// ④ 농축 배수(물 장부 M = E + B + D, 녹은 것 장부 N = M ÷ (B + D), TH11·SE16).

/** 원자량 합(IUPAC 2021 — 레슨과 같은 글자) */
export const MOLAR = {
  HF: 20.006, HCl: 36.458, H2SO4: 98.072, F: 18.998,
  NaOH: 39.997, KOH: 56.105, CaOH2: 74.092,
} as const;

export interface Out { ok: boolean; errors: string[]; steps: string[]; notes: string[] }
const bad = (errors: string[]) => ({ ok: false as const, errors, steps: [] as string[], notes: [] as string[] });

/** 화면에 보일 숫자 — 유효숫자 sig 자리, 천 단위 쉼표 */
export function fmt(v: number, sig = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e9 || a < 1e-7) return v.toExponential(2).replace('-', '−');
  const r = Number(v.toPrecision(sig));
  const dec = Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(r))));
  return r.toLocaleString('en-US', { maximumFractionDigits: Math.min(dec, 10) }).replace('-', '−');
}
const fin = (...v: number[]) => v.every((x) => Number.isFinite(x));

// ── 농도 단위 ───────────────────────────────────────────────
export type ConcUnit = 'ppm' | 'pct';
export const CONC_LABEL: Record<ConcUnit, string> = { ppm: 'ppm', pct: 'vol%' };
/** 농도 → 몫(0~1) */
export const toFrac = (v: number, u: ConcUnit) => (u === 'ppm' ? v / 1e6 : v / 100);
export const fracText = (f: number) => `${fmt(f * 1e6)} ppm (= ${fmt(f * 100)} vol%)`;

// ── 유량 단위 ───────────────────────────────────────────────
/** 표준(std) 단위끼리, 실제(act) 단위끼리만 섞을 수 있다 — SLM 과 실제 L/min 은 기체 상태가 다르면 같은 양이 아니다. */
export const FLOW_UNITS = {
  SLM: { label: 'SLM', toLpm: 1, base: 'std' },
  sccm: { label: 'sccm', toLpm: 0.001, base: 'std' },
  Nm3h: { label: 'Nm³/h', toLpm: 1000 / 60, base: 'std' },
  Lpm: { label: 'L/min (실제)', toLpm: 1, base: 'act' },
  m3h: { label: 'm³/h (실제)', toLpm: 1000 / 60, base: 'act' },
} as const;
export type FlowUnit = keyof typeof FLOW_UNITS;
export const FLOW_IDS = Object.keys(FLOW_UNITS) as FlowUnit[];
const flowWarn = (a: FlowUnit, b: FlowUnit) =>
  FLOW_UNITS[a].base !== FLOW_UNITS[b].base
    ? ['⚠ 한쪽은 표준 유량(SLM·sccm·Nm³/h), 다른 쪽은 실제 유량이에요. 온도·압력이 표준과 다르면 같은 «1 L» 가 아니라서 답이 틀려요. 단위 변환기로 한쪽을 먼저 맞춰 주세요.']
    : [];

// ── ① 가스 희석: 섞으면 몇 ppm ─────────────────────────────
export interface GasMixIn { qs: number; us: FlowUnit; cs: number; csU: ConcUnit; qd: number; ud: FlowUnit; cd: number; cdU: ConcUnit; lel?: number }
export interface GasMixOut extends Out { frac: number; totalLpm: number; ratio: number; massKeep: boolean; pctLEL?: number }

export function gasMix(i: GasMixIn): GasMixOut {
  const e: string[] = [];
  if (!fin(i.qs, i.cs, i.qd, i.cd)) e.push('빈 칸이나 숫자가 아닌 칸이 있어요.');
  else {
    if (i.qs <= 0) e.push('희석할 가스 유량은 0 보다 커야 해요.');
    if (i.qd < 0) e.push('희석 가스 유량은 0 이상이어야 해요.');
    const fs = toFrac(i.cs, i.csU), fd = toFrac(i.cd, i.cdU);
    if (fs < 0 || fd < 0 || fs > 1 || fd > 1) e.push('농도는 0 ~ 100 vol%(1,000,000 ppm) 사이여야 해요.');
  }
  if (e.length) return { ...bad(e), frac: NaN, totalLpm: NaN, ratio: NaN, massKeep: true };
  const qs = i.qs * FLOW_UNITS[i.us].toLpm, qd = i.qd * FLOW_UNITS[i.ud].toLpm;
  const fs = toFrac(i.cs, i.csU), fd = toFrac(i.cd, i.cdU);
  const tot = qs + qd;
  const amt = fs * qs + fd * qd;
  const frac = amt / tot;
  const ratio = frac > 0 ? fs / frac : Infinity;
  const L = FLOW_UNITS[i.us].base === 'std' ? 'SLM' : 'L/min';
  const steps = [
    `유량을 한 단위로: 희석할 가스 ${fmt(i.qs)} ${FLOW_UNITS[i.us].label} = ${fmt(qs)} ${L}, 희석 가스 ${fmt(i.qd)} ${FLOW_UNITS[i.ud].label} = ${fmt(qd)} ${L}`,
    `대상 가스의 양 = C₁·Q₁ + C₂·Q₂ = ${fmt(fs)} × ${fmt(qs)} + ${fmt(fd)} × ${fmt(qd)} = ${fmt(amt)} ${L}`,
    `섞인 전체 유량 = ${fmt(qs)} + ${fmt(qd)} = ${fmt(tot)} ${L} (분모에 희석할 가스 자신도 넣어요)`,
    `섞인 농도 = ${fmt(amt)} ÷ ${fmt(tot)} = ${fmt(frac)} → ${fracText(frac)}`,
  ];
  if (fd === 0) steps.push(`희석 배수 = ${fmt(fs * 1e6)} ÷ ${fmt(frac * 1e6)} = ${fmt(ratio)}배 (= 전체 ÷ 희석할 가스 = ${fmt(tot / qs)})`);
  else steps.push(`희석 배수(처음 농도 ÷ 섞인 농도) = ${fmt(ratio)}배`);
  let pctLEL: number | undefined;
  if (i.lel !== undefined && Number.isFinite(i.lel) && i.lel > 0) {
    pctLEL = (frac * 100) / i.lel * 100;
    steps.push(`%LEL = ${fmt(frac * 100)} vol% ÷ 폭발 하한 ${fmt(i.lel)} vol% × 100 = ${fmt(pctLEL)} %LEL`);
  }
  const notes = [
    ...flowWarn(i.us, i.ud),
    '희석은 대상 가스를 없애지 않아요 — ppm 만 낮아지고 시간당 양(g/h)은 그대로예요(L30).',
  ];
  return { ok: true, errors: [], steps, notes, frac, totalLpm: tot, ratio, massKeep: true, pctLEL };
}

// ── ① 가스 희석: 목표 농도까지 묽힐 유량 ─────────────────────
export interface GasNeedIn { qs: number; us: FlowUnit; cs: number; csU: ConcUnit; target: number; targetU: ConcUnit | 'lel'; lel: number; cd: number; cdU: ConcUnit; outU: FlowUnit }
export interface GasNeedOut extends Out { qd: number; targetFrac: number; total: number; ratio: number }

export function gasNeed(i: GasNeedIn): GasNeedOut {
  const e: string[] = [];
  const nan = { qd: NaN, targetFrac: NaN, total: NaN, ratio: NaN };
  if (!fin(i.qs, i.cs, i.target, i.cd) || (i.targetU === 'lel' && !fin(i.lel))) return { ...bad(['빈 칸이나 숫자가 아닌 칸이 있어요.']), ...nan };
  if (i.qs <= 0) e.push('희석할 가스 유량은 0 보다 커야 해요.');
  if (i.targetU === 'lel' && i.lel <= 0) e.push('폭발 하한(LEL)은 0 보다 커야 해요.');
  const steps: string[] = [];
  let ft: number;
  if (i.targetU === 'lel') {
    ft = (i.lel * i.target / 100) / 100;
    steps.push(`목표 = 폭발 하한 ${fmt(i.lel)} vol% × ${fmt(i.target)} % = ${fmt(ft * 100)} vol% (%LEL 은 분모가 폭발 하한)`);
  } else ft = toFrac(i.target, i.targetU);
  const fs = toFrac(i.cs, i.csU), fd = toFrac(i.cd, i.cdU);
  if (!(ft < fs)) e.push('목표 농도가 처음 농도보다 낮아야 묽힐 수 있어요.');
  if (!(ft > fd)) e.push('목표 농도가 희석 가스 농도보다 높아야 해요(희석 가스로는 그 아래로 못 내려가요).');
  if (e.length) return { ...bad(e), ...nan };
  const qs = i.qs * FLOW_UNITS[i.us].toLpm;
  const qdL = qs * (fs - ft) / (ft - fd);
  const qd = qdL / FLOW_UNITS[i.outU].toLpm;
  const L = FLOW_UNITS[i.us].base === 'std' ? 'SLM' : 'L/min';
  if (fd === 0) {
    steps.push(
      `양은 그대로: C₁·Q₁ = 목표 × 전체 → 전체 = ${fmt(fs)} × ${fmt(qs)} ÷ ${fmt(ft)} = ${fmt(fs * qs / ft)} ${L}`,
      `희석 가스 = 전체 − 희석할 가스 = ${fmt(fs * qs / ft)} − ${fmt(qs)} = ${fmt(qdL)} ${L}`,
    );
  } else {
    steps.push(`(C₁·Q₁ + C₂·Q₂) ÷ (Q₁ + Q₂) = 목표 → Q₂ = Q₁ × (C₁ − 목표) ÷ (목표 − C₂) = ${fmt(qs)} × (${fmt(fs)} − ${fmt(ft)}) ÷ (${fmt(ft)} − ${fmt(fd)}) = ${fmt(qdL)} ${L}`);
  }
  if (i.outU !== i.us && FLOW_UNITS[i.outU].toLpm !== 1) steps.push(`${fmt(qdL)} ${L} = ${fmt(qd)} ${FLOW_UNITS[i.outU].label}`);
  const total = qs + qdL;
  steps.push(`확인: ${fmt(fs * qs + fd * qdL)} ÷ ${fmt(total)} = ${fracText((fs * qs + fd * qdL) / total)} ✓`);
  const notes = [...flowWarn(i.us, i.outU), '계산값은 «최소» 희석 유량이에요. 덕트 안 농도는 고르지 않고, 희석 가스가 끊기면 바로 위험해져요 — 여유·감시·인터록은 사이트 기준을 따라요(SE05).'];
  return { ok: true, errors: [], steps, notes, qd, targetFrac: ft, total, ratio: fs / ft };
}

// ── ① 가스 희석: 표준 가스를 두 MFC 로 (스팬 가스 만들기) ─────
export interface SpanIn { cs: number; csU: ConcUnit; target: number; targetU: ConcUnit; qt: number; u: FlowUnit }
export interface SpanOut extends Out { qs: number; qd: number; ratio: number }

export function spanBlend(i: SpanIn): SpanOut {
  const nan = { qs: NaN, qd: NaN, ratio: NaN };
  if (!fin(i.cs, i.target, i.qt)) return { ...bad(['빈 칸이나 숫자가 아닌 칸이 있어요.']), ...nan };
  const fs = toFrac(i.cs, i.csU), ft = toFrac(i.target, i.targetU);
  const e: string[] = [];
  if (i.qt <= 0) e.push('만들 전체 유량은 0 보다 커야 해요.');
  if (!(ft > 0 && ft < fs)) e.push('목표 농도는 0 보다 크고 용기 농도보다 낮아야 해요.');
  if (fs > 1) e.push('용기 농도는 100 vol% 를 넘을 수 없어요.');
  if (e.length) return { ...bad(e), ...nan };
  const u = FLOW_UNITS[i.u].label;
  const qs = i.qt * ft / fs;
  const qd = i.qt - qs;
  const ratio = fs / ft;
  const steps = [
    `대상 가스의 «양»은 섞어도 그대로: C₁·Q₁ = C₂·Q₂ (N₂ 쪽은 농도 0 이라 항이 없어요)`,
    `${fracText(fs)} × Q₁ = ${fracText(ft)} × ${fmt(i.qt)} ${u}`,
    `표준 가스 Q₁ = ${fmt(i.qt)} × ${fmt(ft * 1e6)} ÷ ${fmt(fs * 1e6)} = ${fmt(qs)} ${u}`,
    `희석 N₂ = ${fmt(i.qt)} − ${fmt(qs)} = ${fmt(qd)} ${u}`,
    `검산: ${fmt(qs)} × ${fmt(fs * 1e6)} ÷ ${fmt(i.qt)} = ${fmt(qs * fs * 1e6 / i.qt)} ppm ✓ · 희석 배수 = ${fmt(fs * 1e6)} ÷ ${fmt(ft * 1e6)} = ${fmt(ratio)}배`,
  ];
  const notes: string[] = [];
  const small = Math.min(qs, qd) / Math.max(qs, qd);
  if (small < 0.02) notes.push(`⚠ 두 유량 차이가 ${fmt(1 / small, 3)}배예요. MFC 는 풀스케일의 아래 몇 % 에서 오차가 커져요(L29) — 작은 쪽은 작은 풀스케일 MFC 를 쓰거나 두 단계로 묽혀요.`);
  notes.push('MFC 두 대가 같은 표준 상태로 보정돼 있고, 표준 가스 성분에 맞는 가스 계수(L29)를 썼다고 봐요. 분석계 교정 절차·허용 오차는 제조사 매뉴얼을 따라요.');
  return { ok: true, errors: [], steps, notes, qs, qd, ratio };
}

/** 폭발 하한 × %LEL → vol% */
export const lelToVol = (lelVol: number, pctLEL: number) => (lelVol * pctLEL) / 100;

// ── ② 두 흐름 섞기 ───────────────────────────────────────────
export interface Stream { m: number; c?: number; t?: number; cp?: number }
export interface MixOut extends Out { total: number; conc?: number; temp?: number; naiveTemp?: number }

export function mixStreams(a: Stream, b: Stream): MixOut {
  const e: string[] = [];
  const nan = { total: NaN };
  if (!fin(a.m, b.m)) return { ...bad(['두 흐름의 양(유량 또는 질량)을 넣어 주세요.']), ...nan };
  if (a.m < 0 || b.m < 0 || a.m + b.m <= 0) e.push('양은 0 이상이고, 합이 0 보다 커야 해요.');
  const hasC = a.c !== undefined && b.c !== undefined;
  const hasT = a.t !== undefined && b.t !== undefined;
  if (!hasC && !hasT) e.push('농도나 온도를 두 흐름 모두에 넣어 주세요.');
  if (hasC && (a.c! < 0 || b.c! < 0)) e.push('농도는 0 이상이어야 해요.');
  if (hasT && (a.t! < -273.15 || b.t! < -273.15)) e.push('온도는 −273.15 °C 보다 낮을 수 없어요.');
  const cpa = a.cp ?? 4.18, cpb = b.cp ?? 4.18;
  if (hasT && (!(cpa > 0) || !(cpb > 0))) e.push('비열은 0 보다 커야 해요.');
  if (e.length) return { ...bad(e), ...nan };
  const total = a.m + b.m;
  const steps = [`합친 양 = ${fmt(a.m)} + ${fmt(b.m)} = ${fmt(total)}`];
  const notes: string[] = [];
  let conc: number | undefined, temp: number | undefined, naiveTemp: number | undefined;
  if (hasC) {
    const amt = a.c! * a.m + b.c! * b.m;
    conc = amt / total;
    steps.push(`농도 = (C₁·m₁ + C₂·m₂) ÷ (m₁ + m₂) = (${fmt(a.c!)} × ${fmt(a.m)} + ${fmt(b.c!)} × ${fmt(b.m)}) ÷ ${fmt(total)} = ${fmt(amt)} ÷ ${fmt(total)} = ${fmt(conc)}`);
  }
  if (hasT) {
    const Ca = a.m * cpa, Cb = b.m * cpb;
    temp = (Ca * a.t! + Cb * b.t!) / (Ca + Cb);
    naiveTemp = (a.m * a.t! + b.m * b.t!) / total;
    if (cpa === cpb) {
      steps.push(`비열이 같으면 c 가 지워져요: 온도 = (m₁·T₁ + m₂·T₂) ÷ (m₁ + m₂) = (${fmt(a.m)} × ${fmt(a.t!)} + ${fmt(b.m)} × ${fmt(b.t!)}) ÷ ${fmt(total)} = ${fmt(temp)} °C`);
    } else {
      steps.push(
        `열용량 m·c: 1번 ${fmt(a.m)} × ${fmt(cpa)} = ${fmt(Ca)}, 2번 ${fmt(b.m)} × ${fmt(cpb)} = ${fmt(Cb)}`,
        `온도 = (${fmt(Ca)} × ${fmt(a.t!)} + ${fmt(Cb)} × ${fmt(b.t!)}) ÷ (${fmt(Ca)} + ${fmt(Cb)}) = ${fmt(temp)} °C`,
      );
      notes.push(`질량으로만 평균하면 ${fmt(naiveTemp)} °C — 틀려요. 비열이 다르면 «m × c» 로 가중해요(MA20).`);
    }
    steps.push('뜨거운 쪽이 잃은 열 = 찬 쪽이 얻은 열 (열평형, TH01) — 온도 «차이»끼리 맞추는 식이라 °C 로 계산해도 돼요');
  }
  return { ok: true, errors: [], steps, notes, total, conc, temp, naiveTemp };
}

// ── ③ 수용액 ───────────────────────────────────────────────
export type Solute = 'NaOH' | 'KOH';
/** 수산화나트륨 수용액 밀도 참고값(20 °C, g/mL — 화학 편람의 농도별 표 어림) */
export const NAOH_DENSITY: readonly { wt: number; rho: number }[] = [
  { wt: 10, rho: 1.109 }, { wt: 20, rho: 1.219 }, { wt: 50, rho: 1.525 },
];

export interface ConvOut extends Out { molL: number; wt: number; gL: number }
/** wt% ↔ mol/L. 한쪽만 넣는다(dir). 밀도 g/mL. */
export function wtMol(dir: 'wt2mol' | 'mol2wt', value: number, rho: number, M: number, name: string): ConvOut {
  const nan = { molL: NaN, wt: NaN, gL: NaN };
  if (!fin(value, rho, M)) return { ...bad(['빈 칸이나 숫자가 아닌 칸이 있어요.']), ...nan };
  const e: string[] = [];
  if (value < 0) e.push('농도는 0 이상이어야 해요.');
  if (rho <= 0) e.push('밀도는 0 보다 커야 해요.');
  if (dir === 'wt2mol' && value > 100) e.push('wt% 는 100 을 넘을 수 없어요.');
  if (e.length) return { ...bad(e), ...nan };
  const steps: string[] = [];
  let wt: number, molL: number, gL: number;
  const solnG = rho * 1000;
  if (dir === 'wt2mol') {
    wt = value;
    gL = solnG * wt / 100;
    molL = gL / M;
    steps.push(
      `용액 1 L 의 무게 = 밀도 ${fmt(rho)} g/mL × 1,000 mL = ${fmt(solnG)} g`,
      `그 속 ${name} = ${fmt(solnG)} × ${fmt(wt)} % = ${fmt(gL)} g`,
      `몰 수 = ${fmt(gL)} ÷ ${M} g/mol = ${fmt(molL)} mol → ${fmt(molL)} mol/L`,
    );
  } else {
    molL = value;
    gL = molL * M;
    wt = gL / solnG * 100;
    steps.push(
      `용액 1 L 속 ${name} = ${fmt(molL)} mol × ${M} g/mol = ${fmt(gL)} g`,
      `용액 1 L 의 무게 = ${fmt(rho)} × 1,000 = ${fmt(solnG)} g`,
      `wt% = ${fmt(gL)} ÷ ${fmt(solnG)} × 100 = ${fmt(wt)} %`,
    );
    if (wt > 100) return { ...bad(['이 밀도로는 100 wt% 를 넘어요 — 농도나 밀도를 다시 확인해 주세요.']), ...nan };
  }
  const notes = ['wt%(무게 몫)와 mol/L(부피당 몰)를 잇는 다리는 밀도예요. 진한 약품은 밀도가 1 보다 커서 «1 L ≈ 1 kg» 어림이 안 맞아요(MA03).'];
  return { ok: true, errors: [], steps, notes, molL, wt, gL };
}

export interface DiluteOut extends Out { stock: number; water: number }
/** C₁V₁ = C₂V₂. basis 'wt' 면 양은 kg(질량 — 정확), 'mol' 이면 L(부피 — 물 양은 어림). */
export function dilute(c1: number, c2: number, amount2: number, basis: 'wt' | 'mol'): DiluteOut {
  const nan = { stock: NaN, water: NaN };
  if (!fin(c1, c2, amount2)) return { ...bad(['빈 칸이나 숫자가 아닌 칸이 있어요.']), ...nan };
  const e: string[] = [];
  if (c1 <= 0) e.push('원액 농도는 0 보다 커야 해요.');
  if (c2 <= 0 || c2 >= c1) e.push('만들 농도는 0 보다 크고 원액보다 낮아야 해요.');
  if (amount2 <= 0) e.push('만들 양은 0 보다 커야 해요.');
  if (basis === 'wt' && c1 > 100) e.push('wt% 는 100 을 넘을 수 없어요.');
  if (e.length) return { ...bad(e), ...nan };
  const u = basis === 'wt' ? 'kg' : 'L';
  const cu = basis === 'wt' ? 'wt%' : 'mol/L';
  const stock = c2 * amount2 / c1;
  const water = amount2 - stock;
  const steps = [
    `녹은 것의 양은 물을 더해도 그대로: C₁ × V₁ = C₂ × V₂`,
    `원액 V₁ = ${fmt(c2)} ${cu} × ${fmt(amount2)} ${u} ÷ ${fmt(c1)} ${cu} = ${fmt(stock)} ${u}`,
    basis === 'wt'
      ? `물 = ${fmt(amount2)} − ${fmt(stock)} = ${fmt(water)} kg (무게는 그대로 더해져요)`
      : `물 ≈ ${fmt(amount2)} − ${fmt(stock)} = ${fmt(water)} L — 눈금 플라스크에 원액을 넣고 표선까지 채우는 게 정확해요`,
    `희석 배수 = ${fmt(c1)} ÷ ${fmt(c2)} = ${fmt(c1 / c2)}배`,
  ];
  const notes = basis === 'wt'
    ? ['wt% 는 무게 기준이라 «원액 kg + 물 kg = 만들 kg» 이 정확히 맞아요.']
    : ['mol/L 은 «최종 부피» 기준이에요. 액체는 섞으면 부피가 꼭 더해지지는 않아서(MA03) 물 양은 어림이에요.'];
  notes.push('⚠ 진한 NaOH 를 물에 녹이거나 묽히면 열이 나요. «물에 약품을 조금씩» 넣고, 보호구(보안면·장갑)와 사이트 절차·물질안전보건자료를 먼저 따라요(SE13).');
  return { ok: true, errors: [], steps, notes, stock, water };
}

export type Acid = 'HF' | 'HCl' | 'H2SO4';
export type Base = 'NaOH' | 'KOH' | 'CaOH2';
export const ACIDS: Record<Acid, { label: string; M: number; h: number }> = {
  HF: { label: 'HF (불화수소)', M: MOLAR.HF, h: 1 },
  HCl: { label: 'HCl (염화수소)', M: MOLAR.HCl, h: 1 },
  H2SO4: { label: 'H₂SO₄ (황산)', M: MOLAR.H2SO4, h: 2 },
};
export const BASES: Record<Base, { label: string; M: number; oh: number }> = {
  NaOH: { label: 'NaOH (가성소다)', M: MOLAR.NaOH, oh: 1 },
  KOH: { label: 'KOH (가성칼리)', M: MOLAR.KOH, oh: 1 },
  CaOH2: { label: 'Ca(OH)₂ (소석회)', M: MOLAR.CaOH2, oh: 2 },
};

export interface DoseIn {
  acid: Acid; base: Base;
  /** 산 입력: 'kg' 면 acidKg, 'molL' 면 molL × liters */
  mode: 'kg' | 'molL'; acidKg: number; molL: number; liters: number;
  /** 'day' = 하루 양, 'batch' = 한 번(탱크 한 번) */
  period: 'day' | 'batch';
  /** 약액 농도 wt%(100 이면 순수) · 약액 밀도 g/mL(없으면 NaN) */
  solWt: number; solRho: number;
}
export interface DoseOut extends Out { acidMol: number; baseKg: number; solKg: number; solL?: number; perHourKg?: number; perHourL?: number }

export function neutralDose(i: DoseIn): DoseOut {
  const nan = { acidMol: NaN, baseKg: NaN, solKg: NaN };
  const A = ACIDS[i.acid], B = BASES[i.base];
  const e: string[] = [];
  const steps: string[] = [];
  let mol: number;
  if (i.mode === 'kg') {
    if (!fin(i.acidKg)) return { ...bad(['산의 양을 넣어 주세요.']), ...nan };
    if (i.acidKg < 0) e.push('산의 양은 0 이상이어야 해요.');
    mol = i.acidKg * 1000 / A.M;
    steps.push(`${i.acid} 몰 = ${fmt(i.acidKg * 1000)} g ÷ ${A.M} g/mol = ${fmt(mol)} mol`);
  } else {
    if (!fin(i.molL, i.liters)) return { ...bad(['산 농도와 부피를 넣어 주세요.']), ...nan };
    if (i.molL < 0 || i.liters < 0) e.push('농도·부피는 0 이상이어야 해요.');
    mol = i.molL * i.liters;
    steps.push(`${i.acid} 몰 = ${fmt(i.molL)} mol/L × ${fmt(i.liters)} L = ${fmt(mol)} mol`);
  }
  if (!fin(i.solWt) || i.solWt <= 0 || i.solWt > 100) e.push('약액 농도는 0 초과 100 wt% 이하로 넣어 주세요.');
  if (e.length) return { ...bad(e), ...nan };
  const hMol = mol * A.h;
  const baseMol = hMol / B.oh;
  const baseKg = baseMol * B.M / 1000;
  if (A.h !== 1) steps.push(`${i.acid} 한 분자는 H⁺ 를 ${A.h}개 내놓아요 → H⁺ = ${fmt(mol)} × ${A.h} = ${fmt(hMol)} mol`);
  steps.push(B.oh === 1
    ? `중화는 몰 대 몰(H⁺ + OH⁻ → H₂O): ${i.base} = ${fmt(baseMol)} mol`
    : `${B.label.split(' ')[0]} 한 분자에 OH⁻ 가 ${B.oh}개 → ${fmt(hMol)} ÷ ${B.oh} = ${fmt(baseMol)} mol`);
  steps.push(`${i.base === 'CaOH2' ? 'Ca(OH)₂' : i.base} = ${fmt(baseMol)} × ${B.M} g/mol = ${fmt(baseMol * B.M)} g = ${fmt(baseKg)} kg (이론, 100 % 기준)`);
  const solKg = baseKg / (i.solWt / 100);
  if (i.solWt < 100) steps.push(`${fmt(i.solWt)} % 약액 = ${fmt(baseKg)} ÷ ${fmt(i.solWt / 100)} = ${fmt(solKg)} kg`);
  let solL: number | undefined, perHourKg: number | undefined, perHourL: number | undefined;
  if (Number.isFinite(i.solRho) && i.solRho > 0) {
    solL = solKg / i.solRho;
    steps.push(`부피 = ${fmt(solKg)} kg ÷ ${fmt(i.solRho)} kg/L = ${fmt(solL)} L`);
  }
  if (i.period === 'day') {
    perHourKg = solKg / 24;
    steps.push(`시간당 = ${fmt(solKg)} ÷ 24 = ${fmt(perHourKg)} kg/h${solL !== undefined ? ` = ${fmt(solL / 24)} L/h` : ''}`);
    if (solL !== undefined) perHourL = solL / 24;
  }
  const notes = [
    '이론량이에요. 실제는 세정수가 녹인 CO₂ 를 중화하는 몫, 목표 pH 를 중성보다 높게 잡은 몫(블로우다운으로 버려짐)만큼 더 들어요(SE13·L17).',
    '정량 펌프 설정은 이 값에 여유를 두되, 실제 토출량을 재서 맞춰요. 중성 근처에서는 아주 적은 약품에도 pH 가 크게 뛰어요(SE13 절벽).',
  ];
  return { ok: true, errors: [], steps, notes, acidMol: mol, baseKg, solKg, solL, perHourKg, perHourL };
}

// ── ④ 농축 배수 · 블로우다운 ────────────────────────────────
/** 물 증발 잠열(kJ/kg) — TH11 과 같은 글자(IAPWS-IF97) */
export const HFG = [
  { c: 25, h: 2441.7 }, { c: 40, h: 2406.0 }, { c: 50, h: 2382.0 }, { c: 70, h: 2333.1 },
] as const;

/** 열(kW)을 증발로 없앨 때 증발량(kg/h) */
export function evapFromHeat(kw: number, hfg: number): { ok: boolean; kgh: number; steps: string[] } {
  if (!fin(kw, hfg) || kw < 0 || hfg <= 0) return { ok: false, kgh: NaN, steps: [] };
  const kgs = kw / hfg;
  const kgh = kgs * 3600;
  return { ok: true, kgh, steps: [`증발량 = 열 ÷ 잠열 = ${fmt(kw)} kW ÷ ${fmt(hfg, 5)} kJ/kg = ${fmt(kgs)} kg/s = ${fmt(kgh)} kg/h (물이라 ≈ ${fmt(kgh)} L/h)`] };
}

export interface CyclesIn { E: number; D: number; N: number }
export interface CyclesOut extends Out { M: number; B: number; N: number }

/** 증발 E, 비산 D, 농축 배수 N → 보충수 M, 블로우다운 B (모두 같은 유량 단위) */
export function cycles(i: CyclesIn, unit = 'L/h'): CyclesOut {
  const nan = { M: NaN, B: NaN, N: NaN };
  if (!fin(i.E, i.D, i.N)) return { ...bad(['빈 칸이나 숫자가 아닌 칸이 있어요.']), ...nan };
  const e: string[] = [];
  if (i.E < 0 || i.D < 0) e.push('증발·비산은 0 이상이어야 해요.');
  if (!(i.N > 1)) e.push('농축 배수 N 은 1 보다 커야 해요(N = 1 이면 무한히 버려야 해요 — 증발이 있으면 순환수는 보충수보다 진해질 수밖에 없어요).');
  if (e.length) return { ...bad(e), ...nan };
  const M = i.E * i.N / (i.N - 1);
  const BD = M / i.N;
  const B = BD - i.D;
  const steps = [
    `물 장부: 보충수 M = 증발 E + 블로우다운 B + 비산 D`,
    `녹은 것 장부: N = 순환수 농도 ÷ 보충수 농도 = M ÷ (B + D) → B + D = M ÷ N`,
    `둘을 합치면 M = E + M ÷ N → M = E × N ÷ (N − 1) = ${fmt(i.E)} × ${fmt(i.N)} ÷ ${fmt(i.N - 1)} = ${fmt(M)} ${unit}`,
    `B + D = ${fmt(M)} ÷ ${fmt(i.N)} = ${fmt(BD)} ${unit} → B = ${fmt(BD)} − ${fmt(i.D)} = ${fmt(B)} ${unit}`,
    `확인: E + B + D = ${fmt(i.E)} + ${fmt(B)} + ${fmt(i.D)} = ${fmt(i.E + B + i.D)} = M ✓`,
  ];
  if (B < 0) {
    return {
      ...bad([`비산 D(${fmt(i.D)})만으로도 녹은 것이 N = ${fmt(i.N)} 보다 많이 빠져나가요(B + D 가 ${fmt(BD)} 이면 충분). 이 N 은 블로우다운 없이도 넘지 못해요 — 비산을 줄이거나 N 을 낮춰 보세요.`]),
      ...nan,
    };
  }
  const notes = [
    'N 을 키울수록 보충수는 줄지만 순환수는 N 배로 진해져요(스케일·부식). E 아래로는 못 내려가요.',
    '정상 상태(수위·전도도가 더 변하지 않음) 기준이에요. 블로우다운 기준값·약품은 사이트 수처리 기준과 제조사 매뉴얼을 따라요.',
  ];
  return { ok: true, errors: [], steps, notes, M, B, N: i.N };
}

/** 산 부하가 정하는 블로우다운: 녹아 쌓이는 양(g/h) ÷ 지킬 순환수 농도(g/L) — 보충수 몫 무시(SE16 풀이 ②) */
export interface LoadIn { loadGh: number; asHF: boolean; limitGL: number; E: number; D: number }
export interface LoadOut extends Out { B: number; M: number; N: number; loadF: number }
export function loadBlowdown(i: LoadIn): LoadOut {
  const nan = { B: NaN, M: NaN, N: NaN, loadF: NaN };
  if (!fin(i.loadGh, i.limitGL, i.E, i.D)) return { ...bad(['빈 칸이나 숫자가 아닌 칸이 있어요.']), ...nan };
  const e: string[] = [];
  if (i.loadGh < 0 || i.E < 0 || i.D < 0) e.push('양·유량은 0 이상이어야 해요.');
  if (i.limitGL <= 0) e.push('지킬 순환수 농도는 0 보다 커야 해요.');
  if (e.length) return { ...bad(e), ...nan };
  const steps: string[] = [];
  const loadF = i.asHF ? i.loadGh * MOLAR.F / MOLAR.HF : i.loadGh;
  if (i.asHF) steps.push(`흡수 F = HF ${fmt(i.loadGh)} g/h × ${MOLAR.F} ÷ ${MOLAR.HF} = ${fmt(loadF)} g/h (H 는 중화 때 물이 돼요)`);
  const BD = loadF / i.limitGL;
  const B = BD - i.D;
  steps.push(`녹은 것 장부: 들어옴 = 나감 → (B + D) × ${fmt(i.limitGL)} g/L = ${fmt(loadF)} g/h → B + D = ${fmt(BD)} L/h`);
  if (i.D > 0) steps.push(`B = ${fmt(BD)} − ${fmt(i.D)} = ${fmt(B)} L/h`);
  if (B < 0) return { ...bad(['비산만으로도 그 농도 아래로 지켜져요 — 블로우다운이 따로 필요 없어요(입력을 확인해 보세요).']), ...nan };
  const M = i.E + B + i.D;
  const N = M / BD;
  steps.push(`보충수 M = E + B + D = ${fmt(i.E)} + ${fmt(B)} + ${fmt(i.D)} = ${fmt(M)} L/h`, `이때 물수지 N = M ÷ (B + D) = ${fmt(M)} ÷ ${fmt(BD)} = ${fmt(N, 3)}`);
  const notes = [
    '산 부하가 큰 스크러버는 증발이 아니라 «흡수한 염»이 물 사용량을 정해요. 지킬 농도는 법정 기준이 아니라 운전 기준의 예예요 — 사이트·제조사가 정해요(SE16).',
    '보충수에 원래 녹아 있던 몫은 무시했어요(보충수가 묽을 때의 어림).',
  ];
  return { ok: true, errors: [], steps, notes, B, M, N, loadF };
}

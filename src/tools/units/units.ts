// 단위 변환기 — 계산만(화면 없음). 화면은 index.tsx, 검사는 units.test.ts.
//
// 원칙(MA02 «변환은 1을 곱하기»): 결과만 내지 않고 «사다리»(어떤 인자를 곱해 어느 단위를 거쳤나)를 문장으로 돌려준다.
// 모든 선형 단위는 «기준 단위(SI) 몇 개인가» 하나로 적는다 → from × f_from = 기준 → ÷ f_to = to. 사다리도 이 두 칸.
// 상수는 레슨과 같은 글자(정의값·NIST SP 811): 1 inch = 25.4 mm · 1 psi = 6.895 kPa · 1 mmH2O = 9.80665 Pa ·
// 1 Torr = 101,325 ÷ 760 Pa · 1 kcal(IT) = 4.1868 kJ · 1 kWh = 3.6 MJ · 1 hp = 745.7 W · 1 PS = 735.5 W ·
// 1 Pa·m³/s = 10 mbar·L/s ≈ 592 sccm(FL22, 같은 온도) · 표준 대기 101.325 kPa · 0 °C = 273.15 K.

export type CatId =
  | 'length' | 'area' | 'volume' | 'mass' | 'pressure' | 'temp'
  | 'flow' | 'energy' | 'power' | 'leak' | 'prefix';

export interface Unit {
  id: string;
  /** 선택 목록에 보일 이름 */
  label: string;
  /** 식에 쓸 기호 */
  sym: string;
  /** 1 sym = f × 기준 단위 */
  f: number;
  /** 유량만: 실제 부피(act) / 표준 부피(std) */
  kind?: 'act' | 'std';
  /** 유량만: 기준 온도가 고정된 표준 단위(Nm³/h = 0 °C) */
  fixedStdC?: number;
  /** 인자 출처·뜻 한 줄(정의값이면 «정의값») */
  note?: string;
}

export interface Category {
  id: CatId;
  label: string;
  /** 기준 단위 기호(사다리의 가운데 칸) */
  base: string;
  units: Unit[];
  /** 처음 열 때 from/to/값 */
  def: { from: string; to: string; value: number };
  /** «이 값의 전제» 한 줄 */
  premise: string;
  /** 관련 레슨 id */
  lessons: string[];
}

// ── 상수(정의값) ─────────────────────────────────────────────
export const INCH = 0.0254; // m, 정의값
export const FOOT = 0.3048; // m, 정의값
export const US_GAL = 3.785411784e-3; // m³ = 231 in³, 정의값
export const IMP_GAL = 4.54609e-3; // m³, 정의값
export const LB = 0.45359237; // kg, 정의값
export const G_N = 9.80665; // m/s², 표준 중력 가속도(정의값)
export const ATM = 101325; // Pa, 표준 대기(정의값)
export const PSI = (LB * G_N) / (INCH * INCH); // = 6,894.757… Pa
export const TORR = ATM / 760; // = 133.322… Pa
export const MMHG = 133.322387415; // Pa, 관례 mmHg(13.5951 g/cm³ × g_n × 1 mm)
export const MMH2O = G_N; // Pa, 관례 mmH2O(물 1,000 kg/m³ × g_n × 1 mm)
export const KGF_CM2 = G_N * 1e4; // Pa = 98.0665 kPa
export const KCAL_IT = 4186.8; // J, 국제 증기표 칼로리
export const BTU_IT = 1055.05585262; // J, IT Btu
export const HP = 550 * FOOT * LB * G_N; // W = 745.699…, 영국·미국 마력(550 ft·lbf/s)
export const PS = 75 * G_N; // W = 735.49875, 미터 마력
export const T0 = 273.15; // K, 0 °C
export const SCF = FOOT ** 3 * 1000; // L = 28.316846592

const u = (id: string, label: string, sym: string, f: number, note?: string): Unit => ({ id, label, sym, f, note });

export const CATEGORIES: readonly Category[] = [
  {
    id: 'length', label: '길이', base: 'm',
    units: [
      u('um', 'μm 마이크로미터', 'μm', 1e-6),
      u('mm', 'mm 밀리미터', 'mm', 1e-3),
      u('cm', 'cm 센티미터', 'cm', 1e-2),
      u('m', 'm 미터', 'm', 1),
      u('km', 'km 킬로미터', 'km', 1e3),
      u('in', 'inch 인치', 'in', INCH, '1 in = 25.4 mm (정의값)'),
      u('ft', 'ft 피트', 'ft', FOOT, '1 ft = 0.3048 m (정의값)'),
    ],
    def: { from: 'in', to: 'mm', value: 0.25 },
    premise: '배관의 «호칭 지름»(예: 1/2")은 실제 바깥·안지름과 다를 수 있어요(FL21). 여기서는 길이 그대로만 바꿔요.',
    lessons: ['MA02', 'MA12', 'FL21'],
  },
  {
    id: 'area', label: '넓이', base: 'm²',
    units: [
      u('mm2', 'mm²', 'mm²', 1e-6),
      u('cm2', 'cm²', 'cm²', 1e-4),
      u('m2', 'm²', 'm²', 1),
      u('in2', 'in² 제곱인치', 'in²', INCH * INCH, '1 in² = 645.16 mm² (정의값)'),
      u('ft2', 'ft² 제곱피트', 'ft²', FOOT * FOOT),
    ],
    def: { from: 'cm2', to: 'mm2', value: 1 },
    premise: '넓이는 길이 인자의 «제곱»이에요: 1 cm = 10 mm 이면 1 cm² = 100 mm².',
    lessons: ['MA12', 'MA02'],
  },
  {
    id: 'volume', label: '부피', base: 'm³',
    units: [
      u('mL', 'mL (= cm³)', 'mL', 1e-6),
      u('L', 'L 리터', 'L', 1e-3, '1 L = 0.001 m³ (정의값)'),
      u('m3', 'm³', 'm³', 1),
      u('ft3', 'ft³ 세제곱피트', 'ft³', FOOT ** 3, '1 ft³ = 28.317 L'),
      u('usgal', 'US gal 미국 갤런', 'US gal', US_GAL, '1 US gal = 3.785 L (정의값)'),
      u('impgal', 'imp gal 영국 갤런', 'imp gal', IMP_GAL, '1 imp gal = 4.546 L (정의값)'),
    ],
    def: { from: 'usgal', to: 'L', value: 1 },
    premise: '기체 부피는 온도·압력에 따라 달라요 — 여기 값은 «같은 조건의 부피»끼리만 바꿔요(기체 유량은 «유량» 칸).',
    lessons: ['MA02', 'MA12'],
  },
  {
    id: 'mass', label: '질량', base: 'kg',
    units: [
      u('mg', 'mg', 'mg', 1e-6),
      u('g', 'g', 'g', 1e-3),
      u('kg', 'kg', 'kg', 1),
      u('t', 't 톤 (= Mg)', 't', 1e3),
      u('lb', 'lb 파운드', 'lb', LB, '1 lb = 0.45359237 kg (정의값)'),
    ],
    def: { from: 'lb', to: 'kg', value: 10 },
    premise: '질량(kg)과 무게(힘, N)는 달라요 — 무게는 질량 × 9.80665 m/s²(MA17).',
    lessons: ['MA17', 'MA02'],
  },
  {
    id: 'pressure', label: '압력', base: 'Pa',
    units: [
      u('Pa', 'Pa 파스칼', 'Pa', 1),
      u('hPa', 'hPa', 'hPa', 100),
      u('kPa', 'kPa', 'kPa', 1e3),
      u('MPa', 'MPa', 'MPa', 1e6),
      u('mbar', 'mbar', 'mbar', 100, '1 mbar = 100 Pa (정의값)'),
      u('bar', 'bar', 'bar', 1e5, '1 bar = 100 kPa (정의값)'),
      u('atm', 'atm 표준 대기', 'atm', ATM, '1 atm = 101,325 Pa (정의값)'),
      u('psi', 'psi', 'psi', PSI, '1 psi = 6.895 kPa (NIST SP 811)'),
      u('kgfcm2', 'kgf/cm²', 'kgf/cm²', KGF_CM2, '1 kgf/cm² = 98.0665 kPa (= 물 10 m)'),
      u('Torr', 'Torr 토르', 'Torr', TORR, '1 Torr = 101,325 ÷ 760 ≈ 133.3 Pa'),
      u('mmHg', 'mmHg 수은주', 'mmHg', MMHG, '1 mmHg ≈ 133.322 Pa (관례값, Torr 와 거의 같음)'),
      u('mmH2O', 'mmH₂O 수주', 'mmH₂O', MMH2O, '1 mmH₂O = 9.80665 Pa (물 1,000 kg/m³ 관례)'),
    ],
    def: { from: 'psi', to: 'kPa', value: 30 },
    premise: '표준 대기 101.325 kPa 가 기본값 — 실제 대기압은 날씨·고도에 따라 달라요. 게이지 ↔ 절대는 그날 대기압을 넣어야 정확해요.',
    lessons: ['MA19', 'IN04', 'FL23', 'MA02'],
  },
  {
    id: 'temp', label: '온도', base: 'K',
    units: [
      u('C', '°C 섭씨', '°C', 1),
      u('K', 'K 켈빈', 'K', 1),
      u('F', '°F 화씨', '°F', 1 / 1.8),
    ],
    def: { from: 'C', to: 'F', value: 25 },
    premise: '«온도 값»은 0점까지 옮기고(+273.15, +32), «온도 차이»는 칸 크기만 바꿔요(10 °C 차이 = 10 K = 18 °F).',
    lessons: ['MA20', 'TH01', 'MA02'],
  },
  {
    id: 'flow', label: '유량', base: 'L/min',
    units: [
      { id: 'Lmin', label: 'L/min 실제 (ALM)', sym: 'L/min', f: 1, kind: 'act' },
      { id: 'm3h', label: 'm³/h 실제', sym: 'm³/h', f: 1000 / 60, kind: 'act' },
      { id: 'm3min', label: 'm³/min 실제', sym: 'm³/min', f: 1000, kind: 'act' },
      { id: 'gpm', label: 'US gpm (액체)', sym: 'gpm', f: US_GAL * 1000, kind: 'act', note: '1 US gal = 3.785 L' },
      { id: 'SLM', label: 'SLM 표준 L/min', sym: 'SLM', f: 1, kind: 'std' },
      { id: 'sccm', label: 'sccm 표준 mL/min', sym: 'sccm', f: 1e-3, kind: 'std', note: '1 SLM = 1,000 sccm' },
      { id: 'Nm3h', label: 'Nm³/h (0 °C·1 atm)', sym: 'Nm³/h', f: 1000 / 60, kind: 'std', fixedStdC: 0 },
      { id: 'SCFM', label: 'SCFM 표준 ft³/min', sym: 'SCFM', f: SCF, kind: 'std', note: '1 ft³ = 28.317 L' },
      { id: 'SCFH', label: 'SCFH 표준 ft³/h', sym: 'SCFH', f: SCF / 60, kind: 'std', note: '1 ft³ = 28.317 L' },
    ],
    def: { from: 'SLM', to: 'Nm3h', value: 100 },
    premise: '표준 유량의 압력은 1 atm(101.325 kPa), 이상기체로 봐요. 기준 온도는 제조사마다 달라요(0·20·25 °C, 60 °F) — 사양서를 확인해요.',
    lessons: ['MA02', 'L29', 'IN08', 'L09'],
  },
  {
    id: 'energy', label: '에너지', base: 'J',
    units: [
      u('J', 'J 줄', 'J', 1),
      u('kJ', 'kJ', 'kJ', 1e3),
      u('MJ', 'MJ', 'MJ', 1e6),
      u('Wh', 'Wh', 'Wh', 3600),
      u('kWh', 'kWh', 'kWh', 3.6e6, '1 kWh = 3.6 MJ (정의값)'),
      u('kcal', 'kcal (IT)', 'kcal', KCAL_IT, '1 kcal = 4.1868 kJ (국제 증기표). 열화학 칼로리는 4.184 kJ'),
      u('Btu', 'Btu (IT)', 'Btu', BTU_IT, '1 Btu ≈ 1,055.06 J'),
    ],
    def: { from: 'kWh', to: 'kJ', value: 1 },
    premise: 'kcal 는 국제 증기표(IT) 4.1868 kJ 로 계산 — 열화학 칼로리(4.184)·시험 어림(4.186)과 끝자리가 조금 달라요.',
    lessons: ['MA18', 'MA20', 'MA02'],
  },
  {
    id: 'power', label: '동력', base: 'W',
    units: [
      u('W', 'W 와트', 'W', 1),
      u('kW', 'kW', 'kW', 1e3),
      u('MW', 'MW', 'MW', 1e6),
      u('hp', 'hp 영국·미국 마력', 'hp', HP, '1 hp = 550 ft·lbf/s ≈ 745.7 W'),
      u('PS', 'PS 미터 마력', 'PS', PS, '1 PS = 75 kgf·m/s = 735.5 W'),
      u('kcalh', 'kcal/h', 'kcal/h', KCAL_IT / 3600, '1 kW ≈ 860 kcal/h'),
      u('Btuh', 'Btu/h', 'Btu/h', BTU_IT / 3600),
      u('USRT', 'USRT 미국 냉동톤', 'USRT', (12000 * BTU_IT) / 3600, '1 USRT = 12,000 Btu/h ≈ 3.517 kW'),
    ],
    def: { from: 'kW', to: 'kcalh', value: 1 },
    premise: '동력은 «빠르기»(1초에 몇 J)예요. 쓴 양(요금)은 kWh — «kW/h» 는 틀린 단위예요(MA02).',
    lessons: ['MA18', 'MA02'],
  },
  {
    id: 'leak', label: '리크', base: 'Pa·m³/s',
    units: [
      u('Pam3s', 'Pa·m³/s', 'Pa·m³/s', 1),
      u('mbarLs', 'mbar·L/s', 'mbar·L/s', 0.1, '1 Pa·m³/s = 10 mbar·L/s'),
      u('TorrLs', 'Torr·L/s', 'Torr·L/s', TORR * 1e-3),
      u('atmccs', 'atm·cc/s', 'atm·cc/s', ATM * 1e-6),
      u('sccm', 'sccm', 'sccm', (ATM * 1e-6) / 60, '1 sccm = 1 atm × 1 cm³ ÷ 60 s'),
    ],
    def: { from: 'Pam3s', to: 'sccm', value: 1 },
    premise: 'sccm 으로 바꿀 때는 새는 기체의 온도 = sccm 기준 온도라고 봐요(FL22 는 0 °C). 온도가 다르면 절대온도 비만큼 달라져요.',
    lessons: ['FL22', 'FL23', 'MA15'],
  },
];

// ── SI 접두어 ───────────────────────────────────────────────
export interface Prefix { sym: string; name: string; exp: number }
export const PREFIXES: readonly Prefix[] = [
  { sym: 'G', name: '기가', exp: 9 },
  { sym: 'M', name: '메가', exp: 6 },
  { sym: 'k', name: '킬로', exp: 3 },
  { sym: 'h', name: '헥토', exp: 2 },
  { sym: '', name: '(없음)', exp: 0 },
  { sym: 'd', name: '데시', exp: -1 },
  { sym: 'c', name: '센티', exp: -2 },
  { sym: 'm', name: '밀리', exp: -3 },
  { sym: 'μ', name: '마이크로', exp: -6 },
  { sym: 'n', name: '나노', exp: -9 },
];
export const PREFIX_CAT = {
  id: 'prefix' as const, label: 'SI 접두어',
  premise: '접두어는 1,000배 계단(k·M·G ↑, m·μ·n ↓)이 기본이에요. 대문자 M(100만)과 소문자 m(1/1,000)은 10억 배 차이 — k 는 언제나 소문자(K 는 켈빈).',
  lessons: ['MA02', 'MA04'],
};

export const CAT_IDS: readonly CatId[] = [...CATEGORIES.map((c) => c.id), 'prefix'];
export function catLabel(id: CatId): string {
  return id === 'prefix' ? PREFIX_CAT.label : (CATEGORIES.find((c) => c.id === id)?.label ?? id);
}
export function categoryOf(id: CatId): Category | undefined { return CATEGORIES.find((c) => c.id === id); }
export function unitOf(cat: Category, id: string): Unit | undefined { return cat.units.find((x) => x.id === id); }

// ── 입력·결과 ───────────────────────────────────────────────
export type PMode = 'g' | 'a';
export interface UnitsInput {
  cat: CatId;
  value: number;
  from: string;
  to: string;
  /** 압력: from/to 가 게이지(g)인가 절대(a)인가 */
  pFrom: PMode;
  pTo: PMode;
  /** 대기압 [kPa] — 압력 게이지↔절대, 유량의 게이지 압력에 쓴다 */
  atmKPa: number;
  /** 온도: 값(abs) / 차이(diff) */
  tMode: 'abs' | 'diff';
  /** 유량: 실제 부피 쪽 기체 온도 [°C] · 압력 [kPa] · 그 압력이 게이지/절대 */
  gasC: number;
  gasKPa: number;
  gasPMode: PMode;
  /** 유량: from/to 가 표준 단위일 때의 기준 온도 [°C] (Nm³/h 는 0 °C 고정) */
  stdFromC: number;
  stdToC: number;
  /** 접두어: from/to 지수 · 붙일 단위 기호 */
  preFrom: number;
  preTo: number;
  preUnit: string;
}

export const STD_TEMPS: readonly { c: number; label: string }[] = [
  { c: 0, label: '0 °C' },
  { c: 20, label: '20 °C' },
  { c: 25, label: '25 °C' },
  { c: (60 - 32) / 1.8, label: '60 °F' },
];

export const DEFAULT_UNITS: UnitsInput = {
  cat: 'pressure', value: 30, from: 'psi', to: 'kPa', pFrom: 'g', pTo: 'g', atmKPa: 101.325,
  tMode: 'abs', gasC: 20, gasKPa: 0, gasPMode: 'g', stdFromC: 20, stdToC: 0,
  preFrom: 6, preTo: 3, preUnit: 'Pa',
};

export interface Row { id: string; label: string; value: number; sym: string }
export interface UnitsResult {
  ok: boolean;
  value: number;
  /** 결과 단위 표기(게이지/절대·기준 온도 포함) */
  toLabel: string;
  fromLabel: string;
  steps: string[];
  errors: string[];
  warnings: string[];
  /** 같은 양을 이 범주의 모든 단위로 */
  all: Row[];
  /** from/to 단위의 인자 출처 한 줄 */
  notes: string[];
}

// ── 숫자 표기 ───────────────────────────────────────────────
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
export function sup(n: number): string { return String(n).split('').map((c) => SUP[c] ?? c).join(''); }

/** 유효숫자 sig 자리. 1e-4 ≤ |v| < 1e10 은 쉼표 숫자, 그 밖은 «1.23×10⁻⁶». */
export function fmt(v: number, sig = 6): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-4 && a < 1e10) {
    // 소수 자리가 필요한 만큼만(유효숫자 기준). 아주 작은 오차(0.30000000000000004)는 여기서 사라진다.
    const r = Number(v.toPrecision(sig));
    const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(r))));
    return r.toLocaleString('ko-KR', { maximumFractionDigits: Math.min(digits, 20) }).replace('-', '−');
  }
  const e = Math.floor(Math.log10(a));
  let m = Number((v / 10 ** e).toPrecision(Math.min(sig, 4)));
  let ee = e;
  if (Math.abs(m) >= 10) { m /= 10; ee += 1; }
  return `${String(m).replace('-', '−')}×10${sup(ee)}`;
}

// ── 계산 ────────────────────────────────────────────────────
const fail = (errors: string[]): UnitsResult => ({ ok: false, value: NaN, toLabel: '', fromLabel: '', steps: [], errors, warnings: [], all: [], notes: [] });

export function convertUnits(inp: UnitsInput): UnitsResult {
  if (!Number.isFinite(inp.value)) return fail(['바꿀 값을 숫자로 넣어 주세요.']);
  if (inp.cat === 'prefix') return convertPrefix(inp);
  const cat = categoryOf(inp.cat);
  if (!cat) return fail(['모르는 범주예요.']);
  const from = unitOf(cat, inp.from);
  const to = unitOf(cat, inp.to);
  if (!from || !to) return fail(['단위를 다시 골라 주세요.']);
  if (cat.id === 'temp') return convertTemp(inp, cat, from, to);
  if (cat.id === 'flow') return convertFlow(inp, cat, from, to);
  if (cat.id === 'pressure') return convertPressure(inp, cat, from, to);
  return convertLinear(inp.value, cat, from, to);
}

function notesOf(from: Unit, to: Unit): string[] {
  const n: string[] = [];
  if (from.note) n.push(from.note);
  if (to.note && to.id !== from.id) n.push(to.note);
  return n;
}

/** 선형 범주: v × f_from = 기준 → ÷ f_to */
function convertLinear(v: number, cat: Category, from: Unit, to: Unit): UnitsResult {
  const base = v * from.f;
  const out = base / to.f;
  const steps: string[] = [];
  if (from.id === to.id) {
    steps.push(`같은 단위 — ${fmt(v)} ${from.sym} 그대로`);
  } else {
    if (from.f !== 1) steps.push(`${fmt(v)} ${from.sym} × (${fmt(from.f, 7)} ${cat.base} / 1 ${from.sym}) = **${fmt(base)} ${cat.base}**`);
    if (to.f !== 1) steps.push(`${fmt(base)} ${cat.base} × (1 ${to.sym} / ${fmt(to.f, 7)} ${cat.base}) = **${fmt(out)} ${to.sym}**`);
    if (from.f !== 1 && to.f !== 1) steps.push(`한 번에: × ${fmt(from.f / to.f, 7)} (${to.sym} / ${from.sym})`);
  }
  const all = cat.units.map((x) => ({ id: x.id, label: x.label, sym: x.sym, value: base / x.f }));
  return { ok: true, value: out, fromLabel: from.sym, toLabel: to.sym, steps, errors: [], warnings: [], all, notes: notesOf(from, to) };
}

const pTag = (m: PMode) => (m === 'g' ? '(g)' : '(abs)');

function convertPressure(inp: UnitsInput, cat: Category, from: Unit, to: Unit): UnitsResult {
  const errors: string[] = [];
  if (!(inp.atmKPa > 0)) errors.push('대기압은 0 보다 큰 kPa 값이어야 해요.');
  if (errors.length) return fail(errors);
  const atm = inp.atmKPa * 1000;
  const v = inp.value;
  const pa = v * from.f; // from 기준(게이지/절대 그대로)
  const abs = inp.pFrom === 'g' ? pa + atm : pa;
  // 같은 기준끼리는 대기압을 더했다 빼지 않는다(부동소수 오차 방지)
  const paTo = inp.pFrom === inp.pTo ? pa : inp.pTo === 'g' ? abs - atm : abs;
  const out = paTo / to.f;
  const steps: string[] = [];
  const fl = `${from.sym}${pTag(inp.pFrom)}`;
  const tl = `${to.sym}${pTag(inp.pTo)}`;
  if (from.f !== 1) steps.push(`${fmt(v)} ${fl} × (${fmt(from.f, 7)} Pa / 1 ${from.sym}) = **${fmt(pa)} Pa${pTag(inp.pFrom)}**`);
  if (inp.pFrom !== inp.pTo) {
    if (inp.pFrom === 'g') steps.push(`게이지 → 절대: ${fmt(pa)} Pa + 대기압 ${fmt(atm)} Pa = **${fmt(abs)} Pa(abs)**`);
    else steps.push(`절대 → 게이지: ${fmt(abs)} Pa − 대기압 ${fmt(atm)} Pa = **${fmt(paTo)} Pa(g)**`);
  }
  if (to.f !== 1) steps.push(`${fmt(paTo)} Pa${pTag(inp.pTo)} × (1 ${to.sym} / ${fmt(to.f, 7)} Pa) = **${fmt(out)} ${tl}**`);
  if (steps.length === 0) steps.push(`같은 단위·같은 기준 — ${fmt(v)} ${fl} 그대로`);
  const warnings: string[] = [];
  if (abs < 0) warnings.push('절대 압력이 0 아래로 나와요 — 완전 진공보다 낮을 수는 없어요. 값·게이지/절대·대기압을 확인해요.');
  if (inp.pFrom === 'a' && pa < 0) warnings.push('절대 압력 입력이 음수예요 — 부압(대기보다 낮음)은 게이지(g)로 넣어요.');
  const all = cat.units.map((x) => ({ id: x.id, label: `${x.label} ${pTag(inp.pTo)}`, sym: `${x.sym}${pTag(inp.pTo)}`, value: paTo / x.f }));
  return { ok: true, value: out, fromLabel: fl, toLabel: tl, steps, errors: [], warnings, all, notes: notesOf(from, to) };
}

/** 온도 값(절대) → K, K → 단위 */
export function toK(v: number, id: string): number {
  if (id === 'K') return v;
  if (id === 'F') return (v - 32) / 1.8 + T0;
  return v + T0;
}
export function fromK(k: number, id: string): number {
  if (id === 'K') return k;
  if (id === 'F') return (k - T0) * 1.8 + 32;
  return k - T0;
}

function convertTemp(inp: UnitsInput, cat: Category, from: Unit, to: Unit): UnitsResult {
  const v = inp.value;
  const steps: string[] = [];
  const warnings: string[] = [];
  if (inp.tMode === 'diff') {
    // 차이: 칸 크기만. °C·K 한 칸 = 같은 크기, °F 한 칸 = 1/1.8.
    const dK = v * from.f;
    const out = dK / to.f;
    const d = (id: string) => (id === 'K' ? 'K' : id === 'F' ? '°F' : '°C');
    if (from.id === to.id) steps.push(`같은 단위 — Δ${fmt(v)} ${d(from.id)} 그대로`);
    else if (from.id !== 'F' && to.id !== 'F') steps.push(`°C 와 K 는 한 칸 크기가 같아요 → 차이 ${fmt(v)} ${d(from.id)} = **${fmt(out)} ${d(to.id)}**`);
    else if (from.id === 'F') steps.push(`°F 한 칸 = 1/1.8 °C 칸 → ${fmt(v)} ÷ 1.8 = **${fmt(out)} ${d(to.id)}** (32 는 빼지 않아요 — 차이니까)`);
    else steps.push(`°F 한 칸 = 1/1.8 °C 칸 → ${fmt(v)} × 1.8 = **${fmt(out)} °F** (32 는 더하지 않아요 — 차이니까)`);
    const all = cat.units.map((x) => ({ id: x.id, label: `차이 ${x.label}`, sym: d(x.id), value: dK / x.f }));
    return { ok: true, value: out, fromLabel: `${d(from.id)} 차이`, toLabel: `${d(to.id)} 차이`, steps, errors: [], warnings, all, notes: [] };
  }
  const k = toK(v, from.id);
  const out = fromK(k, to.id);
  const c = k - T0;
  if (from.id === to.id) steps.push(`같은 단위 — ${fmt(v)} ${from.sym} 그대로`);
  else {
    // 사다리: from → °C → to (°C 를 가운데 칸으로 — 레슨 MA02·MA20 이 °C 를 거쳐 설명한다)
    if (from.id === 'F') steps.push(`0점 맞추기: ${fmt(v)} °F − 32 = ${fmt(v - 32)} → 칸 크기 맞추기: ÷ 1.8 = **${fmt(c)} °C**`);
    if (from.id === 'K') steps.push(`${fmt(v)} K − 273.15 = **${fmt(c)} °C**`);
    if (to.id === 'K') steps.push(`${fmt(c)} °C + 273.15 = **${fmt(out)} K**`);
    if (to.id === 'F') steps.push(`칸 크기: ${fmt(c)} °C × 1.8 = ${fmt(c * 1.8)} → 0점: + 32 = **${fmt(out)} °F**`);
  }
  if (k < 0) warnings.push('절대온도가 0 K 아래로 나와요 — 그런 온도는 없어요. 값을 확인하거나 «온도 차이»로 바꿔 보세요.');
  const all = cat.units.map((x) => ({ id: x.id, label: x.label, sym: x.sym, value: fromK(k, x.id) }));
  return { ok: true, value: out, fromLabel: from.sym, toLabel: to.sym, steps, errors: [], warnings, all, notes: [] };
}

/** 유량 상태 설명 */
function stdCOf(unit: Unit, side: 'from' | 'to', inp: UnitsInput): number {
  if (unit.fixedStdC !== undefined) return unit.fixedStdC;
  return side === 'from' ? inp.stdFromC : inp.stdToC;
}
export function stdLabel(c: number): string {
  const hit = STD_TEMPS.find((s) => Math.abs(s.c - c) < 1e-9);
  return hit ? hit.label : `${fmt(c, 4)} °C`;
}

export interface FlowState { kind: 'act' | 'std'; c: number; pAbsKPa: number }

/** 같은 기체 양을 state a 의 L/min 에서 state b 의 L/min 으로(이상기체: V ∝ T/P). 사다리 문장도 함께. */
export function flowStateChange(l: number, a: FlowState, b: FlowState): { l: number; steps: string[] } {
  const steps: string[] = [];
  const pA = a.kind === 'std' ? ATM / 1000 : a.pAbsKPa;
  const pB = b.kind === 'std' ? ATM / 1000 : b.pAbsKPa;
  const tA = a.c + T0;
  const tB = b.c + T0;
  let x = l;
  if (Math.abs(pA - pB) > 1e-12) {
    const nx = (x * pA) / pB;
    steps.push(`압력 ${fmt(pA)} → ${fmt(pB)} kPa(abs): × (${fmt(pA)} / ${fmt(pB)}) = **${fmt(nx)} L/min** (눌리면 부피가 줄고, 풀리면 늘어요)`);
    x = nx;
  }
  if (Math.abs(tA - tB) > 1e-12) {
    const nx = (x * tB) / tA;
    steps.push(`온도 ${fmt(a.c, 4)} → ${fmt(b.c, 4)} °C: × (${fmt(tB)} K / ${fmt(tA)} K) = **${fmt(nx)} L/min** (부피 ∝ 절대온도)`);
    x = nx;
  }
  return { l: x, steps };
}

function convertFlow(inp: UnitsInput, cat: Category, from: Unit, to: Unit): UnitsResult {
  const errors: string[] = [];
  const kFrom = from.kind ?? 'act';
  const kTo = to.kind ?? 'act';
  const needGas = kFrom !== kTo;
  const pAbs = inp.gasPMode === 'g' ? inp.gasKPa + inp.atmKPa : inp.gasKPa;
  if (needGas) {
    if (!Number.isFinite(inp.gasC) || inp.gasC <= -T0) errors.push('기체 온도는 −273.15 °C 보다 높아야 해요.');
    if (!Number.isFinite(pAbs) || pAbs <= 0) errors.push('기체 절대 압력이 0 보다 커야 해요(게이지 압력 + 대기압).');
    if (inp.gasPMode === 'g' && !(inp.atmKPa > 0)) errors.push('대기압은 0 보다 큰 kPa 값이어야 해요.');
  }
  for (const s of [inp.stdFromC, inp.stdToC]) if (!Number.isFinite(s) || s <= -T0) errors.push('표준 기준 온도를 다시 골라 주세요.');
  if (errors.length) return fail(errors);

  const stateOf = (unit: Unit, side: 'from' | 'to'): FlowState =>
    unit.kind === 'std' ? { kind: 'std', c: stdCOf(unit, side, inp), pAbsKPa: ATM / 1000 } : { kind: 'act', c: inp.gasC, pAbsKPa: pAbs };
  const sA = stateOf(from, 'from');
  const sB = stateOf(to, 'to');
  const stLabel = (s: FlowState) => (s.kind === 'std' ? `표준 ${stdLabel(s.c)}·1 atm` : needGas ? `실제 ${fmt(s.c, 4)} °C·${fmt(s.pAbsKPa)} kPa(abs)` : '실제');
  const symOf = (unit: Unit, s: FlowState) => (unit.kind === 'std' && unit.fixedStdC === undefined ? `${unit.sym}(${stdLabel(s.c)})` : unit.sym);

  const v = inp.value;
  const steps: string[] = [];
  const l1 = v * from.f;
  if (from.f !== 1) steps.push(`${fmt(v)} ${symOf(from, sA)} × (${fmt(from.f, 7)} L/min / 1 ${from.sym}) = **${fmt(l1)} L/min** (${stLabel(sA)})`);
  const sc = flowStateChange(l1, sA, sB);
  steps.push(...sc.steps);
  const out = sc.l / to.f;
  if (to.f !== 1) steps.push(`${fmt(sc.l)} L/min × (1 ${to.sym} / ${fmt(to.f, 7)} L/min) = **${fmt(out)} ${symOf(to, sB)}**`);
  if (steps.length === 0) steps.push(`같은 단위·같은 상태 — ${fmt(v)} ${symOf(from, sA)} 그대로`);

  const warnings: string[] = [];
  if ((from.id === 'gpm' || to.id === 'gpm') && needGas) warnings.push('gpm 은 보통 «액체» 유량이에요. 표준 유량(SLM·Nm³/h)으로 바꾸는 건 기체에만 뜻이 있어요.');

  // 한눈에: 같은 기체 양을 모든 단위로(표준 단위는 to 쪽 기준 온도, Nm³/h 는 0 °C).
  const all = cat.units.map((x) => {
    const sx = stateOf(x, 'to');
    const lx = flowStateChange(l1, sA, sx).l;
    return { id: x.id, label: x.label, sym: symOf(x, sx), value: lx / x.f };
  });
  return { ok: true, value: out, fromLabel: symOf(from, sA), toLabel: symOf(to, sB), steps, errors: [], warnings, all, notes: notesOf(from, to) };
}

function convertPrefix(inp: UnitsInput): UnitsResult {
  const pf = PREFIXES.find((p) => p.exp === inp.preFrom);
  const pt = PREFIXES.find((p) => p.exp === inp.preTo);
  if (!pf || !pt) return fail(['접두어를 다시 골라 주세요.']);
  const unit = inp.preUnit.trim() || 'Pa';
  const v = inp.value;
  const base = v * 10 ** pf.exp;
  const out = base / 10 ** pt.exp;
  const steps: string[] = [];
  const s = (p: Prefix) => `${p.sym}${unit}`;
  if (pf.exp === pt.exp) steps.push(`같은 접두어 — ${fmt(v)} ${s(pf)} 그대로`);
  else {
    if (pf.exp !== 0) steps.push(`${fmt(v)} ${s(pf)} × 10${sup(pf.exp)} (${pf.sym} = ${pf.name}) = **${fmt(base)} ${unit}**`);
    if (pt.exp !== 0) steps.push(`${fmt(base)} ${unit} ÷ 10${sup(pt.exp)} (${pt.sym} = ${pt.name}) = **${fmt(out)} ${s(pt)}**`);
    const d = pf.exp - pt.exp;
    const floors = d / 3;
    steps.push(`한 번에: × 10${sup(d)}${Number.isInteger(floors) ? ` — 엘리베이터 ${Math.abs(floors)}층 ${d > 0 ? '내려가기(숫자는 커져요)' : '올라가기(숫자는 작아져요)'}` : ''}`);
  }
  const warnings: string[] = [];
  if (/^K/.test(unit) && unit !== 'K') warnings.push('단위가 대문자 K 로 시작해요 — 킬로는 소문자 k 예요(K 는 켈빈).');
  const all = PREFIXES.map((p) => ({ id: `p${p.exp}`, label: `${p.sym || '—'} ${p.name}`, sym: s(p), value: base / 10 ** p.exp }));
  return { ok: true, value: out, fromLabel: s(pf), toLabel: s(pt), steps, errors: [], warnings, all, notes: [] };
}

/** 범주를 바꿀 때 그 범주의 기본 from/to/값으로 */
export function withCategory(inp: UnitsInput, cat: CatId): UnitsInput {
  if (cat === 'prefix') return { ...inp, cat, value: 2.5, preFrom: 6, preTo: 3, preUnit: 'Pa' };
  const c = categoryOf(cat);
  if (!c) return inp;
  return { ...inp, cat, from: c.def.from, to: c.def.to, value: c.def.value, tMode: 'abs', pFrom: 'g', pTo: 'g' };
}

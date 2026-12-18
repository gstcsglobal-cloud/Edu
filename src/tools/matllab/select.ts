// 재질 선택 도우미(MT09·MT07·MT06·MT11·MT15) — «어느 쪽을 먼저 의심할지»만 말한다. 참고용 — 제조사 표 우선.
// 규칙 한 줄마다 레슨 문장이 근거다. 레슨에 없는 칸은 지어내지 않고 «자료 없음»으로 둔다.

export type Chem = 'hf' | 'hcl' | 'naoh' | 'ox' | 'cl' | 'solv' | 'nh3';
export const CHEMS: readonly { id: Chem; label: string; sub: string }[] = [
  { id: 'hf', label: '불산(HF)', sub: '불소 이온이 든 물' },
  { id: 'hcl', label: '염산(HCl)', sub: '환원성 산' },
  { id: 'naoh', label: '알칼리(NaOH)', sub: '세정수 중화' },
  { id: 'ox', label: '산화제', sub: '차아염소산·오존·과산화수소' },
  { id: 'cl', label: '염화물이 섞인 물', sub: '미스트·세정수' },
  { id: 'nh3', label: '암모니아', sub: 'NH3·아민' },
  { id: 'solv', label: '유기 용제', sub: '케톤·염소계·탄화수소' },
];

/** ○ 양호 · △ 조건부 · × 피함 · — 레슨에 자료 없음 */
export type Mark = 'o' | 'c' | 'x' | 'n';
export const MARK_TXT: Record<Mark, string> = { o: '○ 양호', c: '△ 조건부', x: '× 피함', n: '— 자료 없음' };
const RANK: Record<Mark, number> = { o: 0, n: 1, c: 2, x: 3 };

export interface Line { what: string; mark: Mark; why: string; lesson: string }
export interface Material {
  id: string; name: string; kind: '플라스틱' | '금속' | '유리·세라믹';
  /** 무압 대략 위쪽 온도 [아래, 위] °C — 플라스틱만(MT09). 금속은 레슨이 숫자를 주지 않는다 */
  tmax?: readonly [number, number];
  chem: Partial<Record<Chem, { mark: Mark; why: string; lesson: string }>>;
}

const L = (mark: Mark, why: string, lesson: string) => ({ mark, why, lesson });

export const MATERIALS: readonly Material[] = [
  { id: 'pvc', name: 'PVC', kind: '플라스틱', tmax: [60, 60], chem: {
    hf: L('c', '묽은 쪽·낮은 온도로 제한', 'MT09'), ox: L('c', '산화제에는 조건부', 'MT09'), solv: L('x', '케톤·염소계 용제에 녹거나 부풀어요', 'MT09') } },
  { id: 'cpvc', name: 'CPVC', kind: '플라스틱', tmax: [90, 90], chem: {} },
  { id: 'pp', name: 'PP', kind: '플라스틱', tmax: [80, 100], chem: {
    hf: L('c', '묽은~중간 농도 HF 를 상온에서 대체로 견뎌요', 'MT09'), naoh: L('o', '강한 알칼리에 아주 강해요', 'MT09'),
    ox: L('x', '산화제에 약한 편 — 표면부터 부스러져요', 'MT09'), solv: L('c', '일부 탄화수소 용제에 부풀어요', 'MT09') } },
  { id: 'pvdf', name: 'PVDF', kind: '플라스틱', tmax: [120, 140], chem: {
    hf: L('o', 'PE·PP 보다 더 진하고 더 뜨거운 쪽까지', 'MT09'), naoh: L('c', '뜨겁고 진한 알칼리에 약해요(갈색·부서짐)', 'MT09'), ox: L('o', '산화제에 강해요', 'MT09') } },
  { id: 'pfa', name: 'PTFE·PFA', kind: '플라스틱', tmax: [200, 260], chem: {
    hf: L('o', '더 진하고 더 뜨거운 쪽까지', 'MT09'), naoh: L('o', '알칼리 괜찮아요', 'MT09'), ox: L('o', '산화제에 강해요', 'MT09'),
    hcl: L('o', '거의 모든 약품을 견뎌요(비싸서 주로 라이닝)', 'MT09'), solv: L('o', '거의 모든 약품을 견뎌요', 'MT09'), nh3: L('o', '거의 모든 약품을 견뎌요', 'MT09'), cl: L('o', '거의 모든 약품을 견뎌요', 'MT09') } },
  { id: 'ss', name: '스테인리스 316L', kind: '금속', chem: {
    hf: L('x', '불산에는 피막이 못 버텨 표면 전체가 녹아요 — 등급을 올려도 «조금 덜 빠르게»', 'MT06'),
    hcl: L('x', '염산(환원성)에서 피막이 다시 못 생겨요', 'MT06'),
    cl: L('c', '공식·틈부식(PREN 확인) · 약 60 °C 이상 + 인장 응력이면 염화물 응력 부식 균열', 'MT06') } },
  { id: 'duplex', name: '듀플렉스 2205', kind: '금속', chem: {
    hf: L('x', '스테인리스라 불산·염산에는 기본적으로 약해요', 'MT06'), hcl: L('x', '스테인리스라 불산·염산에는 기본적으로 약해요', 'MT06'),
    cl: L('o', 'PREN 약 35 — 316L 보다 점 부식·틈부식·염화물 SCC 에 강해요', 'MT06') } },
  { id: 'nimocr', name: 'Ni–Mo–Cr(C-276 류)', kind: '금속', chem: {
    hcl: L('o', '염산·혼합 환원성 산에 우수', 'MT07'), hf: L('o', '불산 수용액에 비교적 양호(고온 불소 분위기에선 순위가 바뀜)', 'MT07'),
    ox: L('o', '산화성 염화물에 양호', 'MT07'), cl: L('o', '염화물·습한 염소에 강해요', 'MT07') } },
  { id: 'monel', name: 'Ni–Cu 합금(400 계열)', kind: '금속', chem: {
    hf: L('o', '불산 수용액에 비교적 강해요 — 공기·산화제가 섞이면 약해짐', 'MT07'), ox: L('x', '산화성 염화물(차아염소산·습한 염소)에 불리', 'MT07') } },
  { id: 'ni', name: '순니켈', kind: '금속', chem: { naoh: L('o', '진한 NaOH 에 우수', 'MT07') } },
  { id: 'ti', name: '티타늄', kind: '금속', chem: {
    hf: L('x', '불산·불소 이온 — 묽어도 TiO2 막을 녹여 빠르게 부식, 수소 흡수로 취화', 'MT07'),
    hcl: L('x', '뜨겁고 진한 염산 같은 환원성 산에 불리', 'MT07'),
    ox: L('o', '산화성 염화물(차아염소산·습한 염소)에 우수', 'MT07'), cl: L('o', '바닷물·염화물에 스테인리스보다 훨씬 강해요', 'MT07') } },
  { id: 'al', name: '알루미늄', kind: '금속', chem: {
    naoh: L('x', '양쪽성 — NaOH 에 녹고 수소 가스가 나와요', 'MT07'), hcl: L('x', '강한 산에 녹아요(막은 대략 pH 4~8.5 에서만 안정)', 'MT07'),
    hf: L('x', '강한 산에 녹아요(막은 대략 pH 4~8.5 에서만 안정)', 'MT07') } },
  { id: 'cu', name: '구리·황동', kind: '금속', chem: { nh3: L('x', '암모니아와 녹기 쉬운 화합물 — 빨리 부식, 황동은 갈라지기도', 'MT07') } },
  { id: 'glass', name: '유리·석영', kind: '유리·세라믹', chem: { hf: L('x', 'SiO2 + 4HF → SiF4 + 2H2O — 불산에 녹아요', 'MT11') } },
];

export interface Verdict { m: Material; lines: Line[]; worst: Mark }

/** 온도(고장 때 최고)와 약품 목록 → 재질마다 줄과 가장 나쁜 칸 */
export function judge(T: number, chems: readonly Chem[]): Verdict[] {
  return MATERIALS.map((m) => {
    const lines: Line[] = [];
    if (m.tmax && Number.isFinite(T)) {
      const [lo, hi] = m.tmax;
      const lim = lo === hi ? `약 ${lo} °C` : `약 ${lo}~${hi} °C`;
      if (T > hi) lines.push({ what: '온도', mark: 'x', why: `최고 ${T} °C > 대략 한계 ${lim}(무압)`, lesson: 'MT09' });
      else if (T > lo) lines.push({ what: '온도', mark: 'c', why: `한계 범위(${lim}) 안 — 압력·약품이 붙으면 더 낮아져요`, lesson: 'MT09' });
      else lines.push({ what: '온도', mark: 'o', why: `대략 한계 ${lim}(무압) 아래 — 압력은 «허용 압력» 탭에서`, lesson: 'MT09' });
    }
    if (m.id === 'duplex' && T > 300) lines.push({ what: '온도', mark: 'x', why: '약 300 °C 를 넘는 곳에 오래 쓰면 취화', lesson: 'MT06' });
    for (const c of chems) {
      const r = m.chem[c];
      const label = CHEMS.find((x) => x.id === c)!.label;
      if (r) {
        let why = r.why;
        if (m.id === 'ss' && c === 'cl' && T >= 60) why = `${r.why} — 지금 최고 ${T} °C: SCC 조건 중 «온도»가 맞아요`;
        lines.push({ what: label, mark: r.mark, why, lesson: r.lesson });
      } else lines.push({ what: label, mark: 'n', why: '레슨에 이 조합의 설명이 없어요 — 제조사 표로 확인', lesson: '' });
    }
    const worst = lines.reduce<Mark>((w, l) => (RANK[l.mark] > RANK[w] ? l.mark : w), 'o');
    return { m, lines, worst };
  });
}

/** 고온(약 400 °C 넘는 가스) 안내 — MT07·MT15 */
export function hotNotes(T: number, chems: readonly Chem[]): string[] {
  if (!(T >= 400)) return [];
  const out = ['플라스틱은 모두 한계를 넘어요 — 금속·내열 구조 영역(MT09 전문 카드).',
    '뜨거운 공기·연소 가스 산화: Ni–Cr(600·625 류) 우수, 316L 은 온도가 오를수록 불리(MT07).'];
  if (chems.includes('hf') || chems.includes('hcl') || chems.includes('cl'))
    out.push('고온 할로겐: «산화에 강한» 재료가 꼭 강하지 않아요 — 휘발성 불화물(MoF6·WF6) 때문에 Mo·W 많은 합금이 최선이 아닐 수 있고, 고온 불소·무수 불산 쪽엔 순니켈·Ni–Cu 합금 계열이 흔히 추천돼요(MT07·MT15).');
  return out;
}

// ── MT09 풀이 ② 연습용 가상 표 ───────────────────────────────────────
export const VCOLS = ['ⓐ HF 10 % 20 °C', 'ⓑ HF 10 % 60 °C', 'ⓒ NaOH 25 % 80 °C', 'ⓓ 차아염소산나트륨 12 % 40 °C'] as const;
export const VTABLE: readonly { name: string; cells: readonly Mark[] }[] = [
  { name: 'PVC', cells: ['c', 'x', 'x', 'c'] },
  { name: 'PP', cells: ['o', 'o', 'o', 'x'] },
  { name: 'PVDF', cells: ['o', 'o', 'x', 'o'] },
  { name: 'PFA', cells: ['o', 'o', 'o', 'o'] },
];
/** 고른 운전(열 번호)에서 × 가 하나도 없는 재질 — «가장 나쁜 칸이 답» */
export function vtablePick(cols: readonly number[]): { name: string; worst: Mark }[] {
  return VTABLE.map((r) => ({ name: r.name, worst: cols.reduce<Mark>((w, i) => (RANK[r.cells[i]] > RANK[w] ? r.cells[i] : w), 'o') }));
}

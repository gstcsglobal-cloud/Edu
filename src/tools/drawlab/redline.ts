// 레드라인 연습(DR14) — 도면 조각과 «현장 상태»를 대조해 레슨의 약속대로 표시하고 채점한다.
// 약속(DR14): 맞은 곳은 형광 체크(«안 본 곳»과 구별), 없앤 것은 빨간 줄 하나로 긋기(원래 글자가 읽히게 — 수정액·지우개 금지),
// 더한 것·바뀐 것은 빨간 글씨·선, 바뀐 곳은 구름 + 번호로 메모와 짝, 날짜·직무·도번·개정·확인 방법을 함께 적는다.
// 도면은 레슨 현장 카드(P-301 토출 → 체크 밸브 → HV-301)를 본뜬 연습용 가상 조각이에요.

export type Tool = 'hl' | 'strike' | 'red' | 'erase';
export type Mark = { kind: Tool; value?: string };
export type Want = { kind: 'ok' } | { kind: 'strike' } | { kind: 'red'; value: string };

export type Target = {
  id: string;
  label: string;
  /** 도면에 그려진 내용 */
  drawn: string;
  /** element = 기호·글자, segment = 배관 한 구간(무엇을 더할 자리) */
  type: 'element' | 'segment';
  want: Want;
  /** 빨강으로 쓸 때 고를 수 있는 값 */
  options?: readonly string[];
};

export const DRAWING = { dwgNo: 'DWG-0000', rev: 'B', title: 'P-301 토출부 P&ID 조각(연습용 가상)' } as const;

export const TARGETS: readonly Target[] = [
  { id: 'p301', label: '펌프 P-301', drawn: 'P-301', type: 'element', want: { kind: 'ok' } },
  { id: 'segA', label: '펌프 → 압력계 배관', drawn: '배관', type: 'segment', want: { kind: 'ok' }, options: ['수동 밸브 HV-303', '체크 밸브', '압력계'] },
  { id: 'pi301', label: '압력계 PI-301', drawn: 'PI-301', type: 'element', want: { kind: 'ok' } },
  { id: 'order', label: '토출 밸브 순서', drawn: '체크 밸브 → HV-301', type: 'element', want: { kind: 'red', value: 'HV-301 → 체크 밸브' }, options: ['HV-301 → 체크 밸브', '체크 밸브 → HV-301', '체크 밸브만(HV-301 없음)'] },
  { id: 'hv302', label: '드레인 밸브 HV-302', drawn: 'HV-302', type: 'element', want: { kind: 'strike' } },
  { id: 'segB', label: '퀜치 탱크 입구 앞 배관', drawn: '배관', type: 'segment', want: { kind: 'red', value: '수동 밸브 HV-303' }, options: ['수동 밸브 HV-303', '체크 밸브', '압력계'] },
  { id: 'tube', label: 'N2 퍼지 튜브 노트', drawn: '1/4" 튜브', type: 'element', want: { kind: 'red', value: '6 mm 튜브' }, options: ['6 mm 튜브', '6 튜브', '1/4" 튜브'] },
];

/** 현장 대조 확인에서 본 것(사실만). 순서는 걸은 순서 — 도면 순서와 일부러 다르다. */
export const FIELD_NOTES: readonly string[] = [
  '펌프 이름표 «P-301» — 도면과 같다.',
  '펌프 토출 바로 뒤 배관에 압력계, 이름표 «PI-301».',
  '토출 쪽 밸브 순서: 펌프 쪽부터 HV-301(수동 차단) → 체크 밸브. 체크 밸브 몸통 화살표는 흐름 방향과 같다.',
  '도면의 HV-302 자리: 배관 끝에 마개(플러그)만 있고 밸브는 없다.',
  '퀜치 탱크 입구 바로 앞 배관에 수동 밸브가 하나 더 있다, 이름표 «HV-303».',
  'N2 퍼지 튜브: 피팅 표시 «6 mm», 캘리퍼스로 잰 바깥지름 6.0 mm.',
];

export type Header = { date: string; role: string; dwg: string; method: string };
export const METHODS: readonly string[] = ['눈 + 사진 번호', '기억으로(사진 없음)', '다른 사람에게 들음'];

export type Line = { id: string; label: string; ok: boolean; msg: string };

const want2txt = (t: Target): string => {
  const w = t.want;
  if (w.kind === 'ok') return '맞은 곳 — 형광 체크';
  if (w.kind === 'strike') return '없앤 것 — 빨간 줄 하나로 긋기 + 구름';
  return t.type === 'segment' ? `더한 것 — 빨간색으로 «${w.value}» 그려 넣기 + 구름` : `바뀐 것 — 원래 것을 긋고 빨간 글씨 «${w.value}» + 구름`;
};

/** 표시 하나 판정 */
export function gradeTarget(t: Target, m: Mark | undefined, clouded: boolean): Line {
  const base = { id: t.id, label: t.label };
  if (m?.kind === 'erase') return { ...base, ok: false, msg: '수정액·지우개는 쓰지 않아요 — 원래 내용이 읽히게 빨간 줄 하나로 그어요.' };
  const w = t.want;
  if (!m) return { ...base, ok: false, msg: w.kind === 'ok' ? '표시가 없으면 «안 본 곳»과 구별이 안 돼요 — 맞은 곳도 형광 체크.' : `현장과 달라요 — ${want2txt(t)}.` };
  if (w.kind === 'ok') {
    if (m.kind !== 'hl') return { ...base, ok: false, msg: '현장 상태와 같은 곳이에요 — 고치지 말고 형광 체크만.' };
    if (clouded) return { ...base, ok: false, msg: '구름은 바뀐 곳에만 둘러요 — 맞은 곳은 형광 체크만.' };
    return { ...base, ok: true, msg: '형광 체크 — 확인했고 맞다.' };
  }
  if (m.kind === 'hl') return { ...base, ok: false, msg: `현장과 달라요 — ${want2txt(t)}.` };
  if (w.kind === 'strike') {
    if (m.kind !== 'strike') return { ...base, ok: false, msg: `현장에 없는 것은 더하거나 고치지 않고 ${want2txt(t)}.` };
  } else {
    if (m.kind !== 'red') return { ...base, ok: false, msg: `${want2txt(t)}.` };
    if (m.value !== w.value) {
      const unitless = /^\d+(\.\d+)? 튜브$/.test(m.value ?? '');
      return { ...base, ok: false, msg: unitless ? '단위를 빼지 않아요 — «6» 이 아니라 «6 mm».' : `현장 상태와 다른 내용이에요 — 정답은 «${w.value}».` };
    }
  }
  if (!clouded) return { ...base, ok: false, msg: '표시는 맞아요. 바뀐 곳은 구름으로 두르고 번호를 붙여 메모와 짝지어요.' };
  return { ...base, ok: true, msg: w.kind === 'strike' ? '한 줄로 그어 원래 기호가 읽혀요 + 구름.' : `빨간색 «${w.value}» + 구름.` };
}

/** 기록 칸 판정 — 날짜 · 확인한 사람(직무) · 도번·개정 · 확인 방법 */
export function gradeHeader(h: Header): Line[] {
  const dwgOk = h.dwg.replace(/\s+/g, ' ').toUpperCase().includes(DRAWING.dwgNo) && new RegExp(`REV\\s*${DRAWING.rev}\\b`).test(h.dwg.toUpperCase());
  return [
    { id: 'date', label: '날짜', ok: /^\d{4}-\d{2}-\d{2}$/.test(h.date), msg: h.date ? '날짜 있음.' : '날짜를 적어요.' },
    { id: 'role', label: '확인한 사람(직무)', ok: h.role.trim().length >= 2, msg: h.role.trim().length >= 2 ? '직무 있음.' : '누가 확인했는지(직무)를 적어요.' },
    { id: 'dwg', label: '도번·개정', ok: dwgOk, msg: dwgOk ? '도번·개정 맞음.' : `표제란 그대로 «${DRAWING.dwgNo} REV ${DRAWING.rev}» — 개정이 빠지면 어느 판에 그린 레드라인인지 몰라요.` },
    { id: 'method', label: '확인 방법', ok: h.method === METHODS[0], msg: h.method === METHODS[0] ? '확인 방법 있음.' : '다른 사람이 같은 결론에 닿게 — 눈으로 본 것 + 사진 번호처럼 «어떻게 확인했나»를 적어요.' },
  ];
}

export function grade(marks: Readonly<Record<string, Mark | undefined>>, clouds: readonly string[], h: Header) {
  const items = TARGETS.map((t) => gradeTarget(t, marks[t.id], clouds.includes(t.id)));
  const header = gradeHeader(h);
  const score = items.filter((x) => x.ok).length + header.filter((x) => x.ok).length;
  return { items, header, score, total: items.length + header.length, perfect: score === items.length + header.length };
}

/** 구름 번호와 짝이 되는 메모 줄 — «도면: … / 현장: …» */
export function memoLines(marks: Readonly<Record<string, Mark | undefined>>, clouds: readonly string[]): string[] {
  return clouds.map((id, i) => {
    const t = TARGETS.find((x) => x.id === id)!;
    const m = marks[id];
    const now = m?.kind === 'strike' ? '없음' : m?.kind === 'red' ? (m.value ?? '?') : '(표시 없음)';
    return `${i + 1}. ${t.label} — 도면: ${t.type === 'segment' ? '없음' : t.drawn} / 현장: ${now}`;
  });
}

/** 정답 표시 한 벌(테스트·«정답 보기»용) */
export function answerKey(): { marks: Record<string, Mark>; clouds: string[] } {
  const marks: Record<string, Mark> = {};
  const clouds: string[] = [];
  for (const t of TARGETS) {
    if (t.want.kind === 'ok') marks[t.id] = { kind: 'hl' };
    else { marks[t.id] = t.want.kind === 'red' ? { kind: 'red', value: t.want.value } : { kind: 'strike' }; clouds.push(t.id); }
  }
  return { marks, clouds };
}

// ── 레드라인 메모의 단위 — 원래 값을 먼저, 환산은 괄호에(DR14 풀이) ──
export const PSI_KPA = 6.895;
export const ATM_KPA = 101.325;
export type UnitCase = { id: string; label: string; kind: 'psig' | 'degF' | 'dF' | 'inch'; v: number; base?: number };
export const UNIT_CASES: readonly UnitCase[] = [
  { id: 'pcv', label: 'PCV set 15 psig', kind: 'psig', v: 15 },
  { id: 'psl', label: 'PSL-402 set 12 psig', kind: 'psig', v: 12 },
  { id: 'tshh', label: 'TSHH-102 set 140 °F', kind: 'degF', v: 140 },
  { id: 'tsh', label: '정상 120 °F, 경보는 20 °F 위', kind: 'dF', v: 20, base: 120 },
  { id: 'tube', label: '1/4" 튜브', kind: 'inch', v: 0.25 },
  { id: 'n2', label: 'N2 supply 80 psig', kind: 'psig', v: 80 },
];
const r1 = (x: number) => Math.round(x * 10) / 10;
export const fToC = (f: number) => (f - 32) / 1.8;

export function convert(c: UnitCase): { memo: string; steps: string[] } {
  switch (c.kind) {
    case 'psig': {
      const g = c.v * PSI_KPA, a = g + ATM_KPA;
      return {
        memo: `${c.v} psig(${r1(g).toFixed(1)} kPa(g))`,
        steps: [`${c.v} × ${PSI_KPA} = ${r1(g).toFixed(1)} kPa(g)`, `절대압: ${r1(g).toFixed(1)} + ${r1(ATM_KPA).toFixed(1)} ≈ ${r1(r1(g) + r1(ATM_KPA)).toFixed(1)} kPa(a) — 정확히는 ${a.toFixed(2)}`, 'psig 의 g = 게이지압(대기압을 0 으로). 단위를 빼고 «' + c.v + '» 만 쓰지 않아요.'],
      };
    }
    case 'degF': {
      const C = fToC(c.v);
      return { memo: `${c.v} °F(${r1(C).toFixed(1)} °C)`, steps: [`(${c.v} − 32) ÷ 1.8 = ${c.v - 32} ÷ 1.8 = ${r1(C).toFixed(1)} °C`] };
    }
    case 'dF': {
      const base = c.base ?? 0, hi = base + c.v;
      const d = c.v / 1.8;
      return {
        memo: `+${c.v} °F(+${r1(d).toFixed(1)} °C)`,
        steps: [
          `정상: (${base} − 32) ÷ 1.8 = ${r1(fToC(base)).toFixed(1)} °C`,
          `경보: ${base} + ${c.v} = ${hi} °F → (${hi} − 32) ÷ 1.8 = ${r1(fToC(hi)).toFixed(1)} °C`,
          `차이: ${c.v} ÷ 1.8 = ${r1(d).toFixed(1)} °C — 온도 «차이»는 32 를 빼지 않아요`,
          `함정: (${c.v} − 32) ÷ 1.8 = ${r1((c.v - 32) / 1.8).toFixed(1)} °C 는 엉터리(경보가 정상보다 아래가 돼요)`,
        ],
      };
    }
    case 'inch': {
      const mm = c.v * 25.4;
      return { memo: `1/4"(${mm.toFixed(2)} mm)`, steps: [`${c.v} × 25.4 = ${mm.toFixed(2)} mm (25.4 는 정의값)`, `6 mm 와 ${(mm - 6).toFixed(2)} mm 차이 — «들어가는 듯하다가» 새요. 섞어 쓰지 않아요.`] };
    }
  }
}

// 기하 공차 틀 해석 — [ 기호 | 공차값 | 데이텀 ] 을 문장으로 풀고, 보너스 공차·위치도 환산을 계산한다(DR05).
// 기호 14가지와 무리 나눔은 ISO 1101(레슨 DR05 그대로).

export type Group = 'form' | 'orientation' | 'location' | 'runout' | 'profile';
export type Char =
  | 'straightness' | 'flatness' | 'circularity' | 'cylindricity'
  | 'parallelism' | 'perpendicularity' | 'angularity'
  | 'position' | 'concentricity' | 'symmetry'
  | 'circularRunout' | 'totalRunout'
  | 'lineProfile' | 'surfaceProfile';

export interface CharInfo { id: Char; name: string; group: Group; what: string }

export const CHARS: CharInfo[] = [
  { id: 'straightness', name: '진직도', group: 'form', what: '선(또는 축)이 얼마나 곧은가' },
  { id: 'flatness', name: '평면도 공차', group: 'form', what: '면이 얼마나 평평한가' },
  { id: 'circularity', name: '진원도', group: 'form', what: '단면이 얼마나 둥근가' },
  { id: 'cylindricity', name: '원통도', group: 'form', what: '원통 면 전체가 얼마나 고른 원통인가' },
  { id: 'parallelism', name: '평행도', group: 'orientation', what: '데이텀에 얼마나 나란한가' },
  { id: 'perpendicularity', name: '직각도', group: 'orientation', what: '데이텀에 얼마나 직각인가' },
  { id: 'angularity', name: '경사도', group: 'orientation', what: '데이텀에 정해진 각도로 얼마나 정확히 기울었나' },
  { id: 'position', name: '위치도', group: 'location', what: '구멍·축이 이론 위치에 얼마나 가까운가' },
  { id: 'concentricity', name: '동축도·동심도', group: 'location', what: '중심이 데이텀 축과 얼마나 겹치는가' },
  { id: 'symmetry', name: '대칭도', group: 'location', what: '데이텀 중심면에 얼마나 대칭인가' },
  { id: 'circularRunout', name: '원주 흔들림', group: 'runout', what: '데이텀 축으로 한 바퀴 돌릴 때 한 단면에서 바늘이 얼마나 흔들리나' },
  { id: 'totalRunout', name: '온 흔들림', group: 'runout', what: '돌리면서 바늘을 축 방향으로 옮길 때 면 전체에서 얼마나 흔들리나' },
  { id: 'lineProfile', name: '선의 윤곽도', group: 'profile', what: '곡선이 그린 모양을 얼마나 따르나' },
  { id: 'surfaceProfile', name: '면의 윤곽도', group: 'profile', what: '곡면이 그린 모양을 얼마나 따르나' },
];
export const charInfo = (id: Char) => CHARS.find((c) => c.id === id)!;

export const GROUP_NAME: Record<Group, string> = {
  form: '모양 공차', orientation: '자세 공차', location: '위치 공차', runout: '흔들림 공차', profile: '윤곽도',
};

export interface Frame { char: Char; tol: number; dia: boolean; mmc: boolean; datums: string[] }

export interface Reading { lines: string[]; warnings: string[] }

const f = (v: number) => String(Number(v.toFixed(4)));

/** 틀 한 장을 왼쪽부터 읽은 문장 */
export function readFrame(fr: Frame): Reading {
  const c = charInfo(fr.char);
  const lines: string[] = [];
  const warnings: string[] = [];
  const ds = fr.datums.filter(Boolean);
  lines.push(`1칸 «${c.name}»(${c.group === 'profile' ? (ds.length ? '데이텀이 있어 자세·위치를 함께 보는 윤곽도' : '데이텀이 없어 모양만 보는 윤곽도') : GROUP_NAME[c.group]}) — ${c.what}를 봐요.`);
  const zone = fr.char === 'circularRunout' || fr.char === 'totalRunout'
    ? `돌리는 동안 다이얼 게이지 바늘의 흔들림(최대 − 최소)이 ${f(fr.tol)} mm 이하`
    : fr.dia
      ? `지름 ${f(fr.tol)} mm 원통 안(중심·축이 그 원통을 벗어나면 안 됨)`
      : `${f(fr.tol)} mm 떨어진 두 평행 평면(또는 선) 사이`;
  lines.push(`2칸 «${fr.dia ? 'φ' : ''}${f(fr.tol)}» — 공차역 = ${zone}. 값은 «허락하는 폭 전체»라 ±${f(fr.tol / 2)} 과 같은 뜻이에요(±${f(fr.tol)} 아님).`);
  if (fr.mmc) lines.push('Ⓜ — 최대 실체 조건: 구멍이 가장 작을 때(축은 가장 클 때) 이 값이고, 실제 크기가 그보다 멀어진 만큼 보너스 공차가 붙어요.');
  if (ds.length) {
    const order = ['1차', '2차', '3차'];
    lines.push(`${ds.length + 2 > 3 ? '3칸부터' : '3칸'} 데이텀 ${ds.map((d, i) => `${d}(${order[i] ?? `${i + 1}차`})`).join(' · ')} — 부품을 ${ds.length >= 3 ? '정반(3점)·벽(2점)·멈춤쇠(1점) 순서로' : ds.length === 2 ? '정반(3점)·벽(2점) 순서로' : '이 데이텀 면에'} 앉혀 놓고 재요.`);
  }
  lines.push('지시선 화살표가 닿은 면·선(구멍이면 그 축)이 검사받는 곳이에요.');

  if (c.group === 'form' && ds.length) warnings.push('모양 공차(진직도·평면도·진원도·원통도)는 그 면 혼자만 봐요 — 데이텀 칸이 없어야 해요.');
  if ((c.group === 'orientation' || c.group === 'location' || c.group === 'runout') && !ds.length) warnings.push(`${GROUP_NAME[c.group]}는 «무엇에 대해»가 있어야 해요 — 데이텀 칸이 비었어요.`);
  if (fr.dia && (c.group === 'form' && fr.char !== 'straightness')) warnings.push('φ 는 공차역이 원통일 때(축·구멍 중심)만 붙여요. 면의 평면도·진원도에는 붙이지 않아요.');
  if (fr.mmc && !(fr.char === 'position' || fr.char === 'perpendicularity' || fr.char === 'parallelism' || fr.char === 'angularity' || fr.char === 'straightness'))
    warnings.push('Ⓜ 은 크기를 가진 형체(구멍·축)의 위치·자세·진직도에 쓰여요. 이 기호에는 보통 붙이지 않아요.');
  if (!(fr.tol > 0)) warnings.push('공차값은 0 보다 커야 해요.');
  if (fr.char === 'concentricity' || fr.char === 'symmetry') warnings.push('미국 ASME Y14.5-2018 은 이 기호를 없앴어요(ISO 1101 에는 있음) — 미국 도면이면 위치도·윤곽도·흔들림으로 적혀요.');
  return { lines, warnings };
}

/** ± 네모 공차역 → 같은 최대 거리를 모든 방향에 주는 위치도 φ (DR05 풀이 ①) */
export function squareToDia(pm: number) {
  const corner = Math.hypot(pm, pm);
  const dia = 2 * corner;
  const sqArea = (2 * pm) ** 2;
  const circArea = Math.PI * corner * corner;
  return { corner, dia, sqArea, circArea, ratio: circArea / sqArea };
}

/** 최대 실체 조건 보너스 공차(DR05 전문) — 구멍은 MMC = 가장 작은 크기, 축은 가장 큰 크기 */
export function mmcBonus(o: { feature: 'hole' | 'shaft'; mmcSize: number; lmcSize: number; actual: number; tol: number }) {
  const inSize = o.feature === 'hole'
    ? o.actual >= o.mmcSize - 1e-12 && o.actual <= o.lmcSize + 1e-12
    : o.actual <= o.mmcSize + 1e-12 && o.actual >= o.lmcSize - 1e-12;
  const bonus = o.feature === 'hole' ? o.actual - o.mmcSize : o.mmcSize - o.actual;
  const allowed = o.tol + Math.max(0, bonus);
  const virtual = o.feature === 'hole' ? o.mmcSize - o.tol : o.mmcSize + o.tol;
  return { inSize, bonus, allowed, virtual };
}

/** 레슨에 나온 틀(카드 앞면) */
export const CARDS: { frame: Frame; ctx: string }[] = [
  { frame: { char: 'perpendicularity', tol: 0.05, dia: false, mmc: false, datums: ['A'] }, ctx: '받침판 옆면(DR05 예)' },
  { frame: { char: 'flatness', tol: 0.1, dia: false, mmc: false, datums: [] }, ctx: '플랜지 가스켓 면' },
  { frame: { char: 'flatness', tol: 0.05, dia: false, mmc: false, datums: [] }, ctx: '다이얼 게이지 판정 예제의 면' },
  { frame: { char: 'position', tol: 0.2, dia: true, mmc: true, datums: ['A', 'B', 'C'] }, ctx: '볼트 구멍 φ10 (+0.1/0)' },
  { frame: { char: 'position', tol: 0.141, dia: true, mmc: false, datums: ['A', 'B', 'C'] }, ctx: '±0.05 네모를 원으로 바꾼 위치도' },
  { frame: { char: 'parallelism', tol: 0.02, dia: false, mmc: false, datums: ['A'] }, ctx: '윗면 — 바닥 A 에 나란히' },
  { frame: { char: 'circularRunout', tol: 0.03, dia: false, mmc: false, datums: ['A'] }, ctx: '펌프 축 슬리브 자리' },
  { frame: { char: 'circularity', tol: 0.01, dia: false, mmc: false, datums: [] }, ctx: '축 단면' },
];

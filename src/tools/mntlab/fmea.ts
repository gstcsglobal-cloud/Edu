// FMEA 표(MN04) — 기능·고장 모드·영향·원인·현재 관리 + S·O·D(1–10) → RPN = S × O × D.
// RPN 은 곱셈 순위라 «심각도 10 · 발생 1 · 검출 1 = 10» 같은 위험을 아래로 밀어낸다 — 그래서 S 9 이상은 RPN 과 따로 표시한다.

export interface FmeaRow {
  id: string; func: string; mode: string; effect: string; cause: string; control: string;
  S: number; O: number; D: number; action: string;
  /** 조치 후 다시 매긴 점수(비우면 0) */ S2: number; O2: number; D2: number;
}
export const rpn = (S: number, O: number, D: number) => S * O * D;
export const validScore = (v: number) => Number.isInteger(v) && v >= 1 && v <= 10;

export interface Ranked { row: FmeaRow; rpn: number; after: number | null; drop: number | null; highS: boolean; rank: number }

export function rankRows(rows: FmeaRow[]): Ranked[] {
  const r = rows
    .filter((x) => validScore(x.S) && validScore(x.O) && validScore(x.D))
    .map((row) => {
      const v = rpn(row.S, row.O, row.D);
      const has2 = validScore(row.S2) && validScore(row.O2) && validScore(row.D2);
      const after = has2 ? rpn(row.S2, row.O2, row.D2) : null;
      return { row, rpn: v, after, drop: after === null ? null : ((v - after) / v) * 100, highS: row.S >= 9, rank: 0 };
    });
  // 심각도 9·10 은 RPN 과 무관하게 먼저 본다 → 정렬도 그 순서(같은 묶음 안에서 RPN 큰 것부터)
  r.sort((a, b) => Number(b.highS) - Number(a.highS) || b.rpn - a.rpn || b.row.S - a.row.S);
  r.forEach((x, i) => (x.rank = i + 1));
  return r;
}

/** 1~10 세 수의 곱으로 나올 수 있는 서로 다른 RPN 값 — 1,000 칸이 아니라 120가지뿐 */
export function distinctRpnValues(): number[] {
  const s = new Set<number>();
  for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) for (let c = 1; c <= 10; c++) s.add(a * b * c);
  return [...s].sort((x, y) => x - y);
}

const row = (id: string, mode: string, effect: string, cause: string, control: string, S: number, O: number, D: number, action = '', S2 = 0, O2 = 0, D2 = 0): FmeaRow =>
  ({ id, func: '세정수 순환', mode, effect, cause, control, S, O, D, action, S2, O2, D2 });

/** MN04 현장 카드의 순환 펌프(마그 펌프) FMEA — 연습용 예시 점수 그대로 */
export const SAMPLE_ROWS: FmeaRow[] = [
  row('r1', '실(seal)·패킹 누설', '약품수 누설·바닥 오염', '실 면 마모·파우더', '일상 점검(누설)', 7, 5, 3),
  row('r2', '베어링 마모', '소음·진동 → 정지', '윤활·정렬 불량', '월간 진동 측정', 6, 4, 4),
  row('r3', '공회전(액 없이 돎)', '내부 베어링 파손 → 순환 정지', '탱크 저수위', '없음(늦게 알아챔)', 8, 3, 7, '저수위·저유량 인터록으로 펌프 정지', 8, 3, 2),
  row('r4', '모터 과열', '과부하 차단 → 정지', '과부하·냉각 불량', '과부하 계전기', 5, 2, 2),
];

export const STORE_KEY = 'mntlab.fmea.v1';
export function loadRows(raw: string | null): FmeaRow[] | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return null;
    const ok = v.every((x) => x && typeof x === 'object' && typeof (x as FmeaRow).id === 'string' && typeof (x as FmeaRow).mode === 'string');
    if (!ok) return null;
    return (v as FmeaRow[]).map((x) => ({ ...row(x.id, '', '', '', '', 1, 1, 1), ...x }));
  } catch { return null; }
}

/** 표를 탭 구분 글자로 — 스프레드시트에 바로 붙여 넣기 */
export function toTsv(rows: FmeaRow[]): string {
  const head = ['기능', '고장 모드', '영향', '원인', '현재 관리', 'S', 'O', 'D', 'RPN', '권장 조치', 'S2', 'O2', 'D2', '조치 후 RPN'];
  const clean = (s: string) => s.replace(/[\t\n]/g, ' ');
  const lines = rows.map((r) => {
    const ok2 = validScore(r.S2) && validScore(r.O2) && validScore(r.D2);
    return [clean(r.func), clean(r.mode), clean(r.effect), clean(r.cause), clean(r.control), r.S, r.O, r.D, rpn(r.S, r.O, r.D), clean(r.action),
      ok2 ? r.S2 : '', ok2 ? r.O2 : '', ok2 ? r.D2 : '', ok2 ? rpn(r.S2, r.O2, r.D2) : ''].join('\t');
  });
  return [head.join('\t'), ...lines].join('\n');
}

// 엘라스토머 호환표와 O링 숫자(MT10). 표는 레슨 «호환표 읽기» 카드 그대로 — 빈칸은 «자료 없음»이지 «괜찮다»가 아니다.
import { f, type Fail } from './fmt';

export type Rub = 'nbr' | 'epdm' | 'fkm' | 'ffkm' | 'si';
export const RUBBERS: readonly { id: Rub; name: string; full: string; t: readonly [number, number]; tNote: string }[] = [
  { id: 'nbr', name: 'NBR', full: '니트릴 고무', t: [-30, 100], tNote: '약 −30~100 °C' },
  { id: 'epdm', name: 'EPDM', full: 'EPDM', t: [-50, 150], tNote: '약 −50~150 °C' },
  { id: 'fkm', name: 'FKM', full: '불소 고무', t: [-20, 200], tNote: '약 −20~200 °C' },
  { id: 'ffkm', name: 'FFKM', full: '퍼플루오로 고무', t: [-20, 300], tNote: '등급에 따라 약 300 °C 안팎(아래쪽은 레슨에 없음)' },
  { id: 'si', name: '실리콘', full: '실리콘 고무', t: [-60, 200], tNote: '약 −60~200 °C(찢어지기 쉬움)' },
];

/** o 양호 · c 조건부(△) · cx △~× · x 피함 · null 자료 없음 */
export type Cell = 'o' | 'c' | 'cx' | 'x' | null;
export const CELL_TXT: Record<string, string> = { o: '○', c: '△', cx: '△~×', x: '×', null: '—' };
export const CELL_LONG: Record<string, string> = { o: '양호', c: '조건부', cx: '조건부~피함', x: '피함', null: '자료 없음' };

export type Row = 'oil' | 'water' | 'acid' | 'amine' | 'ketone' | 'ozone';
export const ROWS: readonly { id: Row; label: string; cells: Record<Rub, Cell>; note?: string }[] = [
  { id: 'oil', label: '기름·윤활유·연료', cells: { nbr: 'o', epdm: 'x', fkm: 'o', ffkm: 'o', si: null } },
  { id: 'water', label: '물·증기·NaOH 같은 알칼리', cells: { nbr: 'c', epdm: 'o', fkm: 'cx', ffkm: 'o', si: null }, note: 'FKM 은 뜨거울수록 나쁨 · FFKM 은 등급 확인' },
  { id: 'acid', label: '산(HCl·묽은 HF)·습한 염소', cells: { nbr: 'x', epdm: 'cx', fkm: 'o', ffkm: 'o', si: null }, note: 'EPDM 은 산화성·진한 산에서 나쁨' },
  { id: 'amine', label: '암모니아·아민', cells: { nbr: null, epdm: 'o', fkm: 'x', ffkm: 'o', si: null } },
  { id: 'ketone', label: '케톤(아세톤)', cells: { nbr: 'x', epdm: 'o', fkm: 'x', ffkm: null, si: null } },
  { id: 'ozone', label: '오존·햇빛', cells: { nbr: 'x', epdm: 'o', fkm: 'o', ffkm: null, si: 'o' } },
];
const RANK: Record<string, number> = { o: 0, null: 1, c: 2, cx: 3, x: 4 };
const key = (c: Cell) => String(c);

export interface Fit { id: Rub; worst: Cell; tempOk: boolean | null; why: string[] }
/** 고른 줄 모두 + 온도 → 고무마다 가장 나쁜 칸(«한 줄이라도 × 면 못 쓴다») */
export function fit(rows: readonly Row[], T?: number): Fit[] {
  return RUBBERS.map((r) => {
    let worst: Cell = 'o';
    const why: string[] = [];
    for (const id of rows) {
      const row = ROWS.find((x) => x.id === id)!;
      const c = row.cells[r.id];
      if (RANK[key(c)] > RANK[key(worst)]) worst = c;
      why.push(`${row.label}: ${CELL_TXT[key(c)]}`);
    }
    let tempOk: boolean | null = null;
    if (T !== undefined && Number.isFinite(T)) {
      tempOk = T >= r.t[0] && T <= r.t[1];
      why.push(`온도 ${T} °C: ${tempOk ? '범위 안' : '범위 밖'}(${r.tNote})`);
    }
    return { id: r.id, worst, tempOk, why };
  });
}
export const fitRank = (x: Fit) => (x.tempOk === false ? 5 : RANK[key(x.worst)]);

// ── O링 숫자 ──────────────────────────────────────────────────────
const bad = (...v: number[]) => v.some((x) => !(x > 0) || !Number.isFinite(x));

/** 찌그러짐률(%) = (단면 지름 − 홈 깊이) ÷ 단면 지름 × 100 */
export function squeeze(d: number, h: number): { ok: true; s: number; steps: string[]; band: string } | Fail {
  if (bad(d, h)) return { ok: false, errors: ['단면 지름과 홈 깊이는 0보다 커야 해요.'] };
  if (h >= d) return { ok: false, errors: ['홈 깊이가 단면 지름 이상이면 O링이 눌리지 않아요.'] };
  const s = ((d - h) / d) * 100;
  return { ok: true, s, steps: [`(${f(d, 2)} − ${f(h, 2)}) ÷ ${f(d, 2)} = ${f(d - h, 2)} ÷ ${f(d, 2)} = ${f(s / 100, 3)} → ${f(s, 1)} %`],
    band: s < 15 ? '정적 실 대략 15~30 % 보다 적어요 — 새기 쉬워요' : s > 30 ? '정적 실 대략 15~30 % 보다 많아요 — 빨리 납작해지고 홈을 넘쳐 잘리기 쉬워요' : '정적 실의 대략 범위 15~30 % 안' };
}

/** 압축 영구 변형(%) = (t₀ − t₁) ÷ (t₀ − tₛ) × 100 (ASTM D395 B) */
export function compSet(t0: number, t1: number, ts: number): { ok: true; cs: number; pressed: number; steps: string[] } | Fail {
  if (bad(t0, t1, ts)) return { ok: false, errors: ['세 두께는 0보다 커야 해요.'] };
  if (!(ts < t0)) return { ok: false, errors: ['누른 두께 tₛ 는 처음 두께 t₀ 보다 작아야 해요.'] };
  if (t1 > t0 || t1 < ts) return { ok: false, errors: ['풀고 쉰 두께 t₁ 은 tₛ 와 t₀ 사이여야 해요.'] };
  const cs = ((t0 - t1) / (t0 - ts)) * 100, pressed = ((t0 - ts) / t0) * 100;
  return {
    ok: true, cs, pressed, steps: [
      `눌린 비율 확인: (${f(t0, 2)} − ${f(ts, 2)}) ÷ ${f(t0, 2)} = ${f(t0 - ts, 2)} ÷ ${f(t0, 2)} = ${f(pressed / 100, 3)} → 약 ${f(pressed, 0)} %`,
      `못 돌아온 거리 = t₀ − t₁ = ${f(t0, 2)} − ${f(t1, 2)} = ${f(t0 - t1, 2)} mm`,
      `눌렀던 거리 = t₀ − tₛ = ${f(t0, 2)} − ${f(ts, 2)} = ${f(t0 - ts, 2)} mm`,
      `압축 영구 변형 = ${f(t0 - t1, 2)} ÷ ${f(t0 - ts, 2)} = ${f(cs / 100, 3)} → ${f(cs, 1)} %`,
      `함정: 처음 두께로 나누면 ${f(t0 - t1, 2)} ÷ ${f(t0, 2)} = ${f(((t0 - t1) / t0) * 100, 1)} % — 분모는 «눌린 만큼»`,
    ],
  };
}

/** 부피 팽윤 → 단면 지름(세제곱근) → 새 찌그러짐률 */
export function swell(d: number, h: number, volPct: number): { ok: true; k: number; d2: number; s1: number; s2: number; steps: string[] } | Fail {
  if (bad(d, h)) return { ok: false, errors: ['단면 지름과 홈 깊이는 0보다 커야 해요.'] };
  if (!(volPct > -100) || !Number.isFinite(volPct)) return { ok: false, errors: ['부피 변화(%)를 넣어 주세요(줄면 음수).'] };
  const v = 1 + volPct / 100, k = Math.cbrt(v), d2 = d * k;
  if (h >= d2) return { ok: false, errors: ['줄어든 단면이 홈 깊이보다 작아져 눌리지 않아요.'] };
  const s1 = ((d - h) / d) * 100, s2 = ((d2 - h) / d2) * 100;
  return {
    ok: true, k, d2, s1, s2, steps: [
      `부피 비 ${f(v, 3)} → 지름 비 = ${f(v, 3)} 의 세제곱근 = ${f(k, 4)} → 지름 약 ${f((k - 1) * 100, 1)} % ${k >= 1 ? '증가' : '감소'}`,
      `새 단면 = ${f(d, 2)} × ${f(k, 4)} = ${f(d2, 2)} mm`,
      `새 찌그러짐률 = (${f(d2, 2)} − ${f(h, 2)}) ÷ ${f(d2, 2)} = ${f(d2 - h, 2)} ÷ ${f(d2, 2)} = ${f(s2, 1)} % (처음 ${f(s1, 1)} %)`,
      `함정: 부피 ${f(volPct, 0)} % 를 지름 ${f(volPct, 0)} % 로 보면 ${f(d, 2)} × ${f(v, 2)} = ${f(d * v, 2)} mm 로 크게 과장`,
    ],
  };
}

// 파레토 차트(MN12) — 고장 기록을 붙여 넣으면 종류별로 모아 큰 것부터 막대 + 누적 % 선.
// «건수» 파레토와 «정지 시간» 파레토의 1등이 다를 수 있다는 것이 레슨의 요점이라 둘 다 낸다.
import { f, fx, type Fail } from './fmt';

export type PasteMode = 'summary' | 'records';
export interface Cat { name: string; count: number; hours: number /* 정지 시간 합 h, 모르면 NaN */ }
export interface ParseOut { cats: Cat[]; bad: string[]; hasHours: boolean }

const num = (s: string) => {
  const t = s.trim().replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/\s*(h|시간|건|회)$/, '');
  return t === '' ? NaN : Number(t);
};
const split = (line: string) => (line.includes('\t') ? line.split('\t') : line.split(/\s*[,;|]\s*/)).map((x) => x.trim());

/** summary: «이름, 건수[, 건당 정지 h]» · records: 한 줄 = 고장 1건 «이름[, 정지 h]» */
export function parseRecords(text: string, mode: PasteMode): ParseOut {
  const map = new Map<string, Cat>();
  const bad: string[] = [];
  let anyHours = false, allHours = true;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = split(line).filter((x) => x !== '');
    const name = parts[0];
    let count: number, hours: number;
    if (mode === 'summary') {
      count = num(parts[1] ?? '');
      const per = parts.length > 2 ? num(parts[2]) : NaN;
      if (!name || !(count >= 0) || !Number.isInteger(count) || (parts.length > 2 && !(per >= 0))) { bad.push(line); continue; }
      hours = Number.isFinite(per) ? count * per : NaN;
    } else {
      count = 1;
      const h = parts.length > 1 ? num(parts[1]) : NaN;
      if (!name || (parts.length > 1 && !(h >= 0))) { bad.push(line); continue; }
      hours = h;
    }
    if (Number.isFinite(hours)) anyHours = true; else allHours = false;
    const c = map.get(name) ?? { name, count: 0, hours: 0 };
    c.count += count;
    c.hours += Number.isFinite(hours) ? hours : NaN;
    map.set(name, c);
  }
  return { cats: [...map.values()], bad, hasHours: anyHours && allHours };
}

export interface ParetoRow { name: string; value: number; pct: number; cum: number; vital: boolean }
export interface ParetoOk { ok: true; rows: ParetoRow[]; total: number; vitalCount: number; steps: string[] }

/** 큰 것부터 정렬, 누적 %. «소수의 핵심» = 누적이 80 % 에 닿을 때까지(닿는 그 항목 포함). */
export function pareto(cats: Cat[], by: 'count' | 'hours', unit: string): ParetoOk | Fail {
  const items = cats.map((c) => ({ name: c.name, value: by === 'count' ? c.count : c.hours }));
  if (items.length === 0) return { ok: false, errors: ['기록이 없어요. 한 줄에 하나씩 붙여 넣어요.'] };
  if (items.some((i) => !Number.isFinite(i.value))) return { ok: false, errors: ['정지 시간이 빠진 줄이 있어서 정지 시간 파레토를 못 그려요.'] };
  // 같은 값이면 이름 순 — 결과가 입력 순서에 따라 흔들리지 않게. «기타»는 관례대로 맨 끝.
  const isEtc = (n: string) => /^기타$|^etc$/i.test(n);
  items.sort((a, b) => (isEtc(a.name) ? 1 : 0) - (isEtc(b.name) ? 1 : 0) || b.value - a.value || a.name.localeCompare(b.name, 'ko'));
  const total = items.reduce((a, i) => a + i.value, 0);
  if (!(total > 0)) return { ok: false, errors: ['합계가 0이에요.'] };
  let acc = 0, prev = 0;
  const rows = items.map((i) => {
    acc += i.value;
    const cum = (acc / total) * 100;
    const row = { name: i.name, value: i.value, pct: (i.value / total) * 100, cum, vital: prev < 80 && !isEtc(i.name) };
    prev = cum;
    return row;
  });
  const vitalCount = rows.filter((r) => r.vital).length;
  const steps = [
    `합계 = ${items.map((i) => f(i.value, 2)).join(' + ')} = **${f(total, 2)} ${unit}**`,
    `누적 비율: ${rows.map((r, k) => `${r.name} ${f(rows.slice(0, k + 1).reduce((a, x) => a + x.value, 0), 2)} → ${fx(r.cum, 1)} %`).join(' · ')}`,
    `1등 = ${rows[0].name} ${f(rows[0].value, 2)} ÷ ${f(total, 2)} = **${fx(rows[0].pct, 1)} %**`,
    `누적 80 % 까지 ${vitalCount}종류(전체 ${rows.length}종류) — 여기부터 손대요.`,
  ];
  return { ok: true, rows, total, vitalCount, steps };
}

/** 대당·기간당 비교 + 우연 흔들림(포아송 ±√n) */
export function perUnit(count: number, unitYears: number): { ok: true; rate: number; sd: number } | Fail {
  if (!(count >= 0) || !(unitYears > 0)) return { ok: false, errors: ['건수는 0 이상, 대·년은 0보다 커야 해요.'] };
  return { ok: true, rate: count / unitYears, sd: Math.sqrt(count) / unitYears };
}
export function compareSites(a: { n: number; uy: number }, b: { n: number; uy: number }) {
  const ra = perUnit(a.n, a.uy), rb = perUnit(b.n, b.uy);
  if (!ra.ok || !rb.ok) return { ok: false as const, errors: ['건수는 0 이상, 대·년은 0보다 커야 해요.'] };
  const diff = rb.rate - ra.rate;
  const sdDiff = Math.sqrt(ra.sd ** 2 + rb.sd ** 2);
  return {
    ok: true as const, a: ra, b: rb, diff, sdDiff, sigmas: sdDiff > 0 ? Math.abs(diff) / sdDiff : Infinity,
    steps: [
      `A: ${f(a.n)} ÷ ${f(a.uy, 2)} 대·년 = **${fx(ra.rate, 2)} 건/대·년** (우연 흔들림 ±√${f(a.n)} = ±${fx(Math.sqrt(a.n), 1)}건 → ±${fx(ra.sd, 2)})`,
      `B: ${f(b.n)} ÷ ${f(b.uy, 2)} 대·년 = **${fx(rb.rate, 2)} 건/대·년** (±√${f(b.n)} = ±${fx(Math.sqrt(b.n), 1)}건 → ±${fx(rb.sd, 2)})`,
      `차이 ${fx(Math.abs(diff), 2)}, 차이의 흔들림 √(${fx(ra.sd, 2)}² + ${fx(rb.sd, 2)}²) ≈ ${fx(sdDiff, 2)} → 흔들림의 약 ${fx(Math.abs(diff) / sdDiff, 1)}배`,
    ],
  };
}

export const SAMPLE_SUMMARY = `노즐 막힘, 42, 1
화염 상실, 30, 0.5
순환 펌프, 18, 8
히터, 12, 4
센서 기타, 10, 2
기타, 8, 1`;
export const SAMPLE_RECORDS = `노즐 막힘, 1.5
화염 상실, 0.5
노즐 막힘, 1
순환 펌프, 9
화염 상실, 0.3
노즐 막힘, 0.8
히터, 4
화염 상실, 0.5
노즐 막힘, 1.2
순환 펌프, 6`;

// 날짜 — 기기 «로컬» 날짜(자정 기준 오늘). 'YYYY-MM-DD' 글자로 다룬다.

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 'YYYY-MM-DD' → 그날 정오(로컬) — 서머타임 경계에서도 하루 차이가 안전하게 */
export function fromKey(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function addDays(k: string, n: number): string {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/** b - a (일) */
export function daysBetween(a: string, b: string): number {
  const utc = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(b) - utc(a)) / 86400000);
}

/** 주 열쇠 = 그 주 월요일의 날짜(월요일 시작) */
export function weekKey(k: string): string {
  const d = fromKey(k);
  const dow = (d.getDay() + 6) % 7; // 월=0 … 일=6
  return addDays(k, -dow);
}

export function isSunday(k: string): boolean {
  return fromKey(k).getDay() === 0;
}

/** 'HH:MM' → 분 */
export function hm(s: string): number {
  const [h, m] = s.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** now 가 [start, end) 안인가 — 자정을 넘는 구간(21:30–07:00)도 */
export function inWindow(now: Date, start: string, end: string): boolean {
  const t = now.getHours() * 60 + now.getMinutes();
  const a = hm(start), b = hm(end);
  if (a === b) return false;
  return a < b ? t >= a && t < b : t >= a || t < b;
}

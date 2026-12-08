// XP · 연속 학습일 · 하루 목표. 날짜는 «사람의 하루»(기기 현지 시각)로 센다.

export const XP_CORRECT = 10;
export const XP_LESSON = 20;
export const GOALS = [30, 50, 100] as const;
export const DEFAULT_GOAL = 50;

export interface Stats {
  xp: number;
  /** 'YYYY-MM-DD' → 그날 XP (최근 60일만 보관) */
  days: Record<string, number>;
  streak: number;
  lastDay: string | null;
}

export function emptyStats(): Stats { return { xp: 0, days: {}, streak: 0, lastDay: null }; }

export function dayKey(now: number): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function prevDayKey(now: number): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1); // 서머타임이 있어도 «어제»가 맞도록 달력으로 뺀다
  return dayKey(d.getTime());
}

export function addXp(s: Stats, amount: number, now: number): Stats {
  if (!(amount > 0)) return s;
  const today = dayKey(now);
  let streak = s.streak;
  if (s.lastDay !== today) streak = s.lastDay === prevDayKey(now) ? s.streak + 1 : 1;
  const days = { ...s.days, [today]: (s.days[today] ?? 0) + amount };
  const keys = Object.keys(days).sort();
  while (keys.length > 60) delete days[keys.shift()!];
  return { xp: s.xp + amount, days, streak, lastDay: today };
}

/** 화면에 보일 연속 일수 — 어제까지 했으면 아직 이어지는 중. */
export function currentStreak(s: Stats, now: number): number {
  if (!s.lastDay) return 0;
  return s.lastDay === dayKey(now) || s.lastDay === prevDayKey(now) ? s.streak : 0;
}

export function todayXp(s: Stats, now: number): number { return s.days[dayKey(now)] ?? 0; }

export function sanitizeStats(raw: unknown): Stats {
  const out = emptyStats();
  if (!raw || typeof raw !== 'object') return out;
  const o = raw as Record<string, unknown>;
  if (typeof o.xp === 'number' && Number.isFinite(o.xp) && o.xp >= 0) out.xp = Math.floor(o.xp);
  if (typeof o.streak === 'number' && Number.isFinite(o.streak) && o.streak >= 0) out.streak = Math.floor(o.streak);
  if (typeof o.lastDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.lastDay)) out.lastDay = o.lastDay;
  if (o.days && typeof o.days === 'object') {
    for (const [k, v] of Object.entries(o.days as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && v >= 0) out.days[k] = v;
    }
  }
  return out;
}

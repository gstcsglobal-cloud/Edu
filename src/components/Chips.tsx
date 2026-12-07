import type { Level } from '../content/schema';
import { isLevel, LEVEL_CHIP } from '../lib/level';

/** 심화·전문 표. basic(또는 빈 값)은 아무것도 그리지 않는다. */
export function LevelChip({ level }: { level?: Level | string }) {
  if (!isLevel(level) || level === 'basic') return null;
  return <span className={`lv lv-${level}`}>{LEVEL_CHIP[level]}</span>;
}

export function CertChips({ cert }: { cert?: unknown }) {
  if (!Array.isArray(cert)) return null;
  const list = cert.filter((c): c is string => typeof c === 'string' && c.trim() !== '');
  if (!list.length) return null;
  return <div className="certs">{list.map((c) => <span key={c} className="cert-chip">{c}</span>)}</div>;
}

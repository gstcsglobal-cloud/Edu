// 화학식 아래첨자 — "CH4" → CH<sub>4</sub>. 식 줄(formula)은 글자 뒤 숫자를 모두 내리고,
// 본문은 «원소기호로만 된 낱말»(CO2·H2O·NF3)만 내린다(L01·Part2 같은 말을 건드리지 않게).
import type { ReactNode } from 'react';

/** 식 한 줄: 글자·닫는 괄호 뒤 숫자 → 아래첨자, ^n → 위첨자. */
export function formulaNodes(s: string, keyPrefix = 'f'): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /([A-Za-z)\]])(\d+)|\^(-?\d+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s)) !== null) {
    if (m[3] !== undefined) {
      if (m.index > last) out.push(s.slice(last, m.index));
      out.push(<sup key={`${keyPrefix}${k++}`}>{m[3]}</sup>);
    } else {
      out.push(s.slice(last, m.index) + m[1]);
      out.push(<sub key={`${keyPrefix}${k++}`}>{m[2]}</sub>);
    }
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

export function Formula({ text, className }: { text: string; className?: string }) {
  return <span className={className}>{formulaNodes(text)}</span>;
}

const ELEMENTS = new Set(
  'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Ti Cr Mn Fe Co Ni Cu Zn Br Kr Ag Sn I Xe Pt Au Hg Pb W As Ga Ge Ta Hf Zr Mo Ti Ru Co'.split(' '),
);

// 원소기호+숫자처럼 생겼지만 화학식이 아닌 기술 용어(계측의 백금 측온저항체 등) — 아래첨자로 내리지 않는다.
const NOT_CHEM = new Set(['H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'Pt100', 'Pt500', 'Pt1000', 'Ni100', 'Ni120', 'Ni1000', 'Cu10', 'Cu50', 'Cu100']);

/** 본문용: 원소기호+숫자로만 된 낱말인지(숫자 하나 이상, 첫 숫자가 0 아님). */
// 강의 번호(IN10·SF12 등)는 원소기호처럼 보여도 화학식이 아니다 — 두 글자 접두어 + 두 자리 숫자.
const LESSON_ID = /^(?:MA|EL|IN|FL|TH|MD|DR|MT|SE|SF|MN)\d{2}$/;

export function isChemToken(tok: string): boolean {
  if (NOT_CHEM.has(tok) || LESSON_ID.test(tok)) return false;
  if (!/\d/.test(tok) || !/^(?:[A-Z][a-z]?\d*|\(|\)\d*)+$/.test(tok)) return false;
  const parts = tok.match(/[A-Z][a-z]?|\d+/g) ?? [];
  for (const p of parts) {
    // 세 자리 이상 숫자(SS275·SS400 강재 기호 등)는 화학식 아래첨자가 아니다.
    if (/^\d/.test(p)) { if (p.startsWith('0') || p.length > 2) return false; continue; }
    if (!ELEMENTS.has(p)) return false;
  }
  return true;
}

/** 본문 글에서 화학식 낱말만 아래첨자로. */
export function autoChem(s: string, keyPrefix = 'c'): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /[A-Z][A-Za-z0-9()]*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s)) !== null) {
    let tok = m[0];
    // 본문 괄호를 닫는 «)»(예: «(SF11)»)는 낱말 일부가 아니다 — 짝 없는 닫는 괄호는 떼어 낸다.
    while (tok.endsWith(')') && (tok.match(/\)/g)?.length ?? 0) > (tok.match(/\(/g)?.length ?? 0)) tok = tok.slice(0, -1);
    // 앞뒤가 영문·숫자로 이어지면 낱말 일부이므로 건너뛴다.
    const before = s[m.index - 1] ?? '';
    if (/[A-Za-z0-9]/.test(before) || !isChemToken(tok)) continue;
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(<span key={`${keyPrefix}${k++}`}>{formulaNodes(tok, `${keyPrefix}${k}-`)}</span>);
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

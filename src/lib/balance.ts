// 화학식 → 원자 수, 반응식 양변 합계, 균형 판정.
// 반응식 맞추기 게임과 테스트가 같은 함수를 쓴다.

export type AtomCounts = Record<string, number>;
export interface Term { formula: string; coef: number }

/** "CH4" → {C:1,H:4}. 괄호 묶음 "Ca(OH)2" 도 받는다. 읽지 못하면 오류를 던진다. */
export function parseFormula(formula: string): AtomCounts {
  const s = formula.replace(/\s+/g, '');
  if (!s) throw new Error('빈 화학식');
  let i = 0;
  const readNum = (): number => {
    const m = /^\d+/.exec(s.slice(i));
    if (!m) return 1;
    i += m[0].length;
    return parseInt(m[0], 10);
  };
  const group = (): AtomCounts => {
    const out: AtomCounts = {};
    while (i < s.length && s[i] !== ')') {
      if (s[i] === '(') {
        i++;
        const inner = group();
        if (s[i] !== ')') throw new Error(`괄호가 닫히지 않음: ${formula}`);
        i++;
        const n = readNum();
        for (const [el, c] of Object.entries(inner)) out[el] = (out[el] ?? 0) + c * n;
        continue;
      }
      const m = /^[A-Z][a-z]?/.exec(s.slice(i));
      if (!m) throw new Error(`화학식을 읽을 수 없음: ${formula}`);
      i += m[0].length;
      const n = readNum();
      out[m[0]] = (out[m[0]] ?? 0) + n;
    }
    return out;
  };
  const res = group();
  if (i !== s.length) throw new Error(`괄호 짝이 맞지 않음: ${formula}`);
  return res;
}

/** 한쪽 변의 원자 합계(계수 반영). 계수 0 인 항은 없는 것과 같다. */
export function sideTotals(terms: readonly Term[]): AtomCounts {
  const out: AtomCounts = {};
  for (const t of terms) {
    if (t.coef <= 0) continue;
    for (const [el, c] of Object.entries(parseFormula(t.formula))) out[el] = (out[el] ?? 0) + c * t.coef;
  }
  return out;
}

/** 양변에 나오는 원소 — 처음 나온 순서대로. */
export function elementsOf(left: readonly Term[], right: readonly Term[]): string[] {
  const seen: string[] = [];
  for (const t of [...left, ...right]) {
    for (const el of Object.keys(parseFormula(t.formula))) if (!seen.includes(el)) seen.push(el);
  }
  return seen;
}

/** 모든 항의 계수가 1 이상이고 원소마다 양변 원자 수가 같으면 균형. */
export function isBalanced(left: readonly Term[], right: readonly Term[]): boolean {
  if (left.length === 0 || right.length === 0) return false;
  if ([...left, ...right].some((t) => !(t.coef >= 1))) return false;
  const L = sideTotals(left);
  const R = sideTotals(right);
  const els = new Set([...Object.keys(L), ...Object.keys(R)]);
  for (const el of els) if ((L[el] ?? 0) !== (R[el] ?? 0)) return false;
  return true;
}

function gcd(a: number, b: number): number { return b === 0 ? a : gcd(b, a % b); }
/** 계수들의 최대공약수 — 1 보다 크면 «더 작은 정수로 줄일 수 있음». */
export function coefGcd(terms: readonly Term[]): number {
  return terms.reduce((g, t) => gcd(g, Math.max(0, Math.floor(t.coef))), 0);
}

/** "CH4 + 2 O2 → CO2 + 2H2O" → 양변 항. 화살표는 →, ->, = 를 받는다. */
export function parseEquation(eq: string): { left: Term[]; right: Term[] } {
  const parts = eq.split(/→|->|=/);
  if (parts.length !== 2) throw new Error(`반응식에 화살표가 하나여야 함: ${eq}`);
  const side = (s: string): Term[] =>
    s.split('+').map((p) => p.trim()).filter(Boolean).map((p) => {
      const m = /^(\d+)\s*(.+)$/.exec(p);
      return m ? { coef: parseInt(m[1], 10), formula: m[2].trim() } : { coef: 1, formula: p };
    });
  return { left: side(parts[0]), right: side(parts[1]) };
}

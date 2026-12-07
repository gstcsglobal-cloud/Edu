// L26–L28 검산 공용 — 반응식 원자 수지(괄호 없는 화학식만).
export function atoms(f: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [, el, n] of f.matchAll(/([A-Z][a-z]?)(\d*)/g)) out[el] = (out[el] ?? 0) + (n ? +n : 1);
  return out;
}
/** '4 NO + 4 NH3 + O2 → 4 N2 + 6 H2O' 의 양변 원자 수가 같은가. 괄호식은 미리 풀어 쓴다(CO(NH2)2 → CON2H4). */
export function balanced(eq: string): boolean {
  const side = (s: string) => {
    const t: Record<string, number> = {};
    for (const term of s.split(' + ').map((x) => x.trim())) {
      const m = term.match(/^(\d*)\s*(.+)$/)!;
      const k = m[1] ? +m[1] : 1;
      for (const [el, n] of Object.entries(atoms(m[2]))) t[el] = (t[el] ?? 0) + k * n;
    }
    return t;
  };
  const [l, r] = eq.split('→');
  const L = side(l), Rr = side(r);
  const keys = new Set([...Object.keys(L), ...Object.keys(Rr)]);
  return [...keys].every((k) => L[k] === Rr[k]);
}

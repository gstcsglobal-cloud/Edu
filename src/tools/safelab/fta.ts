// FTA 게이트 확률 · 사건 나무(ETA) · LOPA → SIL — SF10 공식 카드와 풀이, SF11 PFD 식 그대로.
// 곱하기는 «서로 독립»일 때만 맞다(공통 원인 고장이면 곱한 값보다 훨씬 자주) — 화면에 밝힌다.

/** AND — 모두 일어나야: 곱 */
export const andGate = (ps: readonly number[]) => ps.reduce((a, p) => a * p, 1);
/** OR(정확) — 하나만 일어나도: 1 − Π(1 − P) */
export const orGate = (ps: readonly number[]) => 1 - ps.reduce((a, p) => a * (1 - p), 1);
/** OR(어림) — 작은 확률이면 거의 합(조금 크게, 보수적으로 나온다) */
export const orApprox = (ps: readonly number[]) => ps.reduce((a, p) => a + p, 0);

export type Gate = 'AND' | 'OR';
export interface Leaf { kind: 'leaf'; id: string; name: string; p: number }
export interface GateNode { kind: 'gate'; id: string; name: string; gate: Gate; kids: Tree[] }
export type Tree = Leaf | GateNode;

export function evalTree(t: Tree): number {
  if (t.kind === 'leaf') return t.p;
  const ps = t.kids.map(evalTree);
  return t.gate === 'AND' ? andGate(ps) : orGate(ps);
}

/** 계산 과정 — 아래에서 위로 한 줄씩 */
export function treeSteps(t: Tree, fmt: (v: number) => string): string[] {
  const out: string[] = [];
  const walk = (n: Tree): number => {
    if (n.kind === 'leaf') return n.p;
    const ps = n.kids.map(walk);
    const v = n.gate === 'AND' ? andGate(ps) : orGate(ps);
    if (n.gate === 'AND') out.push(`${n.name} (AND) = ${ps.map(fmt).join(' × ')} = ${fmt(v)}`);
    else {
      out.push(`${n.name} (OR) = 1 − ${ps.map((p) => `(1 − ${fmt(p)})`).join('')} = ${fmt(v)}`);
      out.push(`  어림(합) ${ps.map(fmt).join(' + ')} = ${fmt(orApprox(ps))}`);
    }
    return v;
  };
  walk(t);
  return out;
}

/** SF10 풀이 ① — «덕트 과열» = (펌프 정지 OR 수동 밸브 닫힘) AND 인터록 요구 시 고장 */
export function ductTree(pPump = 0.1, pValve = 0.02, pIlk = 0.01): GateNode {
  return {
    kind: 'gate', id: 'top', name: '덕트 과열', gate: 'AND', kids: [
      { kind: 'gate', id: 'noflow', name: '퀜치 유량 없음', gate: 'OR', kids: [
        { kind: 'leaf', id: 'pump', name: '펌프 정지', p: pPump },
        { kind: 'leaf', id: 'valve', name: '수동 밸브 닫힘', p: pValve },
      ] },
      { kind: 'leaf', id: 'ilk', name: '저유량 인터록 동작 실패', p: pIlk },
    ],
  };
}

// ── 사건 나무 ───────────────────────────────────────────────
/** 시작 사건 빈도(/년) × 갈래 확률 — SF10 심화 카드: 감지 성공 0.9, 점화 0.3 */
export function eventTree(freq: number, pDetect: number, pIgnite: number) {
  const detected = freq * pDetect;
  const dispersed = freq * (1 - pDetect) * (1 - pIgnite);
  const fire = freq * (1 - pDetect) * pIgnite;
  return { detected, dispersed, fire, sum: detected + dispersed + fire };
}

// ── LOPA · SIL ──────────────────────────────────────────────
/** 완화된 빈도 = 시작 사건 빈도 × Π(IPL 요구 시 고장 확률) */
export const mitigated = (freq: number, pfds: readonly number[]) => freq * andGate(pfds);

export type Sil = 0 | 1 | 2 | 3 | 4;
/** 저빈도 요구 SIL 범위(IEC 61508·61511 — L34·SF11 표). PFD ≥ 0.1 이면 등급 없음(0) */
export function silOf(pfd: number): Sil {
  if (pfd >= 1e-1) return 0;
  if (pfd >= 1e-2) return 1;
  if (pfd >= 1e-3) return 2;
  if (pfd >= 1e-4) return 3;
  return 4;
}

/** 추가 SIF 에 필요한 PFD 상한 = 허용 빈도 ÷ 지금 빈도 */
export function lopa(freq: number, pfds: readonly number[], target: number) {
  const now = mitigated(freq, pfds);
  const need = target / now;
  return { now, rrf: now / target, needPfd: need >= 1 ? 1 : need, sil: need >= 1 ? 0 as Sil : silOf(need) };
}

/** 숨은 고장 PFDavg ≈ λ_DU × T ÷ 2 (SF11) */
export const pfdAvg = (lambdaDU: number, years: number) => (lambdaDU * years) / 2;

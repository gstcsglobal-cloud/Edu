// 전기 계산기 묶음 — 계산·판정·풀이 문장은 이 파일 한 곳(화면은 부르기만 한다).
// 숫자는 전기·제어 레슨(EL02·EL03·EL04·EL11·EL12·EL15·EL16·EL17·EL28)의 풀이를 그대로 다시 내도록 맞췄다(elec.test.ts 가 대조).

export const SQRT3 = Math.sqrt(3);

/** 화면용 숫자: 소수 maxFrac 자리까지, 천 단위 쉼표, 음수는 진짜 빼기 부호 */
export function f(v: number, maxFrac = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(maxFrac));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: maxFrac });
  return r < 0 ? `−${s}` : s;
}
/** 유효 숫자 n 자리(아주 크거나 작은 값용) */
export function g(v: number, n = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e7) {
    const d = Math.max(0, n - 1 - Math.floor(Math.log10(a)));
    return f(v, Math.min(d, 9));
  }
  const [m, e] = v.toExponential(n - 1).split('e');
  return `${m.replace('-', '−')}×10${sup(Number(e))}`;
}
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');

const ok = (x: number) => Number.isFinite(x);
const pos = (x: number) => Number.isFinite(x) && x > 0;

export interface Fail { ok: false; errors: string[] }

/* ───────────────────────── 1. 옴의 법칙·전력 (EL02·EL04) ───────────────────────── */

export type OhmKey = 'V' | 'I' | 'R' | 'P';
export type OhmPair = 'VI' | 'VR' | 'VP' | 'IR' | 'IP' | 'RP';
export const OHM_PAIRS: readonly OhmPair[] = ['VI', 'VR', 'VP', 'IR', 'IP', 'RP'];
export const OHM_UNIT: Record<OhmKey, string> = { V: 'V', I: 'A', R: 'Ω', P: 'W' };
export const OHM_NAME: Record<OhmKey, string> = { V: '전압 V', I: '전류 I', R: '저항 R', P: '전력 P' };

export interface OhmOk { ok: true; V: number; I: number; R: number; P: number; steps: string[]; formula: string }

/** 넷 중 둘(pair)을 알면 나머지 둘 */
export function ohm(pair: OhmPair, a: number, b: number): OhmOk | Fail {
  const keys = pair.split('') as [OhmKey, OhmKey];
  const errors: string[] = [];
  if (!pos(a)) errors.push(`${OHM_NAME[keys[0]]}을(를) 0보다 큰 숫자로 넣어 주세요.`);
  if (!pos(b)) errors.push(`${OHM_NAME[keys[1]]}을(를) 0보다 큰 숫자로 넣어 주세요.`);
  if (errors.length) return { ok: false, errors };
  let V = NaN, I = NaN, R = NaN, P = NaN;
  const steps: string[] = [];
  switch (pair) {
    case 'VI': V = a; I = b; R = V / I; P = V * I;
      steps.push(`R = V ÷ I = ${f(V, 4)} V ÷ ${f(I, 4)} A = **${g(R)} Ω**`, `P = V × I = ${f(V, 4)} V × ${f(I, 4)} A = **${g(P)} W**`);
      break;
    case 'VR': V = a; R = b; I = V / R; P = (V * V) / R;
      steps.push(`I = V ÷ R = ${f(V, 4)} V ÷ ${g(R)} Ω = **${g(I)} A**`, `P = V² ÷ R = ${f(V, 4)}² ÷ ${g(R)} = **${g(P)} W**`);
      break;
    case 'VP': V = a; P = b; I = P / V; R = (V * V) / P;
      steps.push(`I = P ÷ V = ${g(P)} W ÷ ${f(V, 4)} V = **${g(I)} A**`, `R = V² ÷ P = ${f(V, 4)}² ÷ ${g(P)} = **${g(R)} Ω**`);
      break;
    case 'IR': I = a; R = b; V = I * R; P = I * I * R;
      steps.push(`V = I × R = ${g(I)} A × ${g(R)} Ω = **${g(V)} V**`, `P = I² × R = ${g(I)}² × ${g(R)} = **${g(P)} W**`);
      break;
    case 'IP': I = a; P = b; V = P / I; R = P / (I * I);
      steps.push(`V = P ÷ I = ${g(P)} W ÷ ${g(I)} A = **${g(V)} V**`, `R = P ÷ I² = ${g(P)} ÷ ${g(I)}² = **${g(R)} Ω**`);
      break;
    case 'RP': R = a; P = b; V = Math.sqrt(P * R); I = Math.sqrt(P / R);
      steps.push(`V = √(P × R) = √(${g(P)} × ${g(R)}) = **${g(V)} V**`, `I = √(P ÷ R) = √(${g(P)} ÷ ${g(R)}) = **${g(I)} A**`);
      break;
  }
  steps.push(`검산: V × I = ${g(V)} × ${g(I)} = ${g(V * I)} W ✔`);
  return { ok: true, V, I, R, P, steps, formula: 'V = I × R   ·   P = V × I = I²R = V²/R' };
}

export interface VScaleOk { ok: true; R: number; P2: number; ratio: number; I2: number; steps: string[] }
/** 저항 부하(히터)의 전압이 바뀌면 — 저항은 그대로, P ∝ V² (EL04 풀이 ①·현장) */
export function voltageScale(Pr: number, Vr: number, V2: number): VScaleOk | Fail {
  const errors: string[] = [];
  if (!pos(Pr)) errors.push('정격 전력을 0보다 크게 넣어 주세요.');
  if (!pos(Vr)) errors.push('정격 전압을 0보다 크게 넣어 주세요.');
  if (!pos(V2)) errors.push('실제 전압을 0보다 크게 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const R = (Vr * Vr) / Pr;
  const ratio = (V2 / Vr) ** 2;
  const P2 = Pr * ratio;
  return {
    ok: true, R, P2, ratio, I2: V2 / R,
    steps: [
      `저항 R = V² ÷ P = ${f(Vr, 3)}² ÷ ${g(Pr)} ≈ ${g(R)} Ω (그대로라고 본다)`,
      `전압 비 = ${f(V2, 3)} ÷ ${f(Vr, 3)} = ${f(V2 / Vr, 4)} → 출력 비 = ${f(V2 / Vr, 4)}² = **${f(ratio, 4)}**`,
      `출력 = ${g(Pr)} W × ${f(ratio, 4)} = **${g(P2)} W** (${ratio >= 1 ? '+' : '−'}${f(Math.abs(ratio - 1) * 100, 1)} %)`,
    ],
  };
}

/** 전력량: kWh 와 MJ (EL04) */
export function energy(PW: number, hours: number) {
  const kWh = (PW / 1000) * hours;
  return { kWh, MJ: kWh * 3.6 };
}

/* ── 전선 저항 (EL02) ── */

export interface Material { id: string; label: string; rho20: number; alpha: number; note: string }
/** ρ 는 20 °C 값(Ω·m), α 는 20 °C 기준 온도계수(/K) */
export const MATERIALS: readonly Material[] = [
  { id: 'cu', label: '구리 (표준 연동)', rho20: 1.7241e-8, alpha: 0.00393, note: '표준 연동 1.7241×10⁻⁸ Ω·m = 1/58 Ω·mm²/m, α 0.00393 /K (EL02)' },
  { id: 'al', label: '알루미늄 (전선용 경알루미늄)', rho20: 2.8264e-8, alpha: 0.00403, note: '전선용 경알루미늄 2.8264×10⁻⁸ Ω·m, α 0.00403 /K (IEC 60889). EL02 의 «약 2.65×10⁻⁸»은 순수 알루미늄 값' },
  { id: 'custom', label: '직접 넣기', rho20: 1.7241e-8, alpha: 0.00393, note: '재료표·제조사 값을 넣어요' },
];

export interface WireInput { rho20: number; alpha: number; lengthM: number; roundTrip: boolean; areaMm2: number; tempC: number; I: number; V: number; hours: number }
export interface WireOk {
  ok: true; rhoT: number; L: number; R: number;
  drop?: number; dropPct?: number; loss?: number; kWh?: number; steps: string[];
}
export function wire(w: WireInput): WireOk | Fail {
  const errors: string[] = [];
  if (!pos(w.rho20)) errors.push('저항률 ρ 를 0보다 크게 넣어 주세요.');
  if (!ok(w.alpha)) errors.push('온도계수 α 를 숫자로 넣어 주세요.');
  if (!pos(w.lengthM)) errors.push('길이를 0보다 크게 넣어 주세요.');
  if (!pos(w.areaMm2)) errors.push('단면적을 0보다 크게 넣어 주세요.');
  if (!ok(w.tempC)) errors.push('온도를 숫자로 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const dT = w.tempC - 20;
  const rhoT = w.rho20 * (1 + w.alpha * dT);
  if (!(rhoT > 0)) return { ok: false, errors: ['이 온도에서는 식이 맞지 않아요(저항률이 0 이하) — 온도를 확인해 주세요.'] };
  const L = w.lengthM * (w.roundTrip ? 2 : 1);
  const A = w.areaMm2 * 1e-6;
  const R = (rhoT * L) / A;
  const steps: string[] = [];
  if (dT !== 0) steps.push(`ρ(${f(w.tempC, 1)} °C) = ρ₂₀ × (1 + α × ΔT) = ${g(w.rho20, 5)} × (1 + ${w.alpha} × ${f(dT, 1)}) = ${g(rhoT, 5)} Ω·m`);
  else steps.push(`ρ = ${g(rhoT, 5)} Ω·m (20 °C)`);
  steps.push(w.roundTrip ? `전류는 갔다가 돌아오므로 L = ${f(w.lengthM, 2)} m × 2 = ${f(L, 2)} m` : `L = ${f(L, 2)} m (한 가닥)`);
  steps.push(`A = ${f(w.areaMm2, 3)} mm² = ${g(A)} m²`);
  steps.push(`R = ρL/A = ${g(rhoT, 5)} × ${f(L, 2)} ÷ ${g(A)} ≈ **${g(R)} Ω**`);
  const out: WireOk = { ok: true, rhoT, L, R, steps };
  if (pos(w.I)) {
    out.drop = w.I * R;
    steps.push(`전압 강하 = I × R = ${g(w.I)} A × ${g(R)} Ω ≈ **${g(out.drop)} V**`);
    if (pos(w.V)) {
      out.dropPct = (out.drop / w.V) * 100;
      steps.push(`비율 = ${g(out.drop)} ÷ ${f(w.V, 2)} V × 100 ≈ **${f(out.dropPct, 2)} %**`);
    }
    out.loss = w.I * w.I * R;
    steps.push(`전선 손실 = I²R = ${g(w.I)}² × ${g(R)} ≈ **${g(out.loss)} W**`);
    if (pos(w.hours)) {
      out.kWh = (out.loss * w.hours) / 1000;
      steps.push(`${f(w.hours, 2)} h 동안 = ${g(out.loss)} W × ${f(w.hours, 2)} h ≈ ${g(out.kWh)} kWh`);
    }
  }
  return out;
}

/** 저항으로 권선 온도 재기 (EL02 풀이 ②): T = T₀ + (R/R₀ − 1)/α */
export function tempFromR(R0: number, T0: number, R1: number, alpha: number) {
  if (!pos(R0) || !pos(R1) || !ok(T0) || !pos(alpha)) return { ok: false as const, errors: ['R₀·R·α 는 0보다 큰 숫자, T₀ 는 숫자로 넣어 주세요.'] };
  const ratio = R1 / R0;
  const dT = (ratio - 1) / alpha;
  return {
    ok: true as const, dT, T: T0 + dT,
    steps: [
      `R/R₀ = ${g(R1)} ÷ ${g(R0)} = ${f(ratio, 4)} → α × ΔT = ${f(ratio - 1, 4)}`,
      `ΔT = ${f(ratio - 1, 4)} ÷ ${alpha} /K ≈ ${f(dT, 1)} K`,
      `온도 ≈ ${f(T0, 1)} °C + ${f(dT, 1)} = **${f(T0 + dT, 1)} °C**`,
    ],
  };
}

/* ───────────────────────── 2. 직렬·병렬·분압·분류 (EL03) ───────────────────────── */

export type NetMode = 'series' | 'parallel';
export type SourceKind = 'none' | 'V' | 'I';
export interface NetOk {
  ok: true; Rt: number; V?: number; I?: number;
  parts: { R: number; V?: number; I?: number; P?: number }[];
  steps: string[]; check?: string;
}
export function network(mode: NetMode, rs: number[], src: SourceKind, sv: number): NetOk | Fail {
  const list = rs.filter((r) => Number.isFinite(r));
  const errors: string[] = [];
  if (list.length < 1) errors.push('저항을 하나 이상 넣어 주세요.');
  if (list.some((r) => !(r > 0))) errors.push('저항은 0보다 큰 숫자여야 해요.');
  if (src !== 'none' && !pos(sv)) errors.push(src === 'V' ? '전원 전압을 0보다 크게 넣어 주세요.' : '전체 전류를 0보다 크게 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const steps: string[] = [];
  let Rt: number;
  if (mode === 'series') {
    Rt = list.reduce((s, r) => s + r, 0);
    steps.push(`직렬: 저항을 더해요 → ${list.map((r) => g(r)).join(' + ')} = **${g(Rt)} Ω**`);
  } else {
    if (list.length === 2) {
      const [a, b] = list;
      Rt = (a * b) / (a + b);
      steps.push(`병렬 2개: 곱 ÷ 합 = ${g(a)} × ${g(b)} ÷ (${g(a)} + ${g(b)}) = **${g(Rt)} Ω**`);
    } else {
      const inv = list.reduce((s, r) => s + 1 / r, 0);
      Rt = 1 / inv;
      steps.push(`병렬: 1/R = ${list.map((r) => `1/${g(r)}`).join(' + ')} = ${g(inv)} → R = **${g(Rt)} Ω**`);
    }
  }
  const out: NetOk = { ok: true, Rt, parts: list.map((R) => ({ R })), steps };
  if (mode === 'parallel') {
    const min = Math.min(...list);
    out.check = Rt < min || list.length === 1 ? `어림 확인: ${g(Rt)} Ω < 가장 작은 ${g(min)} Ω ✔` : undefined;
  }
  if (src === 'none') return out;
  if (mode === 'series') {
    const I = src === 'I' ? sv : sv / Rt;
    const V = src === 'V' ? sv : sv * Rt;
    out.V = V; out.I = I;
    steps.push(src === 'V' ? `전류(어디서나 같음) I = ${g(V)} V ÷ ${g(Rt)} Ω = **${g(I)} A**` : `전체 전압 V = ${g(I)} A × ${g(Rt)} Ω = **${g(V)} V**`);
    out.parts = list.map((R) => ({ R, I, V: I * R, P: I * I * R }));
    steps.push(`분압: 각 저항 전압 = V × Rₖ ÷ R합 → ${out.parts.map((p) => `${g(p.V!)} V`).join(' · ')}`);
    steps.push(`검산: ${out.parts.map((p) => g(p.V!)).join(' + ')} = ${g(out.parts.reduce((s, p) => s + p.V!, 0))} V ✔`);
  } else {
    const V = src === 'V' ? sv : sv * Rt;
    const I = src === 'I' ? sv : sv / Rt;
    out.V = V; out.I = I;
    steps.push(src === 'V' ? `양 끝 전압은 모두 ${g(V)} V → 전체 전류 = ${g(V)} ÷ ${g(Rt)} = **${g(I)} A**` : `양 끝 전압 = ${g(I)} A × ${g(Rt)} Ω = **${g(V)} V**`);
    out.parts = list.map((R) => ({ R, V, I: V / R, P: (V * V) / R }));
    if (src === 'I' && list.length === 2) {
      const [a, b] = list;
      steps.push(`분류: I₁ = I × R₂ ÷ (R₁ + R₂) = ${g(I)} × ${g(b)} ÷ ${g(a + b)} ≈ ${g(I * b / (a + b))} A · I₂ = ${g(I)} × ${g(a)} ÷ ${g(a + b)} ≈ ${g(I * a / (a + b))} A`);
    } else {
      steps.push(`가지 전류 = V ÷ Rₖ → ${out.parts.map((p) => `${g(p.I!)} A`).join(' · ')}`);
    }
    steps.push(`검산: ${out.parts.map((p) => g(p.I!)).join(' + ')} = ${g(out.parts.reduce((s, p) => s + p.I!, 0))} A ✔ — 작은 저항이 많이 가져가요`);
  }
  return out;
}

/* ───────────────────────── 3. 전력 삼각형·역률 개선 (EL11·EL12) ───────────────────────── */

export type Phase = 1 | 3;
export type PqMode = 'Ppf' | 'VIP' | 'PS' | 'PQ';
export interface PqInput { phase: Phase; V: number; mode: PqMode; P: number; pf: number; I: number; S: number; Q: number }
export interface PqOk { ok: true; P: number; Q: number; S: number; pf: number; I: number; theta: number; steps: string[] }

/** P·Q·S 는 kW·kvar·kVA, I 는 A, V 는 단상이면 그 전압, 3상이면 선간 전압 */
export function powerTri(x: PqInput): PqOk | Fail {
  const errors: string[] = [];
  if (!pos(x.V)) errors.push('전압을 0보다 크게 넣어 주세요.');
  const k = x.phase === 3 ? SQRT3 : 1;
  const kTxt = x.phase === 3 ? '√3 × ' : '';
  let P = NaN, S = NaN, Q = NaN;
  const steps: string[] = [];
  switch (x.mode) {
    case 'Ppf':
      if (!pos(x.P)) errors.push('유효 전력 P 를 0보다 크게 넣어 주세요.');
      if (!(x.pf > 0 && x.pf <= 1)) errors.push('역률은 0보다 크고 1 이하예요.');
      if (errors.length) break;
      P = x.P; S = P / x.pf; Q = Math.sqrt(Math.max(S * S - P * P, 0));
      steps.push(`S = P ÷ 역률 = ${g(P)} ÷ ${x.pf} = **${g(S)} kVA** (역률로 나누면 S)`);
      steps.push(`Q = √(S² − P²) = √(${g(S)}² − ${g(P)}²) = **${g(Q)} kvar**`);
      break;
    case 'VIP':
      if (!pos(x.I)) errors.push('전류를 0보다 크게 넣어 주세요.');
      if (!pos(x.P)) errors.push('전력계 값 P 를 0보다 크게 넣어 주세요.');
      if (errors.length) break;
      P = x.P; S = (k * x.V * x.I) / 1000;
      steps.push(`S = ${kTxt}V × I = ${kTxt}${f(x.V, 2)} × ${g(x.I)} = ${g(S * 1000)} VA = **${g(S)} kVA**`);
      if (P > S * (1 + 1e-9)) errors.push(`전력 P(${g(P)} kW)가 피상 전력 S(${g(S)} kVA)보다 클 수는 없어요 — 값을 확인해 주세요.`);
      Q = Math.sqrt(Math.max(S * S - P * P, 0));
      steps.push(`역률 = P ÷ S = ${g(P)} ÷ ${g(S)} = **${f(P / S, 4)}**`);
      steps.push(`Q = √(S² − P²) = √(${g(S)}² − ${g(P)}²) = **${g(Q)} kvar**`);
      break;
    case 'PS':
      if (!pos(x.P)) errors.push('P 를 0보다 크게 넣어 주세요.');
      if (!pos(x.S)) errors.push('S 를 0보다 크게 넣어 주세요.');
      if (!errors.length && x.P > x.S) errors.push('P 가 S 보다 클 수는 없어요(S 가 언제나 가장 커요).');
      if (errors.length) break;
      P = x.P; S = x.S; Q = Math.sqrt(S * S - P * P);
      steps.push(`역률 = P ÷ S = ${g(P)} ÷ ${g(S)} = **${f(P / S, 4)}**`, `Q = √(S² − P²) = **${g(Q)} kvar**`);
      break;
    case 'PQ':
      if (!pos(x.P)) errors.push('P 를 0보다 크게 넣어 주세요.');
      if (!(ok(x.Q) && x.Q >= 0)) errors.push('Q 를 0 이상으로 넣어 주세요.');
      if (errors.length) break;
      P = x.P; Q = x.Q; S = Math.sqrt(P * P + Q * Q);
      steps.push(`S = √(P² + Q²) = √(${g(P)}² + ${g(Q)}²) = **${g(S)} kVA** (P + Q = ${g(P + Q)} 가 아니에요)`, `역률 = P ÷ S = **${f(P / S, 4)}**`);
      break;
  }
  if (errors.length) return { ok: false, errors };
  const pf = P / S;
  const I = x.mode === 'VIP' ? x.I : (S * 1000) / (k * x.V);
  if (x.mode !== 'VIP') {
    steps.push(x.phase === 3
      ? `선전류 I = S ÷ (√3 × V_L) = ${g(S * 1000)} ÷ (1.732 × ${f(x.V, 1)}) ≈ **${g(I)} A**`
      : `전류 I = S ÷ V = ${g(S * 1000)} VA ÷ ${f(x.V, 1)} V ≈ **${g(I)} A**`);
  }
  steps.push(`검산: S(${g(S)}) ≥ P(${g(P)}) · S² = P² + Q² ✔`);
  return { ok: true, P, Q, S, pf, I, theta: (Math.acos(Math.min(pf, 1)) * 180) / Math.PI, steps };
}

export interface PfcOk {
  ok: true; tan1: number; tan2: number; Qc: number; S1: number; S2: number; I1: number; I2: number;
  cut: number; lossRatio: number; C1?: number; CY?: number; CD?: number; Qto1: number; steps: string[];
}
/** 역률 개선 콘덴서: Q_C = P(tan θ₁ − tan θ₂) · 지상 부하라고 본다 (EL11 풀이 ①) */
export function pfCorrection(phase: Phase, V: number, freq: number, PkW: number, pf1: number, pf2: number): PfcOk | Fail {
  const errors: string[] = [];
  if (!pos(PkW)) errors.push('유효 전력 P 를 0보다 크게 넣어 주세요.');
  if (!(pf1 > 0 && pf1 <= 1)) errors.push('지금 역률은 0보다 크고 1 이하예요.');
  if (!(pf2 > 0 && pf2 <= 1)) errors.push('목표 역률은 0보다 크고 1 이하예요.');
  if (!errors.length && pf2 < pf1) errors.push('목표 역률이 지금보다 낮아요 — 콘덴서는 역률을 올릴 때 달아요.');
  if (!pos(V)) errors.push('전압을 0보다 크게 넣어 주세요.');
  if (!pos(freq)) errors.push('주파수를 0보다 크게 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const sin1 = Math.sqrt(1 - pf1 * pf1), sin2 = Math.sqrt(1 - pf2 * pf2);
  const tan1 = sin1 / pf1, tan2 = sin2 / pf2;
  const Qc = PkW * (tan1 - tan2);
  const S1 = PkW / pf1, S2 = PkW / pf2;
  const k = phase === 3 ? SQRT3 : 1;
  const I1 = (S1 * 1000) / (k * V), I2 = (S2 * 1000) / (k * V);
  const cut = 1 - S2 / S1;
  const lossRatio = (S2 / S1) ** 2;
  const w = 2 * Math.PI * freq;
  const steps = [
    `cos θ₁ = ${pf1} → sin θ₁ = ${f(sin1, 4)} → tan θ₁ = ${f(tan1, 4)}`,
    `cos θ₂ = ${pf2} → sin θ₂ = ${f(sin2, 4)} → tan θ₂ = ${f(tan2, 4)}`,
    `Q_C = P × (tan θ₁ − tan θ₂) = ${g(PkW)} × (${f(tan1, 4)} − ${f(tan2, 4)}) ≈ **${f(Qc, 2)} kvar**`,
    `S: ${g(PkW)} ÷ ${pf1} = ${f(S1, 2)} kVA → ${g(PkW)} ÷ ${pf2} = ${f(S2, 2)} kVA → 전류도 같은 비율로 **${f(cut * 100, 1)} % 감소**`,
    `전선 손실 ∝ 전류² → (${f(S2, 2)} ÷ ${f(S1, 2)})² ≈ **${f(lossRatio, 3)}배**`,
  ];
  const out: PfcOk = { ok: true, tan1, tan2, Qc, S1, S2, I1, I2, cut, lossRatio, Qto1: PkW * tan1, steps };
  if (phase === 1) {
    out.C1 = (Qc * 1000) / (w * V * V);
    steps.push(`C = Q_C ÷ (2πfV²) = ${f(Qc * 1000, 0)} ÷ (${f(w, 1)} × ${f(V * V, 0)}) ≈ **${f(out.C1 * 1e6, 1)} µF**`);
  } else {
    out.CY = (Qc * 1000) / (w * V * V);
    out.CD = out.CY / 3;
    steps.push(`한 상 용량: Y 결선 C = Q_C ÷ (2πf × V_L²) ≈ ${f(out.CY * 1e6, 1)} µF · Δ 결선 C = Q_C ÷ (3 × 2πf × V_L²) ≈ ${f(out.CD * 1e6, 1)} µF`);
  }
  steps.push(`참고: 역률 1.0 까지는 Q_C = ${g(PkW)} × ${f(tan1, 4)} = ${f(PkW * tan1, 2)} kvar`);
  return out;
}

/* ───────────────────────── 4. 전압 강하·케이블 (EL28) ───────────────────────── */

export type Sys = '1p2w' | '3p3w' | '3p4w';
export const SYS_LABEL: Record<Sys, string> = { '1p2w': '단상 2선식', '3p3w': '3상 3선식', '3p4w': '3상 4선식·단상 3선식' };
/** 시험 간이식 계수: 1,000 ÷ (58 × 0.97) ≈ 17.8 (표준 연동선, 도전율 97 %) */
export const EXAM_K: Record<Sys, number> = { '1p2w': 35.6, '3p3w': 30.8, '3p4w': 17.8 };

export interface VdInput {
  sys: Sys; method: 'exam' | 'exact'; V: number; L: number; I: number;
  A: number; R: number; X: number; pf: number;
}
export interface VdOk { ok: true; e: number; pct: number; steps: string[]; formula: string }
export function vdrop(x: VdInput): VdOk | Fail {
  const errors: string[] = [];
  if (!pos(x.V)) errors.push('기준 전압을 0보다 크게 넣어 주세요.');
  if (!pos(x.L)) errors.push('길이(편도)를 0보다 크게 넣어 주세요.');
  if (!pos(x.I)) errors.push('전류를 0보다 크게 넣어 주세요.');
  if (x.method === 'exam' && !pos(x.A)) errors.push('전선 굵기(mm²)를 0보다 크게 넣어 주세요.');
  if (x.method === 'exact') {
    if (!pos(x.R)) errors.push('전선 저항 R(Ω/km)을 0보다 크게 넣어 주세요.');
    if (!(ok(x.X) && x.X >= 0)) errors.push('리액턴스 X(Ω/km)는 0 이상이에요(모르면 0).');
    if (!(x.pf > 0 && x.pf <= 1)) errors.push('역률은 0보다 크고 1 이하예요.');
  }
  if (errors.length) return { ok: false, errors };
  const steps: string[] = [];
  let e: number, formula: string;
  if (x.method === 'exam') {
    const K = EXAM_K[x.sys];
    e = (K * x.L * x.I) / (1000 * x.A);
    formula = `e = ${K} × L × I ÷ (1,000 × A)`;
    steps.push(`계수의 뿌리: 1,000 ÷ (58 × 0.97) ≈ 17.8 → 단상 2선 왕복 2 × 17.8 = 35.6 · 3상 3선 √3 × 17.8 ≈ 30.8 · 3상 4선(선–중성선) 17.8`);
    steps.push(`e = ${K} × ${f(x.L, 2)} × ${g(x.I)} ÷ (1,000 × ${g(x.A)}) = ${f(K * x.L * x.I, 1)} ÷ ${f(1000 * x.A, 0)} = **${f(e, 2)} V**`);
  } else {
    const sin = Math.sqrt(1 - x.pf * x.pf);
    const z = x.R * x.pf + x.X * sin;
    const km = x.L / 1000;
    const m = x.sys === '1p2w' ? 2 : x.sys === '3p3w' ? SQRT3 : 1;
    const mTxt = x.sys === '1p2w' ? '2' : x.sys === '3p3w' ? '√3' : '1';
    e = m * x.I * z * km;
    formula = `e = ${mTxt} × I × (R cos θ + X sin θ) × L`;
    steps.push(`sin θ = √(1 − ${x.pf}²) = ${f(sin, 3)}`);
    steps.push(`R cos θ + X sin θ = ${g(x.R)} × ${x.pf} + ${g(x.X)} × ${f(sin, 3)} = ${f(z, 3)} Ω/km`);
    steps.push(`e = ${mTxt} × ${g(x.I)} × ${f(z, 3)} × ${g(km)} km = **${f(e, 2)} V**`);
  }
  const pct = (e / x.V) * 100;
  steps.push(`강하율 = ${f(e, 2)} ÷ ${f(x.V, 1)} × 100 = **${f(pct, 2)} %**`);
  return { ok: true, e, pct, steps, formula };
}

export type Supply = 'lv' | 'hv';
export type Use = 'light' | 'other';
/** KEC 232.3.9 수용가 설비의 전압 강하(인입구 → 기기) — EL28 이 적은 그대로 */
export function vdLimit(supply: Supply, use: Use, routeM: number) {
  const base = supply === 'lv' ? (use === 'light' ? 3 : 5) : (use === 'light' ? 6 : 8);
  const extra = Number.isFinite(routeM) && routeM > 100 ? Math.min(0.5, (routeM - 100) * 0.005) : 0;
  return { base, extra, limit: base + extra };
}

export type Device = 'ind' | 'res' | 'gG';
export const DEVICES: Record<Device, { label: string; knf: number; k2: number; note: string }> = {
  ind: { label: '산업용 배선용 차단기', knf: 1.05, k2: 1.3, note: 'IEC 60947-2·KEC — 1.05배 안 끊고 1.3배 끊는다(63 A 이하 1시간)' },
  res: { label: '주택용 배선용 차단기', knf: 1.13, k2: 1.45, note: 'IEC 60898-1·KEC — 1.13배 / 1.45배' },
  gG: { label: 'gG 퓨즈', knf: 1.25, k2: 1.6, note: 'IEC 60269-1·KEC, 16~63 A — 1.25배 안 녹고 1.6배 녹는다' },
};
export interface ProtOk {
  ok: true; I2: number; lim: number; c1: boolean; c2: boolean; c3: boolean; maxIn: number; pass: boolean; steps: string[];
}
/** 과부하 보호 조건 (KEC 212.4 · IEC 60364-4-43): Ib ≤ In ≤ Iz, I₂ ≤ 1.45 × Iz */
export function protection(dev: Device, Ib: number, In: number, Iz: number): ProtOk | Fail {
  const errors: string[] = [];
  if (!pos(Ib)) errors.push('부하 전류 Ib 를 0보다 크게 넣어 주세요.');
  if (!pos(In)) errors.push('정격 In 을 0보다 크게 넣어 주세요.');
  if (!pos(Iz)) errors.push('허용 전류 Iz 를 0보다 크게 넣어 주세요(규정 표의 그 조건 값).');
  if (errors.length) return { ok: false, errors };
  const d = DEVICES[dev];
  const I2 = d.k2 * In, lim = 1.45 * Iz;
  const c1 = Ib <= In, c2 = In <= Iz, c3 = I2 <= lim + 1e-9;
  const maxIn = Math.min(Iz, lim / d.k2);
  const mark = (b: boolean) => (b ? '✓' : '✗');
  const steps = [
    `1.45 × Iz = 1.45 × ${g(Iz)} = **${f(lim, 2)} A**`,
    `Ib ≤ In: ${g(Ib)} ≤ ${g(In)} ${mark(c1)}${c1 ? '' : ' — 평소에도 끊길 수 있어요(헛트립)'}`,
    `In ≤ Iz: ${g(In)} ≤ ${g(Iz)} ${mark(c2)}${c2 ? '' : ' — 전선이 지켜지지 않아요'}`,
    `I₂ = ${d.k2} × In = ${d.k2} × ${g(In)} = **${f(I2, 2)} A** ${c3 ? '≤' : '>'} ${f(lim, 2)} ${mark(c3)}`,
  ];
  if (d.k2 > 1.45) steps.push(`이 장치는 In ≤ 1.45 ÷ ${d.k2} × Iz = ${f(1.45 / d.k2, 3)} × ${g(Iz)} ≈ **${f(lim / d.k2, 2)} A** 여야 해요`);
  return { ok: true, I2, lim, c1, c2, c3, maxIn, pass: c1 && c2 && c3, steps };
}

/** 변압기 바로 아래 단락 전류 어림: I_n ÷ (%Z/100) — 전원 쪽 임피던스 0 (EL28 풀이 ② 나) */
export function shortCircuit(kVA: number, VL: number, zPct: number) {
  if (!pos(kVA) || !pos(VL) || !pos(zPct)) return { ok: false as const, errors: ['용량·전압·%Z 를 0보다 크게 넣어 주세요.'] };
  const In = (kVA * 1000) / (SQRT3 * VL);
  const Isc = In / (zPct / 100);
  return {
    ok: true as const, In, Isc,
    steps: [
      `정격 전류 = ${g(kVA * 1000)} ÷ (√3 × ${f(VL, 1)}) = **${f(In, 1)} A**`,
      `단락 전류 ≈ ${f(In, 1)} ÷ ${f(zPct / 100, 4)} = ${f(Isc, 0)} A ≈ **${f(Isc / 1000, 1)} kA**`,
    ],
  };
}

/* ───────────────────────── 5. 전동기 (EL15·EL16·EL17) ───────────────────────── */

export const syncSpeed = (freq: number, poles: number) => (120 * freq) / poles;

/** 명판 rpm 바로 위의 동기 속도로 극수 찾기(짝수 극) */
export function polesFromRpm(freq: number, N: number): number | undefined {
  if (!pos(freq) || !pos(N)) return undefined;
  for (let p = 2; p <= 48; p += 2) {
    const ns = syncSpeed(freq, p);
    const nsNext = syncSpeed(freq, p + 2);
    if (ns > N && nsNext <= N) return p;
  }
  return undefined;
}

export interface MotorInput { freq: number; poles: number; autoPoles: boolean; N: number; PkW: number; eff: number; pf: number; VL: number }
export interface MotorOk {
  ok: true; poles: number; Ns: number; s?: number; f2?: number; w?: number; T?: number;
  Pin?: number; I?: number; steps: string[];
}
export function motor(m: MotorInput): MotorOk | Fail {
  const errors: string[] = [];
  if (!pos(m.freq)) errors.push('주파수를 0보다 크게 넣어 주세요.');
  let poles = m.poles;
  if (m.autoPoles) {
    const p = polesFromRpm(m.freq, m.N);
    if (p === undefined) errors.push('명판 rpm 으로 극수를 찾지 못했어요 — rpm 과 주파수를 확인하거나 극수를 골라 주세요.');
    else poles = p;
  } else if (!(Number.isInteger(poles) && poles >= 2 && poles % 2 === 0)) errors.push('극수는 2·4·6… 짝수예요.');
  if (errors.length) return { ok: false, errors };
  const Ns = syncSpeed(m.freq, poles);
  const steps: string[] = [];
  if (m.autoPoles) steps.push(`${f(m.N, 0)} rpm 바로 위 동기 속도 ${f(Ns, 0)} rpm → P = 120 × ${f(m.freq, 2)} ÷ ${f(Ns, 0)} = **${poles}극**`);
  else steps.push(`Nₛ = 120 × f ÷ P = 120 × ${f(m.freq, 2)} ÷ ${poles} = **${f(Ns, 1)} rpm**`);
  const out: MotorOk = { ok: true, poles, Ns, steps };
  if (pos(m.N)) {
    if (m.N >= Ns) {
      steps.push(`명판 rpm(${f(m.N, 0)})이 동기 속도 이상이에요 — 유도 전동기는 늘 조금 느려요. 극수·주파수를 확인해 주세요.`);
    } else {
      out.s = (Ns - m.N) / Ns;
      out.f2 = out.s * m.freq;
      steps.push(`s = (Nₛ − N) ÷ Nₛ = (${f(Ns, 0)} − ${f(m.N, 0)}) ÷ ${f(Ns, 0)} ≈ **${f(out.s * 100, 2)} %** → 회전자 주파수 f₂ = s × f ≈ ${f(out.f2, 2)} Hz`);
    }
    if (pos(m.PkW)) {
      out.w = (2 * Math.PI * m.N) / 60;
      out.T = (m.PkW * 1000) / out.w;
      steps.push(`ω = 2π × ${f(m.N, 0)} ÷ 60 ≈ ${f(out.w, 1)} rad/s → T = P ÷ ω = ${f(m.PkW * 1000, 0)} ÷ ${f(out.w, 1)} ≈ **${f(out.T, 1)} N·m** (9,550 × ${g(m.PkW)} ÷ ${f(m.N, 0)} ≈ ${f((9550 * m.PkW) / m.N, 1)})`);
    }
  }
  if (pos(m.PkW) && m.eff > 0 && m.eff <= 100) {
    out.Pin = m.PkW / (m.eff / 100);
    steps.push(`전기 입력 = 축 출력 ÷ 효율 = ${g(m.PkW)} ÷ ${f(m.eff / 100, 3)} ≈ ${f(out.Pin, 3)} kW`);
    if (m.pf > 0 && m.pf <= 1 && pos(m.VL)) {
      out.I = (out.Pin * 1000) / (SQRT3 * m.VL * m.pf);
      steps.push(`I = P입력 ÷ (√3 × V_L × cos φ) = ${f(out.Pin * 1000, 0)} ÷ (1.732 × ${f(m.VL, 0)} × ${m.pf}) ≈ **${f(out.I, 1)} A**`);
    }
  }
  return out;
}

export interface VfdOk { ok: true; Vout: number; capped: boolean; Ns: number; ratio: number; P?: number; saved?: number; kWh?: number; steps: string[] }
/** 인버터(V/f 일정) — 회전수 ∝ 주파수, 원심 부하 동력 ∝ 회전수³ (EL17 풀이 ①) */
export function vfd(fBase: number, Vrated: number, poles: number, fRun: number, PbaseKW: number, hours: number): VfdOk | Fail {
  const errors: string[] = [];
  if (!pos(fBase)) errors.push('기준 주파수를 0보다 크게 넣어 주세요.');
  if (!pos(Vrated)) errors.push('정격 전압을 0보다 크게 넣어 주세요.');
  if (!pos(fRun)) errors.push('운전 주파수를 0보다 크게 넣어 주세요.');
  if (!(Number.isInteger(poles) && poles >= 2 && poles % 2 === 0)) errors.push('극수는 2·4·6… 짝수예요.');
  if (errors.length) return { ok: false, errors };
  const vf = Vrated / fBase;
  const capped = fRun > fBase;
  const Vout = capped ? Vrated : vf * fRun;
  const Ns = syncSpeed(fRun, poles);
  const ratio = fRun / fBase;
  const steps = [
    capped
      ? `${f(fRun, 1)} Hz 는 기준 ${f(fBase, 1)} Hz 위 — 전압은 정격 ${f(Vrated, 0)} V 에서 더 못 올려요(자속이 줄어 토크가 약해져요)`
      : `V = ${f(Vrated, 0)} × ${f(fRun, 1)} ÷ ${f(fBase, 1)} = **${f(Vout, 1)} V** (V/f = ${f(vf, 2)} V/Hz 유지)`,
    `Nₛ = 120 × ${f(fRun, 1)} ÷ ${poles} = **${f(Ns, 0)} rpm** (${f(fBase, 1)} Hz 의 ${f(syncSpeed(fBase, poles), 0)} rpm × ${f(ratio, 4)})`,
  ];
  const out: VfdOk = { ok: true, Vout, capped, Ns, ratio, steps };
  if (pos(PbaseKW)) {
    out.P = PbaseKW * ratio ** 3;
    out.saved = PbaseKW - out.P;
    steps.push(`원심 팬·펌프: 동력 ∝ 회전수³ → ${f(ratio, 4)}³ = ${f(ratio ** 3, 6)} → ${g(PbaseKW)} × ${f(ratio ** 3, 4)} ≈ **${f(out.P, 2)} kW**`);
    if (pos(hours)) {
      out.kWh = out.saved * hours;
      steps.push(`줄어든 동력 ${f(out.saved, 2)} kW × ${f(hours, 0)} h ≈ **${f(out.kWh, 0)} kWh** (이상적 상한)`);
    }
  }
  return out;
}

export interface StartOk { ok: true; rows: { id: string; label: string; I: number; T: number }[]; steps: string[] }
/** 기동 방식별 전류·토크 어림 (EL16 풀이 ①) — 전압 k배면 전류 ≈ k, 토크 ≈ k² */
export function starting(Irated: number, mult: number, Tdol: number, softK: number): StartOk | Fail {
  if (!pos(Irated) || !pos(mult) || !pos(Tdol) || !(softK > 0 && softK <= 1)) {
    return { ok: false, errors: ['정격 전류·기동 배수·기동 토크는 0보다 크게, 소프트 스타터 시작 전압은 0–100 % 로 넣어 주세요.'] };
  }
  const Id = Irated * mult;
  const rows = [
    { id: 'dol', label: '직입 기동', I: Id, T: Tdol },
    { id: 'yd', label: 'Y–Δ 기동', I: Id / 3, T: Tdol / 3 },
    { id: 'soft', label: `소프트 스타터 ${f(softK * 100, 0)} %`, I: Id * softK, T: Tdol * softK * softK },
  ];
  return {
    ok: true, rows,
    steps: [
      `직입: ${g(Irated)} × ${g(mult)} = **${f(Id, 1)} A**, 토크 ${f(Tdol, 1)} %`,
      `Y–Δ: 전류·토크 1/3 → ${f(Id / 3, 1)} A, ${f(Tdol / 3, 1)} %`,
      `소프트 스타터: 전류 ≈ ${f(Id, 1)} × ${softK} = ${f(Id * softK, 1)} A, 토크 ≈ ${f(Tdol, 1)} × ${softK}² = ${f(Tdol * softK * softK, 1)} %`,
    ],
  };
}

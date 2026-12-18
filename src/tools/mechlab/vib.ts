// 스프링–질량 진동(1자유도) — 고유 진동수·진동 증폭률·전달률·위상·불평형 힘 (MD25, MD17).
import { n } from './fmt';
import type { Res } from './statics';

const G_MM = 9806.65; // mm/s²
const bad = (...errors: string[]) => ({ ok: false as const, errors });
/** 정적 처짐 δ(mm) → fₙ(Hz) = √(g/δ) ÷ 2π ≈ 15.76 ÷ √δ */
export const fnFromDelta = (dmm: number) => Math.sqrt(G_MM / dmm) / (2 * Math.PI);
/** 진동 증폭률 M = 1 ÷ √((1 − r²)² + (2ζr)²) */
export const magnif = (r: number, z: number) => 1 / Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2);
/** 진동 전달률 TR = √(1 + (2ζr)²) × M */
export const transm = (r: number, z: number) => Math.sqrt(1 + (2 * z * r) ** 2) * magnif(r, z);
/** 위상 지연(°) 0 → 90 → 180 */
export const phase = (r: number, z: number) => (Math.atan2(2 * z * r, 1 - r * r) * 180) / Math.PI;

export interface VibIn {
  /** 'mk': 질량·강성 · 'delta': 정적 처짐 · 'fn': 고유 진동수 직접 */
  mode: 'mk' | 'delta' | 'fn';
  m: number; /** 전체 강성 N/mm */ k: number; delta: number; fn: number;
  zeta: number;
  /** 가진 박자: rpm 이면 회전수, 아니면 Hz */
  fUnit: 'rpm' | 'Hz'; f: number;
  /** 불평형 m·e (kg·m) — 0 이면 힘 계산 생략 */
  U: number;
}
export interface VibOut { fn: number; wn: number; f: number; r: number; M: number; TR: number; ph: number; iso: number; peak: number; F?: number; x0?: number; X?: number; Ftr?: number; kNmm?: number; m?: number }

export function vib(v: VibIn): Res<VibOut> {
  if (!(v.zeta >= 0 && v.zeta < 1)) return bad('감쇠비 ζ 는 0 이상 1 미만으로 넣어 주세요.');
  if (!(v.f > 0)) return bad('가진 박자(회전수 또는 Hz)를 0 보다 크게 넣어 주세요.');
  const st: string[] = [];
  let fn: number, kNmm: number | undefined, m: number | undefined;
  if (v.mode === 'mk') {
    if (!(v.m > 0) || !(v.k > 0)) return bad('질량과 강성을 0 보다 크게 넣어 주세요.');
    m = v.m; kNmm = v.k;
    const wn0 = Math.sqrt((v.k * 1000) / v.m);
    fn = wn0 / (2 * Math.PI);
    st.push(`ωₙ = √(k ÷ m) = √(${n(v.k * 1000, 0)} N/m ÷ ${n(v.m, 1)} kg) = ${n(wn0, 1)} rad/s → fₙ = ωₙ ÷ 2π = **${n(fn, 2)} Hz**`);
    st.push(`(정적 처짐으로 보면 δ = mg ÷ k = ${n((v.m * 9.80665) / v.k, 2)} mm → 15.76 ÷ √δ 와 같은 값)`);
  } else if (v.mode === 'delta') {
    if (!(v.delta > 0)) return bad('정적 처짐을 0 보다 크게 넣어 주세요.');
    fn = fnFromDelta(v.delta);
    st.push(`fₙ = 15.76 ÷ √δ = 15.76 ÷ √${n(v.delta, 2).replace(/\.?0+$/, '')} = **${n(fn, 2)} Hz** (15.76 = √9,806.65 ÷ 2π)`);
    if (v.k > 0) kNmm = v.k;
  } else {
    if (!(v.fn > 0)) return bad('고유 진동수를 0 보다 크게 넣어 주세요.');
    fn = v.fn;
    st.push(`fₙ = ${n(fn, 2)} Hz (직접 넣음 — 햄머링 시험 등)`);
    if (v.k > 0) kNmm = v.k;
  }
  const f = v.fUnit === 'rpm' ? v.f / 60 : v.f;
  if (v.fUnit === 'rpm') st.push(`가진 박자 f = ${n(v.f, 0)} rpm ÷ 60 = ${n(f, 2)} Hz`);
  const r = f / fn, z = v.zeta;
  const M = magnif(r, z), TR = transm(r, z), ph = phase(r, z), peak = z > 0 ? 1 / (2 * z) : Infinity;
  st.push(`주파수비 r = f ÷ fₙ = ${n(f, 2)} ÷ ${n(fn, 2)} = **${n(r, 2)}** ${r < 0.8 ? '(공진 아래)' : r <= 1.25 ? '(공진 근처! ±20 %)' : r < Math.SQRT2 ? '(공진 위, 아직 √2 아래)' : '(√2 넘음 — 방진 구역)'}`);
  st.push(`증폭률 M = 1 ÷ √((1 − r²)² + (2ζr)²) = 1 ÷ √(${n((1 - r * r) ** 2, 4)} + ${n((2 * z * r) ** 2, 4)}) = **${n(M, 3)}** (봉우리 1/(2ζ) = ${Number.isFinite(peak) ? n(peak, 1) : '∞'})`);
  st.push(`전달률 TR = √(1 + (2ζr)²) × M = **${n(TR, 3)}** → ${TR < 1 ? `바닥 힘 ${n((1 - TR) * 100, 1)} % 차단` : `바닥에 ${n(TR, 2)}배 그대로(또는 키워서) 넘김`}`);
  if (r > Math.SQRT2) st.push(`감쇠 무시 어림 TR ≈ 1 ÷ (r² − 1) = ${n(1 / (r * r - 1), 3)}`);
  st.push(`위상: 흔들림이 힘보다 ${n(ph, 0)}° 늦어요 (공진에서 90°)`);
  const out: VibOut = { fn, wn: 2 * Math.PI * fn, f, r, M, TR, ph, iso: (1 - TR) * 100, peak, kNmm, m };
  if (v.U > 0) {
    const w = 2 * Math.PI * f;
    out.F = v.U * w * w;
    st.push(`불평형 힘 F = m·e·ω² = ${n(v.U, 4).replace(/\.?0+$/, '')} × ${n(w, 1)}² = ${n(out.F, 1)} N (회전수 2배 → 4배)`);
    out.Ftr = out.F * TR;
    st.push(`바닥으로 가는 힘 = F × TR = ${n(out.Ftr, 1)} N`);
    if (kNmm && kNmm > 0) {
      out.x0 = (out.F / (kNmm * 1000)) * 1e6; // µm
      out.X = out.x0 * M;
      st.push(`정적 처짐 F ÷ k = ${n(out.F, 1)} ÷ ${n(kNmm * 1000, 0)} = ${n(out.x0, 2)} µm → 흔들림 진폭 = × M = **${n(out.X, 2)} µm**`);
    }
  }
  return { ok: true, ...out, steps: st };
}
/** 방진 고무 고르기: 가장 낮은 운전 박자 f(Hz)와 원하는 차단율(%) → 필요한 r, fₙ 상한, 정적 처짐 하한 (ζ ≈ 0 어림) */
export function isolatorPick(fLow: number, cut: number, massKg: number, mounts: number): Res<{ r: number; fnMax: number; dMin: number; perMount: number; kMax: number }> {
  if (!(fLow > 0) || !(cut > 0 && cut < 100) || !(massKg > 0) || !(mounts >= 1)) return bad('박자·차단율(0~100)·무게·마운트 수를 확인해 주세요.');
  const TR = 1 - cut / 100, r = Math.sqrt(1 / TR + 1), fnMax = fLow / r, dMin = (15.76 / fnMax) ** 2;
  const perMount = (massKg * 9.81) / mounts, kMax = perMount / (Math.round(dMin * 100) / 100); // 손 계산처럼 δ 를 0.01 mm 로 잡고 나눈다
  return {
    ok: true, r, fnMax, dMin, perMount, kMax,
    steps: [
      `TR = 1 − ${n(cut, 0)} % = ${n(TR, 2)} → 1 ÷ (r² − 1) = ${n(TR, 2)} → r ≥ √(${n(1 / TR, 2)} + 1) = ${n(r, 2)}`,
      `fₙ ≤ f ÷ r = ${n(fLow, 2)} ÷ ${n(r, 2)} = ${n(fnMax, 2)} Hz`,
      `정적 처짐 δ ≥ (15.76 ÷ fₙ)² = (15.76 ÷ ${n(fnMax, 2)})² = ${n(dMin, 2)} mm`,
      `마운트 하나 하중 = ${n(massKg, 0)} × 9.81 ÷ ${mounts} = ${n(perMount, 0)} N → k ≤ ${n(perMount, 0)} ÷ ${n(dMin, 2)} = ${n(kMax, 0)} N/mm (제조사 표에서 고르기)`,
    ],
  };
}

// 피로·기계 요소 계산(굿맨·S–N, 볼트 토크–축력, 베어링 수명·호칭 번호, 기어, O링) — 화면은 이 함수들만 부른다.
import { n, sci } from './fmt';
import type { Res } from './statics';

const bad = (...errors: string[]) => ({ ok: false as const, errors });
const pos = (v: number) => Number.isFinite(v) && v > 0;

// ─────────────────────────── MD13 피로 ───────────────────────────
export interface FatigueIn {
  Su: number; Sy: number;
  /** 'auto': S_e = 수정 계수 곱 × 0.5 S_u · 'direct': S_e 직접 */
  seMode: 'auto' | 'direct'; kProd: number; SeDirect: number;
  /** 공칭 진폭·평균 MPa */
  sa: number; sm: number;
  Kf: number;
}
export interface FatigueOut {
  Se1: number; Se: number; saK: number; smK: number; n: number; nInf?: number;
  /** 같은 손상을 주는 완전 반복 진폭 σ_ar = σ_a ÷ (1 − σ_m/S_u) */
  sar: number; life: number; yieldOk: boolean; smax: number;
}
/** S–N 어림 직선: 10³번에서 0.9 S_u, 10⁶번에서 S_e (로그–로그). 그 아래는 무한 수명. */
export function snLife(sar: number, Su: number, Se: number) {
  const S3 = 0.9 * Su;
  if (sar <= Se) return Infinity;
  if (sar >= S3) return 1e3;
  const b = Math.log10(S3 / Se) / 3; // 기울기(10 진 로그 한 칸당)
  return 10 ** (3 + Math.log10(S3 / sar) / b);
}
export function snStress(N: number, Su: number, Se: number) {
  const S3 = 0.9 * Su;
  if (N >= 1e6) return Se;
  if (N <= 1e3) return S3;
  return S3 * (Se / S3) ** ((Math.log10(N) - 3) / 3);
}
export function fatigue(f: FatigueIn): Res<FatigueOut> {
  if (!pos(f.Su)) return bad('인장 강도 S_u 를 넣어 주세요.');
  if (!(f.sa >= 0) || !Number.isFinite(f.sm)) return bad('응력 진폭(0 이상)과 평균을 넣어 주세요.');
  if (!(f.Kf >= 1)) return bad('Kf 는 1 이상이에요(홈이 없으면 1).');
  const st: string[] = [];
  const Se1 = 0.5 * Math.min(f.Su, 1400);
  let Se: number;
  if (f.seMode === 'auto') {
    if (!(f.kProd > 0 && f.kProd <= 1)) return bad('수정 계수 곱은 0 보다 크고 1 이하예요.');
    Se = f.kProd * Se1;
    st.push(`시편 피로 한도 S_e′ = 0.5 × ${n(f.Su, 0)} = ${n(Se1, 0)} MPa${f.Su > 1400 ? ' (S_u 1,400 MPa 넘으면 약 700 MPa 에서 멈춰요)' : ''}`);
    st.push(`부품 피로 한도 S_e = ${n(f.kProd, 2)} × ${n(Se1, 0)} = ${n(Se, 0)} MPa (표면·크기·하중·온도·신뢰도 수정 계수의 곱)`);
  } else {
    if (!pos(f.SeDirect)) return bad('부품 피로 한도 S_e 를 넣어 주세요.');
    Se = f.SeDirect;
    st.push(`부품 피로 한도 S_e = ${n(Se, 0)} MPa (직접 넣음)`);
  }
  const saK = f.Kf * f.sa, smK = f.Kf * f.sm;
  if (f.Kf > 1) st.push(`홈 자리 응력 = Kf × 공칭: σ_a = ${n(f.Kf, 2)} × ${n(f.sa, 0)} = ${n(saK, 0)} MPa${f.sm !== 0 ? `, σ_m = ${n(f.Kf, 2)} × ${n(f.sm, 0)} = ${n(smK, 0)} MPa` : ''}`);
  let nG: number, nInf: number | undefined;
  if (smK > 0) {
    const s = saK / Se + smK / f.Su;
    nG = 1 / s;
    st.push(`굿맨: σ_a ÷ S_e + σ_m ÷ S_u = ${n(saK, 0)} ÷ ${n(Se, 0)} + ${n(smK, 0)} ÷ ${n(f.Su, 0)} = ${n(saK / Se, 3)} + ${n(smK / f.Su, 3)} = ${n(s, 3)} = 1/n`);
    st.push(`n = 1 ÷ ${n(s, 3)} = **${n(nG, 2)}** ${nG >= 1 ? '(굿맨 선 아래 — 무한 수명 쪽)' : '(선 위 — 언젠가 끊어져요)'}`);
    nInf = Se / saK;
    st.push(`평균을 무시하면 n = ${n(Se, 0)} ÷ ${n(saK, 0)} = ${n(nInf, 2)} — 평균 응력이 안전율을 깎아요`);
  } else {
    nG = saK > 0 ? Se / saK : Infinity;
    st.push(`완전 반복(평균 ${smK < 0 ? '압축 — 굿맨은 보수적으로 0 으로 봐요' : '0'}): n = S_e ÷ σ_a = ${n(Se, 0)} ÷ ${n(saK, 0)} = **${n(nG, 2)}**`);
  }
  const sar = smK > 0 ? saK / (1 - smK / f.Su) : saK;
  const life = smK >= f.Su ? 0 : snLife(sar, f.Su, Se);
  if (smK > 0) st.push(`같은 손상의 완전 반복 진폭 σ_ar = σ_a ÷ (1 − σ_m/S_u) = ${n(sar, 1)} MPa`);
  st.push(Number.isFinite(life)
    ? `S–N 어림(10³번 0.9 S_u ↔ 10⁶번 S_e 직선): 약 **${sci(life, 1)}번** 에 끊어질 수준`
    : `σ_ar ${n(sar, 1)} ≤ S_e ${n(Se, 0)} → S–N 의 평평한 구간: 무한 수명 쪽`);
  const smax = saK + smK;
  const yieldOk = !(f.Sy > 0) || smax <= f.Sy;
  if (f.Sy > 0) st.push(`항복 확인: σ_max = ${n(saK, 0)} + ${n(smK, 0)} = ${n(smax, 0)} MPa ${yieldOk ? '≤' : '>'} σ_y ${n(f.Sy, 0)} MPa${yieldOk ? '' : ' — 첫 하중에 벌써 항복!'}`);
  return { ok: true, Se1, Se, saK, smK, n: nG, nInf, sar, life, yieldOk, smax, steps: st };
}
export const kfOf = (Kt: number, q: number) => 1 + q * (Kt - 1);

// ─────────────────────────── MD15 볼트 ───────────────────────────
/** 보통 나사(굵은 나사)의 피치 — ISO 261 */
export const THREADS: readonly { d: number; p: number }[] = [
  { d: 6, p: 1 }, { d: 8, p: 1.25 }, { d: 10, p: 1.5 }, { d: 12, p: 1.75 }, { d: 16, p: 2 }, { d: 20, p: 2.5 }, { d: 24, p: 3 },
];
/** 유효 단면적 ISO 898-1: Aₛ = π/4 × ((d₂ + d₃)/2)², d₂ = d − 0.649519P, d₃ = d − 1.226869P */
export const stressArea = (d: number, p: number) => (Math.PI / 4) * ((d - 0.649519 * p + d - 1.226869 * p) / 2) ** 2;
/** 강도 구분 → (인장, 항복) MPa — 레슨 MD15 의 공칭 계산(첫 수 × 100, × 둘째 수/10) */
export const GRADES: readonly { id: string; su: number; sy: number }[] = [
  { id: '8.8', su: 800, sy: 640 }, { id: '10.9', su: 1000, sy: 900 }, { id: '12.9', su: 1200, sy: 1080 },
];
export function boltTorque(o: { mode: 'F2T' | 'T2F'; d: number; As: number; K: number; F: number; T: number; sy: number }): Res<{ T: number; F: number; sigma: number; ratio: number }> {
  if (!pos(o.d) || !pos(o.As) || !pos(o.K)) return bad('지름·유효 단면적·토크 계수 K 를 넣어 주세요.');
  const dm = o.d / 1000;
  let T: number, F: number;
  const st: string[] = [];
  if (o.mode === 'F2T') {
    if (!pos(o.F)) return bad('목표 축력을 넣어 주세요.');
    F = o.F; T = o.K * dm * F;
    st.push(`T = K × d × F = ${n(o.K, 2)} × ${n(dm, 3)} × ${n(F, 0)} = **${n(T, 1)} N·m** (d 는 m 단위)`);
  } else {
    if (!pos(o.T)) return bad('체결 토크를 넣어 주세요.');
    T = o.T; F = T / (o.K * dm);
    st.push(`F = T ÷ (K × d) = ${n(T, 1)} ÷ (${n(o.K, 2)} × ${n(dm, 3)}) = **${n(F, 0)} N** (${n(F / 1000, 1)} kN)`);
  }
  const sigma = F / o.As, ratio = o.sy > 0 ? sigma / o.sy : NaN;
  st.push(`볼트 응력 σ = F ÷ Aₛ = ${n(F, 0)} ÷ ${n(o.As, 1)} = ${n(sigma, 1)} MPa`);
  if (o.sy > 0) st.push(`항복 ${n(o.sy, 0)} MPa 의 약 ${n(ratio * 100, 0)} % ${ratio > 1 ? '— 넘었어요: 볼트가 늘어나 버려요' : ratio > 0.9 ? '— 너무 가까워요' : ''}`);
  st.push(`K 는 윤활·표면마다 달라요: 같은 토크라도 K 가 절반이면 축력은 2배 (F ∝ 1/K)`);
  return { ok: true, T, F, sigma, ratio, steps: st };
}
export function jointLoad(Fi: number, P: number, C: number): Res<{ Fb: number; Fm: number; Psep: number; dFa: number }> {
  if (!pos(Fi) || !(P >= 0) || !(C > 0 && C < 1)) return bad('초기 축력·외력(0 이상)·하중 분담률 C(0~1)를 넣어 주세요.');
  const Fb = Fi + C * P, Fm = Fi - (1 - C) * P, Psep = Fi / (1 - C);
  return {
    ok: true, Fb, Fm, Psep, dFa: (C * P) / 2,
    steps: [
      `볼트 몫: F_b = F_i + C × P = ${n(Fi, 1)} + ${n(C, 2)} × ${n(P, 1)} = **${n(Fb, 1)} kN**`,
      `부재 압축: F_m = F_i − (1 − C) × P = ${n(Fi, 1)} − ${n(1 - C, 2)} × ${n(P, 1)} = **${n(Fm, 1)} kN**${Fm <= 0 ? ' → 0 이하: 벌어졌어요!' : ''}`,
      `벌어지는 외력 P_sep = F_i ÷ (1 − C) = ${n(Psep, 1)} kN`,
      `반복 외력이면 볼트가 느끼는 진폭은 C × P ÷ 2 = ${n((C * P) / 2, 2)} kN 뿐 — 예압이 볼트 피로를 막아요`,
    ],
  };
}

// ─────────────────────────── MD18 베어링 ───────────────────────────
export function bearingLife(o: { C: number; Fr: number; Fa: number; X: number; Y: number; rpm: number; p: 3 | 3.333 }): Res<{ P: number; ratio: number; L10: number; L10h: number }> {
  if (!pos(o.C) || !pos(o.Fr) || !(o.Fa >= 0) || !pos(o.rpm)) return bad('C·하중·회전수를 0 보다 크게 넣어 주세요.');
  const st: string[] = [];
  const usesXY = o.Fa > 0;
  const P = usesXY ? o.X * o.Fr + o.Y * o.Fa : o.Fr;
  if (!pos(P)) return bad('동등가 하중이 0 이에요 — X·Y 를 확인해 주세요.');
  if (usesXY) st.push(`동등가 하중 P = X·Fr + Y·Fa = ${n(o.X, 2)} × ${n(o.Fr, 0)} + ${n(o.Y, 2)} × ${n(o.Fa, 0)} = **${n(P, 0)} N** (X·Y 는 카탈로그 표 — e 초과일 때)`);
  else st.push(`축 방향 하중이 없으면 P = Fr = ${n(P, 0)} N`);
  const pe = o.p === 3 ? 3 : 10 / 3;
  const ratio = o.C / P;
  const L10 = ratio ** pe; // 10⁶ 회전 단위
  const L10h = (L10 * 1e6) / (60 * o.rpm);
  st.push(`C ÷ P = ${n(o.C, 0)} ÷ ${n(P, 0)} = ${n(ratio, 2)} → (${n(ratio, 2)})^${pe === 3 ? '3' : '(10/3)'} = ${n(L10, 0)} → L₁₀ = ${n(L10, 0)} × 10⁶ 회전`);
  st.push(`L₁₀h = L₁₀ ÷ (60 × n) = ${n(L10 * 1e6, 0)} ÷ (60 × ${n(o.rpm, 0)}) = **${n(L10h, 0)} h** (연속 운전 약 ${n(L10h / 8760, 2)}년)`);
  st.push(`하중 2배 → 수명 ${pe === 3 ? '1/8' : '약 1/10'} · 하중 10 % 줄이면 ${n(1 / 0.9 ** pe, 2)}배`);
  return { ok: true, P, ratio, L10, L10h, steps: st };
}

const TYPES: Record<string, string> = {
  '1': '자동 조심 볼 베어링', '2': '자동 조심 롤러 베어링', '3': '테이퍼 롤러 베어링', '5': '스러스트 볼 베어링',
  '6': '깊은 홈 볼 베어링', '7': '앵귤러 콘택트 볼 베어링',
  N: '원통 롤러 베어링(바깥 링 턱 없음)', NU: '원통 롤러 베어링(안 링 턱 없음)', NJ: '원통 롤러 베어링(안 링 한쪽 턱)', NUP: '원통 롤러 베어링(안 링 턱 + 턱 링)', NN: '복렬 원통 롤러 베어링',
};
const SUFFIX: readonly [RegExp, string][] = [
  [/^ZZ$|^2Z$/, '양쪽 금속 실드(먼지 막이)'],
  [/^Z$/, '한쪽 금속 실드'],
  [/^2RS\d?$|^2RZ$|^DDU$|^LLU$|^LLB$|^VV$/, '양쪽 고무 실(제조사마다 표기가 달라요)'],
  [/^RS\d?$|^DU$|^LU$/, '한쪽 고무 실'],
  [/^C2$/, '내부 틈새 보통보다 작게(C2)'],
  [/^CN$/, '내부 틈새 보통(CN — 보통은 안 적어요)'],
  [/^C3$/, '내부 틈새 보통보다 크게(C3) — 모터에 흔해요'],
  [/^C4$/, '내부 틈새 C3 보다 더 크게(C4)'],
  [/^C5$/, '내부 틈새 가장 크게(C5)'],
  [/^NR$/, '바깥 링 멈춤 홈 + 멈춤 링'],
  [/^N$/, '바깥 링 멈춤 홈'],
  [/^K$/, '안지름이 테이퍼(1:12)'],
  [/^P[456]$|^P6X$/, '정밀도 등급(숫자가 작을수록 정밀)'],
  [/^E$/, '내부 설계 개량(대개 롤러가 더 큼)'],
  [/^M$|^MA$|^MB$/, '황동 케이지'],
  [/^T$|^TN9$|^TVP$/, '수지 케이지'],
  [/^B$/, '접촉각 40°(앵귤러)'],
  [/^C$/, '접촉각 15°(앵귤러)'],
  [/^A$/, '접촉각 30°(앵귤러)'],
];
export interface Decoded { ok: boolean; type?: string; series?: string; bore?: number; boreWhy?: string; suffix: { code: string; mean: string }[]; errors: string[] }
/** 호칭 번호 해독: 6205ZZ C3 · 6308 · NU205E · 30205 · 22210K · 62/22 · 608ZZ */
export function decodeBearing(raw: string): Decoded {
  const s = raw.toUpperCase().replace(/\s+/g, ' ').trim();
  const out: Decoded = { ok: false, suffix: [], errors: [] };
  if (!s) { out.errors.push('호칭 번호를 넣어 주세요(예: 6205ZZ C3).'); return out; }
  const m = s.match(/^(NUP|NU|NJ|NN|N)?(\d+)(\/\d{1,3})?(.*)$/);
  if (!m) { out.errors.push('번호 모양을 못 읽었어요. 예: 6205ZZ C3, 6308, NU205, 30205, 62/22'); return out; }
  const [, pre, D, slash, rest] = m;
  let head: string, boreCode: string;
  if (slash) { head = D; boreCode = slash; }
  else if (pre) { if (D.length < 3) { out.errors.push('숫자가 모자라요(예: NU205).'); return out; } head = D.slice(0, -2); boreCode = D.slice(-2); }
  else if (D.length === 3) { head = D.slice(0, 2); boreCode = D.slice(2); }
  else if (D.length === 4 || D.length === 5) { head = D.slice(0, -2); boreCode = D.slice(-2); }
  else { out.errors.push('숫자 자리 수가 이 도구가 읽는 모양(3~5자리)이 아니에요.'); return out; }
  if (pre) { out.type = TYPES[pre]; out.series = head || undefined; }
  else { out.type = TYPES[head[0]] ?? `형식 ${head[0]}(이 도구 표에 없음)`; out.series = head.slice(1) || undefined; }
  if (boreCode.startsWith('/')) { out.bore = Number(boreCode.slice(1)); out.boreWhy = `«${boreCode}» → 숫자 그대로 ${out.bore} mm`; }
  else if (boreCode.length === 1) { out.bore = Number(boreCode); out.boreWhy = `세 자리 번호의 끝 한 자리 → 그대로 ${out.bore} mm (작은 베어링)`; }
  else {
    const c = Number(boreCode);
    if (c <= 3) { out.bore = [10, 12, 15, 17][c]; out.boreWhy = `${boreCode} → ${out.bore} mm (00 = 10, 01 = 12, 02 = 15, 03 = 17 — 외워 두기)`; }
    else { out.bore = c * 5; out.boreWhy = `${boreCode} × 5 = ${out.bore} mm (04 부터는 × 5)`; }
  }
  const tokens = rest.match(/ZZ|2Z|2RS\d?|2RZ|DDU|LLU|LLB|VV|RS\d?|DU|LU|C[2-5]|CN|NR|P6X|P[456]|TN9|TVP|MA|MB|[A-Z]/g) ?? [];
  for (const tk of tokens) {
    const hit = SUFFIX.find(([re]) => re.test(tk));
    out.suffix.push({ code: tk, mean: hit ? hit[1] : '이 도구 표에 없는 기호 — 제조사 카탈로그 확인' });
  }
  out.ok = true;
  return out;
}

// ─────────────────────────── MD19 기어 ───────────────────────────
export function gear(o: { m: number; z1: number; z2: number; N1: number; T1: number; eta: number; b: number; Y: number; alpha: number }): Res<{ i: number; N2: number; d1: number; d2: number; a: number; da1: number; da2: number; p: number; v: number; gmf: number; T2?: number; Ft?: number; P?: number; sigma?: number; zmin: number }> {
  if (!pos(o.m) || !pos(o.z1) || !pos(o.z2) || !pos(o.N1)) return bad('모듈·잇수·회전수를 0 보다 크게 넣어 주세요.');
  const i = o.z2 / o.z1, N2 = o.N1 / i, d1 = o.m * o.z1, d2 = o.m * o.z2, a = (d1 + d2) / 2;
  const da1 = o.m * (o.z1 + 2), da2 = o.m * (o.z2 + 2), p = Math.PI * o.m;
  const v = (Math.PI * (d1 / 1000) * o.N1) / 60, gmf = (o.z1 * o.N1) / 60;
  const zmin = 2 / Math.sin((o.alpha * Math.PI) / 180) ** 2;
  const st = [
    `기어비 i = z₂ ÷ z₁ = ${n(o.z2, 0)} ÷ ${n(o.z1, 0)} = **${n(i, 3).replace(/\.?0+$/, '')}** → N₂ = ${n(o.N1, 0)} ÷ ${n(i, 3).replace(/\.?0+$/, '')} = **${n(N2, 1)} rpm**`,
    `피치원 d₁ = m × z₁ = ${n(o.m, 2).replace(/\.?0+$/, '')} × ${n(o.z1, 0)} = ${n(d1, 1).replace(/\.0$/, '')} mm, d₂ = ${n(d2, 1).replace(/\.0$/, '')} mm → 중심 거리 a = (d₁ + d₂) ÷ 2 = ${n(a, 1).replace(/\.0$/, '')} mm`,
    `바깥 지름 m(z + 2) = ${n(da1, 1).replace(/\.0$/, '')} · ${n(da2, 1).replace(/\.0$/, '')} mm, 원 피치 πm = ${n(p, 3)} mm`,
    `피치원 속도 v = π d₁ N₁ ÷ 60 = ${n(v, 3)} m/s · 맞물림 주파수 GMF = z₁ × N₁/60 = ${n(gmf, 1).replace(/\.0$/, '')} Hz`,
  ];
  let T2: number | undefined, Ft: number | undefined, P: number | undefined, sigma: number | undefined;
  if (o.T1 > 0) {
    const eta = o.eta > 0 && o.eta <= 1 ? o.eta : 1;
    T2 = o.T1 * i * eta;
    Ft = (2 * o.T1) / (d1 / 1000);
    P = Ft * v;
    st.push(`출력 토크 T₂ = T₁ × i × η = ${n(o.T1, 1)} × ${n(i, 3).replace(/\.?0+$/, '')} × ${n(eta, 2)} = ${n(T2, 1)} N·m (토크는 ${n(i * eta, 2)}배, 속도는 1/${n(i, 2)})`);
    st.push(`접선력 F_t = 2T₁ ÷ d₁ = 2 × ${n(o.T1, 1)} ÷ ${n(d1 / 1000, 3)} = ${n(Ft, 0)} N → 동력 F_t × v = ${n(P, 0)} W`);
    if (o.b > 0 && o.Y > 0) { sigma = Ft / (o.b * o.m * o.Y); st.push(`루이스 굽힘 σ = F_t ÷ (b m Y) = ${n(Ft, 0)} ÷ (${n(o.b, 0)} × ${n(o.m, 2).replace(/\.?0+$/, '')} × ${n(o.Y, 2)}) = ${n(sigma, 1)} MPa`); }
  }
  st.push(`언더컷 한계(압력각 ${n(o.alpha, 1).replace(/\.0$/, '')}°): z ≥ 2 ÷ sin²α ≈ ${n(zmin, 1)} → 피니언 ${o.z1 < Math.floor(zmin) ? `${o.z1}개는 부족 — 이뿌리가 깎여요(전위로 피함)` : `${o.z1}개 OK`}`);
  return { ok: true, i, N2, d1, d2, a, da1, da2, p, v, gmf, T2, Ft, P, sigma, zmin, steps: st };
}

// ─────────────────────────── MD21 O링 ───────────────────────────
export function oring(o: { d2: number; h: number; b: number; id: number; seat: number }): Res<{ squeeze: number; fill: number; stretch?: number; sqOk: boolean; fillOk: boolean; stOk: boolean; area: number; gland: number }> {
  if (!pos(o.d2) || !pos(o.h) || !pos(o.b)) return bad('단면 굵기·홈 깊이·홈 폭을 0 보다 크게 넣어 주세요.');
  if (o.h >= o.d2) return bad('홈 깊이가 단면 굵기보다 깊어요 — 눌리지 않아 새요.');
  const squeeze = ((o.d2 - o.h) / o.d2) * 100;
  const area = (Math.PI / 4) * o.d2 ** 2, gland = o.h * o.b, fill = (area / gland) * 100;
  const st = [
    `찌그러짐률 = (d₂ − h) ÷ d₂ = (${n(o.d2, 2)} − ${n(o.h, 2)}) ÷ ${n(o.d2, 2)} = ${n(o.d2 - o.h, 2)} ÷ ${n(o.d2, 2)} = **${n(squeeze, 1)} %**`,
    `O링 단면 넓이 = π/4 × ${n(o.d2, 2)}² = ${n(area, 3)} mm², 홈 넓이 = ${n(o.h, 2)} × ${n(o.b, 2)} = ${n(gland, 2)} mm²`,
    `홈 충전율 = ${n(area, 3)} ÷ ${n(gland, 2)} = **${n(fill, 1)} %**`,
  ];
  let stretch: number | undefined;
  if (o.id > 0 && o.seat > 0) {
    stretch = ((o.seat - o.id) / o.id) * 100;
    st.push(stretch >= 0
      ? `늘림률 = (홈 바닥 지름 − O링 안지름) ÷ 안지름 = (${n(o.seat, 1)} − ${n(o.id, 1)}) ÷ ${n(o.id, 1)} = **${n(stretch, 2)} %**`
      : `O링 안지름이 홈 바닥보다 ${n(-stretch, 2)} % 커요 — 늘림 없이 헐겁게 놓여요(꼬임 주의)`);
  }
  const sqOk = squeeze >= 15 && squeeze <= 30, fillOk = fill <= 85, stOk = stretch === undefined || (stretch >= 0 && stretch <= 5);
  st.push(`어림 범위(정적 실): 찌그러짐 15~30 % ${sqOk ? '안' : '밖'} · 충전 85 % 이하 ${fillOk ? '안' : '밖'}${stretch !== undefined ? ` · 늘림 5 % 이하 ${stOk ? '안' : '밖'}` : ''} — 정본은 실 제조사 설계 표`);
  return { ok: true, squeeze, fill, stretch, sqOk, fillOk, stOk, area, gland, steps: st };
}

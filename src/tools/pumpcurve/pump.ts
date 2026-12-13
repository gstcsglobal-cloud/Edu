// 펌프·팬 곡선 시뮬레이터의 계산 — 포물선 두 개(펌프 H = r²H0 − kQ², 시스템 H = Hs + cQ²/x²)와 상사 법칙.
// 단위: Q m³/h, H m, 동력 W(화면에서 kW). 물 ρ = 1,000 kg/m³, g = 9.81 m/s² — FL14~FL16 레슨과 같은 값.

export const RHO = 1000;
export const G = 9.81;

export interface Curves {
  H0: number;   // 체절 양정(전속, Q = 0) m
  k: number;    // 펌프 곡선 계수 m/(m³/h)²
  Hs: number;   // 실양정 m
  c: number;    // 배관 저항 계수(밸브 완전 열림) m/(m³/h)²
  eta: number;  // 펌프 효율 0~1 (일정하다고 본다)
}

/** FL14 풀이 ①: 펌프 32 − 0.02Q², 시스템 12 + 0.03Q², 효율 65 % */
export const FL14: Curves = { H0: 32, k: 0.02, Hs: 12, c: 0.03, eta: 0.65 };

export const pumpH = (cv: Curves, Q: number, r = 1) => r * r * cv.H0 - cv.k * Q * Q;
/** 밸브 열림 x(0~1]: 단순화 — 계통 저항이 c ÷ x² 로 커진다 */
export const sysCoef = (cv: Curves, x = 1) => cv.c / (x * x);
export const sysH = (cv: Curves, Q: number, x = 1) => cv.Hs + sysCoef(cv, x) * Q * Q;

/** 수동력 W = ρ g Q H (Q m³/h → m³/s) */
export const hydPower = (Q: number, H: number) => RHO * G * (Q / 3600) * H;

export interface OpPoint {
  Q: number; H: number;
  /** 체절: 펌프 체절 양정이 실양정을 못 넘어 유량 0 */
  shutoff: boolean;
  Phyd: number; Pshaft: number;
  /** 밸브가 버리는 양정(완전 열림 대비) m */
  valveLoss: number;
}

export function operatingPoint(cv: Curves, r: number, x: number): OpPoint {
  const top = r * r * cv.H0 - cv.Hs;
  if (top <= 0) {
    return { Q: 0, H: r * r * cv.H0, shutoff: true, Phyd: 0, Pshaft: 0, valveLoss: 0 };
  }
  const Q = Math.sqrt(top / (cv.k + sysCoef(cv, x)));
  const H = sysH(cv, Q, x);
  const Phyd = hydPower(Q, H);
  return { Q, H, shutoff: false, Phyd, Pshaft: Phyd / cv.eta, valveLoss: (sysCoef(cv, x) - cv.c) * Q * Q };
}

/** 체절이 되는 속도 비 — 이보다 느리면 실양정을 못 넘는다(FL15: 약 61 %) */
export const minSpeed = (cv: Curves) => Math.sqrt(Math.max(cv.Hs, 0) / cv.H0);

export interface Compare {
  ok: boolean;
  error?: string;
  Qt: number;
  full: OpPoint;            // 전속·밸브 완전 열림
  throttle: { Hpump: number; Hsys: number; loss: number; xEq: number; Phyd: number; Pshaft: number };
  speed: { r: number; H: number; Phyd: number; Pshaft: number };
  savingW: number;          // 축동력 차
  savingPct: number;        // 밸브 방식 대비 %
  naive: { Phyd: number; Pshaft: number; overPct: number }; // «유량 비의 세제곱» 단순 추정과 그 과대 평가율(절감 기준)
  steps: string[];
}

const f = (v: number, d: number) => v.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });

/** 같은 목표 유량을 (가) 밸브 교축 (나) 회전수 제어로 얻을 때 — FL15 풀이 ② */
export function compareAtFlow(cv: Curves, Qt: number): Compare {
  const full = operatingPoint(cv, 1, 1);
  const bad = (error: string): Compare => ({
    ok: false, error, Qt, full,
    throttle: { Hpump: NaN, Hsys: NaN, loss: NaN, xEq: NaN, Phyd: NaN, Pshaft: NaN },
    speed: { r: NaN, H: NaN, Phyd: NaN, Pshaft: NaN }, savingW: NaN, savingPct: NaN,
    naive: { Phyd: NaN, Pshaft: NaN, overPct: NaN }, steps: [],
  });
  if (!Number.isFinite(Qt) || Qt <= 0) return bad('목표 유량을 0 보다 큰 숫자로 넣어 주세요.');
  if (full.shutoff) return bad('전속에서도 실양정을 못 넘어요(체절). 체절 양정을 실양정보다 크게 해 주세요.');
  if (Qt > full.Q + 1e-9) return bad(`전속·밸브 완전 열림의 유량(${f(full.Q, 1)} m³/h)보다 많이는 못 보내요. 그보다 작게 넣어 주세요.`);

  const Hpump = pumpH(cv, Qt);
  const Hsys = sysH(cv, Qt);
  const loss = Hpump - Hsys;
  const xEq = Math.sqrt((cv.c * Qt * Qt) / (Hpump - cv.Hs));
  const tPhyd = hydPower(Qt, Hpump);
  const r = Math.sqrt((cv.Hs + (cv.c + cv.k) * Qt * Qt) / cv.H0);
  const sPhyd = hydPower(Qt, Hsys);
  const savingW = (tPhyd - sPhyd) / cv.eta;
  const naivePhyd = full.Phyd * (Qt / full.Q) ** 3;
  const naiveSave = full.Phyd - naivePhyd;
  const realSave = full.Phyd - sPhyd;
  const steps = [
    `전속 운전점: ${f(cv.H0, 1)} − ${cv.k}Q² = ${f(cv.Hs, 1)} + ${cv.c}Q² → Q = ${f(full.Q, 2)} m³/h, H = ${f(full.H, 2)} m, 수동력 ${f(full.Phyd, 0)} W`,
    `(가) 밸브: 펌프는 전속 곡선 위 ${f(Qt, 1)} m³/h → H = ${f(cv.H0, 1)} − ${cv.k} × ${f(Qt * Qt, 2)} = ${f(Hpump, 2)} m`,
    `    배관이 실제로 필요한 양정: ${f(cv.Hs, 1)} + ${cv.c} × ${f(Qt * Qt, 2)} = ${f(Hsys, 2)} m → 밸브가 ${f(loss, 2)} m 를 버린다`,
    `    수동력: 1,000 × 9.81 × (${f(Qt, 1)} ÷ 3,600) × ${f(Hpump, 2)} = ${f(tPhyd, 0)} W`,
    `(나) 회전수: ${f(cv.H0, 1)}r² − ${cv.k}Q² 가 (${f(Qt, 1)}, ${f(Hsys, 2)}) 를 지나야 → r² = ${f(r * r, 4)} → r = ${f(r * 100, 1)} %`,
    `    수동력: 1,000 × 9.81 × (${f(Qt, 1)} ÷ 3,600) × ${f(Hsys, 2)} = ${f(sPhyd, 0)} W`,
    `차이(수동력): ${f(tPhyd, 0)} − ${f(sPhyd, 0)} = ${f(tPhyd - sPhyd, 0)} W → 밸브 방식보다 ${f(((tPhyd - sPhyd) / tPhyd) * 100, 1)} % 덜 쓴다`,
    `축동력(효율 ${f(cv.eta * 100, 0)} % 일정): 밸브 ${f(tPhyd / cv.eta, 0)} W · 회전수 ${f(sPhyd / cv.eta, 0)} W`,
    `함정 — «유량 비의 세제곱»: ${f(full.Phyd, 0)} × (${f(Qt, 1)} ÷ ${f(full.Q, 2)})³ = ${f(naivePhyd, 0)} W → 실제 필요 ${f(sPhyd, 0)} W. 실양정이 유량과 함께 줄지 않아서다`,
  ];
  return {
    ok: true, Qt, full,
    throttle: { Hpump, Hsys, loss, xEq, Phyd: tPhyd, Pshaft: tPhyd / cv.eta },
    speed: { r, H: Hsys, Phyd: sPhyd, Pshaft: sPhyd / cv.eta },
    savingW, savingPct: ((tPhyd - sPhyd) / tPhyd) * 100,
    naive: { Phyd: naivePhyd, Pshaft: naivePhyd / cv.eta, overPct: realSave > 0 ? (naiveSave / realSave - 1) * 100 : NaN },
    steps,
  };
}

/** 상사 법칙(같은 펌프, 회전수만): Q ∝ N, H ∝ N², P ∝ N³ */
export const affinity = (r: number) => ({ Q: r, H: r * r, P: r ** 3 });

/** 팬·블로워 어림(이상적 상한, 실양정 0): P₂ = P₁ × r³ — FL15·EL17 */
export function fanEstimate(P1kW: number, r: number, hours: number) {
  const P2 = P1kW * r ** 3;
  const save = P1kW - P2;
  return { P2, save, kWh: save * hours };
}

// ── NPSH (FL16) ───────────────────────────────────────────────
/** 물 포화 증기압 kPa — IAPWS-IF97 4영역 식(TH09·FL16 의 표 값과 같은 식). T °C, 0.01~370 °C */
export function psatKPa(TC: number): number {
  const n = [0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2, 0.12020824702470e5,
    -0.32325550322333e7, 0.14915108613530e2, -0.48232657361591e4, 0.40511340542057e6,
    -0.23855557567849, 0.65017534844798e3];
  const T = TC + 273.15;
  const th = T + n[8] / (T - n[9]);
  const A = th * th + n[0] * th + n[1];
  const B = n[2] * th * th + n[3] * th + n[4];
  const C = n[5] * th * th + n[6] * th + n[7];
  const p = ((2 * C) / (-B + Math.sqrt(B * B - 4 * A * C))) ** 4; // MPa
  return p * 1000;
}

export interface NpshIn { Ps: number; T: number; zs: number; hf: number; npshr: number }
export interface NpshOut {
  ok: boolean; error?: string;
  Pv: number; pressHead: number; npsha: number; margin: number;
  verdict: 'ok' | 'thin' | 'short';
  steps: string[];
}

export function npsh(i: NpshIn): NpshOut {
  const bad = (error: string): NpshOut => ({ ok: false, error, Pv: NaN, pressHead: NaN, npsha: NaN, margin: NaN, verdict: 'short', steps: [] });
  if (![i.Ps, i.T, i.zs, i.hf, i.npshr].every(Number.isFinite)) return bad('빈칸 없이 숫자를 넣어 주세요.');
  if (i.T < 0.01 || i.T > 99) return bad('물 온도는 0~99 °C 로 넣어 주세요.');
  if (i.Ps <= 0) return bad('탱크 압력은 절대압(kPa, 0 보다 큼)이에요. 열린 탱크면 101.325.');
  if (i.hf < 0 || i.npshr < 0) return bad('손실과 NPSHr 은 0 이상이에요.');
  const Pv = psatKPa(i.T);
  const pressHead = ((i.Ps - Pv) * 1000) / (RHO * G);
  const npsha = pressHead + i.zs - i.hf;
  const margin = npsha - i.npshr;
  const verdict = margin < 0 ? 'short' : margin < 0.5 ? 'thin' : 'ok';
  const sz = i.zs >= 0 ? `+ ${f(i.zs, 2)}` : `− ${f(-i.zs, 2)}`;
  const steps = [
    `${f(i.T, 1)} °C 물의 증기압 P_v = ${f(Pv, 3)} kPa (IAPWS-IF97)`,
    `(P_s − P_v) ÷ ρg = (${f(i.Ps, 3)} − ${f(Pv, 3)}) ÷ 9.81 = ${f(pressHead, 3)} m`,
    `NPSHa = ${f(pressHead, 3)} ${sz} − ${f(i.hf, 2)} = ${f(npsha, 2)} m`,
    `여유 = NPSHa − NPSHr = ${f(npsha, 2)} − ${f(i.npshr, 2)} = ${f(margin, 2)} m`,
  ];
  return { ok: true, Pv, pressHead, npsha, margin, verdict, steps };
}

// 에너지 수지·카르노·냉동 사이클·열 부하 — 계산과 풀이 문장(화면은 부르기만 한다).
// 숫자는 TH04·TH07·TH12·TH13 레슨 풀이를 그대로 다시 내도록 맞췄다(cycle.test.ts 가 대조).
import { f, g, K, pos, fin, type Fail } from './fmt';

/* ───────────── 1. 정상유동 에너지 수지 (TH04) ───────────── */

/** 0 °C·1 atm 이상기체 몰부피 [L/mol] — TH04 와 같은 값(SLM 기준 상태) */
export const VM0 = 22.414;
export type FlowUnit = 'kg/s' | 'g/s' | 'kg/h' | 'SLM';
export const FLOW_UNITS: readonly FlowUnit[] = ['kg/s', 'g/s', 'kg/h', 'SLM'];

export interface Stream {
  name: string;
  flow: number;
  unit: FlowUnit;
  /** SLM 일 때 몰질량 [g/mol] */
  M: number;
  /** 비열 [kJ/(kg·K)] */
  cp: number;
  /** 온도 [°C] */
  T: number;
  /** 속도 [m/s] (보통 0 — 노즐처럼 빠를 때만) */
  v: number;
}

/** 자주 쓰는 기체 — 몰질량·c_p 는 TH04 값 */
export const GASES = [
  { id: 'n2', label: 'N2', M: 28.014, cp: 1.04 },
  { id: 'air', label: '공기', M: 28.96, cp: 1.005 },
] as const;

export function massFlow(s: Pick<Stream, 'flow' | 'unit' | 'M'>): number {
  switch (s.unit) {
    case 'kg/s': return s.flow;
    case 'g/s': return s.flow / 1000;
    case 'kg/h': return s.flow / 3600;
    case 'SLM': return (s.flow / 60 / VM0) * s.M / 1000;
  }
}

export interface EnergyOk { ok: true; mdot: number; Cdot: number; Tout: number; Q: number; steps: string[] }

/**
 * 정상유동 계 하나: 들어오는 흐름 여럿 → 섞여 나가는 흐름 하나(상변화·반응 없음, c_p 일정).
 * Σ ṁᵢ c_pᵢ (T_out − Tᵢ) = Q + Σ ṁᵢ vᵢ²/2 − ṁ v_out²/2
 * mode 'T': Q 를 알고 T_out 을 / mode 'Q': T_out 을 알고 필요한 Q 를.
 */
export function energyBalance(streams: Stream[], mode: 'T' | 'Q', Q_kW: number, ToutGiven: number, vOut: number): EnergyOk | Fail {
  const errors: string[] = [];
  if (!streams.length) errors.push('들어오는 흐름을 하나 이상 넣어 주세요.');
  streams.forEach((s, i) => {
    const n = s.name || `흐름 ${i + 1}`;
    if (!pos(s.flow)) errors.push(`${n}: 유량을 0보다 크게 넣어 주세요.`);
    if (s.unit === 'SLM' && !pos(s.M)) errors.push(`${n}: 몰질량을 넣어 주세요.`);
    if (!pos(s.cp)) errors.push(`${n}: 비열 c_p 를 0보다 크게 넣어 주세요.`);
    if (!fin(s.T) || s.T <= -273.15) errors.push(`${n}: 온도를 넣어 주세요.`);
    if (!fin(s.v) || s.v < 0) errors.push(`${n}: 속도는 0 이상으로 넣어 주세요.`);
  });
  if (!fin(vOut) || vOut < 0) errors.push('나가는 속도는 0 이상으로 넣어 주세요.');
  if (mode === 'T' && !fin(Q_kW)) errors.push('넣는 열(히터) Q 를 숫자로 넣어 주세요(없으면 0).');
  if (mode === 'Q' && (!fin(ToutGiven) || ToutGiven <= -273.15)) errors.push('원하는 출구 온도를 넣어 주세요.');
  if (errors.length) return { ok: false, errors };

  const steps: string[] = [];
  let mdot = 0, Cdot = 0, CT = 0, KEin = 0;
  streams.forEach((s, i) => {
    const m = massFlow(s);
    const n = s.name || `흐름 ${i + 1}`;
    if (s.unit === 'SLM') steps.push(`${n}: ${f(s.flow, 3)} SLM ÷ 60 ÷ ${VM0} L/mol × ${f(s.M, 3)} g/mol ≈ ${g(m * 1000, 4)} g/s = **${g(m, 4)} kg/s**`);
    else if (s.unit !== 'kg/s') steps.push(`${n}: ${f(s.flow, 4)} ${s.unit} = **${g(m, 4)} kg/s**`);
    steps.push(`${n}: ṁc_p = ${g(m, 4)} × ${f(s.cp, 4)} = ${g(m * s.cp, 4)} kW/K${s.v > 0 ? ` · 속도 몫 ṁv²/2 = ${g(m, 4)} × ${f(s.v, 1)}² ÷ 2 ÷ 1,000 = ${g((m * s.v * s.v) / 2000, 4)} kW` : ''}`);
    mdot += m; Cdot += m * s.cp; CT += m * s.cp * s.T; KEin += (m * s.v * s.v) / 2000;
  });
  const KEout = (mdot * vOut * vOut) / 2000;
  const dKE = KEin - KEout; // 속도가 줄면 그만큼 온도로
  if (vOut > 0) steps.push(`나가는 속도 몫: ${g(mdot, 4)} × ${f(vOut, 1)}² ÷ 2 ÷ 1,000 = ${g(KEout, 4)} kW`);
  let Tout: number, Q: number;
  if (mode === 'T') {
    Q = Q_kW;
    Tout = (CT + Q + dKE) / Cdot;
    steps.push(`T_out = (Σṁc_pT + Q + 속도 몫 차) ÷ Σṁc_p = (${g(CT, 5)} + ${g(Q, 4)} + ${g(dKE, 4)}) ÷ ${g(Cdot, 4)} ≈ **${f(Tout, 1)} °C**`);
  } else {
    Tout = ToutGiven;
    Q = Cdot * Tout - CT - dKE;
    steps.push(`Q = Σṁc_p × T_out − Σṁc_pT − 속도 몫 차 = ${g(Cdot, 4)} × ${f(Tout, 2)} − ${g(CT, 5)} − ${g(dKE, 4)} ≈ **${g(Q, 4)} kW**`);
  }
  // 장부 검산: 들어온 = 나간
  const chk = streams.reduce((a, s) => a + massFlow(s) * s.cp * (Tout - s.T), 0);
  steps.push(`검산: Σṁc_p(T_out − Tᵢ) = ${g(chk, 4)} kW = Q + 속도 몫 차 = ${g(Q + dKE, 4)} kW ✔`);
  return { ok: true, mdot, Cdot, Tout, Q, steps };
}

/* ───────────── 2. 카르노 (TH07) ───────────── */

export interface CarnotOk {
  ok: true; eta: number; copR: number; copHP: number; etaWrongC: number;
  work?: number; reject?: number; ratio?: number; steps: string[];
}
/** 뜨거운 쪽 TH·찬 쪽 TL [°C] → 카르노 효율·냉동기·열펌프 COP. QH 를 주면 일·버리는 열, 실제 값을 주면 카르노 대비 */
export function carnot(THc: number, TLc: number, QH?: number, actual?: { kind: 'eta' | 'copR' | 'copHP'; v: number }): CarnotOk | Fail {
  const errors: string[] = [];
  if (!fin(THc) || !fin(TLc)) errors.push('두 온도를 숫자로 넣어 주세요.');
  else {
    if (TLc <= -273.15) errors.push('찬 쪽 온도는 절대 0도(−273.15 °C)보다 높아야 해요.');
    if (THc <= TLc) errors.push('뜨거운 쪽이 찬 쪽보다 높아야 해요.');
  }
  if (errors.length) return { ok: false, errors };
  const TH = K(THc), TL = K(TLc);
  const eta = 1 - TL / TH, copR = TL / (TH - TL), copHP = TH / (TH - TL);
  const steps = [
    `켈빈으로: T_H = ${f(THc, 2)} + 273.15 = ${f(TH, 2)} K, T_L = ${f(TLc, 2)} + 273.15 = ${f(TL, 2)} K`,
    `카르노 효율 η = 1 − T_L ÷ T_H = 1 − ${f(TL, 2)} ÷ ${f(TH, 2)} ≈ **${f(eta * 100, 1)} %**`,
    `냉동기 COP_R = T_L ÷ (T_H − T_L) = ${f(TL, 2)} ÷ ${f(TH - TL, 2)} ≈ **${f(copR, 2)}**`,
    `열펌프 COP_HP = T_H ÷ (T_H − T_L) = ${f(TH, 2)} ÷ ${f(TH - TL, 2)} ≈ **${f(copHP, 2)}** (= COP_R + 1)`,
  ];
  const etaWrongC = THc > 0 ? 1 - TLc / THc : NaN;
  const out: CarnotOk = { ok: true, eta, copR, copHP, etaWrongC, steps };
  if (QH !== undefined && pos(QH)) {
    out.work = eta * QH; out.reject = QH - out.work;
    steps.push(`열 ${g(QH, 4)} kW 를 받으면 일 최대 ${f(eta, 3)} × ${g(QH, 4)} ≈ **${g(out.work, 4)} kW**, 버리는 열 ≥ ${g(out.reject, 4)} kW`);
  }
  if (actual && pos(actual.v)) {
    const ideal = actual.kind === 'eta' ? eta : actual.kind === 'copR' ? copR : copHP;
    out.ratio = actual.v / ideal;
    steps.push(`실제 ${actual.kind === 'eta' ? '효율' : 'COP'} ${g(actual.v, 4)} ÷ 카르노 ${g(ideal, 4)} ≈ **${f(out.ratio * 100, 0)} %**${out.ratio > 1 ? ' — 카르노보다 클 수 없어요. 값이나 온도를 다시 봐요.' : ''}`);
  }
  return out;
}

/* ───────────── 3. 증기 압축 냉동 사이클 (TH12) ───────────── */

/** 냉동톤 — TH12 값: 1 RT(한국 관례 3,320 kcal/h), 1 USRT(12,000 Btu/h) */
export const RT_KW = (3320 * 4.186) / 3600;
export const USRT_KW = (12000 * 1055.06) / 3600 / 1000;

export interface RefrigIn {
  h1: number; h2: number; h3: number;
  /** 냉동 능력 [kW] */
  QL: number;
  /** 압축기 등엔트로피 효율(0–1, 비우면 1 = 이상) */
  etaS?: number;
  /** 증발·응축 포화 온도 [°C](카르노 비교용, 없어도 됨) */
  Te?: number; Tc?: number;
}
export interface RefrigOk {
  ok: true; qL: number; w: number; h2a: number; cop: number; m: number; W: number; QH: number; qH: number;
  carnot?: number; ofCarnot?: number; steps: string[];
}
export function refrig(p: RefrigIn): RefrigOk | Fail {
  const { h1, h2, h3, QL } = p;
  const errors: string[] = [];
  if (![h1, h2, h3].every(fin)) errors.push('엔탈피 h₁·h₂·h₃ 를 숫자로 넣어 주세요.');
  else {
    if (h2 <= h1) errors.push('압축기 출구 h₂ 는 입구 h₁ 보다 커야 해요(압축하면 엔탈피가 올라요).');
    if (h3 >= h1) errors.push('응축기 출구 h₃ 는 증발기 출구 h₁ 보다 작아야 해요.');
  }
  if (!pos(QL)) errors.push('냉동 능력 Q_L 을 0보다 크게 넣어 주세요.');
  const eta = p.etaS === undefined || !fin(p.etaS) ? 1 : p.etaS;
  if (!(eta > 0 && eta <= 1)) errors.push('압축기 효율은 0보다 크고 1 이하로 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const qL = h1 - h3, ws = h2 - h1, w = ws / eta, h2a = h1 + w;
  const cop = qL / w, m = QL / qL, W = m * w, QH = QL + W, qH = h2a - h3;
  const steps = [
    `팽창 밸브는 교축이라 h₄ = h₃ = ${f(h3, 1)} kJ/kg`,
    `냉동 효과 q_L = h₁ − h₄ = ${f(h1, 1)} − ${f(h3, 1)} = **${f(qL, 1)} kJ/kg**`,
    eta < 1
      ? `압축 일 w = (h₂ − h₁) ÷ η = ${f(ws, 1)} ÷ ${f(eta, 2)} ≈ **${f(w, 1)} kJ/kg** → 실제 출구 h₂′ = ${f(h1, 1)} + ${f(w, 1)} = ${f(h2a, 1)}`
      : `압축 일 w = h₂ − h₁ = ${f(h2, 1)} − ${f(h1, 1)} = **${f(w, 1)} kJ/kg**`,
    `COP = q_L ÷ w = ${f(qL, 1)} ÷ ${f(w, 1)} ≈ **${f(cop, 2)}**`,
    `냉매 유량 ṁ = Q_L ÷ q_L = ${g(QL, 4)} ÷ ${f(qL, 1)} ≈ **${g(m, 3)} kg/s**`,
    `압축기 동력 W = ṁ × w = ${g(m, 3)} × ${f(w, 1)} ≈ **${g(W, 3)} kW**`,
    `응축기가 버리는 열 Q_H = Q_L + W = ${g(QL, 4)} + ${g(W, 3)} ≈ **${g(QH, 4)} kW** (검산 q_H = ${f(eta < 1 ? h2a : h2, 1)} − ${f(h3, 1)} = ${f(qH, 1)} = q_L + w ✔)`,
  ];
  const out: RefrigOk = { ok: true, qL, w, h2a, cop, m, W, QH, qH, steps };
  if (fin(p.Te ?? NaN) && fin(p.Tc ?? NaN) && (p.Tc as number) > (p.Te as number)) {
    const Te = K(p.Te as number), Tc = K(p.Tc as number);
    out.carnot = Te / (Tc - Te);
    out.ofCarnot = cop / out.carnot;
    steps.push(`같은 두 온도의 카르노 COP = ${f(Te, 2)} ÷ (${f(Tc, 2)} − ${f(Te, 2)}) ≈ ${f(out.carnot, 2)} → 이 사이클은 그 **약 ${f(out.ofCarnot * 100, 0)} %**`);
  }
  return out;
}

/* ───────────── 4. 열 부하 (TH13) ───────────── */

/** 물 c_p [kJ/(kg·K)] — TH04·TH13 과 같은 값, 1 L ≈ 1 kg 로 본다 */
export const CP_W = 4.18;
export type WaterUnit = 'L/min' | 'm3/h' | 'kg/s';
export const waterKgS = (v: number, u: WaterUnit) => (u === 'L/min' ? v / 60 : u === 'm3/h' ? (v * 1000) / 3600 : v);

export interface LoadOk { ok: true; m: number; Q: number; RT: number; steps: string[] }
export function heatLoad(flow: number, unit: WaterUnit, dT: number, cp = CP_W): LoadOk | Fail {
  const errors: string[] = [];
  if (!pos(flow)) errors.push('유량을 0보다 크게 넣어 주세요.');
  if (!pos(dT)) errors.push('입·출구 온도 차 ΔT 를 0보다 크게 넣어 주세요.');
  if (!pos(cp)) errors.push('비열을 0보다 크게 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const m = waterKgS(flow, unit), Q = m * cp * dT;
  const conv = unit === 'L/min' ? `${f(flow, 3)} L/min ÷ 60` : unit === 'm3/h' ? `${f(flow, 3)} m³/h = ${f(flow * 1000, 1)} ÷ 3,600` : `${f(flow, 4)} kg/s`;
  return {
    ok: true, m, Q, RT: Q / RT_KW,
    steps: [
      `질량 유량 ṁ = ${conv} ≈ **${g(m, 4)} kg/s** (물 1 L ≈ 1 kg)`,
      `Q = ṁ × c_p × ΔT = ${g(m, 4)} × ${f(cp, 3)} × ${f(dT, 2)} ≈ **${g(Q, 4)} kW**`,
      `냉동톤으로: ${g(Q, 4)} ÷ ${f(RT_KW, 2)} ≈ ${f(Q / RT_KW, 2)} RT`,
    ],
  };
}

export interface ChillerOk { ok: true; W: number; QH: number; mCond: number; lpm: number; steps: string[] }
/** 칠러: 냉동 능력 Q_L 과 COP → 압축기 일·응축기 열·응축 냉각수 유량(ΔT_cond) */
export function chiller(QL: number, cop: number, dTc: number): ChillerOk | Fail {
  const errors: string[] = [];
  if (!pos(QL)) errors.push('냉각해야 할 열 Q_L 을 0보다 크게 넣어 주세요.');
  if (!pos(cop)) errors.push('COP 를 0보다 크게 넣어 주세요.');
  if (!pos(dTc)) errors.push('응축 냉각수 온도 차를 0보다 크게 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const W = QL / cop, QH = QL + W, mCond = QH / (CP_W * dTc);
  return {
    ok: true, W, QH, mCond, lpm: mCond * 60,
    steps: [
      `압축기 일 W = Q_L ÷ COP = ${g(QL, 4)} ÷ ${f(cop, 2)} ≈ **${g(W, 4)} kW**`,
      `응축기 열 Q_H = Q_L + W = ${g(QL, 4)} + ${g(W, 4)} ≈ **${g(QH, 4)} kW**`,
      `응축 냉각수 ṁ = Q_H ÷ (c_p × ΔT) = ${g(QH, 4)} ÷ (${CP_W} × ${f(dTc, 2)}) ≈ **${g(mCond, 4)} kg/s ≈ ${f(mCond * 60, 1)} L/min**`,
    ],
  };
}

export interface ReturnOk { ok: true; C: number; dT: number; Tret: number; steps: string[] }
/** 같은 열 부하에서 유량이 바뀌면: ΔT = Q ÷ (ṁ c_p), 회수 온도 = 공급 + ΔT (TH13 풀이 ②) */
export function returnTemp(Q: number, flow: number, unit: WaterUnit, Tsup: number): ReturnOk | Fail {
  const errors: string[] = [];
  if (!pos(Q)) errors.push('열 부하 Q 를 0보다 크게 넣어 주세요.');
  if (!pos(flow)) errors.push('유량을 0보다 크게 넣어 주세요.');
  if (!fin(Tsup)) errors.push('공급 온도를 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const m = waterKgS(flow, unit), C = m * CP_W, dT = Q / C;
  return {
    ok: true, C, dT, Tret: Tsup + dT,
    steps: [
      `ṁc_p = ${g(m, 4)} × ${CP_W} = ${g(C, 4)} kW/K`,
      `ΔT = Q ÷ ṁc_p = ${g(Q, 4)} ÷ ${g(C, 4)} ≈ **${f(dT, 2)} K**`,
      `회수 온도 ≈ ${f(Tsup, 1)} + ${f(dT, 2)} ≈ **${f(Tsup + dT, 1)} °C**`,
    ],
  };
}

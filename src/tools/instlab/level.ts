// IN09 수위 — 차압식(밀도·웨트 레그), 초음파(공기 온도·거품), LL 보호가 실제 몇 m 에서 걸리나.
import { f, fin, G0, nonneg, pos, sf, type Fail } from './fmt';

/** 건조 공기 소리 빠르기 c = √(γRT/M) — IN09 풀이 ② 의 상수 */
export function soundSpeed(tC: number): number {
  const R = 8.314462618, gamma = 1.4, M = 0.02896;
  return Math.sqrt((gamma * R * (tC + 273.15)) / M);
}

export interface TankInput {
  /** 실제 액면 높이(바닥 탭 기준, m) */
  h: number;
  /** 실제 액체 밀도 */
  rhoAct: number;
  /** 레벨계에 설정한 밀도 */
  rhoSet: number;
  /** 거품 두께(m) — 액면 위 */
  foam: number;
  /** 닫힌 탱크 L 측 관에 고인 응축수 높이(m, 물 1,000 kg/m³) */
  wetLeg: number;
  /** 초음파 센서 높이(바닥에서, m) */
  mount: number;
  /** 초음파: 계기가 계산에 쓰는 공기 온도 · 실제 공기 온도 */
  tCal: number;
  tAir: number;
  /** LL 정지 설정(지시 기준, m) */
  ll: number;
}

export interface TankOk {
  ok: true;
  dpPa: number;
  dpLevel: number;
  usLevel: number;
  usSeesFoam: boolean;
  radarLevel: number;
  llActual: number;
  steps: { dp: string[]; us: string[]; ll: string[] };
}

export function tank(i: TankInput): TankOk | Fail {
  const errors: string[] = [];
  if (!nonneg(i.h)) errors.push('액면 높이는 0 이상이어야 해요.');
  if (!pos(i.rhoAct) || !pos(i.rhoSet)) errors.push('밀도는 0 보다 커야 해요.');
  if (!nonneg(i.foam) || !nonneg(i.wetLeg)) errors.push('거품·고인 물 높이는 0 이상이어야 해요.');
  if (!pos(i.mount) || (fin(i.h) && i.h + Math.max(0, i.foam) >= i.mount)) errors.push('초음파 센서는 거품 윗면보다 높이 있어야 해요.');
  if (!fin(i.tCal) || !fin(i.tAir) || i.tCal <= -273 || i.tAir <= -273) errors.push('공기 온도를 넣어 주세요.');
  if (!nonneg(i.ll)) errors.push('LL 설정은 0 이상이어야 해요.');
  if (errors.length) return { ok: false, errors };

  // 차압식: 거품은 가벼워 거의 무게가 없다고 본다. L 측 관의 응축수는 L 쪽을 눌러 차압을 줄인다.
  const legPa = 1000 * G0 * i.wetLeg;
  const dpPa = i.rhoAct * G0 * i.h - legPa;
  const dpLevel = dpPa / (i.rhoSet * G0);
  const llActual = (i.ll * i.rhoSet * G0 + legPa) / (i.rhoAct * G0);

  // 초음파: 거품 윗면에서 반사된다고 본다(실제로는 신호를 잃기도 함). 계기는 tCal 의 빠르기로 거리를 계산.
  const top = i.h + i.foam;
  const cAct = soundSpeed(i.tAir), cCal = soundSpeed(i.tCal);
  const tof = (2 * (i.mount - top)) / cAct;
  const usDist = (cCal * tof) / 2;
  const usLevel = i.mount - usDist;
  const radarLevel = i.h;

  const dp = [
    `바닥 차압 = ${f(i.rhoAct, 0)} × ${G0} × ${f(i.h, 3)}${i.wetLeg > 0 ? ` − 1,000 × ${G0} × ${f(i.wetLeg, 3)}(L 측 고인 물)` : ''} = ${f(dpPa, 0)} Pa`,
    `지시 = ${f(dpPa, 0)} ÷ (${f(i.rhoSet, 0)} × ${G0}) = ${f(dpLevel, 3)} m`,
    `실제 ${f(i.h, 3)} m 와 차이 ${sf(dpLevel - i.h, 3)} m${i.foam > 0 ? ' · 거품은 무게가 거의 없어 차압식에는 영향이 작다고 봐요' : ''}`,
  ];
  const us = [
    `소리 빠르기: 계기 ${f(i.tCal, 1)} °C → ${f(cCal, 1)} m/s · 실제 ${f(i.tAir, 1)} °C → ${f(cAct, 1)} m/s`,
    `소리가 ${i.foam > 0 ? '거품 윗면' : '액면'}(${f(top, 3)} m)까지 갔다 오는 시간 = 2 × ${f(i.mount - top, 3)} ÷ ${f(cAct, 1)} = ${f(tof * 1000, 2)} ms`,
    `계기 계산 거리 = ${f(cCal, 1)} × ${f(tof * 1000, 2)} ms ÷ 2 = ${f(usDist, 3)} m → 지시 = ${f(i.mount, 2)} − ${f(usDist, 3)} = ${f(usLevel, 3)} m`,
  ];
  const ll = [
    `LL 은 지시 ${f(i.ll, 3)} m 에서 걸림 → 그때 차압 = ${f(i.ll, 3)} × ${f(i.rhoSet, 0)} × g`,
    `실제 높이 = (${f(i.ll, 3)} × ${f(i.rhoSet, 0)}${i.wetLeg > 0 ? ` + 1,000 × ${f(i.wetLeg, 3)}` : ''}) ÷ ${f(i.rhoAct, 0)} = ${f(llActual, 3)} m`,
    llActual < i.ll ? `설정보다 ${f((i.ll - llActual) * 100, 1)} cm 낮아진 뒤에 멈춰요 — 위험 쪽` : llActual > i.ll ? `설정보다 ${f((llActual - i.ll) * 100, 1)} cm 일찍 멈춰요 — 안전 쪽(헛멈춤 가능)` : '설정 그대로 걸려요',
  ];
  return { ok: true, dpPa, dpLevel, usLevel, usSeesFoam: i.foam > 0, radarLevel, llActual, steps: { dp, us, ll } };
}

/** 높이가 다른 두 탭으로 밀도 재기: ρ = ΔP₁₂ ÷ (g × Δh) */
export const densityFromTaps = (dpPa: number, dh: number) => dpPa / (G0 * dh);

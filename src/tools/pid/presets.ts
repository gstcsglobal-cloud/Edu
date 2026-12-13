// 프리셋 — 설명용 숫자(실제 장비 값이 아니다). PV·MV 는 스팬의 %.
import type { Controller, Process } from './pidSim';

export type Range = readonly [min: number, max: number, step: number];

export interface Preset {
  id: string;
  label: string;
  sub: string;
  proc: Process;
  ctrl: Controller;
  spStep: number;
  dist: number;
  ranges: { K: Range; tau: Range; theta: Range; Kc: Range; Ti: Range; Td: Range; gap: Range };
  note: string;
}

const base = { gap: 4, antiWindup: true, dOn: 'pv' as const, Td: 0 };

export const PRESETS: Preset[] = [
  {
    id: 'lesson', label: '레슨 공정', sub: 'IN16·IN17 예제 · K 0.8 · τ 60 s · θ 20 s',
    proc: { K: 0.8, tau: 60, theta: 20 },
    ctrl: { ...base, mode: 'pi', Kc: 0.94, Ti: 60 },
    spStep: 10, dist: -10,
    ranges: { K: [0.1, 3, 0.05], tau: [5, 300, 1], theta: [0, 120, 1], Kc: [0.05, 10, 0.01], Ti: [2, 300, 1], Td: [0, 60, 0.5], gap: [0, 20, 0.5] },
    note: 'IN16 풀이 ① 의 계단 시험 숫자예요. 처음 값은 보수적 람다(λ = τ) PI: Kc 0.94, Ti 60 s.',
  },
  {
    id: 'heater', label: '히터 온도', sub: '히팅 재킷 · 0–100 °C 스팬이면 1 % = 1 °C',
    proc: { K: 0.5, tau: 180, theta: 10 },
    ctrl: { ...base, mode: 'onoff', Kc: 4, Ti: 180, Td: 10 },
    spStep: 10, dist: -10,
    ranges: { K: [0.1, 2, 0.05], tau: [20, 900, 5], theta: [0, 120, 1], Kc: [0.1, 20, 0.1], Ti: [5, 900, 5], Td: [0, 120, 1], gap: [0, 20, 0.5] },
    note: '설명용 숫자예요. 출력 0 % 면 25 °C, 100 % 면 75 °C 로 가라앉는 히터(끝 온도가 SV 보다 넉넉히 높게, TH19). SV 50 → 60 °C, 간격 4 °C → 58 °C 켬·62 °C 끔(IN14). 외란 −10 % = 바람·보온 손상으로 열손실이 늘어난 것.',
  },
  {
    id: 'flow', label: '유량 루프', sub: 'MFC·제어 밸브 · 빠르다',
    proc: { K: 1, tau: 2, theta: 0.3 },
    ctrl: { ...base, mode: 'pi', Kc: 0.8, Ti: 2 },
    spStep: 10, dist: -10,
    ranges: { K: [0.1, 3, 0.05], tau: [0.2, 20, 0.1], theta: [0, 5, 0.05], Kc: [0.05, 5, 0.01], Ti: [0.1, 20, 0.1], Td: [0, 5, 0.05], gap: [0, 20, 0.5] },
    note: '설명용 숫자예요. 유량은 몇 초 안에 따라오는 빠른 고리라 흔히 Kc 를 1 아래로, Ti 를 τ 만큼 짧게 쓴 PI 예요 — 람다 λ ≈ τ 근처. D 는 잡음 때문에 잘 안 써요. 외란 −10 % = 공급 압력이 떨어진 것.',
  },
  {
    id: 'level', label: '레벨', sub: '탱크 수위 · 느리다 · P 만도 흔함',
    proc: { K: 3, tau: 400, theta: 5 },
    ctrl: { ...base, mode: 'p', Kc: 2, Ti: 400 },
    spStep: 10, dist: -5,
    ranges: { K: [0.1, 5, 0.1], tau: [30, 1500, 10], theta: [0, 120, 1], Kc: [0.05, 20, 0.05], Ti: [10, 2000, 10], Td: [0, 200, 1], gap: [0, 20, 0.5] },
    note: '설명용 숫자예요. 실제 수위는 «쌓이는»(적분형) 공정에 가까워요 — 여기선 τ 가 긴 1차 지연으로 어림했어요. 수위는 범위 안에만 있으면 되는 일이 많아 P 만 쓰기도 해요. 외란 −5 % = 소비(블로우다운)가 늘어난 것.',
  },
];

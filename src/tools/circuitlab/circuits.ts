// 회로 실험실 — 멀티미터 탭의 프리셋 회로. 숫자는 EL03·EL05·EL18·EL30 레슨 그대로(circuit.test.ts 가 대조).
// 좌표는 SVG viewBox 360 × 220 기준. 요소는 두 노드 사이 직선 위에 그린다.
import type { Circuit } from './circuit';

/** EL03 직렬: 24 V, 10·20·30 Ω → 0.4 A, 4·8·12 V */
const series: Circuit = {
  id: 'series', name: '직렬 저항', sub: 'EL03 · 24 V, 10·20·30 Ω', ground: 'N', red: 'A', black: 'N',
  nodes: [
    { id: 'P', x: 30, y: 40, label: 'P' }, { id: 'A', x: 165, y: 40, label: 'A' }, { id: 'B', x: 320, y: 40, label: 'B' },
    { id: 'C', x: 320, y: 190, label: 'C' }, { id: 'N', x: 30, y: 190, label: 'N' },
  ],
  els: [
    { id: 'V1', kind: 'src', a: 'P', b: 'N', value: 24, label: '24 V' },
    { id: 'R1', kind: 'r', a: 'P', b: 'A', value: 10, label: 'R1 10 Ω' },
    { id: 'R2', kind: 'r', a: 'A', b: 'B', value: 20, label: 'R2 20 Ω' },
    { id: 'R3', kind: 'r', a: 'B', b: 'C', value: 30, label: 'R3 30 Ω' },
    { id: 'w1', kind: 'wire', a: 'C', b: 'N' },
  ],
  faults: [
    { id: 'R2o', el: 'R2', kind: 'open', label: 'R2 끊김', why: '직렬은 한 곳만 끊겨도 전류가 0 — 끊긴 R2 양 끝에 전원 전압 24 V 가 다 걸려요.' },
    { id: 'R3s', el: 'R3', kind: 'short', label: 'R3 단락', why: '30 Ω 이 0 이 되면 전류 24 ÷ 30 = 0.8 A, R1·R2 에 8·16 V 로 커져요.' },
  ],
  note: '검은 리드를 N(0 V)에 두고 빨간 리드로 P → A → B → C 를 짚으면 24 → 20 → 12 → 0 V. 두 점 사이가 그 저항의 전압이에요(4·8·12 V).',
};

/** EL03 병렬 히터: 32 Ω 두 개 = 16 Ω, 하나 끊기면 32 Ω — 220 V 전원 회로라 전원을 끄고 Ω 만 */
const heater: Circuit = {
  id: 'heater', name: '병렬 히터(Ω)', sub: 'EL03 · 32 Ω ∥ 32 Ω', ground: 'N', red: 'A', black: 'B', ohmOnly: true,
  nodes: [
    { id: 'P', x: 30, y: 40, label: 'L' }, { id: 'A', x: 170, y: 40, label: 'A' }, { id: 'C', x: 310, y: 40, label: 'C' },
    { id: 'D', x: 310, y: 190, label: 'D' }, { id: 'B', x: 170, y: 190, label: 'B' }, { id: 'N', x: 30, y: 190, label: 'N' },
  ],
  els: [
    { id: 'V1', kind: 'src', a: 'P', b: 'N', value: 220, label: '220 V~ (꺼짐)' },
    { id: 'w1', kind: 'wire', a: 'P', b: 'A' },
    { id: 'w2', kind: 'wire', a: 'A', b: 'C' },
    { id: 'H1', kind: 'r', a: 'A', b: 'B', value: 32, label: 'H1 32 Ω' },
    { id: 'H2', kind: 'r', a: 'C', b: 'D', value: 32, label: 'H2 32 Ω' },
    { id: 'w3', kind: 'wire', a: 'D', b: 'B' },
    { id: 'w4', kind: 'wire', a: 'B', b: 'N' },
  ],
  faults: [
    { id: 'H1o', el: 'H1', kind: 'open', label: 'H1 소자 끊김', why: '병렬 한쪽이 끊기면 OL 이 아니라 «16 → 32 Ω» 두 배로 보여요. A–B 에서 재면 남은 H2 를 거쳐 돌아오니까요.' },
    { id: 'H2o', el: 'H2', kind: 'open', label: 'H2 소자 끊김', why: '같은 32 Ω 이 나와요. 어느 쪽인지는 소자 한 끝(전선)을 풀고 따로 재야 갈려요.' },
  ],
  note: '전원 회로는 전원을 끄고(LOTO·검전) Ω 으로만 재요 — 이 화면도 전압 측정을 막아 두었어요. 정상 16 Ω(32 ∥ 32).',
};

/** EL03 휘트스톤 브리지: R1 = R2 = 100 Ω, R3 = 138.5 Ω, Rx = Pt100 → 100 °C 에서 평형 */
const bridge: Circuit = {
  id: 'bridge', name: '휘트스톤 브리지', sub: 'EL03 · Pt100 100 °C 평형', ground: 'N', red: 'R', black: 'L',
  nodes: [
    { id: 'P', x: 30, y: 30, label: 'P' }, { id: 'T1', x: 140, y: 30, label: 'T' }, { id: 'T2', x: 300, y: 30 },
    { id: 'L', x: 140, y: 110, label: 'L' }, { id: 'R', x: 300, y: 110, label: 'R' },
    { id: 'B1', x: 140, y: 190 }, { id: 'B2', x: 300, y: 190 }, { id: 'N', x: 30, y: 190, label: 'N' },
  ],
  els: [
    { id: 'V1', kind: 'src', a: 'P', b: 'N', value: 10, label: '10 V' },
    { id: 'w1', kind: 'wire', a: 'P', b: 'T1' }, { id: 'w2', kind: 'wire', a: 'T1', b: 'T2' },
    { id: 'R1', kind: 'r', a: 'T1', b: 'L', value: 100, label: 'R1 100 Ω' },
    { id: 'R2', kind: 'r', a: 'T2', b: 'R', value: 100, label: 'R2 100 Ω' },
    { id: 'R3', kind: 'r', a: 'L', b: 'B1', value: 138.5, label: 'R3 138.5 Ω' },
    { id: 'Rx', kind: 'r', a: 'R', b: 'B2', value: 138.5, label: 'Rx Pt100' },
    { id: 'w3', kind: 'wire', a: 'B1', b: 'B2' }, { id: 'w4', kind: 'wire', a: 'B1', b: 'N' },
  ],
  faults: [
    { id: 'Rxo', el: 'Rx', kind: 'open', label: 'Pt100 선 끊김', why: 'Rx 가 끊기면 R 마디가 R2 를 거쳐 10 V 쪽으로 올라가 L–R 사이가 크게 벌어져요 — 온도계는 «범위 밖(상한)»을 보여요.' },
  ],
  note: '검은 리드 L, 빨간 리드 R — 두 가운데 점의 차이가 0 이면 평형(Rx = R2 × R3 ÷ R1). 온도를 바꿔 차이가 생기는 걸 보세요.',
};

/** EL05 마디 해석: 24 V–2 Ω, 12 V–4 Ω, 가운데 4 Ω → V_A = 15 V, 4.5 · −0.75 · 3.75 A */
const nodal: Circuit = {
  id: 'nodal', name: '전원 둘 (마디 해석)', sub: 'EL05 · V_A = 15 V', ground: 'N', red: 'A', black: 'N',
  nodes: [
    { id: 'P1', x: 30, y: 40, label: 'P1' }, { id: 'A', x: 180, y: 40, label: 'A' }, { id: 'P2', x: 330, y: 40, label: 'P2' },
    { id: 'N', x: 30, y: 190, label: 'N' }, { id: 'B', x: 180, y: 190, label: 'B' }, { id: 'N2', x: 330, y: 190 },
  ],
  els: [
    { id: 'V1', kind: 'src', a: 'P1', b: 'N', value: 24, label: '24 V' },
    { id: 'V2', kind: 'src', a: 'P2', b: 'N2', value: 12, label: '12 V' },
    { id: 'R1', kind: 'r', a: 'P1', b: 'A', value: 2, label: 'R1 2 Ω' },
    { id: 'R2', kind: 'r', a: 'P2', b: 'A', value: 4, label: 'R2 4 Ω' },
    { id: 'R3', kind: 'r', a: 'A', b: 'B', value: 4, label: 'R3 4 Ω' },
    { id: 'w1', kind: 'wire', a: 'N', b: 'B' }, { id: 'w2', kind: 'wire', a: 'B', b: 'N2' },
  ],
  faults: [
    { id: 'R2o', el: 'R2', kind: 'open', label: 'R2 끊김', why: '12 V 쪽이 빠지면 24 V 를 2 Ω·4 Ω 이 나눠 V_A = 24 × 4 ÷ 6 = 16 V.' },
  ],
  note: '클램프로 R1·R2·R3 전류를 재면 4.5 A 가 들어와 3.75 A 는 R3 로, 0.75 A 는 12 V 전원 쪽으로 거꾸로 흘러요(4.5 − 0.75 = 3.75 — KCL).',
};

/** 24 V 제어 회로: F1 1 A → S1 → 램프 H1(24 V 0.1 A = 240 Ω) ∥ 릴레이 코일 K1(25 mA = 960 Ω) → 0 V */
const control: Circuit = {
  id: 'control', name: '24 V 제어 회로', sub: '퓨즈·스위치·램프·릴레이 — 고장 찾기', ground: 'N', red: 'B', black: 'N',
  nodes: [
    { id: 'P', x: 30, y: 40, label: 'P' }, { id: 'A', x: 120, y: 40, label: 'A' }, { id: 'B', x: 205, y: 40, label: 'B' },
    { id: 'C', x: 320, y: 40, label: 'C' }, { id: 'E', x: 320, y: 190, label: 'E' }, { id: 'D', x: 205, y: 190, label: 'D' },
    { id: 'N', x: 30, y: 190, label: 'N' },
  ],
  els: [
    { id: 'V1', kind: 'src', a: 'P', b: 'N', value: 24, label: '24 V' },
    { id: 'F1', kind: 'fuse', a: 'P', b: 'A', value: 1, label: 'F1 1 A' },
    { id: 'S1', kind: 'sw', a: 'A', b: 'B', label: 'S1' },
    { id: 'w1', kind: 'wire', a: 'B', b: 'C' },
    { id: 'H1', kind: 'lamp', a: 'B', b: 'D', value: 240, rated: 0.1, label: 'H1 램프', side: 'left' },
    { id: 'K1', kind: 'coil', a: 'C', b: 'E', value: 960, rated: 0.025, label: 'K1 코일' },
    { id: 'w3', kind: 'wire', a: 'E', b: 'D' },
    { id: 'w2', kind: 'wire', a: 'D', b: 'N' },
  ],
  faults: [
    { id: 'F1o', el: 'F1', kind: 'open', label: 'F1 퓨즈 끊김(단락 없음)', why: 'F1 양 끝(P–A) 전압이 24 V 로 보이고, 전원을 끄고 재면 램프 쪽은 정상 저항(약 192 Ω) — 퓨즈만 갈면 돼요. 그래도 왜 끊겼는지 기록은 남겨요.' },
    { id: 'H1s', el: 'H1', kind: 'short', label: 'H1 램프 단락 → 퓨즈 끊김', why: '퓨즈가 끊긴 건 결과예요. 전원을 끄고 B–D 를 재면 0 Ω 근처(정상 약 192 Ω) — 단락을 고치지 않고 퓨즈만 갈면 또 끊어져요.' },
    { id: 'H1o', el: 'H1', kind: 'open', label: 'H1 램프 끊김', why: '릴레이는 붙는데 램프만 꺼져요. B–D 사이 24 V 가 있는데 안 켜지면 램프 자체(또는 소켓)예요.' },
    { id: 'K1o', el: 'K1', kind: 'open', label: 'K1 코일 끊김', why: '램프는 켜지고 릴레이만 안 붙어요. C 는 24 V, E 는 0 V — 코일 양 끝에 전압이 다 걸리는데 전류가 없으면 코일이 끊긴 거예요.' },
    { id: 'w1o', el: 'w1', kind: 'open', label: 'B–C 전선 끊김', why: 'C 를 짚으면 0 V 근처 — 위쪽 전선이 끊겼어요. 코일 양 끝(C–E) 전압도 0 V.' },
    { id: 'w3o', el: 'w3', kind: 'open', label: 'E–D 0 V 선 끊김', why: '코일 아래 E 를 0 V 기준으로 재면 0 V 가 아니라 24 V 근처 — 돌아오는 길(0 V 공통선)이 끊긴 표시예요(EL05).' },
    { id: 'w2o', el: 'w2', kind: 'open', label: 'D–N 0 V 공통선 끊김', why: '램프·릴레이 모두 꺼지는데 P·A·B 는 24 V, D·E 도 24 V 근처 — 돌아갈 0 V 가 없어요. 퓨즈는 멀쩡해요.' },
    { id: 'S1o', el: 'S1', kind: 'open', label: 'S1 접점 안 닫힘', why: '눌러도 A 는 24 V, B 는 0 V 근처 — 스위치 양 끝(A–B)에 24 V 가 걸려 있으면 그 접점이 열려 있어요.' },
  ],
  note: '정상: S1 을 누르면 램프가 켜지고 릴레이가 붙어요. 고장이 나면 «어디까지 24 V 가 오나»를 따라가거나, 전원을 끄고 Ω 으로 구간을 나눠 재요.',
};

/** EL30 풀이 ②(다): 직렬 접점 8개 인터록 → 반분법 최대 3번 */
const chain: Circuit = {
  id: 'chain', name: '인터록 접점 8개', sub: 'EL30 · 반분법 log₂ 8 = 3번', ground: 'N', red: 'n4', black: 'N',
  nodes: [
    { id: 'P', x: 20, y: 35, label: 'P' }, { id: 'A', x: 70, y: 35, label: 'A' },
    { id: 'n1', x: 140, y: 35, label: '1' }, { id: 'n2', x: 210, y: 35, label: '2' }, { id: 'n3', x: 280, y: 35, label: '3' },
    { id: 'n4', x: 340, y: 35, label: '4' }, { id: 'n5', x: 340, y: 115, label: '5' },
    { id: 'n6', x: 280, y: 115, label: '6' }, { id: 'n7', x: 210, y: 115, label: '7' }, { id: 'n8', x: 140, y: 115, label: '8' },
    { id: 'n9', x: 70, y: 115, label: '9' }, { id: 'M', x: 70, y: 195, label: 'M' }, { id: 'N', x: 20, y: 195, label: 'N' },
  ],
  els: [
    { id: 'V1', kind: 'src', a: 'P', b: 'N', value: 24, label: '24 V' },
    { id: 'F1', kind: 'fuse', a: 'P', b: 'A', value: 1, label: 'F1' },
    { id: 'c1', kind: 'contact', a: 'A', b: 'n1', label: 'c1' },
    { id: 'c2', kind: 'contact', a: 'n1', b: 'n2', label: 'c2' },
    { id: 'c3', kind: 'contact', a: 'n2', b: 'n3', label: 'c3' },
    { id: 'c4', kind: 'contact', a: 'n3', b: 'n4', label: 'c4' },
    { id: 'c5', kind: 'contact', a: 'n4', b: 'n5', label: 'c5' },
    { id: 'c6', kind: 'contact', a: 'n5', b: 'n6', label: 'c6' },
    { id: 'c7', kind: 'contact', a: 'n6', b: 'n7', label: 'c7' },
    { id: 'c8', kind: 'contact', a: 'n7', b: 'n8', label: 'c8' },
    { id: 'w1', kind: 'wire', a: 'n8', b: 'n9' },
    { id: 'K1', kind: 'coil', a: 'n9', b: 'M', value: 960, rated: 0.025, label: 'K1' },
    { id: 'w2', kind: 'wire', a: 'M', b: 'N' },
  ],
  faults: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'].map((c) => ({
    id: `${c}o`, el: c, kind: 'open' as const, label: `${c} 접점 열림`,
    why: `24 V 가 ${c} 앞까지만 와요. 가운데(4)부터 재고, 남은 절반의 가운데를 또 재면 8 → 4 → 2 → 1, 최대 3번에 찾아요.`,
  })),
  note: '인터록 접점 8개가 직렬이라 하나만 열려도 K1 이 안 붙어요. 끝에서부터 하나씩(최대 8번) 말고 가운데부터 재 보세요(반분법).',
};

export const CIRCUITS: readonly Circuit[] = [control, chain, series, heater, bridge, nodal];

/** Pt100 어림(EL03): R = 100 × (1 + 0.00385 × t) — 1 °C 에 0.385 Ω */
export const pt100 = (tC: number) => 100 * (1 + 0.00385 * tC);

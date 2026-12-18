// LOTO 지점 찾기 — 연습용 가상 스크러버 한 장(그림 자리·정답표) + 잔류 에너지 계산(SF04 공식·풀이).
// 정답표는 SF04 현장 카드(순환 펌프 교체)·전문 카드(스크러버 LOTO 절차서에 들어갈 것)·SF01/SF12(탱크 내부 진입)에서 왔다.
// 태그는 pnid 장비 지도(DR13 가상 P&ID)와 같은 글자를 쓰되, 이 연습에만 있는 수동 밸브·차단기는 연습용 태그다.
// «실제 잠금 지점과 순서는 사이트 절차서가 우선» — 이 표는 생각 연습이지 그 장비의 절차서가 아니다.

export type PointKind = 'elec' | 'gas' | 'water' | 'chem' | 'proc' | 'control';
export const KIND_LABEL: Record<PointKind, string> = {
  elec: '전기', gas: '가스', water: '물', chem: '약품', proc: '공정 배기', control: '제어(차단 아님)',
};

export interface LotoPoint {
  id: string;
  name: string;
  kind: PointKind;
  /** 잠글 때 상태 — 닫고 잠금 / 열어서 빼고 잠금 */
  how: string;
  /** 그림 속 자리(viewBox 360 × 430) */
  x: number; y: number;
  /** 함정 — 제어 장치라 에너지 차단 장치가 아니다 */
  trap?: string;
}

export const POINTS: readonly LotoPoint[] = [
  { id: 'HV-005', name: 'LNG 수동 차단 밸브', kind: 'gas', how: '닫고 잠금·표지', x: 34, y: 40 },
  { id: 'XV-001A', name: '연료 자동 차단 밸브', kind: 'control', how: '—', x: 92, y: 40,
    trap: '자동 차단 밸브는 PLC·인터록 신호로 다시 열릴 수 있는 «제어» 장치예요. 잠글 곳은 손으로 닫고 자물쇠를 거는 수동 밸브(HV-005)예요.' },
  { id: 'XV-002', name: '연료 벤트(블리드) 밸브', kind: 'gas', how: '열어서 사이의 가스를 안전한 곳으로 빼고, 열린 채 둠', x: 128, y: 18 },
  { id: 'HV-401', name: 'O2/CDA 수동 차단 밸브', kind: 'gas', how: '닫고 잠금·표지', x: 34, y: 78 },
  { id: 'HV-402', name: 'N2 수동 차단 밸브', kind: 'gas', how: '닫고 잠금·표지', x: 34, y: 116 },
  { id: 'XV-010', name: '인렛 차단 밸브(공정 배기 입구)', kind: 'proc', how: '공정 장비 측과 함께 닫고 잠금', x: 300, y: 22 },
  { id: 'CB-IGN', name: '점화 변압기 차단기', kind: 'elec', how: '내리고 잠금·표지 → 검전', x: 300, y: 196 },
  { id: 'CB-P301', name: '순환 펌프 차단기', kind: 'elec', how: '내리고 잠금·표지 → (인버터면 대기 시간) → 검전', x: 300, y: 232 },
  { id: 'CB-P302', name: '약품(NaOH) 펌프 차단기', kind: 'elec', how: '내리고 잠금·표지', x: 300, y: 268 },
  { id: 'ESD', name: '비상 정지 버튼', kind: 'control', how: '—', x: 300, y: 312,
    trap: '비상 정지는 «멈추는 제어»예요. 누가 풀면 다시 살아나고, 전원은 그대로 남아요. 에너지 차단이 아니에요(SF04 실패 유형 5).' },
  { id: 'HMI', name: '제어 화면 «정지»', kind: 'control', how: '—', x: 300, y: 350,
    trap: 'PLC 정지·화면 정지는 제어일 뿐이에요. 프로그램·자동 연동이 다시 켤 수 있어요.' },
  { id: 'LV-301', name: '보충수 밸브', kind: 'water', how: '닫고 잠금', x: 40, y: 236 },
  { id: 'LSLL-301', name: '탱크 저수위 스위치(인터록)', kind: 'control', how: '—', x: 150, y: 300,
    trap: '인터록은 «조건이 안 맞으면 멈추는» 자동 방어예요. 사람을 지키는 잠금이 아니에요 — 인터록만 믿는 것도 실패 유형이에요.' },
  { id: 'XV-303', name: '탱크 배수 밸브', kind: 'water', how: '열어서 비우고 열린 채 둠', x: 70, y: 400 },
  { id: 'HV-300', name: '펌프 흡입 밸브', kind: 'water', how: '닫고 잠금', x: 176, y: 372 },
  { id: 'HV-302', name: '약품 주입 밸브', kind: 'chem', how: '닫고 잠금', x: 168, y: 412 },
  { id: 'DV-301', name: '펌프 몸통 배수 밸브', kind: 'water', how: '열어서 갇힌 물을 빼고 압력 0 확인', x: 222, y: 412 },
  { id: 'HV-301', name: '펌프 토출 밸브', kind: 'water', how: '닫고 잠금', x: 262, y: 300 },
];

export type ScenarioId = 'pump' | 'burner' | 'tank';
export interface Scenario {
  id: ScenarioId;
  title: string;
  lesson: string;
  /** 꼭 잠가야(또는 열어 빼야) 하는 자리 */
  need: string[];
  /** 잠근 뒤 «0 임을 확인»할 것 */
  verify: string[];
  /** 자리마다 왜 필요한가(need 에 있는 것) */
  why: Record<string, string>;
}

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'pump', title: '순환 펌프 P-301 교체', lesson: 'SF04',
    need: ['CB-P301', 'HV-300', 'HV-301', 'DV-301', 'CB-P302', 'HV-302'],
    why: {
      'CB-P301': '펌프 모터의 전기. 수위 연동이 있어도 잠근 차단기 아래라 못 켜지게.',
      'HV-300': '탱크 물높이가 흡입 쪽을 누르고 있어요.',
      'HV-301': '토출 배관(퀜치 쪽)의 물이 거꾸로 와요.',
      'DV-301': '두 밸브 사이에 갇힌 물·잔압을 빼야 0 이에요.',
      'CB-P302': '약품 주입 펌프가 흡입 배관으로 약품을 넣어요.',
      'HV-302': '약품 라인 자체도 막아요(펌프만 끄면 수두로 새요).',
    },
    verify: [
      '검전기로 전압 0, 기동 시도 → 안 움직이면 스위치를 다시 «꺼짐»',
      '인버터 구동이면 표시된 대기 시간을 지킨 뒤 검전(아래 잔류 에너지 계산)',
      '배수 밸브에서 더 안 나오고 압력계 0, 세정수 pH 확인(산·알칼리)',
      '뜨거우면 식을 때까지',
    ],
  },
  {
    id: 'burner', title: '버너 점검 — 반응실 덮개 열기', lesson: 'SF04',
    need: ['HV-005', 'XV-002', 'HV-401', 'HV-402', 'CB-IGN', 'XV-010'],
    why: {
      'HV-005': '연료(LNG). 자동 차단 밸브가 아니라 수동 밸브를 잠가요.',
      'XV-002': '닫힌 밸브 사이에 갇힌 가스를 빼는 블리드 — 열린 채로 둬요(이중 차단과 블리드).',
      'HV-401': 'O2/CDA — 산소 부화, 공압.',
      'HV-402': 'N2 — 덮개를 연 얼굴 앞으로 나오면 질식.',
      'CB-IGN': '점화용 고전압.',
      'XV-010': '공정 장비에서 오는 배기 입구 — 공정 장비 측과 함께 막을 곳·순서를 정해요.',
    },
    verify: [
      '벤트로 압력 0, 남은 가스는 N2 로 퍼지하고 %LEL·독성 가스 측정(L34)',
      '반응실이 식었는지 온도 확인',
      '점화 회로 검전',
      '공정 장비 담당과 누가 잠그고 누가 최종 해제하나 확인',
    ],
  },
  {
    id: 'tank', title: '순환수 탱크 내부 청소(진입)', lesson: 'SF12',
    need: ['CB-P301', 'CB-P302', 'HV-302', 'LV-301', 'XV-303', 'HV-402', 'XV-010'],
    why: {
      'CB-P301': '안에 사람이 있을 때 펌프가 돌면 안 돼요.',
      'CB-P302': '약품이 탱크로 들어오지 않게.',
      'HV-302': '약품 라인도 막아요.',
      'LV-301': '보충수가 들어와 물이 차오르지 않게.',
      'XV-303': '먼저 비우고, 열린 채로 둬요.',
      'HV-402': 'N2 퍼지 라인 — SF01·SF12 의 질식 위험이 바로 이것이에요.',
      'XV-010': '공정 배기가 장비로 들어오지 않게 — 공정 장비 측과 함께.',
    },
    verify: [
      '진입 전 산소·가연성·독성 세 가지 측정(SF12)',
      '강제 환기 계속 + 감시인 + 구조 장비',
      '밀폐 공간 작업 허가(SF13)',
    ],
  },
];

export type Mark = 'hit' | 'miss' | 'trap' | 'extra';
export interface LotoResult {
  marks: Record<string, Mark>;
  hits: number; need: number; traps: number; extras: number;
  /** 빠뜨림 0 · 함정 0 */
  pass: boolean;
}

export function gradeLoto(sc: Scenario, picked: ReadonlySet<string>): LotoResult {
  const marks: Record<string, Mark> = {};
  let hits = 0, traps = 0, extras = 0;
  for (const p of POINTS) {
    const need = sc.need.includes(p.id), on = picked.has(p.id);
    if (need) { marks[p.id] = on ? 'hit' : 'miss'; if (on) hits++; }
    else if (on) { if (p.trap) { marks[p.id] = 'trap'; traps++; } else { marks[p.id] = 'extra'; extras++; } }
  }
  return { marks, hits, need: sc.need.length, traps, extras, pass: hits === sc.need.length && traps === 0 };
}

// ── 잔류 에너지(SF04 공식 카드·풀이 ①②) ───────────────────────────
export const G0 = 9.807; // m/s² — 레슨이 쓰는 값

/** 공압 실린더 F = P × A. P 게이지압 MPa, 안지름 mm */
export function cylinderForce(pMPa: number, dMm: number) {
  const d = dMm / 1000;
  const area = (Math.PI * d * d) / 4;
  const force = pMPa * 1e6 * area;
  return { area, force, kgf: force / G0 };
}

/** 커패시터 에너지 ½CV² — C µF, V 볼트 → J */
export function capEnergy(cMicroF: number, v: number): number {
  return 0.5 * cMicroF * 1e-6 * v * v;
}

/** 방전 시간 t = RC × ln(V0 / V) — R kΩ, C µF → s */
export function dischargeTime(rKOhm: number, cMicroF: number, v0: number, v: number) {
  const tau = rKOhm * 1e3 * cMicroF * 1e-6;
  return { tau, t: tau * Math.log(v0 / v) };
}

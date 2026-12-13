// 래더 연습 회로 — 레슨(EL21–EL24 · DR08–DR09)에 나온 회로를 그대로 옮긴 것. 화면은 이 표만 읽는다.
import { a, b, par, ser, up, type Addr, type Program } from './ladder';

export interface InputDev {
  addr: Addr;
  name: string;
  /** push = 누르는 동안만(모멘터리) · switch = 켜 두면 그대로(토글) */
  kind: 'push' | 'switch';
  /** 실물 접점 배선: NO(a, 누르면 닫힘) · NC(b, 누르면 열림 — 평소 단자에 24 V) */
  wiring: 'NO' | 'NC';
  /** 스위치일 때 «동작» 쪽 이름(예: 흐름 있음) */
  onText?: string;
  offText?: string;
  /** 처음 상태(스위치) */
  initial?: boolean;
}
export interface OutputDev { addr: Addr; name: string; kind: 'lamp' | 'motor' | 'valve' | 'alarm' }

export interface Variant { id: string; label: string; program: Program; note: string }

export interface Exercise {
  id: string;
  no: number;
  title: string;
  goal: string;
  inputs: InputDev[];
  outputs: OutputDev[];
  /** 메모리 칸 이름(화면 이름표) */
  names: Record<Addr, string>;
  program: Program;
  /** 같은 화면에서 바꿔 보는 다른 프로그램(엣지 없이 · OUT 만 · 이중 코일 등) */
  variants?: Variant[];
  /** 동시에 켜지면 안 되는 출력 쌍 — 켜지면 경고(정역 단락) */
  forbidden?: [Addr, Addr][];
  /** 인터록 접점(id) — a·b 바꾸기 대상에서 빼고, «빼면?» 모의 실험으로만 다룬다 */
  interlockIds?: string[];
  /** 할 일 */
  tasks: string[];
  /** 볼 것 */
  observe: string[];
  /** 이 회로의 전제(가상·단순화) */
  premise: string;
  lessons: { id: string; title: string }[];
  /** 처음부터 멈춤(한 스캔씩)으로 연다 */
  stepFirst?: boolean;
}

export const EXERCISES: Exercise[] = [
  {
    id: 'selfhold', no: 1, title: '기동/정지 자기유지',
    goal: '기동 버튼을 떼도 운전이 이어지고, 정지를 누르면 멈춰요.',
    inputs: [
      { addr: 'X0', name: '기동', kind: 'push', wiring: 'NO' },
      { addr: 'X1', name: '정지', kind: 'push', wiring: 'NC' },
    ],
    outputs: [{ addr: 'Y0', name: '운전', kind: 'motor' }],
    names: { X0: '기동', X1: '정지', Y0: '운전' },
    program: {
      rungs: [
        { cond: ser(par(a('X0'), a('Y0')), a('X1')), coil: { op: 'OUT', addr: 'Y0' }, note: '운전 = (기동 + 운전) · 정지 입력' },
      ],
    },
    tasks: [
      '기동을 눌렀다 떼 보세요. 운전이 그대로 남아요(자기유지).',
      '정지를 눌러 멈춘 뒤, 기동에 «고정»을 걸고(누른 채로) 정지를 눌러 보세요.',
      '운전 중에 «정전 → 복전»을 눌러 보세요.',
      '«접점 바꿔 보기»로 정지(X1) 접점을 b 명령으로 바꿔 보세요.',
    ],
    observe: [
      '정지 버튼은 실물이 b 접점이라, 안 누르면 입력 X1 이 켜져 있어요. 그래서 프로그램은 a 접점 명령으로 읽어요.',
      '기동을 누른 채로 정지를 눌러도 멈춰요 — 정지 우선.',
      '복전 뒤엔 저절로 돌지 않아요. 다시 기동해야 해요(재기동 방지).',
      '정지를 b 명령으로 바꾸면 평소 늘 거짓이 되어 기동이 안 돼요(EL24 함정).',
    ],
    premise: '가상 회로예요. 실제 정지·비상정지 회로는 사이트 도면과 절차가 정본이에요.',
    lessons: [
      { id: 'DR08', title: '전기 기호 — IEC·ANSI·JIS' },
      { id: 'DR09', title: '시퀀스(래더) 도면 읽기' },
      { id: 'EL21', title: '릴레이·접점·자기유지·인터록' },
      { id: 'EL24', title: '래더 프로그래밍' },
    ],
  },
  {
    id: 'interlock', no: 2, title: '정역 인터록',
    goal: '정회전과 역회전은 동시에 켜지면 안 돼요. 서로의 b 접점이 막아요.',
    inputs: [
      { addr: 'X0', name: '정회전 기동', kind: 'push', wiring: 'NO' },
      { addr: 'X1', name: '역회전 기동', kind: 'push', wiring: 'NO' },
      { addr: 'X2', name: '정지', kind: 'push', wiring: 'NC' },
    ],
    outputs: [
      { addr: 'Y0', name: '정회전 접촉기', kind: 'motor' },
      { addr: 'Y1', name: '역회전 접촉기', kind: 'motor' },
    ],
    names: { X0: '정 기동', X1: '역 기동', X2: '정지', Y0: '정회전', Y1: '역회전' },
    program: {
      rungs: [
        { cond: ser(par(a('X0'), a('Y0')), a('X2'), b('Y1')), coil: { op: 'OUT', addr: 'Y0' }, note: '정회전 — 역회전 b 접점이 인터록' },
        { cond: ser(par(a('X1'), a('Y1')), a('X2'), b('Y0')), coil: { op: 'OUT', addr: 'Y1' }, note: '역회전 — 정회전 b 접점이 인터록' },
      ],
    },
    forbidden: [['Y0', 'Y1']],
    interlockIds: ['r0.2', 'r1.2'],
    tasks: [
      '정회전을 기동한 뒤 역회전 기동을 눌러 보세요.',
      '방향을 바꾸려면: 정지 → 역회전 기동.',
      '멈춤 상태에서 «한 스캔씩»으로 두고, 두 기동에 «고정»을 건 뒤 한 스캔을 돌려 보세요.',
      '«인터록을 빼면?» 모의 실험을 켜고 같은 일을 해 보세요.',
    ],
    observe: [
      '한쪽이 켜져 있으면 다른 쪽 줄의 b 접점이 열려 있어요 — 먼저 켜진 쪽이 이겨요(선입력 우선).',
      '같은 스캔에 둘 다 눌리면 위 줄(정회전)이 먼저 풀려 이겨요. 아래 줄은 같은 스캔 안에서 이미 바뀐 Y0 를 봐요.',
      '인터록을 빼면 둘이 함께 켜져요. 실물이라면 두 상이 바로 단락돼요. 그래서 인터록이 있어요.',
      'PLC 프로그램 인터록만으로는 모자라요. 실물에선 접촉기 b 접점·기계적 인터록을 같이 둬요(EL24).',
    ],
    premise: '«빼면?»은 화면 속 모의 실험일 뿐이에요. 실물에서 인터록을 점퍼로 잇는 건 바이패스예요 — 허가 절차 없이 하지 않아요(SF11).',
    lessons: [
      { id: 'EL21', title: '릴레이·접점·자기유지·인터록' },
      { id: 'EL24', title: '래더 프로그래밍' },
    ],
  },
  {
    id: 'purge', no: 3, title: '한시 동작 — 퍼지 타이머',
    goal: '공기 흐름이 30 s 이어져야 연료 밸브가 열려요. 끊기면 처음부터 다시 세요.',
    inputs: [
      { addr: 'X0', name: '기동', kind: 'push', wiring: 'NO' },
      { addr: 'X1', name: '정지', kind: 'push', wiring: 'NC' },
      { addr: 'X2', name: '공기 흐름 스위치', kind: 'switch', wiring: 'NO', onText: '흐름 있음', offText: '흐름 없음' },
      { addr: 'X3', name: '과열 스위치', kind: 'switch', wiring: 'NC', onText: '과열', offText: '정상' },
    ],
    outputs: [
      { addr: 'Y0', name: '연료 밸브', kind: 'valve' },
      { addr: 'Y1', name: '운전 램프', kind: 'lamp' },
      { addr: 'Y2', name: '흐름 이상 램프', kind: 'alarm' },
    ],
    names: { X0: '기동', X1: '정지', X2: '공기 흐름', X3: '과열 정상', M0: '운전', T0: '퍼지', Y0: '연료 밸브', Y1: '운전 램프', Y2: '흐름 이상' },
    program: {
      rungs: [
        { cond: ser(par(a('X0'), a('M0')), a('X1')), coil: { op: 'OUT', addr: 'M0' }, note: '운전(자기유지)' },
        { cond: ser(a('M0'), a('X2'), a('X3')), coil: { op: 'TON', addr: 'T0', presetMs: 30_000 }, note: '퍼지 타이머 — 한시 동작 30 s' },
        { cond: a('T0'), coil: { op: 'OUT', addr: 'Y0' }, note: '퍼지 끝 → 연료 밸브' },
        { cond: a('M0'), coil: { op: 'OUT', addr: 'Y1' }, note: '운전 램프' },
        { cond: ser(a('M0'), b('X2')), coil: { op: 'OUT', addr: 'Y2' }, note: '운전 중 흐름 없음 → 이상 램프' },
      ],
    },
    tasks: [
      '기동한 뒤 공기 흐름을 «흐름 있음»으로 켜 보세요. 타이머 막대가 차요.',
      '막대가 반쯤 찼을 때 흐름을 잠깐 껐다 다시 켜 보세요.',
      '연료 밸브가 열린 뒤 «과열»로 바꿔 보세요.',
      '기다리기 지루하면 속도를 ×10 으로.',
    ],
    observe: [
      '켜짐 지연: 조건이 30 s 이어져야 접점이 동작해요. 끊기면 바로 0 으로 돌아가요.',
      '잠깐 끊겨도 30 s 를 처음부터 다시 세요 — DR09 풀이처럼 2 s 끊김이 32 s 차단이 돼요.',
      '과열(b 배선 스위치가 열림)이면 타이머 줄이 끊겨 연료 밸브가 바로 닫혀요.',
    ],
    premise: 'DR09 의 가상 회로를 줄인 것이에요(TR-1 = 30 s). 실제 버너 순서·시간은 인증된 버너 제어기 안에 있고, 일반 PLC 로 대신하지 않아요(EL22).',
    lessons: [
      { id: 'DR09', title: '시퀀스(래더) 도면 읽기' },
      { id: 'EL22', title: '타이머·카운터와 시퀀스 회로 읽기' },
    ],
  },
  {
    id: 'counter', no: 4, title: '카운터 + 리셋',
    goal: '버튼이 눌린 «횟수»를 세다가 5 에 닿으면 램프가 켜져요.',
    inputs: [
      { addr: 'X0', name: '세기 버튼', kind: 'push', wiring: 'NO' },
      { addr: 'X1', name: '리셋 버튼', kind: 'push', wiring: 'NO' },
    ],
    outputs: [{ addr: 'Y0', name: '도달 램프', kind: 'lamp' }],
    names: { X0: '세기', X1: '리셋', C0: '카운터', Y0: '도달' },
    program: {
      rungs: [
        { cond: up('X0'), coil: { op: 'CTU', addr: 'C0', preset: 5 }, note: '상승 엣지마다 +1, 설정 5' },
        { cond: a('X1'), coil: { op: 'RST', addr: 'C0' }, note: '리셋 → 0' },
        { cond: a('C0'), coil: { op: 'OUT', addr: 'Y0' }, note: '설정값 도달 → 램프' },
      ],
    },
    variants: [
      {
        id: 'noedge', label: '엣지 없이(+1 계산 명령)',
        program: {
          rungs: [
            { cond: a('X0'), coil: { op: 'INC', addr: 'C0', preset: 5 }, note: '켜져 있는 스캔마다 +1' },
            { cond: a('X1'), coil: { op: 'RST', addr: 'C0' }, note: '리셋 → 0' },
            { cond: a('C0'), coil: { op: 'OUT', addr: 'Y0' }, note: '설정값 도달 → 램프' },
          ],
        },
        note: '엣지가 없으면 누르고 있는 동안 스캔마다 1씩 올라가요. 스캔 10 ms 에서 0.5 s 누르면 +50(EL24 풀이 ①).',
      },
    ],
    tasks: [
      '세기 버튼을 다섯 번 눌러 보세요. 길게 눌러도 한 번이에요.',
      '리셋을 눌러 0 으로.',
      '«엣지 없이»로 바꾸고 한 번만 꾹 눌러 보세요.',
    ],
    observe: [
      '카운터는 «꺼짐 → 켜짐»으로 바뀌는 순간만 세요. 계속 눌린 것은 한 번이에요.',
      '엣지 없이 짜면 사람에겐 «한 번»이 PLC 에겐 수십 번이에요.',
    ],
    premise: '실제 버튼의 떨림(채터링)은 넣지 않았어요. 실물에선 떨림 때문에 헛셈이 나기도 해요(EL22).',
    lessons: [
      { id: 'EL22', title: '타이머·카운터와 시퀀스 회로 읽기' },
      { id: 'EL24', title: '래더 프로그래밍' },
    ],
  },
  {
    id: 'latch', no: 5, title: '알람 래치 + 확인 버튼',
    goal: '고온이 한 번이라도 뜨면 알람이 남아요. 원인이 사라진 뒤에만 확인으로 꺼져요.',
    inputs: [
      { addr: 'X0', name: '고온 스위치', kind: 'switch', wiring: 'NO', onText: '고온', offText: '정상' },
      { addr: 'X1', name: '확인(리셋)', kind: 'push', wiring: 'NO' },
    ],
    outputs: [{ addr: 'Y0', name: '고온 알람', kind: 'alarm' }],
    names: { X0: '고온', X1: '확인', M0: '알람', Y0: '알람 램프' },
    program: {
      rungs: [
        { cond: a('X0'), coil: { op: 'SET', addr: 'M0' }, note: '고온 → 알람 SET(붙잡기)' },
        { cond: ser(a('X1'), b('X0')), coil: { op: 'RST', addr: 'M0' }, note: '확인 AND 고온 사라짐 → RESET' },
        { cond: a('M0'), coil: { op: 'OUT', addr: 'Y0' }, note: '알람 램프' },
      ],
    },
    variants: [
      {
        id: 'out', label: 'OUT 으로만(래치 없음)',
        program: {
          rungs: [
            { cond: a('X0'), coil: { op: 'OUT', addr: 'M0' }, note: '고온인 동안만 켜짐' },
            { cond: a('M0'), coil: { op: 'OUT', addr: 'Y0' }, note: '알람 램프' },
          ],
        },
        note: '조건이 사라지면 알람도 같이 사라져요. 야간에 잠깐 떴다 사라지면 아침엔 흔적이 없어요(EL24 현장 카드).',
      },
    ],
    tasks: [
      '고온을 켰다가 «정상»으로 돌려 보세요. 알람이 남아요.',
      '고온인 채로 확인을 눌러 보세요.',
      '정상으로 돌린 뒤 확인을 눌러 보세요.',
      '«접점 바꿔 보기»로 리셋 줄의 X0(b)를 a 로 바꾸고, 고온인 채로 확인을 눌러 보세요.',
    ],
    observe: [
      'SET 은 조건이 사라져도 칸을 그대로 둬요. 사람이 확인해야 꺼져요.',
      '원인이 남아 있으면 확인을 눌러도 안 꺼져요(리셋 거부).',
      '같은 스캔에 SET·RESET 이 둘 다 참이면 아래 줄(RESET)이 이겨요 — 고온인데 램프가 꺼지는 위험한 모양이 돼요.',
    ],
    premise: '아날로그 비교·데드밴드(켜짐 120 °C · 꺼짐 118 °C)는 스위치 하나로 줄였어요. 숫자 예는 EL24 풀이 ②.',
    lessons: [
      { id: 'EL24', title: '래더 프로그래밍' },
    ],
  },
  {
    id: 'alternate', no: 6, title: '펌프 교대 운전',
    goal: '운전 요구가 새로 들어올 때마다 1호·2호 펌프가 번갈아 돌아요. 고장 난 쪽은 건너뛰어요.',
    inputs: [
      { addr: 'X0', name: '운전 요구', kind: 'switch', wiring: 'NO', onText: '요구 있음', offText: '요구 없음' },
      { addr: 'X1', name: '1호 고장', kind: 'switch', wiring: 'NO', onText: '고장', offText: '정상' },
      { addr: 'X2', name: '2호 고장', kind: 'switch', wiring: 'NO', onText: '고장', offText: '정상' },
    ],
    outputs: [
      { addr: 'Y0', name: '1호 펌프', kind: 'motor' },
      { addr: 'Y1', name: '2호 펌프', kind: 'motor' },
    ],
    names: { X0: '요구', X1: '1호 고장', X2: '2호 고장', M0: '요구 펄스', M1: '1호 차례', Y0: '1호', Y1: '2호' },
    program: {
      rungs: [
        { cond: up('X0'), coil: { op: 'OUT', addr: 'M0' }, note: '요구가 새로 들어온 스캔만 참(상승 엣지)' },
        { cond: par(ser(a('M0'), b('M1')), ser(b('M0'), a('M1'))), coil: { op: 'OUT', addr: 'M1' }, note: '토글 — 펄스마다 차례가 뒤집힘' },
        { cond: ser(a('X0'), b('X1'), par(a('M1'), a('X2'))), coil: { op: 'OUT', addr: 'Y0' }, note: '1호 = 요구 · 1호 정상 · (1호 차례 + 2호 고장)' },
        { cond: ser(a('X0'), b('X2'), par(b('M1'), a('X1'))), coil: { op: 'OUT', addr: 'Y1' }, note: '2호 = 요구 · 2호 정상 · (2호 차례 + 1호 고장)' },
      ],
    },
    tasks: [
      '운전 요구를 켰다 끄기를 몇 번 해 보세요.',
      '1호 차례일 때 «1호 고장»을 켜 보세요.',
      '«한 스캔씩»으로 요구를 켜고, M0 가 한 스캔만 켜졌다 꺼지는 것을 보세요.',
    ],
    observe: [
      '상승 엣지 펄스 M0 는 딱 한 스캔만 살아 있어요. 그 한 번에 토글 줄이 차례를 뒤집어요.',
      '엣지 없이 토글하면 켜져 있는 동안 스캔마다 뒤집혀 어느 쪽이 될지 알 수 없어요.',
      '고장 난 쪽은 고장 신호(평소 열림)로 건너뛰어요. 두 대 다 고장이면 둘 다 멈춰요.',
    ],
    premise: '교육용으로 줄인 교대 로직이에요. 실제 교대 운전은 운전 시간 균등·기동 빈도 제한(EL16)·수위 조건이 더 붙어요.',
    lessons: [
      { id: 'EL24', title: '래더 프로그래밍' },
      { id: 'EL22', title: '타이머·카운터와 시퀀스 회로 읽기' },
    ],
  },
  {
    id: 'scanorder', no: 7, title: '스캔 순서 — 이중 코일·한 스캔 늦음',
    goal: '래더는 위에서 아래로 한 줄씩 풀려요. 그래서 실물 릴레이에 없던 일이 생겨요.',
    inputs: [
      { addr: 'X0', name: '스위치 A', kind: 'switch', wiring: 'NO', onText: '켬', offText: '끔' },
      { addr: 'X1', name: '스위치 B', kind: 'switch', wiring: 'NO', onText: '켬', offText: '끔' },
      { addr: 'X2', name: '스위치 C', kind: 'switch', wiring: 'NO', onText: '켬', offText: '끔' },
    ],
    outputs: [
      { addr: 'Y0', name: '램프 Y0', kind: 'lamp' },
      { addr: 'Y1', name: '램프 Y1', kind: 'lamp' },
    ],
    names: { X0: 'A', X1: 'B', X2: 'C', M1: '중간 칸', Y0: '램프', Y1: '램프' },
    program: {
      rungs: [
        { cond: a('X0'), coil: { op: 'OUT', addr: 'Y0' }, note: '① Y0 를 A 로 켬' },
        { cond: a('X1'), coil: { op: 'OUT', addr: 'Y0' }, note: '② 같은 Y0 를 B 로 또 OUT — 이중 코일' },
        { cond: a('M1'), coil: { op: 'OUT', addr: 'Y1' }, note: '③ 아래 줄의 M1 을 위에서 읽음' },
        { cond: a('X2'), coil: { op: 'OUT', addr: 'M1' }, note: '④ M1 은 여기서 켜짐' },
      ],
    },
    variants: [
      {
        id: 'fixed', label: '고친 프로그램',
        program: {
          rungs: [
            { cond: par(a('X0'), a('X1')), coil: { op: 'OUT', addr: 'Y0' }, note: '① 한 출력은 한 줄에서 — 조건은 OR 로 모음' },
            { cond: a('X2'), coil: { op: 'OUT', addr: 'M1' }, note: '② M1 을 먼저 만들고' },
            { cond: a('M1'), coil: { op: 'OUT', addr: 'Y1' }, note: '③ 아래에서 읽으면 같은 스캔에 반영' },
          ],
        },
        note: '이중 코일을 OR 한 줄로 모으고, 칸을 만드는 줄을 읽는 줄보다 위로 올렸어요.',
      },
    ],
    tasks: [
      '멈춤(한 스캔씩)에서 A 만 켜고 한 스캔 돌려 보세요. 1 번 줄 코일은 켜졌는데 램프 Y0 는?',
      'C 를 켜고 한 스캔 → 또 한 스캔. Y1 은 언제 켜지나요?',
      '«고친 프로그램»으로 바꿔 같은 것을 해 보세요.',
    ],
    observe: [
      '이중 코일: 1 번 줄이 «켜라» 해도 2 번 줄이 «꺼라» 하면 스캔 끝엔 아래 줄 결과만 남아요.',
      '모니터 화면엔 1 번 줄 코일이 켜진 것처럼 보여 더 헷갈려요.',
      '3 번 줄은 4 번 줄이 켜는 M1 을 «지난 스캔 값»으로 봐서, Y1 이 한 스캔 늦게 켜져요.',
    ],
    premise: '실제 스캔은 수 ms~수십 ms 라 사람 눈엔 안 보여요. 여기선 한 스캔씩 멈춰서 봐요.',
    stepFirst: true,
    lessons: [
      { id: 'EL23', title: 'PLC 구조와 입출력' },
      { id: 'EL24', title: '래더 프로그래밍' },
    ],
  },
];

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id);

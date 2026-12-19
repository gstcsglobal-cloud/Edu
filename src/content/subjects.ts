// 과목 등록부 — 과목 id · 이름 · 레슨 id 머리글자 · 파트 · 계획된 레슨 제목(커리큘럼) · 쓸 수 있는 자격증 라벨의 «단 한 곳».
// 화면(홈 과목 고르기·과목 홈·요약·자격증·복습)과 검사(validate·summaries)가 모두 여기서 읽는다.
//
// 파일 위치 약속(검사가 지킨다):
//   chem(연소·화학)  : src/content/lessons/LNN.json · glossary.json + glossary-parts/*.json · checks/LNN.test.ts · summaries/P<n>.json  (옛 자리 그대로)
//   그 밖의 과목 <id>: src/content/subjects/<id>/lessons/<PREFIX><NN>.json · subjects/<id>/glossary/*.json
//                      · subjects/<id>/checks/<ID>.test.ts · subjects/<id>/summaries/P<n>.json
// 레슨 id = prefix + 두 자리 번호(no) — 예: EL01. 진도·복습(SRS)이 이 id 로 기록하므로 모든 과목에서 겹치면 안 된다.
import { CHEM_CERTS } from './certs';

export type SubjectId =
  | 'math' | 'chem' | 'elec' | 'inst' | 'fluid' | 'thermo'
  | 'mech' | 'draw' | 'matl' | 'semi' | 'safety' | 'maint';

/** 파트 하나 — lessons 는 «계획된 레슨 제목» 순서 목록. 레슨 번호(no)는 과목 안에서 파트를 넘어 1부터 이어진다
 *  (Part 1 이 7개면 Part 2 첫 레슨은 8). 레슨 JSON 이 생기면 그 제목이 이 자리에 우선 보인다. */
export interface SubjectPart { no: number; title: string; lessons: string[] }

export interface SubjectTool {
  href: string;
  name: string;
  /** 타일 글자 아이콘(이모지 아님) */
  ico: string;
  /** 줄 형태(파트 아래)로 보일 때 한 줄 설명 */
  sub?: string;
}

export interface Subject {
  id: SubjectId;
  title: string;
  /** 한 줄 설명(홈 카드) */
  description: string;
  /** 레슨 id 머리글자(대문자) — 모든 과목에서 고유 */
  prefix: string;
  parts: SubjectPart[];
  /** 이 과목 퀴즈의 cert 에 쓸 수 있는 라벨 — src/content/certs.ts 의 CERTS 글자 그대로 */
  certs: readonly string[];
  /** 자격 사다리 안내 한 줄(있으면 자격증 화면에 보인다) */
  certLadder?: string;
  /** 과목 홈 위쪽 도구 묶음 */
  tools?: SubjectTool[];
  /** 파트 목록 아래에 붙일 도구 줄(파트 번호 → 도구) */
  partTools?: Record<number, SubjectTool[]>;
}

// 새 과목의 파트·레슨 제목은 docs/curriculum/<id>.md 에서 옮겨 왔다(2026-12-08). docs/curriculum/<id>.md 가 오면
// 파트마다 { no, title, lessons: ['1강 제목', '2강 제목', …] } 를 채우기만 하면 된다(화면·검사가 그대로 따라온다).
// 레슨 JSON 의 part 는 여기 parts 에 있는 번호여야 한다(검사).
const PLACEHOLDER_PARTS: SubjectPart[] = [
  { no: 1, title: '기초', lessons: [] },
  { no: 2, title: '핵심', lessons: [] },
  { no: 3, title: '응용', lessons: [] },
  { no: 4, title: '현장 적용', lessons: [] },
];
const placeholder = (): SubjectPart[] => PLACEHOLDER_PARTS.map((p) => ({ ...p, lessons: [] }));

const CALC: SubjectTool = { href: '#/calc', name: '연소 계산기', ico: '∑', sub: 'CH4 · O2 · CDA · N2 LPM → λ · kW · 배기 · 화염 온도' };
const SIM: SubjectTool = { href: '#/sim', name: '화염 시뮬레이터', ico: '~', sub: 'N2 · CH4 · CDA 유량을 밀며 단열 화염 온도·λ 그래프' };
const CONVERT: SubjectTool = { href: '#/convert', name: '배기 변환기', ico: '⇄', sub: 'ppm ↔ mg/Nm³ ↔ g/h · wet/dry · O2 보정' };
const PFC: SubjectTool = { href: '#/pfc', name: 'PFC 처리 계산기', ico: 'F', sub: 'CF4 등 PFC ppm · N2 유량별 필요 CH4 · CDA/O2 · HF 부하' };
const GAME: SubjectTool = { href: '#/game', name: '반응식 게임', ico: '⚖' };
// 과목 공용 도구(src/tools/<id>) — 여러 과목이 같은 한 벌을 쓴다.
const UNITS: SubjectTool = { href: '#/tool/units', name: '단위 변환기', ico: '⇄', sub: '압력(게이지↔절대)·온도·유량(SLM↔Nm³/h)·에너지·리크 — 변환 사다리째로' };
const MA420: SubjectTool = { href: '#/tool/ma420', name: '4–20 mA 환산기', ico: 'mA', sub: 'mA ↔ % ↔ 실제 값 ↔ PLC 원시값 · 차압 √ · NE 43 고장 신호' };
const PID: SubjectTool = { href: '#/tool/pid', name: 'PID 제어 시뮬레이터', ico: 'PID', sub: 'Kc·Ti·Td 와 공정 K·τ·θ 를 밀며 응답 보기 · ON/OFF · 추천값' };
const LADDER: SubjectTool = { href: '#/tool/ladder', name: '래더 시뮬레이터', ico: '⊣⊢', sub: '자기유지·인터록·타이머·카운터·알람 래치를 눌러 보고 한 스캔씩' };
const PUMP: SubjectTool = { href: '#/tool/pumpcurve', name: '펌프·팬 곡선 시뮬레이터', ico: 'Q', sub: '운전점 · 밸브 vs 회전수 동력 · 상사 법칙 · NPSH 점검' };
const FITS: SubjectTool = { href: '#/tool/fits', name: '끼워맞춤 계산기', ico: 'H7', sub: 'ISO 286 구멍·축 공차 → 틈새·죔새 그림 · 공차 누적' };
const WAVES: SubjectTool = { href: '#/tool/waves', name: '파형 실험실', ico: '∿', sub: '사인파·실효값·오실로스코프 · 페이저 · 3상 불평형 · 고조파·THD · 샘플링' };
const ELEC: SubjectTool = { href: '#/tool/elecalc', name: '전기 계산기', ico: 'Ω', sub: '옴·전력 · 직렬·병렬 · 역률 · 전압 강하·차단기 · 전동기' };
const E_OHM: SubjectTool = { ...ELEC, href: '#/tool/elecalc/ohm', sub: '옴의 법칙·전력·전선 저항 · 직렬·병렬' };
const E_PF: SubjectTool = { ...ELEC, href: '#/tool/elecalc/power', sub: '유효·무효·피상 전력 · 역률 개선 커패시터' };
const E_MOTOR: SubjectTool = { ...ELEC, href: '#/tool/elecalc/motor', sub: '극수·슬립·토크 · 인버터 주파수 → 회전수 · 기동 전류' };
const E_VDROP: SubjectTool = { ...ELEC, href: '#/tool/elecalc/vdrop', sub: '전압 강하(KEC) · 차단기·퓨즈 1.45 Iz 검토 · 단락 전류' };
const DILUTION: SubjectTool = { href: '#/tool/dilution', name: '희석·혼합 계산기', ico: '%', sub: '가스 희석·%LEL·스팬 가스 · 혼합 온도 · NaOH 중화량 · 농축 배수' };
const PNID: SubjectTool = { href: '#/tool/pnid', name: '인터랙티브 P&ID', ico: '⌗', sub: '가상 Burn-Wet 장비 지도 — 누르면 무엇·고장·관련 레슨 · 흐름 따라가기' };
const CASES: SubjectTool = { href: '#/tool/cases', name: '고장 분기 시뮬레이터', ico: '⎇', sub: '사례 5개를 골라 풀기 — 안전·시간·근거 점수 · 보고서 초안' };


// 3차 실험실 — 탭 딥링크(#/tool/<id>/<tab>)로 파트마다 그 레슨에 맞는 탭을 바로 연다.
const tab = (base: SubjectTool, t: string, sub: string): SubjectTool => ({ ...base, href: `${base.href}/${t}`, sub });
const FLUIDLAB: SubjectTool = { href: '#/tool/fluidlab', name: '유체 계산기', ico: '≋', sub: '베르누이 관 · 물성 · 마노미터 · Re · 관 손실 · 시스템 곡선 · 수격 · 덕트 · 리크' };
const HEATLAB: SubjectTool = { href: '#/tool/heatlab', name: '열 계산기 묶음', ico: '♨', sub: '계 경계 · 습공기 선도 · 증기 포화 · 냉동 COP · 열저항 · 열교환기 · 승온 · 퀜치 · 배관 히터' };
const INSTLAB: SubjectTool = { href: '#/tool/instlab', name: '계측 실험실', ico: '◔', sub: '투표 논리 게임 · 교정 판정 · 열전대 · RTD · 오리피스 · 수위 · pH · 밸브 · 트렌드 퍼즐' };
const CIRCUITLAB: SubjectTool = { href: '#/tool/circuitlab', name: '회로 실험실', ico: 'Ω', sub: '가상 멀티미터 고장 찾기 · RC 충방전 · 정류 · 비상정지 고장 주입 · Modbus · 접지 고장' };
const MECHLAB: SubjectTool = { href: '#/tool/mechlab', name: '기계 계산기', ico: '⊥', sub: '보 시뮬레이터(SFD·BMD·처짐) · 모어 원 · 좌굴 · 압력 용기 · 볼트 · 베어링 · 기어 · 진동 · 용접 결함 카드' };
const DRAWLAB: SubjectTool = { href: '#/tool/drawlab', name: '도면·측정 연습', ico: '⬚', sub: '투상 퍼즐 · 단면 자르기 · 치수 읽기 · 기하 공차 · 기호 사전 · 단선도 · 버니어·마이크로미터' };
const MNTLAB: SubjectTool = { href: '#/tool/mntlab', name: '보전 실험실', ico: '⚒', sub: 'MTBF·가용도 · 와이블 · 교체 주기 · 재주문점 · 파레토 · FMEA · 스펙트럼·열화상 퀴즈 · 윤활 점검표 · PM 카드 · 보고서' };
const SEMILAB: SubjectTool = { href: '#/tool/semilab', name: '공정·배기 실험실', ico: '⌬', sub: '가스 카드 · 파우더·산 생성량 · 방식 선택 · 스크러버 단면 · 적정 곡선 · CaF2 · CO2 환산 · 측정 기록 · 이전 체크리스트' };
const SAFELAB: SubjectTool = { href: '#/tool/safelab', name: '안전 실험실', ico: '⛑', sub: '위험성 평가 · LOTO 지점 찾기 · 보호구 게임 · 연소 범위 · HAZOP · FTA·LOPA · 5 Why · 허가서 · 누출·비상 분기 · TBM' };
const MATLLAB: SubjectTool = { href: '#/tool/matllab', name: '재료 실험실', ico: '◇', sub: '결정 구조 3D · 재질 기호 해독 · Fe–C 상태도 · PREN · 재질 고르기 · 고무 호환 · 갈바닉 게임 · 잔여 수명' };
const MATHLAB: SubjectTool = { href: '#/tool/mathlab', name: '수학 실험실', ico: '∑', sub: '어림 퀴즈 · 로그 눈금 · 직선 맞추기 · 퍼지 · 벡터 · 접선·넓이 · 생키 · 히스토그램' };

export const SUBJECTS: readonly Subject[] = [
  {
    id: 'math', title: '기초 수학·물리', prefix: 'MA',
    description: '단위·비율·식 세우기부터 힘·에너지까지 — 다른 과목의 바탕',
    parts: [
      { no: 1, title: "수와 단위", lessons: ["수와 어림 — 유효숫자와 «대충 맞나?»", "SI 단위와 접두어 — 단위 변환 사다리", "비·비율·퍼센트·ppm", "지수와 과학적 표기", "로그 — 곱셈을 덧셈으로", "단위 분석(차원 해석) — 공식 검산기"] },
      { no: 2, title: "식과 그래프", lessons: ["비례·반비례와 일차식", "그래프 읽기 — 기울기·절편·로그 눈금", "이차식·제곱근 — «√ΔP» 의 세계", "연립방정식과 보간", "지수 함수 — 성장과 감쇠, 시상수"] },
      { no: 3, title: "도형·삼각·벡터", lessons: ["넓이·부피·원", "삼각함수와 각도 — 교류의 모양", "벡터와 힘의 분해·합성"] },
      { no: 4, title: "변화의 수학", lessons: ["미분 직관 — 변화율", "적분 직관 — 넓이는 누적"] },
      { no: 5, title: "물리의 첫 장", lessons: ["힘과 뉴턴 법칙 — 질량과 무게", "일·에너지·동력·효율", "압력 — 절대·게이지·차압·수두", "열과 온도 — °C·K·열량", "진동과 파동 — 주기·주파수·실효값", "확률·통계 기초 — 평균·산포·분포"] },
    ],
    certs: ["대기환경기사 · 대기오염공정시험기준", "일반기계기사 · 기계유체역학", "수질환경기사 · 수질오염공정시험기준", "전기기능사 · 전기이론", "화공기사 · 단위공정관리", "가스기사 · 가스유체역학", "일반기계기사 · 기계열역학", "화공기사 · 화공계측제어", "수질환경기사 · 수질오염개론", "전기기사 · 회로이론 및 제어공학", "공조냉동기계기사 · 공조냉동설계", "가스기사 · 가스안전관리", "전기산업기사 · 회로이론", "일반기계기사 · 재료역학", "산업안전기사 · 화학설비 안전", "에너지관리기사 · 열역학", "일반기계기사 · 기계제작법 및 기계동력학", "공유압기능사 · 공유압 일반", "설비보전기사 · 설비진단 및 관리"],
    tools: [MATHLAB, UNITS, DILUTION, WAVES], partTools: {
      1: [tab(MATHLAB, 'guess', '어림 퀴즈 — ×10ᵏ 만 다른 보기 고르기'), tab(MATHLAB, 'log', '로그 눈금 게임 — 리크율·ppm·pH'), tab(MATHLAB, 'dims', '단위 퍼즐 — 차원과 숫자 배율'), UNITS, DILUTION],
      2: [tab(MATHLAB, 'line', '직선 맞추기 · 최소제곱'), tab(MATHLAB, 'sqrt', '차압–유량 √ 관계'), tab(MATHLAB, 'purge', '퍼지 시뮬레이터 — τ·LEL')],
      3: [tab(MATHLAB, 'tank', '관 유속 · 세로·가로 탱크 부피'), tab(MATHLAB, 'vector', '벡터 끌기 · 슬링 장력'), WAVES],
      4: [tab(MATHLAB, 'tangent', '접선 끌기 · 변화율'), tab(MATHLAB, 'area', '넓이 적산 — 트렌드 → 총량')],
      5: [tab(MATHLAB, 'sankey', '에너지 흐름(생키) · kWh·비용'), tab(MATHLAB, 'hist', '히스토그램 · ±2s'), UNITS, WAVES],
    },
  },
  {
    id: 'chem', title: '연소·화학', prefix: 'L',
    description: '원자부터 연소·배기 측정·현장 트러블슈팅까지 35강',
    // 35강 확정(사용자 결정): Part 1 = 1–7, Part 2 = 8–17, Part 3 = 18–28, Part 4 = 29–35.
    parts: [
      { no: 1, title: '기초', lessons: ['물질과 혼합물', '원자와 분자', '원소기호와 화학식', '물질의 상태', '물리 변화와 화학 변화', '질량 보존', '화학 반응식 맞추기'] },
      { no: 2, title: '핵심', lessons: ['몰', '기체 법칙과 22.4 L', '부피비=분자수비(LPM)', '화학량론', '발열 반응과 결합 에너지', '열과 온도(비열·발열량)',
        '반응 속도(아레니우스)', '평형과 해리', '산화·환원', '산과 염기'] },
      { no: 3, title: '연소 공학', lessons: ['연소 삼각형과 3T', '발열량 HHV/LHV와 LNG 조성', '이론 산소량·이론 공기량', '공기비 λ와 당량비 φ',
        '단열 화염 온도(공기 vs 순산소)', 'N2 희석', '불완전 연소와 CO', '연소 한계(LFL/UFL/LOC)',
        '반응 메커니즘(GRI-Mech·CHEMKIN)', 'NOx', 'PFC(CF4·NF3) 분해'] },
      { no: 4, title: '현장 적용', lessons: ['MFC와 단위(LPM·SLM·표준상태·영점)', '배기 측정(ppm·wet/dry·희석 보정)', '산소 기준 보정',
        '사례: N2 200 LPM·저화력·CO 1000 ppm', '사례: CDA 차단 시 CO 감소', '안전(LNG 누설·LEL·리크 테스트·인터록)', '트러블슈팅 보고서 쓰기'] },
    ],
    certs: CHEM_CERTS,
    certLadder: '위험물산업기사 → 가스기사 → 대기환경기사 → 화공기사 → 기술사',
    tools: [CALC, SIM, CONVERT, PFC, GAME, DILUTION, CASES],
    partTools: { 2: [CALC], 3: [CALC, SIM, PFC], 4: [CONVERT, DILUTION, CASES] },
  },
  {
    id: 'elec', title: '전기·제어', prefix: 'EL',
    description: '전압·전류·회로부터 전동기·시퀀스·PLC·전기설비 기준까지',
    parts: [
      { no: 1, title: "직류 회로", lessons: ["전하·전압·전류 — 물이 흐르는 관", "저항과 옴의 법칙", "직렬·병렬·분압·분류", "전력·전력량·줄열", "키르히호프 법칙과 회로 해석", "테브난·노턴 등가와 최대 전력", "커패시터·인덕터와 과도 현상", "전기와 자기 — 전기자기학 최소한"] },
      { no: 2, title: "교류와 전력", lessons: ["교류 기초 — 실효값·주파수·50/60 Hz", "임피던스·리액턴스·페이저", "유효·무효·피상 전력과 역률", "3상 교류 — Y·Δ·√3", "변압기 — 권수비·손실·절연", "전원 품질 — 순간 정전·고조파·UPS"] },
      { no: 3, title: "전기 기기와 구동", lessons: ["3상 유도 전동기 원리", "전동기 기동과 보호", "인버터(VFD) — 펌프·블로워 속도 제어", "직류 전원 — SMPS·24 V 제어 전원", "히터와 전력 제어 — SSR·SCR·제로 크로스", "반도체 소자 — 다이오드·트랜지스터·사이리스터·IGBT"] },
      { no: 4, title: "제어 회로·시퀀스·PLC", lessons: ["릴레이·접점·자기유지·인터록", "타이머·카운터와 시퀀스 회로 읽기", "PLC 구조와 입출력", "래더 프로그래밍", "안전 회로 — 비상정지·안전 릴레이·이중화", "산업 통신 — RS-485·Modbus·Ethernet"] },
      { no: 5, title: "전기 설비·안전·진단", lessons: ["접지와 등전위", "차단기·퓨즈·전선 — 보호 협조와 전압 강하", "감전·아크 플래시·전기 작업 안전", "전기 계측기와 고장 진단"] },
    ],
    certs: ["전기기능사 · 전기이론", "전기기능사 · 전기기기", "전기기능사 · 전기설비", "전기산업기사 · 전기자기학", "전기산업기사 · 전력공학", "전기산업기사 · 전기기기", "전기산업기사 · 회로이론", "전기산업기사 · 전기설비기술기준", "전기기사 · 전기자기학", "전기기사 · 회로이론 및 제어공학", "자동화설비산업기사 · 자동제어", "자동화설비산업기사 · 자동화시스템", "공조냉동기계기사 · 시운전 및 안전관리", "설비보전기사 · 공유압 및 자동제어", "공유압기능사 · 기초전기일반", "산업안전기사 · 전기설비 안전", "전기응용기술사", "전기안전기술사", "반도체설비보전기능사", "설비보전기사 · 용접 및 안전관리", "설비보전기사 · 설비진단 및 관리"],
    tools: [CIRCUITLAB, ELEC, WAVES, LADDER, MA420, PUMP], partTools: {
      1: [tab(CIRCUITLAB, 'flow', '물–전기 비유'), tab(CIRCUITLAB, 'meter', '가상 멀티미터 — 고장 위치 찾기'), tab(CIRCUITLAB, 'rc', 'RC·RL 충방전 곡선'), tab(CIRCUITLAB, 'induce', '전자기 유도'), E_OHM],
      2: [tab(CIRCUITLAB, 'xfmr', '변압기 권수비'), WAVES, E_PF],
      3: [tab(CIRCUITLAB, 'rect', '정류·평활 파형'), tab(CIRCUITLAB, 'duty', 'SSR 듀티비 → 히터 온도'), E_MOTOR, PUMP],
      4: [tab(CIRCUITLAB, 'estop', '비상정지 단일 고장 주입'), tab(CIRCUITLAB, 'modbus', 'Modbus 프레임 해독기'), LADDER, MA420],
      5: [tab(CIRCUITLAB, 'earth', '접지 고장 전류 경로'), tab(CIRCUITLAB, 'meter', '가상 멀티미터 — 고장 찾기 놀이'), E_VDROP, WAVES],
    },
  },
  {
    id: 'inst', title: '계측·센서·제어', prefix: 'IN',
    description: '압력·유량·온도·농도 센서와 신호(4–20 mA), PID 제어 루프',
    parts: [
      { no: 1, title: "측정의 기초", lessons: ["측정·오차·정확도·불확도", "교정과 추적성", "신호 — 4–20 mA·0–10 V·HART·2/3/4선식"] },
      { no: 2, title: "센서", lessons: ["압력 측정", "온도 측정 1 — 열전대", "온도 측정 2 — RTD·서미스터·적외선", "유량 측정 1 — 차압식·면적식", "유량 측정 2 — 열식 질량 유량계·MFC·기타", "수위 측정", "가스 분석기와 가스 감지기", "수질 측정 — pH·ORP·전도도·불소", "화염 감시 — UV·IR·플레임 로드"] },
      { no: 3, title: "제어 이론", lessons: ["제어의 기본 — 되먹임과 블록 선도", "ON/OFF 제어와 히스테리시스", "PID 제어", "PID 튜닝", "전달 함수·라플라스·안정도", "최종 제어 요소 — 제어 밸브·솔레노이드 밸브"] },
      { no: 4, title: "시스템과 데이터", lessons: ["인터록·알람·안전 계장(SIS)", "데이터 읽기 — 트렌드·샘플링·필터"] },
    ],
    certs: ["전기기사 · 회로이론 및 제어공학", "자동화설비산업기사 · 자동제어", "공조냉동기계기사 · 시운전 및 안전관리", "설비보전기사 · 공유압 및 자동제어", "설비보전기사 · 설비진단 및 관리", "수질환경기사 · 수질오염공정시험기준", "에너지관리기사 · 계측방법", "가스기사 · 가스계측", "대기환경기사 · 대기오염공정시험기준", "화공기사 · 화공계측제어", "산업계측제어기술사", "자동화설비산업기사 · 자동화시스템", "일반기계기사 · 기계유체역학", "가스기사 · 가스안전관리", "산업안전기사 · 화학설비 안전"],
    tools: [INSTLAB, MA420, PID, UNITS, PNID], partTools: {
      1: [tab(INSTLAB, 'band', '%FS vs %RD 오차 띠'), tab(INSTLAB, 'cal', '5점 교정 판정 · 교정 주기'), MA420],
      2: [tab(INSTLAB, 'impulse', '임펄스 배관 막힘·웻 레그'), tab(INSTLAB, 'tc', '열전대 냉접점·배선 실수'), tab(INSTLAB, 'rtd', 'RTD 2·3·4선'), tab(INSTLAB, 'orifice', '오리피스 √ΔP'), tab(INSTLAB, 'level', '수위계 셋 — 밀도·거품'), tab(INSTLAB, 'ph', 'pH 2점 교정'), MA420, UNITS],
      3: [tab(INSTLAB, 'valve', '밸브 특성 · 설치 특성 · Kv'), PID],
      4: [tab(INSTLAB, 'vote', '투표 논리 게임 1oo2·2oo3'), tab(INSTLAB, 'trend', '트렌드 → 원인 퍼즐'), PNID, WAVES],
    },
  },
  {
    id: 'fluid', title: '유체역학', prefix: 'FL',
    description: '압력·유속·베르누이·배관 손실·펌프와 송풍기',
    parts: [
      { no: 1, title: "유체 정역학과 물성", lessons: ["유체란 — 밀도·비중·점성", "정수압과 압력계", "부력·표면장력·모세관"] },
      { no: 2, title: "유체 동역학", lessons: ["연속 방정식 — 들어온 만큼 나간다", "베르누이 방정식 — 압력·속도·높이의 교환", "운동량 방정식 — 흐름이 미는 힘", "레이놀즈 수 — 층류와 난류", "관 마찰 손실 — 다르시·무디 선도", "부차 손실과 시스템 곡선", "차원해석과 상사", "경계층·항력·입자 운동", "압축성 유동 — 음속·초크"] },
      { no: 3, title: "유체 기계", lessons: ["펌프의 종류", "펌프 성능 곡선과 운전점", "상사 법칙과 속도 제어 절감", "NPSH와 캐비테이션", "수격 작용과 체크 밸브", "송풍기와 팬", "배기 덕트와 부압 관리", "분무 노즐·이젝터·벤추리 스크러버"] },
      { no: 4, title: "배관·가스 공급·진공·공유압", lessons: ["배관과 튜빙", "가스 공급 계통과 리크 테스트", "진공 기초", "공기압·유압 기초"] },
    ],
    certs: ["자동화설비산업기사 · 자동화시스템", "일반기계기사 · 기계유체역학", "일반기계기사 · 기계재료 및 유압기기", "공조냉동기계기사 · 유지보수공사관리", "설비보전기사 · 공유압 및 자동제어", "설비보전기사 · 기계설비 일반", "공유압기능사 · 공유압 일반", "가스기사 · 가스유체역학", "가스기사 · 가스설비", "대기환경기사 · 대기오염방지기술", "화공기사 · 단위공정관리", "가스기술사", "산업기계설비기술사", "공조냉동기계기사 · 에너지관리", "공조냉동기계기사 · 공조냉동설계", "가스기사 · 가스안전관리"],
    tools: [FLUIDLAB, PUMP, UNITS], partTools: {
      1: [tab(FLUIDLAB, 'props', '물·공기 물성 vs 온도'), tab(FLUIDLAB, 'mano', '마노미터 · 수위 ↔ 압력')],
      2: [tab(FLUIDLAB, 'bern', '베르누이 관 시뮬레이터'), tab(FLUIDLAB, 'pipev', '관 지름 ↔ 유속'), tab(FLUIDLAB, 're', '레이놀즈 수'), tab(FLUIDLAB, 'loss', '관 마찰 손실 · 무디'), tab(FLUIDLAB, 'system', '시스템 곡선 · 운전점'), tab(FLUIDLAB, 'choke', '초크 유량')],
      3: [tab(FLUIDLAB, 'hammer', '수격 압력'), tab(FLUIDLAB, 'duct', '덕트 압력 사다리'), tab(FLUIDLAB, 'nozzle', '노즐 √ΔP · 막힘 진단'), PUMP],
      4: [tab(FLUIDLAB, 'leak', '리크 레이트 · 압력 강하법'), UNITS],
    },
  },
  {
    id: 'thermo', title: '열역학·열전달·냉각', prefix: 'TH',
    description: '에너지 보존·엔탈피·열교환기·냉동 사이클과 칠러',
    parts: [
      { no: 1, title: "기본 개념과 제1법칙", lessons: ["계·상태량·온도와 열평형", "열과 일", "제1법칙 — 밀폐계", "제1법칙 — 개방계와 엔탈피", "이상 기체와 비열", "이상 기체의 과정 — 등온·단열·폴리트로픽"] },
      { no: 2, title: "제2법칙", lessons: ["제2법칙·카르노·효율의 한계", "엔트로피·비가역성·엑서지"] },
      { no: 3, title: "상변화와 습공기", lessons: ["순수 물질의 상변화와 증기표", "습공기 — 습도·이슬점·습공기 선도", "증발 냉각과 세정수 열수지"] },
      { no: 4, title: "냉동·칠러·압축 공기", lessons: ["증기 압축 냉동 사이클", "칠러·냉각수(PCW)·열 부하", "공기 압축기와 CDA"] },
      { no: 5, title: "열전달과 현장 열 문제", lessons: ["전도 — 푸리에 법칙과 열저항", "대류 — 뉴턴 냉각 법칙", "복사 — 스테판–볼츠만", "열교환기 — LMTD·효율·오염", "비정상 열전달 — 히터 승온과 냉각 시간", "연소 열수지와 열효율", "고온 배기 퀜치", "보온·히팅·결로 방지"] },
    ],
    certs: ["일반기계기사 · 기계열역학", "공조냉동기계기사 · 에너지관리", "공조냉동기계기사 · 공조냉동설계", "공조냉동기계기사 · 유지보수공사관리", "에너지관리기사 · 열역학", "에너지관리기사 · 열설비설계", "에너지관리기사 · 열설비재료 및 관계법규", "화공기사 · 단위공정관리", "공조냉동기계기술사", "에너지관리기사 · 연소공학", "대기환경기사 · 대기오염방지기술"],
    tools: [HEATLAB, PID, UNITS, DILUTION], partTools: {
      1: [tab(HEATLAB, 'boundary', '계 경계 그리기 — 들어오고 나가는 것'), tab(HEATLAB, 'pv', 'P–V 일 — 상태점 끌기'), tab(HEATLAB, 'cp', 'c_p(T) · 비열비'), tab(HEATLAB, 'process', '압축 과정 · 등온·단열·폴리트로픽'), tab(HEATLAB, 'energy', '정상 유동 에너지 수지')],
      2: [tab(HEATLAB, 'carnot', '카르노 효율 · COP'), tab(HEATLAB, 'ts', 'T–s · 엑서지')],
      3: [tab(HEATLAB, 'steam', '증기 포화 · 건도'), tab(HEATLAB, 'psychro', '습공기 선도 — 점 끌기'), DILUTION],
      4: [tab(HEATLAB, 'refrig', 'p–h 냉동 사이클 COP'), tab(HEATLAB, 'load', '열 부하 · 칠러 용량'), tab(HEATLAB, 'stage', '다단 압축 · 중간 냉각')],
      5: [tab(HEATLAB, 'resist', '열저항 회로 · 보온'), tab(HEATLAB, 'conv', '대류 h'), tab(HEATLAB, 'rad', '복사 T⁴'), tab(HEATLAB, 'hx', '열교환기 LMTD·ε'), tab(HEATLAB, 'warmup', '히터 승온 곡선'), tab(HEATLAB, 'quench', '퀜치 물 수지'), tab(HEATLAB, 'pipe', '배관 히터 · 냉점·결로'), PID],
    },
  },
  {
    id: 'mech', title: '기계설계·재료역학', prefix: 'MD',
    description: '힘과 응력·축·베어링·체결·동력 전달·유공압 요소',
    parts: [
      { no: 1, title: "정역학", lessons: ["힘·모멘트·평형", "지지·반력·마찰", "도심·단면 2차 모멘트"] },
      { no: 2, title: "재료역학", lessons: ["응력·변형률·후크 법칙", "인장 시험과 응력–변형률 곡선", "열응력과 열팽창", "전단과 비틀림", "보의 굽힘 — SFD·BMD·굽힘 응력", "보의 처짐", "좌굴", "압력 용기와 얇은 관", "조합 응력·모어 원·파손 이론"] },
      { no: 3, title: "피로·파괴·크리프", lessons: ["피로 — 반복 하중", "파괴 역학과 크리프"] },
      { no: 4, title: "기계 요소", lessons: ["나사와 볼트 체결", "키·핀·커플링·축 정렬", "축 설계와 위험 속도", "베어링", "기어", "벨트·체인", "실링 — O링·가스켓·메커니컬 실", "용접과 접합", "공차와 끼워맞춤", "측정 공구와 표면 거칠기"] },
      { no: 5, title: "기계 동력학과 제작", lessons: ["진동 기초 — 고유 진동수·공진·방진", "기계 제작법 개요"] },
    ],
    certs: ["기계설계산업기사 · 기계제도", "일반기계기사 · 재료역학", "일반기계기사 · 기계제작법 및 기계동력학", "설비보전기사 · 용접 및 안전관리", "설비보전기사 · 기계설비 일반", "공유압기능사 · 기계제도(비절삭) 및 기계요소", "산업안전기사 · 기계·기구 및 설비 안전", "에너지관리기사 · 열설비설계", "산업기계설비기술사", "기계기술사", "기계안전기술사", "일반기계기사 · 기계재료 및 유압기기", "가스기사 · 가스설비", "설비보전기사 · 설비진단 및 관리"],
    tools: [MECHLAB, FITS], partTools: {
      1: [tab(MECHLAB, 'seesaw', '시소 · 지점 반력'), tab(MECHLAB, 'section', '단면 I·Z')],
      2: [tab(MECHLAB, 'beam', '보 시뮬레이터 — 하중 끌기'), tab(MECHLAB, 'tensile', '인장 시험 곡선 · 0.2 % 내력'), tab(MECHLAB, 'axial', '인장 · 열팽창'), tab(MECHLAB, 'shaft', '동력–토크 · 축 지름'), tab(MECHLAB, 'buckle', '좌굴'), tab(MECHLAB, 'vessel', '압력 용기 · 관 두께'), tab(MECHLAB, 'mohr', '모어 원 · 조합 응력')],
      3: [tab(MECHLAB, 'fatigue', '피로 · 굿맨 · S–N')],
      4: [tab(MECHLAB, 'bolt', '볼트 토크–축력'), tab(MECHLAB, 'flange', '플랜지 볼트 체결 순서'), tab(MECHLAB, 'align', '축 정렬 · 발 심 계산'), tab(MECHLAB, 'bearing', '베어링 수명 L10'), tab(MECHLAB, 'gear', '기어비 · 맞물림 주파수'), tab(MECHLAB, 'oring', 'O링 압축률 · 홈'), tab(MECHLAB, 'defect', '용접 결함 카드 맞히기'), tab(DRAWLAB, 'gauge', '버니어·마이크로미터 읽기'), FITS],
      5: [tab(MECHLAB, 'vib', '스프링–질량 진동 · 방진')],
    },
  },
  {
    id: 'draw', title: '도면 읽기(기계·전기·P&ID)', prefix: 'DR',
    description: '투상·치수·공차·용접 기호, 전기 도면, P&ID 계장 기호',
    parts: [
      { no: 1, title: "기계 도면", lessons: ["투상법과 선의 종류", "단면도와 보조 투상", "치수 기입과 척도", "공차·끼워맞춤·표면 거칠기 표기", "기하 공차(GD&T) 기초", "나사·용접·배관 기호", "조립도·부품표·개정 관리"] },
      { no: 2, title: "전기 도면", lessons: ["전기 기호 — IEC·ANSI·JIS", "시퀀스(래더) 도면 읽기", "배선도·단자대·케이블 목록", "단선 결선도(Single Line Diagram)"] },
      { no: 3, title: "P&ID 와 현장", lessons: ["P&ID 기호와 계기 태그", "스크러버 P&ID 통독", "도면에서 현장으로 — 레드라인·단위·변경 관리"] },
    ],
    certs: ["기계설계산업기사 · 기계제도", "공유압기능사 · 기계제도(비절삭) 및 기계요소", "설비보전기사 · 용접 및 안전관리", "전기기능사 · 전기설비", "공유압기능사 · 기초전기일반", "자동화설비산업기사 · 자동제어", "전기산업기사 · 전력공학", "화공기사 · 화공계측제어", "공유압기능사 · 공유압 일반", "대기환경기사 · 대기오염방지기술"],
    tools: [DRAWLAB, PNID, FITS, LADDER], partTools: {
      1: [tab(DRAWLAB, 'proj', '투상 퍼즐 — 3각법 함정'), tab(DRAWLAB, 'section', '단면 자르기'), tab(DRAWLAB, 'dims', '치수 읽기 19문제'), tab(DRAWLAB, 'gdt', '기하 공차 틀'), tab(DRAWLAB, 'symbols', '기호 사전'), tab(DRAWLAB, 'assy', '조립도 · 부품표 풍선'), FITS],
      2: [tab(DRAWLAB, 'symbols', '기호 사전 · IEC↔ANSI 퀴즈'), tab(DRAWLAB, 'sld', '단선도 — 차단기 열고 닫기'), tab(DRAWLAB, 'signal', '신호 경로 따라가기 — 단자 번호'), LADDER],
      3: [tab(DRAWLAB, 'redline', '레드라인 연습 — 현장 대조'), PNID],
    },
  },
  {
    id: 'matl', title: '재료·부식', prefix: 'MT',
    description: '금속·수지 재료의 성질, 부식 원리와 HF·산 환경의 재료 선택',
    parts: [
      { no: 1, title: "재료의 기초", lessons: ["결합과 결정 구조", "기계적 성질 — 강도·경도·인성", "상태도와 철–탄소", "열처리"] },
      { no: 2, title: "금속", lessons: ["탄소강·합금강과 재료 기호", "스테인리스강", "니켈 합금·티타늄·비철 금속"] },
      { no: 3, title: "비금속 재료", lessons: ["고분자 기초", "배관·탱크용 플라스틱 — PVC·CPVC·PP·PVDF·PTFE/PFA", "엘라스토머 — O링·가스켓 고무", "세라믹·유리·내화물"] },
      { no: 4, title: "부식과 방식", lessons: ["부식의 전기화학", "부식의 형태", "산성 가스 부식 — HF·HCl·Cl2·노점", "고온 산화와 고온 부식", "방식과 재료 선정"] },
    ],
    certs: ["일반기계기사 · 기계재료 및 유압기기", "일반기계기사 · 기계제작법 및 기계동력학", "에너지관리기사 · 열설비재료 및 관계법규", "가스기사 · 가스설비", "금속재료기술사", "수질환경기사 · 수질오염방지기술", "설비보전기사 · 기계설비 일반", "대기환경기사 · 대기오염방지기술"],
    tools: [MATLLAB], partTools: {
      1: [tab(MATLLAB, 'crystal', '결정 구조 3D — BCC·FCC·HCP'), tab(MATLLAB, 'fec', 'Fe–C 상태도 — 점 끌기')],
      2: [tab(MATLLAB, 'symbol', '재질 기호 해독기'), tab(MATLLAB, 'pren', 'PREN · 농축'), tab(MATLLAB, 'select', '재질 고르기 도우미')],
      3: [tab(MATLLAB, 'derate', '온도–허용 압력'), tab(MATLLAB, 'elast', '고무·O링 호환')],
      4: [tab(MATLLAB, 'galv', '갈바닉 쌍 게임'), tab(MATLLAB, 'forms', '부식 형태 카드'), tab(MATLLAB, 'life', '두께 → 잔여 수명'), tab(MATLLAB, 'compare', '재질 변경 비교')],
    },
  },
  {
    id: 'semi', title: '반도체 배기가스·수처리', prefix: 'SE',
    description: '공정 가스와 배기 처리 방식, 세정수·폐수 처리',
    parts: [
      { no: 1, title: "반도체 공정과 배기 가스", lessons: ["반도체 공정 한눈에 — 배기는 어디서 오나", "공정 가스의 위험 분류", "증착(CVD·ALD) 배기 — 파우더의 고향", "식각 배기 — 불소·염소의 세계", "확산·이온 주입·에피 배기", "챔버 세정 — NF3 원격 플라스마와 불소"] },
      { no: 2, title: "처리 방식과 장치", lessons: ["처리 방식 총론 — 습식·연소식·히터식·플라스마·흡착", "Burn-Wet 스크러버 해부", "PFC 분해와 DRE — 장치 쪽에서", "파우더와 막힘 관리", "부산물과 2차 오염 — HF·NOx·CO·산성 미스트"] },
      { no: 3, title: "세정수와 폐수 처리", lessons: ["흡수 — 가스를 물에 녹이기", "pH 제어와 중화", "불소 폐수 처리 — CaF2 침전", "슬러지·탈수", "순환수 관리 — 보충·블로우다운·농축", "배수 측정과 수질 항목"] },
      { no: 4, title: "성능·규제·종합", lessons: ["배출 측정·규제·온실가스 보고", "해외 팹에서 일하기 — 다른 점", "종합 사례 — 하나의 고장을 끝까지"] },
    ],
    certs: ["수질환경기사 · 수질오염개론", "수질환경기사 · 수질오염방지기술", "수질환경기사 · 수질오염공정시험기준", "산업안전기사 · 화학설비 안전", "대기환경기사 · 대기오염개론", "대기환경기사 · 대기오염방지기술", "대기환경기사 · 대기오염공정시험기준", "대기관리기술사", "가스기술사", "화공안전기술사", "수질관리기술사", "반도체설비보전기능사", "가스기사 · 가스안전관리", "위험물산업기사 · 일반화학", "화공기사 · 단위공정관리", "설비보전기사 · 설비진단 및 관리"],
    tools: [SEMILAB, PNID, CASES, DILUTION], partTools: {
      1: [tab(SEMILAB, 'flow', '공정 흐름 지도'), tab(SEMILAB, 'gas', '가스 카드 사전'), tab(SEMILAB, 'powder', '파우더·산 생성량'), DILUTION],
      2: [tab(SEMILAB, 'clean', '세정 주기 HF 부하'), tab(SEMILAB, 'select', '처리 방식 선택 도우미'), tab(SEMILAB, 'section', '스크러버 단면도'), tab(SEMILAB, 'dre', 'DRE 판정'), tab(SEMILAB, 'trend', '압력 추세 → 정비일'), tab(SEMILAB, 'trade', '상충 지도'), PNID],
      3: [tab(SEMILAB, 'absorb', '흡수탑 경향 · L/G'), tab(SEMILAB, 'titr', '중화 적정 곡선'), tab(SEMILAB, 'caf2', 'CaF2 침전'), tab(SEMILAB, 'sludge', '함수율 → 슬러지 부피'), tab(SEMILAB, 'record', '측정 기록 템플릿 — 배수·입출구'), DILUTION],
      4: [tab(SEMILAB, 'co2', 'CO2 환산 · GWP'), tab(SEMILAB, 'move', '사이트 이전 체크리스트'), CASES],
    },
  },
  {
    id: 'safety', title: '안전', prefix: 'SF',
    description: '가스·전기·화학물질 안전, 위험성 평가와 작업 절차',
    parts: [
      { no: 1, title: "안전의 기초", lessons: ["위험과 위험성 — 위험성 평가", "법과 제도 — 한국과 해외", "보호구 — 호흡·피부·눈"] },
      { no: 2, title: "에너지와 물질의 위험", lessons: ["LOTO — 에너지 차단과 잠금", "전기 안전", "화재·폭발과 방폭", "가스 누출 — 감지와 대응", "불산(HF) 노출과 응급 처치", "고온·회전체·중량물·고소"] },
      { no: 3, title: "공정 안전", lessons: ["공정 위험 분석 — HAZOP·What-if·FMEA·FTA", "인터록·SIS·바이패스 관리", "밀폐 공간과 질식 — N2 의 위험", "작업 허가 — 화기·고소·전기·밀폐"] },
      { no: 4, title: "사고 대응과 문화", lessons: ["비상 대응", "사고 조사와 근본 원인 분석", "안전 문화와 해외 현장"] },
    ],
    certs: ["공조냉동기계기사 · 시운전 및 안전관리", "설비보전기사 · 용접 및 안전관리", "산업안전기사 · 화학설비 안전", "산업안전기사 · 전기설비 안전", "산업안전기사 · 기계·기구 및 설비 안전", "산업안전기사 · 인간공학 및 위험성 평가", "산업안전기사 · 산업재해 예방 및 안전보건교육", "가스기사 · 가스안전관리", "위험물산업기사 · 화재예방과 소화방법", "가스기술사", "화공안전기술사", "전기안전기술사", "기계안전기술사", "산업위생관리기술사"],
    tools: [SAFELAB, CASES, PNID], partTools: {
      1: [tab(SAFELAB, 'risk', '위험성 평가 행렬'), tab(SAFELAB, 'verify', '확인 경로 카드'), tab(SAFELAB, 'ppe', '작업 → 보호구 고르기')],
      2: [tab(SAFELAB, 'loto', 'LOTO 지점 찾기 · 잔류 에너지'), tab(SAFELAB, 'order', '절차 순서 맞추기'), tab(SAFELAB, 'flam', '연소 범위 삼각 선도'), tab(SAFELAB, 'leak', '누출 대응 분기 연습'), tab(SAFELAB, 'aid', '응급 절차 카드'), tab(MATHLAB, 'vector', '슬링 각도 → 줄 장력')],
      3: [tab(SAFELAB, 'hazop', 'HAZOP 연습 표'), tab(SAFELAB, 'fta', 'FTA · 사건 나무 · LOPA'), tab(SAFELAB, 'permit', '허가서 빈칸 채우기'), PNID, CASES],
      4: [tab(SAFELAB, 'emergency', '비상 대응 분기 연습'), tab(SAFELAB, 'order', '비상 대응 순서'), tab(SAFELAB, 'rca', '5 Why · 피시본'), tab(SAFELAB, 'tbm', 'TBM 대본 카드')],
    },
  },
  {
    id: 'maint', title: '설비 보전·신뢰성', prefix: 'MN',
    description: '예방·예지 보전, 고장 분석, 윤활·진동, 신뢰성 지표(MTBF·MTTR)',
    parts: [
      { no: 1, title: "보전 전략과 신뢰성", lessons: ["보전의 종류 — BM·PM·CBM·CM·TPM", "신뢰성 지표 — MTBF·MTTR·가용도", "고장 분포 — 욕조 곡선과 와이블", "FMEA·RCM·FTA"] },
      { no: 2, title: "상태 진단과 장치별 보전", lessons: ["진동 진단", "윤활 관리", "열화상·초음파·전류 분석", "펌프·팬·전동기 보전", "버너·히터·센서 보전"] },
      { no: 3, title: "보전 관리와 데이터", lessons: ["PM 주기 최적화", "예비품·자재 관리", "데이터 기반 보전 — 기록·KPI·파레토", "트러블슈팅 방법론", "보전 보고와 기술 전수"] },
    ],
    certs: ["공조냉동기계기사 · 유지보수공사관리", "설비보전기사 · 설비진단 및 관리", "산업안전기사 · 인간공학 및 위험성 평가", "산업기계설비기술사", "반도체설비보전기능사", "설비보전기사 · 기계설비 일반", "가스기사 · 가스안전관리"],
    tools: [MNTLAB, CASES, WAVES], partTools: {
      1: [tab(MNTLAB, 'sort', '부품 → 보전 방식 분류 게임'), tab(MNTLAB, 'rel', 'MTBF · MTTR · 가용도'), tab(MNTLAB, 'weibull', '와이블 플로터 — β·η'), tab(MNTLAB, 'fmea', 'FMEA 표 · RPN')],
      2: [tab(MNTLAB, 'spectrum', '진동 스펙트럼 판독 퀴즈'), tab(MNTLAB, 'thermal', '열화상 판독 퀴즈'), tab(MNTLAB, 'lube', '윤활 점검표'), tab(MNTLAB, 'pmcard', '센서별 PM 카드'), tab(MNTLAB, 'order', '정비 절차 순서 맞추기'), tab(MECHLAB, 'align', '축 정렬 · 소프트 풋'), WAVES],
      3: [tab(MNTLAB, 'interval', '교체 주기 비용 곡선'), tab(MNTLAB, 'rop', '예비품 재주문점'), tab(MNTLAB, 'pareto', '고장 파레토'), tab(MNTLAB, 'report', '보고서 템플릿'), CASES],
    },
  },
];

/** 언어 학습(주 영역 — src/lang/** 가 맡는다). 홈 카드와 #/lang/<id> 경로. */
export interface LanguageEntry { id: 'en' | 'ja' | 'zh' | 'zs'; title: string; description: string }
export const LANGUAGES: readonly LanguageEntry[] = [
  { id: 'en', title: '영어', description: '현장 영어·회화·발음' },
  { id: 'ja', title: '일본어', description: '글자부터 현장 회화까지' },
  { id: 'zh', title: '중국어(번체·대만)', description: '번체자·주음·대만 현장 회화' },
  { id: 'zs', title: '중국어(간체·본토)', description: '간체자·병음·본토 현장 회화' },
];

const byId = new Map<string, Subject>(SUBJECTS.map((s) => [s.id, s]));
const byPrefix = new Map<string, Subject>(SUBJECTS.map((s) => [s.prefix, s]));

export function getSubject(id: string | undefined | null): Subject | undefined {
  return id ? byId.get(id) : undefined;
}

/** 레슨·문항 id 의 머리글자(대문자 연속)와 번호 — "EL03" → { prefix: 'EL', no: 3 }, "L24-q2" → { prefix: 'L', no: 24 } */
export function parseLessonId(id: string): { prefix: string; no: number } | undefined {
  const m = /^([A-Z]+)(\d+)/.exec(id);
  return m ? { prefix: m[1], no: Number(m[2]) } : undefined;
}

/** 레슨 id(또는 문항 id)가 속한 과목. 모르는 머리글자면 undefined. */
export function subjectOfLesson(id: string): Subject | undefined {
  const p = parseLessonId(id);
  return p ? byPrefix.get(p.prefix) : undefined;
}

/** 과목 prefix + 번호 → 레슨 id ("EL" + 3 → "EL03") */
export function lessonIdFor(subject: Pick<Subject, 'prefix'>, no: number): string {
  return `${subject.prefix}${String(no).padStart(2, '0')}`;
}

export interface CurriculumItem { no: number; part: number; title: string }
export interface CurriculumPart { part: number; title: string; items: CurriculumItem[] }

/** 계획된 커리큘럼(파트 → 번호 붙은 레슨 제목). 번호는 파트를 넘어 이어진다. */
export function plannedCurriculum(subject: Subject): CurriculumPart[] {
  let no = 0;
  return subject.parts.map((p) => ({
    part: p.no,
    title: p.title,
    items: p.lessons.map((title) => ({ no: ++no, part: p.no, title })),
  }));
}

export function plannedCount(subject: Subject): number {
  return subject.parts.reduce((n, p) => n + p.lessons.length, 0);
}

/** 과목 홈 경로 */
export const subjectHref = (id: string) => `#/s/${id}`;
/** 파트 요약 경로 — chem 은 옛 경로(#/summary/n)를 그대로 쓴다 */
export const summaryHref = (subjectId: string, part: number) =>
  subjectId === 'chem' ? `#/summary/${part}` : `#/s/${subjectId}/summary/${part}`;

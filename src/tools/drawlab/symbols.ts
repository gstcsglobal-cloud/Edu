// 기호 사전 — 레슨(DR01·DR02·DR06·DR08·DR11)이 가르치는 기호만, 레슨이 쓴 뜻 그대로.
// evidence 는 그 레슨 본문에 실제로 있는 글귀(검사가 레슨 JSON 에서 찾아 대조한다 — 레슨에 없는 기호를 만들지 않으려고).
// 그림은 SymbolSvg.tsx 가 id 로 그린다.

export type Cat = 'elec' | 'sld' | 'weld' | 'pipe' | 'thread' | 'view';
export const CAT_NAME: Record<Cat, string> = {
  elec: '전기 기호', sld: '단선도', weld: '용접', pipe: '배관 아이소', thread: '나사', view: '투상·단면',
};
export type Sys = 'IEC' | 'ANSI' | 'ISO' | 'AWS' | 'KS' | '공통';

export interface Sym {
  id: string; cat: Cat; sys: Sys; name: string; meaning: string;
  lesson: string; evidence: string; keys: string[];
  /** IEC ↔ ANSI 짝 */
  pair?: string;
}

export const SYMBOLS: Sym[] = [
  // ── 전기 (DR08) ──
  { id: 'iec-no', cat: 'elec', sys: 'IEC', name: 'a 접점(NO)', pair: 'ansi-no', lesson: 'DR08', evidence: '비스듬한 짧은 선이 반대쪽에서',
    meaning: '평소(무여자) 열림. 선 중간이 끊기고 비스듬한 짧은 선이 반대쪽에서 떨어져 있다. 누르거나 코일이 당기면 닫힌다.', keys: ['a접점', 'NO', 'normally open', '메이크', '접점'] },
  { id: 'ansi-no', cat: 'elec', sys: 'ANSI', name: 'a 접점(NO) -| |-', pair: 'iec-no', lesson: 'DR08', evidence: '세로 막대 두 개가 나란히',
    meaning: '짧은 세로 막대 두 개가 나란히. 평소 열림. 래더 가로줄에 있으면 접점이다(커패시터 기호와 닮았다).', keys: ['a접점', 'NO', '-| |-', '접점', '미국'] },
  { id: 'iec-nc', cat: 'elec', sys: 'IEC', name: 'b 접점(NC)', pair: 'ansi-nc', lesson: 'DR08', evidence: '비스듬한 선이 반대쪽 짧은 막대에',
    meaning: '평소(무여자) 닫힘. 비스듬한 선이 반대쪽 짧은 막대에 걸쳐 있다. 누르거나 당기면 열려 끊긴다 — 비상 정지 버튼이 대표.', keys: ['b접점', 'NC', 'normally closed', '브레이크', '접점'] },
  { id: 'ansi-nc', cat: 'elec', sys: 'ANSI', name: 'b 접점(NC) -|/|-', pair: 'iec-nc', lesson: 'DR08', evidence: '나란한 두 막대에',
    meaning: '나란한 두 막대에 사선. 사선 = 평소 닫힘.', keys: ['b접점', 'NC', '-|/|-', '사선', '미국'] },
  { id: 'iec-coil', cat: 'elec', sys: 'IEC', name: '코일(릴레이)', pair: 'ansi-coil', lesson: 'DR08', evidence: '코일** — IEC',
    meaning: '직사각형. 전기가 들어가면 전자석이 되어 a 접점은 닫고 b 접점은 연다. 문자 기호 K·KA(릴레이), KM(전자 접촉기). 단자 A1·A2.', keys: ['코일', '릴레이', 'K', 'KM', 'A1'] },
  { id: 'ansi-coil', cat: 'elec', sys: 'ANSI', name: '코일 -( )-', pair: 'iec-coil', lesson: 'DR08', evidence: '**동그라미**(-( )-)',
    meaning: '동그라미, 안이나 옆에 CR(제어 릴레이)·M(모터 기동기 코일) 같은 글자. 미국 도면의 «M» 코일은 모터가 아니라 기동기 코일.', keys: ['코일', 'CR', 'M', '릴레이', '미국'] },
  { id: 'iec-lamp', cat: 'elec', sys: 'IEC', name: '표시등(램프)', pair: 'ansi-lamp', lesson: 'DR08', evidence: '원 안에 **X**',
    meaning: '원 안에 X. 문자 기호 H·HL.', keys: ['램프', '표시등', 'H', 'HL', 'lamp'] },
  { id: 'ansi-lamp', cat: 'elec', sys: 'ANSI', name: '표시등(램프)', pair: 'iec-lamp', lesson: 'DR08', evidence: '원 둘레에 짧은 빛살',
    meaning: '원 둘레에 짧은 빛살, 안에 색 글자(R 빨강, G 초록)를 흔히 쓴다.', keys: ['램프', '표시등', 'pilot light', '미국'] },
  { id: 'motor', cat: 'elec', sys: '공통', name: '모터', lesson: 'DR08', evidence: '원 안에 **M**',
    meaning: '원 안에 M. IEC 문자 기호도 M(모터) — 미국 도면의 M 코일(기동기)과 헷갈리지 않게.', keys: ['모터', '전동기', 'M', 'motor'] },
  { id: 'iec-pb-no', cat: 'elec', sys: 'IEC', name: '누름 버튼(a 접점)', pair: 'ansi-pb-no', lesson: 'DR08', evidence: '누르는 손잡이',
    meaning: '접점 위에 «누르는 손잡이»를 붙여 그린다. 누를 때만 닫힌다(기동 버튼). 문자 기호 S·SB.', keys: ['누름버튼', '푸시버튼', '기동', 'PB', 'SB', '버튼'] },
  { id: 'ansi-pb-no', cat: 'elec', sys: 'ANSI', name: '누름 버튼(a 접점)', pair: 'iec-pb-no', lesson: 'DR08', evidence: 'PB: 누름 버튼',
    meaning: '두 단자 위로 떨어져 있는 다리(누르면 붙는다). 미국 문자 기호 PB. 기동 버튼에 쓴다.', keys: ['누름버튼', '푸시버튼', 'PB', '기동', '미국'] },
  { id: 'iec-pb-nc', cat: 'elec', sys: 'IEC', name: '누름 버튼(b 접점)', lesson: 'DR08', evidence: 'b 접점(NC) 누름 버튼',
    meaning: '손잡이가 붙은 «걸친» 접점. 누르지 않으면 닫혀 있다(정지 버튼).', keys: ['정지', '누름버튼', 'NC', 'SB', '버튼'] },
  { id: 'term', cat: 'elec', sys: 'IEC', name: '단자 번호 13–14 · 21–22', lesson: 'DR08', evidence: '뒷자리 **1–2** = b 접점',
    meaning: '보조 접점 두 자리 번호: 앞자리 = 순번, 뒷자리 1–2 = b 접점, 3–4 = a 접점. 코일 A1–A2, 과부하 95–96(b)·97–98(a). 실물에 새겨져 있어 체계가 달라도 대조하는 다리.', keys: ['단자', '13', '14', '21', '22', 'A1', 'A2', '95', '96'] },

  // ── 단선도 (DR11) ──
  { id: 'xfmr', cat: 'sld', sys: '공통', name: '변압기', lesson: 'DR11', evidence: '원 두 개가 겹친 모양',
    meaning: '원 두 개가 겹친 모양. 높은 전압을 낮춘다(예: 22.9 kV → 380/220 V). 옆에 용량 kVA.', keys: ['변압기', 'transformer', 'TR', 'kVA'] },
  { id: 'cb-sld', cat: 'sld', sys: '공통', name: '차단기', lesson: 'DR11', evidence: '사각형, 또는 접점 모양에 표시를 붙인 기호',
    meaning: '사각형, 또는 접점 모양에 표시를 붙인 기호. 과전류·단락 때 스스로 끊는 «자동 스위치». 3P 100AF/75AT — 실제로 끊는 기준은 AT.', keys: ['차단기', 'breaker', 'CB', 'AT', 'AF', 'MCCB'] },
  { id: 'bus', cat: 'sld', sys: '공통', name: '모선(버스)', lesson: 'DR11', evidence: '굵은 가로줄',
    meaning: '굵은 가로줄. 여러 갈래(피더)가 매달리는 «본선».', keys: ['모선', '버스', 'bus', '피더'] },
  { id: 'ieee52', cat: 'sld', sys: 'ANSI', name: '장치 번호 50·51·52', lesson: 'DR11', evidence: '«52»(교류 차단기)',
    meaning: '미국 단선도는 보호 기능을 번호로 적기도 한다(IEEE C37.2): 50 순시 과전류 · 51 한시 과전류 · 52 교류 차단기. 범례 먼저.', keys: ['52', '50', '51', 'IEEE', '장치번호', '미국'] },

  // ── 용접 (DR06) ──
  { id: 'weld-fillet', cat: 'weld', sys: 'ISO', name: '필릿 용접', lesson: 'DR06', evidence: '[[필릿 용접]] = 직각삼각형',
    meaning: '직각삼각형. 두 판이 ㄱ·T 자로 만난 모서리를 채운다. 크기는 a(목 두께) 또는 z(다리 길이), z = a × √2.', keys: ['필릿', 'fillet', '삼각형', 'a5', 'z'] },
  { id: 'weld-v', cat: 'weld', sys: 'ISO', name: '맞대기 용접(V 홈)', lesson: 'DR06', evidence: '[[맞대기 용접]] = V·I 등 홈 모양',
    meaning: 'V 모양. 판 끝을 V 로 깎아 맞대고 사이를 채운다.', keys: ['맞대기', 'V', 'butt', '홈'] },
  { id: 'weld-i', cat: 'weld', sys: 'ISO', name: '맞대기 용접(I 형)', lesson: 'DR06', evidence: '[[맞대기 용접]] = V·I 등 홈 모양',
    meaning: '나란한 두 세로선(I). 판 끝을 깎지 않고 맞대어 채운다.', keys: ['맞대기', 'I', 'butt', '홈'] },
  { id: 'weld-field', cat: 'weld', sys: '공통', name: '현장 용접(깃발)', lesson: 'DR06', evidence: '**깃발**이 있으면',
    meaning: '화살표와 기준선이 꺾이는 곳의 깃발 = 공장이 아니라 설치 현장에서 용접.', keys: ['현장용접', '깃발', 'field weld', '플래그'] },
  { id: 'weld-around', cat: 'weld', sys: '공통', name: '일주 용접(동그라미)', lesson: 'DR06', evidence: '**동그라미**면 둘레 전체',
    meaning: '꺾이는 곳의 동그라미 = 둘레 전체를 돌아가며 용접.', keys: ['일주', '둘레', 'all around', '동그라미'] },
  { id: 'weld-tail', cat: 'weld', sys: '공통', name: '꼬리', lesson: 'DR06', evidence: '**꼬리**(< 모양)',
    meaning: '기준선 끝의 < 모양. 용접 방법·규격 같은 참고 사항을 적는다.', keys: ['꼬리', 'tail', '용접방법'] },
  { id: 'weld-isoA', cat: 'weld', sys: 'ISO', name: '점선 식별선(ISO 2553 체계 A)', lesson: 'DR06', evidence: 'ISO 2553 체계 A',
    meaning: '실선 기준선 + 점선 식별선. 기호가 실선 쪽이면 화살표 쪽, 점선 쪽이면 반대 쪽을 용접.', keys: ['화살표쪽', '반대쪽', '점선', '식별선', 'ISO 2553'] },
  { id: 'weld-aws', cat: 'weld', sys: 'AWS', name: '기준선 위·아래(AWS A2.4)', lesson: 'DR06', evidence: 'AWS A2.4',
    meaning: '미국(AWS)·ISO 체계 B: 기호가 기준선 아래면 화살표 쪽, 위면 반대 쪽. 다리 길이를 기호 왼쪽에 적는다.', keys: ['화살표쪽', '반대쪽', 'AWS', '미국', '기준선'] },

  // ── 배관 아이소 (DR06) ──
  { id: 'pipe-weld', cat: 'pipe', sys: 'ISO', name: '용접 이음(점)', lesson: 'DR06', evidence: '용접 이음은 점(•)',
    meaning: '관 위의 점(•). 정확한 모양은 그 도면의 범례가 정본.', keys: ['용접이음', '점', '아이소', '배관'] },
  { id: 'pipe-flange', cat: 'pipe', sys: 'ISO', name: '플랜지 이음', lesson: 'DR06', evidence: '플랜지 이음은 관을 가로지르는 짧은 두 줄',
    meaning: '관을 가로지르는 짧은 두 줄. 이음 하나마다 가스켓 1장, 볼트·너트는 구멍 수만큼.', keys: ['플랜지', 'flange', '가스켓', '배관'] },
  { id: 'pipe-thread', cat: 'pipe', sys: 'ISO', name: '나사 이음', lesson: 'DR06', evidence: '나사 이음은 짧은 한 줄',
    meaning: '관을 가로지르는 짧은 한 줄.', keys: ['나사이음', '배관', 'threaded'] },
  { id: 'pipe-valve', cat: 'pipe', sys: 'ISO', name: '밸브', lesson: 'DR06', evidence: '마주 보는 두 삼각형',
    meaning: '마주 보는 두 삼각형(나비 리본 모양)이 기본, 그 위에 종류 표시. P&ID 밸브 종류는 P&ID 도구에서.', keys: ['밸브', 'valve', '리본', '배관'] },
  { id: 'pipe-flow', cat: 'pipe', sys: 'ISO', name: '흐름 화살표', lesson: 'DR06', evidence: '**흐름 화살표**',
    meaning: '유체가 가는 방향.', keys: ['흐름', '화살표', 'flow', '방향'] },
  { id: 'pipe-north', cat: 'pipe', sys: 'ISO', name: '방위 표시(북쪽)', lesson: 'DR06', evidence: '방위 표시(북쪽 화살표)',
    meaning: '도면이 어느 방향을 기준으로 그렸는지 — 아이소는 실제 비율이 아니라 숫자(중심선 사이 치수)만 믿는다.', keys: ['북쪽', '방위', 'north', '아이소'] },

  // ── 나사 (DR06) ──
  { id: 'thr-ext', cat: 'thread', sys: 'KS', name: '수나사(옆에서)', lesson: 'DR06', evidence: '산봉우리(손에 닿는 쪽)는 굵은 실선',
    meaning: '산봉우리 = 굵은 실선(바깥 지름), 골 = 가는 실선. 완전 나사부 끝은 굵은 실선 한 줄.', keys: ['수나사', '볼트', '나사', '산', '골'] },
  { id: 'thr-int', cat: 'thread', sys: 'KS', name: '암나사(단면)', lesson: 'DR06', evidence: '암나사(단면): 구멍 안지름(산봉우리)이 굵은 선',
    meaning: '구멍 안지름(산봉우리)이 굵은 선, 바깥쪽 골이 가는 선. 해칭은 굵은 선까지.', keys: ['암나사', '탭', '너트', '나사'] },
  { id: 'thr-end', cat: 'thread', sys: 'KS', name: '나사 끝에서 본 그림', lesson: 'DR06', evidence: '4분의 3 정도만',
    meaning: '골을 나타내는 가는 원을 4분의 3 정도만 그린다. 굵은 원 = 산봉우리.', keys: ['나사', '끝', '3/4', '원'] },

  // ── 투상·단면 (DR01·DR02) ──
  { id: 'proj-3rd', cat: 'view', sys: 'ISO', name: '제3각법 기호', lesson: 'DR01', evidence: '동심원이 사다리꼴 **오른쪽 = 제3각법**',
    meaning: '동심원이 사다리꼴 오른쪽. 본 쪽에 그린다 — 평면도는 정면도 위, 우측면도는 오른쪽(한국·미국).', keys: ['제3각법', '투상기호', 'third angle', '표제란'] },
  { id: 'proj-1st', cat: 'view', sys: 'ISO', name: '제1각법 기호', lesson: 'DR01', evidence: '왼쪽 = 제1각법',
    meaning: '동심원이 사다리꼴 왼쪽. 반대쪽에 그린다 — 평면도는 정면도 아래, 우측면도는 왼쪽(유럽 등). 모르고 읽으면 거울상 부품.', keys: ['제1각법', '투상기호', 'first angle', '표제란'] },
  { id: 'cut-line', cat: 'view', sys: 'KS', name: '절단선 A–A', lesson: 'DR02', evidence: '양 끝의 **화살표**',
    meaning: '가는 1점 쇄선, 양 끝·꺾이는 곳만 굵게. 화살표 = 잘린 면을 바라보는 방향, 글자 = 단면도 이름(A–A).', keys: ['절단선', '단면', 'A-A', 'section'] },
  { id: 'hatch', cat: 'view', sys: 'KS', name: '해칭', lesson: 'DR02', evidence: '해칭이 있다',
    meaning: '가는 실선을 보통 45° 로 같은 간격. 해칭 = 잘린 살, 빈칸 = 구멍·통로. 축·볼트·리브는 길이 방향으로 잘라도 해칭하지 않는다.', keys: ['해칭', '빗금', '단면', 'hatching'] },
  { id: 'line-hidden', cat: 'view', sys: 'KS', name: '숨은선(파선)', lesson: 'DR01', evidence: '숨은선]]: 안쪽이나 뒤쪽에 있어',
    meaning: '짧은 선이 띄엄띄엄. 안쪽·뒤쪽에 있어 안 보이는 모서리(예: 몸체 속 구멍).', keys: ['숨은선', '파선', 'hidden'] },
  { id: 'line-center', cat: 'view', sys: 'KS', name: '중심선(1점 쇄선)', lesson: 'DR01', evidence: '가는 1점 쇄선**(긴 선·점·긴 선)',
    meaning: '가는 1점 쇄선. 구멍·축의 중심, 대칭의 축.', keys: ['중심선', '1점쇄선', 'center line'] },
  { id: 'line-phantom', cat: 'view', sys: 'KS', name: '가상선(2점 쇄선)', lesson: 'DR01', evidence: '가는 2점 쇄선',
    meaning: '가는 2점 쇄선. 움직이는 부품의 다른 위치, 이웃 부품 등 «참고로 보여 주는» 모양.', keys: ['가상선', '2점쇄선', 'phantom'] },
];

const norm = (s: string) => s.toLowerCase().replace(/[\s·()\-–]/g, '');

/** 검색 — 이름·뜻·열쇠말·체계 이름에서 낱말이 모두 들어간 것 */
export function search(q: string, cat?: Cat | 'all'): Sym[] {
  const words = q.split(/\s+/).map(norm).filter(Boolean);
  return SYMBOLS.filter((s) => {
    if (cat && cat !== 'all' && s.cat !== cat) return false;
    if (!words.length) return true;
    const hay = norm([s.name, s.meaning, s.sys, CAT_NAME[s.cat], ...s.keys].join(' '));
    return words.every((w) => hay.includes(w));
  });
}

export const symById = (id: string) => SYMBOLS.find((s) => s.id === id);

/** 짝 맞추기 문제: 한쪽 체계 기호 → 다른 체계 보기 */
export const PAIRABLE = SYMBOLS.filter((s) => s.pair && s.sys === 'ANSI');

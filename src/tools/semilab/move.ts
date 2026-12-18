// 사이트 이전 체크리스트 — SE19 «해외 팹에서 일하기» 본문에서만 뽑았다.
// 단계 순서는 SE19 전문 카드의 «사이트 이전·신규 셋업의 판단 순서»:
//   가정 목록 → 위험이 큰 것부터 확인 → 현지 허가·SOP → 시운전 실측 → 기준선 기록 → 차이는 변경 관리.
// 칸마다 «국내 값 · 현지 값 · 확인한 사람·방법·날짜»를 채우면 그게 체크리스트다(SE19 기초 카드).

export const SITE_FIRST = '사이트 절차·제조사 매뉴얼 우선';

export interface Item { id: string; text: string; refs: string[] }
export interface Phase { id: string; title: string; why: string; items: Item[] }

export const PHASES: readonly Phase[] = [
  { id: 'assume', title: '1. 가정 목록 — 다른 점 다섯 갈래', why: '«국내에서 되던 것이 그대로 된다고 가정하지 않는다.» 가정은 목록으로 적고 하나씩 확인해요.', items: [
    { id: 'hz', text: '전기: 주파수(50/60 Hz) — 명판·수전 도면으로 확인', refs: ['SE19', 'EL09'] },
    { id: 'volt', text: '전기: 전압 체계와 접지 방식 — 명판·수전 도면으로 확인', refs: ['SE19'] },
    { id: 'motor', text: '배기 팬·순환 펌프 전동기가 50/60 Hz 겸용인가(명판의 정격 전압·Hz 쌍), 인버터 구동인가 직결인가', refs: ['SE19', 'EL15'] },
    { id: 'unit', text: '단위: psig/psia, °F, inch 튜브·NPT 나사', refs: ['SE19', 'DR14'] },
    { id: 'std', text: '표준 상태: 사양서·보고서 숫자가 0 °C(22.414 L/mol)냐 20 °C(24.055 L/mol)냐, 습/건, O2 보정 — 안 적혀 있으면 묻는 게 먼저', refs: ['SE19', 'SE18'] },
    { id: 'lng', text: '유틸리티: LNG 조성·발열량 — 같은 LPM 이라도 화력이 달라요(웨버 지수)', refs: ['SE19', 'L19'] },
    { id: 'press', text: '유틸리티: 연료·CDA·N2 압력', refs: ['SE19'] },
    { id: 'pcw', text: '유틸리티: PCW 온도·압력', refs: ['SE19'] },
    { id: 'exh', text: '유틸리티: 배기 덕트 부압 — 공장 덕트 부압 자체도 국내와 같은가', refs: ['SE19', 'SE10'] },
    { id: 'water', text: '유틸리티: 보충수 수질, NaOH 농도, 배수 연결', refs: ['SE19', 'SE16'] },
  ] },
  { id: 'risk', title: '2. 위험이 큰 것부터 확인 — 전기·가스·배기·인터록', why: '가정 목록 가운데 틀렸을 때 위험이 큰 것부터 봐요.', items: [
    { id: 'vf', text: '60 Hz 정격 전동기를 같은 전압의 50 Hz 에 걸면 자속이 커져(V/f ↑) 무부하에서도 뜨거워질 수 있어요 — 명판의 50 Hz 정격 전압이 현지 전압과 맞는지', refs: ['SE19', 'EL15'] },
    { id: 'over', text: '50 Hz 설계 기기를 60 Hz 에 직결하면 축동력 약 1.728배(유량 1.2 · 압력 1.44) — 전동기 정격 여유·과부하 확인', refs: ['SE19', 'FL15'] },
    { id: 'under', text: '60 Hz 기기를 50 Hz 에 직결하면 유량 약 0.833 · 정압 약 0.694배 — 배기 부압·풍량, 순환수 노즐 압력이 모자라지 않은가', refs: ['SE19', 'SE10'] },
    { id: 'gas', text: '가스: 연료 조성·압력이 버너 조건에 맞는가(위 유틸리티 확인 결과로)', refs: ['SE19'] },
    { id: 'ilk', text: '인터록: 현지 절차대로 동작을 확인 — 확인하려고 임의로 풀지 않아요', refs: ['SE19', 'SF13'] },
  ] },
  { id: 'local', title: '3. 현지 허가·절차·말', why: '절차는 현지 것이 정본이에요. 가장 가까운 문서는 그 시설의 허가 조건과 고객 사이트 EHS 규정이에요.', items: [
    { id: 'permit', text: '그 시설의 허가 조건(대기·물·온실가스) 확인 — 기준값은 시행 시점 원문으로', refs: ['SE19', 'SE18'] },
    { id: 'ehs', text: '고객 사이트 EHS 규정 확인', refs: ['SE19'] },
    { id: 'ptw', text: '현지 SOP·작업 허가 체계 확인', refs: ['SE19', 'SF13'] },
    { id: 'loto', text: '현지 LOTO 규칙·화학물질 취급 절차 확인', refs: ['SE19', 'SF04'] },
    { id: 'access', text: '출입·교육, 비상 연락 확인', refs: ['SE19', 'SF16'] },
    { id: 'readback', text: '말: 중요한 확인은 되말하기, 숫자는 단위와 함께 적어서 보여 주기(psi·kPa, °F·°C), 도면 위를 짚으며', refs: ['SE19', 'SF16'] },
  ] },
  { id: 'commission', title: '4. 시운전 실측 — «돌아간다»가 아니라 숫자로', why: '회전수·전류·풍량·부압을 숫자로 확인해요.', items: [
    { id: 'rpm', text: '회전수 실측(직결이면 주파수 비만큼 바뀌었을 거예요)', refs: ['SE19', 'EL09'] },
    { id: 'amp', text: '전류 실측', refs: ['SE19', 'EL09'] },
    { id: 'air', text: '풍량·배기 부압 실측 — 같은 덕트의 다른 장비와도 비교', refs: ['SE19', 'SE10'] },
    { id: 'nozzle', text: '순환수 노즐 압력 확인 — 분무가 약하면 흡수 효율도 떨어질 수 있어요', refs: ['SE19', 'SE12'] },
    { id: 'dre', text: 'DRE 측정(같은 잣대·양 기준으로)', refs: ['SE19', 'SE09'] },
    { id: 'drain', text: '배수 수질 측정', refs: ['SE19', 'SE17'] },
  ] },
  { id: 'baseline', title: '5. 기준선 기록·비교', why: '나라 사이 숫자를 비교하거나 보고할 때는 기준을 맞춘 뒤에 해요.', items: [
    { id: 'base', text: '시운전 실측값을 기준선으로 기록', refs: ['SE19'] },
    { id: 'align', text: '비교 전에 맞출 것: 단위 · 표준 상태(0/20 °C) · 습/건 · O2 보정 · 평균 시간 · 측정 방법 · 가동률 정의 · GWP 판', refs: ['SE19', 'SE18'] },
    { id: 'load', text: '사이트끼리 비교는 장비보다 부하와 유틸리티(가스 믹스·배기 구조·연료·보충수·기후)부터', refs: ['SE19', 'SE10'] },
  ] },
  { id: 'moc', title: '6. 차이는 변경 관리로', why: '조치는 제조사와, 변경 관리로 해요.', items: [
    { id: 'maker', text: '인버터 설정·풀리·임펠러·전동기 교체 등은 제조사와 협의해 변경 관리로', refs: ['SE19'] },
    { id: 'norpm', text: '임의로 회전수를 올리지 않아요', refs: ['SE19'] },
  ] },
];

export const ALL_ITEMS = PHASES.flatMap((p) => p.items.map((it) => ({ ...it, phase: p.id })));

/** 칸 하나의 상태 — 확인 표시 + 국내 값 · 현지 값 · 확인한 사람·방법·날짜 */
export interface ItemState { done: boolean; home: string; here: string; who: string }
export type MoveState = Record<string, ItemState>;
export const emptyItem = (): ItemState => ({ done: false, home: '', here: '', who: '' });

export function progress(s: MoveState) {
  const per = PHASES.map((p) => ({ id: p.id, done: p.items.filter((it) => s[it.id]?.done).length, total: p.items.length }));
  const done = per.reduce((a, x) => a + x.done, 0);
  const total = ALL_ITEMS.length;
  /** 확인했다고 표시했지만 «누가·어떻게·언제»가 빈 칸 */
  const unproved = ALL_ITEMS.filter((it) => s[it.id]?.done && !s[it.id].who.trim()).length;
  return { per, done, total, pct: total ? Math.round(done / total * 100) : 0, unproved };
}

/** 저장본 읽기 — 모르는 id·모양이 틀린 값은 버린다(목록이 바뀌어도 넘어지지 않게) */
export function parseMove(raw: string | null): MoveState {
  if (!raw) return {};
  try {
    const o = JSON.parse(raw) as unknown;
    if (!o || typeof o !== 'object') return {};
    const ids = new Set(ALL_ITEMS.map((x) => x.id));
    const out: MoveState = {};
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
      if (!ids.has(k) || !v || typeof v !== 'object') continue;
      const x = v as Record<string, unknown>;
      const str = (y: unknown) => (typeof y === 'string' ? y : '');
      out[k] = { done: x.done === true, home: str(x.home), here: str(x.here), who: str(x.who) };
    }
    return out;
  } catch { return {}; }
}

export function moveText(s: MoveState): string {
  const p = progress(s);
  const lines = [`[사이트 이전 체크리스트 — SE19] ${p.done}/${p.total} 확인`, `※ ${SITE_FIRST}`];
  for (const ph of PHASES) {
    lines.push(`■ ${ph.title}`);
    for (const it of ph.items) {
      const st = s[it.id] ?? emptyItem();
      const extra = [st.home && `국내 ${st.home}`, st.here && `현지 ${st.here}`, st.who && `확인 ${st.who}`].filter(Boolean).join(' · ');
      lines.push(`${st.done ? '[x]' : '[ ]'} ${it.text}${extra ? ` — ${extra}` : ''}`);
    }
  }
  return lines.join('\n');
}

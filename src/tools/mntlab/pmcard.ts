// 센서별 PM 카드(MN09) — 장치마다 «무엇 · 주기 · 점검 · 흔한 고장 · 열화 지표». 글은 MN09 레슨 문장에서만 가져온다.
// 주기는 레슨이 숫자를 주지 않는다 → 모든 카드가 «사이트 절차·제조사 매뉴얼» + «추세로 맞춤»(MN09 전문 카드)만 말한다.
// 계산 셋도 레슨 풀이 그대로: 히터 R = V² ÷ P 와 같은 것끼리 비교, MFC 영점 이동의 % 오차, 화염 신호 추세 → 청소 주기.
import { f, fx, pos, fin, type Fail } from './fmt';

export type PmGroup = 'burner' | 'heat' | 'analyzer';
export const PM_GROUPS: readonly { v: PmGroup | 'all'; label: string }[] = [
  { v: 'all', label: '전부' }, { v: 'burner', label: '버너' }, { v: 'heat', label: '히터·온도' }, { v: 'analyzer', label: '분석·계측' },
];

export const INTERVAL_TEXT = '주기는 사이트 절차·제조사 매뉴얼을 따르고, 우리 설비의 추세(as-found·화염 신호)로 맞춰요.';

export interface PmCard {
  id: string; group: PmGroup; name: string; also?: string;
  what: string;
  /** 모든 카드가 같은 글 — 레슨에 없는 고정 주기를 지어내지 않는다 */ interval: string;
  /** 주기를 맞추는 근거(열화 지표) */ trend: string;
  check: string[];
  faults: string[];
  safety?: string;
  lessons: string[];
  tool?: { href: string; label: string };
  calc?: 'heater' | 'mfc' | 'flame';
}

export const PM_CARDS: readonly PmCard[] = [
  { id: 'ign', group: 'burner', name: '점화 전극', also: '스파크 · 점화 실패',
    what: '수천 볼트 이상의 고전압으로 스파크를 튀겨 처음 불을 붙인다.',
    interval: INTERVAL_TEXT,
    trend: '점화 재시도·점화 실패 횟수 — 실패 직전 몇 주 동안 재시도가 늘었다면 상태 신호로 쓴다.',
    check: ['끝 간격이 제조사 값 안인가', '끝이 닳거나 더럽지 않은가', '퍼지 → 점화 순서 정상, 재시도 없이 한 번에 붙나(복귀 확인)'],
    faults: ['간격 벗어남·끝 마모·오염 → 스파크가 약하거나 엉뚱한 곳으로 → 점화 실패 증가', '점화 변압기 약화'],
    safety: '점검은 버너 정지·연료 차단·전원 차단 후(사이트 절차).',
    lessons: ['MN09'] },
  { id: 'ins', group: 'burner', name: '애자', also: '세라믹 절연체',
    what: '전극을 몸체와 떼어 놓는 하얀 세라믹 절연체.',
    interval: INTERVAL_TEXT,
    trend: '점화 실패 이력과 함께 본다(애자는 겉으로 멀쩡해 보일 수 있다).',
    check: ['표면에 파우더·습기가 붙지 않았나', '금(실금)이 가지 않았나'],
    faults: ['오염·습기·금 → 고전압이 전극 끝 대신 애자 표면을 타고 접지로 샘 → 점화 안 됨'],
    safety: '점검은 버너 정지·연료 차단·전원 차단 후(사이트 절차).',
    lessons: ['MN09'] },
  { id: 'uv', group: 'burner', name: 'UV 센서(화염 감시기)', also: '화염 감시기 · Flame Fail',
    what: '불꽃이 내는 짧은 자외선을 본다. 렌즈(창)는 석영이어야 한다 — 보통 유리는 이 자외선을 거의 막는다.',
    interval: INTERVAL_TEXT,
    trend: '청소 직후부터 매주 화염 신호 세기를 적는다. «청소 후 회복값»이 낮아지면 렌즈(긁힘·식각)·센서 노화·정렬 틀어짐.',
    check: ['렌즈 오염·습기·정렬', '다시 단 뒤 화염 신호가 청소 전보다 올랐나', '버너가 꺼진 상태에서 신호가 0인가(가짜로 좋은 신호 확인)'],
    faults: ['렌즈 오염 → 화염 신호 서서히 ↓ → 어느 날 화염 상실(Flame Fail)', '노화로 불꽃이 없어도 신호를 내는 고장(더 위험) — «항상 안전 쪽으로 고장 난다»고 가정하지 않는다'],
    safety: '청소는 버너 정지·연료 차단·잠금 후, 식은 다음 제조사 절차대로(렌즈 재질에 맞는 세정, 맨손 지문 금지).',
    lessons: ['MN09'], calc: 'flame' },
  { id: 'nozzle', group: 'burner', name: '버너 노즐·헤드',
    what: '연료와 공기를 내보내 불꽃 모양을 만든다.',
    interval: INTERVAL_TEXT,
    trend: '불꽃 모양·배기 CO 추세.',
    check: ['깎임·막힘·부식', '배기 CO 가 평소 수준인가(불완전 연소 L24 · 공기비 L21)'],
    faults: ['고온·파우더로 깎이고 막힘 → 불꽃이 비뚤어짐 → 한쪽 과열·CO 증가·반응실 벽 손상'],
    safety: '정비 후 연료·O₂ 라인을 풀었으면 리크 테스트(L34 — 비눗물·압력 유지, 불꽃 금지).',
    lessons: ['MN09', 'L34'] },
  { id: 'heater', group: 'heat', name: '전기 히터 엘리먼트',
    what: '저항선에 전류를 흘려 열을 낸다(EL02).',
    interval: INTERVAL_TEXT,
    trend: '같은 엘리먼트끼리 저항 비교, 절연 저항 기록.',
    check: ['전원 차단·LOTO 후 저항을 재 «정상 저항(R = V² ÷ P)»과 비교', '같은 엘리먼트끼리 비교 — 혼자 튀는 값', '몸체와의 절연 저항(MN08)'],
    faults: ['OL(무한대) → 단선', '0 Ω 에 가까움 → 단락', '혼자 높은 저항 → 저항선이 가늘어진 열화 후보(허용 범위는 제조사 자료)', '피복 손상 → 누전'],
    safety: '측정은 전원 차단·LOTO 후에만.',
    lessons: ['MN09', 'EL02'], calc: 'heater' },
  { id: 'tc', group: 'heat', name: '열전대',
    what: '히터·반응실 온도를 재는 눈(IN05).',
    interval: INTERVAL_TEXT,
    trend: '기준과의 차이(°C)의 추세 — 한 방향으로 계속 가면 드리프트.',
    check: ['기준 온도계와 비교', '같은 구역 두 센서끼리 비교', '교체 이력 기록'],
    faults: ['단선 → 번아웃 설정 방향으로 튐', '고온 장기 사용 → 드리프트: 끊기지 않고 조용히 틀린 값(단선보다 무섭다)'],
    lessons: ['MN09', 'IN05'], tool: { href: '#/tool/instlab/tc', label: '계측 실험실 — 열전대' } },
  { id: 'mfc', group: 'analyzer', name: 'MFC', also: '질량 유량 제어기 · 영점',
    what: '가스 유량을 재고 맞춘다(L29).',
    interval: INTERVAL_TEXT,
    trend: '영점 as-found 값의 추세.',
    check: ['흐름을 확실히 막은 상태에서 지시가 0인가', '조정 전 값(as-found)을 먼저 적는다(IN02)', '조정은 제조사 절차대로'],
    faults: ['영점 이동 — «고정된 양»이라 작은 유량에서 % 오차가 커진다'],
    lessons: ['MN09', 'L29', 'IN02'], calc: 'mfc' },
  { id: 'gas', group: 'analyzer', name: '가스 감지기', also: '범프 테스트 · 교정',
    what: '새는 가스를 알아챈다(IN02).',
    interval: INTERVAL_TEXT,
    trend: '교정 전 감도(as-found 지시 ÷ 교정 가스 농도)의 추세.',
    check: ['범프 테스트(가스를 대서 «울리나») ≠ 교정(«맞나») — 범프는 자주, 교정은 교정 주기마다 교정 가스로', '교정 가스·기준기의 성적서·유효기간 확인(추적성)'],
    faults: ['감도 저하 — 울려도 값이 틀릴 수 있다(범프만으로는 모른다)'],
    lessons: ['MN09', 'IN02'], tool: { href: '#/tool/instlab/cal', label: '계측 실험실 — 교정 기록' } },
  { id: 'ph', group: 'analyzer', name: 'pH 전극',
    what: '유리막이 수소 이온 농도에 따라 전압을 낸다. 이론 기울기 25 °C 59.16 mV/pH.',
    interval: INTERVAL_TEXT,
    trend: '교정 때마다 기울기 %·영점 mV — 기울기가 해마다 몇 % 떨어지나로 교체 시점 예측.',
    check: ['두 가지 완충 용액(예: pH 7.00 과 4.01, 25 °C 표시값)으로 영점·기울기 교정', '판정 예: 기울기 이론값의 95~105 %, pH 7 에서 ±15~30 mV 안쪽 — 범위는 제조사 기준'],
    faults: ['유리막 오염·노화 → 기울기가 작아짐(둔해짐)·영점 이동', '틀리면 중화 약품이 넘치거나 모자람(L17)'],
    lessons: ['MN09', 'IN11', 'L17'], tool: { href: '#/tool/instlab/ph', label: '계측 실험실 — pH 교정(풀이 ① 계산)' } },
];

/** 검색·묶음 거르기 — 이름·별칭·본문 어디든 */
export function filterCards(q: string, g: PmGroup | 'all', cards: readonly PmCard[] = PM_CARDS): PmCard[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return cards.filter((c) => {
    if (g !== 'all' && c.group !== g) return false;
    if (!words.length) return true;
    const hay = [c.name, c.also ?? '', c.what, c.trend, ...c.check, ...c.faults, c.safety ?? ''].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** 정비 후 «정상 복귀 확인» 목록(MN09) — 목록과 기준값은 사이트 절차·제조사 매뉴얼 우선 */
export const RETURN_CHECKS: readonly string[] = [
  '리크 테스트 — 연료·O₂ 라인을 풀었으면 반드시(L34, 비눗물·압력 유지, 불꽃 금지)',
  '인터록 원복 — 정비 중 우회·강제한 것이 모두 돌아왔나(MN08)',
  '퍼지 → 점화 순서 정상, 점화 재시도 없이 한 번에 붙나',
  '화염 신호 — 정비 전보다 올랐나(렌즈·정렬 확인)',
  '온도 — 반응실·출구 온도가 평소 범위로 올라오나',
  '배기 CO — 평소 수준인가(불꽃 모양·공기비 이상 확인)',
  '압력 — 가스압·차압·부압이 평소 범위인가',
  '기록 — 위 값을 숫자로 적어 새 기준선으로 남긴다',
];

// ───────────── 카드 안 계산(레슨 풀이 그대로) ─────────────

/** 히터: 정상 저항 R = V² ÷ P, 측정값들 중 혼자 튀는 것 — 기준은 나머지의 평균 */
export function heaterCheck(V: number, P: number, measured: number[]): { ok: true; R: number; rows: { r: number; base: number; pct: number; flag: string }[]; steps: string[] } | Fail {
  const errors: string[] = [];
  if (!pos(V)) errors.push('전압은 0보다 큰 수(V)예요.');
  if (!pos(P)) errors.push('전력은 0보다 큰 수(W)예요.');
  if (measured.some((x) => !fin(x) || x < 0)) errors.push('측정 저항은 0 이상의 수예요(OL 은 «OL» 로 적으면 단선으로 봐요).');
  if (errors.length) return { ok: false, errors };
  const R = (V * V) / P;
  const steps = [`R = V² ÷ P = ${f(V)}² ÷ ${f(P)} = ${f(V * V)} ÷ ${f(P)} = **${fx(R, 1)} Ω**`];
  const rows = measured.map((r, i) => {
    const others = measured.filter((_, j) => j !== i);
    const base = others.length ? others.reduce((a, b) => a + b, 0) / others.length : R;
    const pct = ((r - base) / base) * 100;
    return { r, base, pct, flag: '' };
  });
  // 가장 많이 튀는 하나만 «열화 후보», 0 에 가까우면 단락 후보
  if (rows.length >= 3) {
    const worst = rows.reduce((a, b) => (Math.abs(b.pct) > Math.abs(a.pct) ? b : a));
    const i = rows.indexOf(worst);
    const base = worst.base;
    steps.push(`나머지 평균 = ${fx(base, 1)} Ω → 차이 = (${f(worst.r)} − ${fx(base, 1)}) ÷ ${fx(base, 1)} × 100 = **${fx(worst.pct, 1)} %**`);
    rows[i].flag = worst.pct > 0 ? '혼자 높음 — 열화 후보(허용 범위는 제조사 자료)' : '혼자 낮음 — 확인';
  }
  rows.forEach((x) => { if (x.r < 0.05 * R) x.flag = '0 Ω 에 가까움 — 단락 후보'; });
  return { ok: true, R, rows, steps };
}

/** MFC 영점 이동이 주는 % 오차 = 영점 이동 ÷ 흘리는 유량 × 100 (같은 단위) */
export function mfcZero(offset: number, flows: number[]): { ok: true; rows: { q: number; pct: number }[]; steps: string[] } | Fail {
  if (!fin(offset) || offset < 0) return { ok: false, errors: ['영점 이동은 0 이상의 수예요(크기만).'] };
  if (!flows.length || flows.some((q) => !pos(q))) return { ok: false, errors: ['유량은 0보다 큰 수예요.'] };
  const rows = flows.map((q) => ({ q, pct: (offset / q) * 100 }));
  return { ok: true, rows, steps: rows.map((r) => `${f(offset)} ÷ ${f(r.q)} × 100 = **${fx(r.pct, 1)} %**`) };
}

/** 화염 신호 추세: 일정한 속도로 떨어진다고 보고(직선) 기준 도달 주·청소 주기·연 횟수 */
export function flameTrend(signals: number[], trip: number, cleanAt: number): { ok: true; rate: number; weeksToTrip: number; interval: number; perYear: number; steps: string[] } | Fail {
  const errors: string[] = [];
  if (signals.length < 2 || signals.some((s) => !fin(s))) errors.push('주마다 잰 화염 신호를 두 개 이상 넣어 주세요.');
  if (!fin(trip)) errors.push('차단 기준(%)을 넣어 주세요.');
  if (!fin(cleanAt)) errors.push('청소할 신호(%)를 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const first = signals[0], last = signals[signals.length - 1], weeks = signals.length - 1;
  const rate = (first - last) / weeks;
  if (!(rate > 0)) return { ok: false, errors: ['신호가 떨어지지 않아요 — 이 자료로는 주기를 정할 수 없어요(추세를 더 모아요).'] };
  if (!(cleanAt > trip)) return { ok: false, errors: ['청소할 신호는 차단 기준보다 높아야 여유가 생겨요.'] };
  if (!(first > cleanAt)) return { ok: false, errors: ['청소 직후 신호가 «청소할 신호»보다 높아야 해요.'] };
  const weeksToTrip = (first - trip) / rate;
  const interval = (first - cleanAt) / rate;
  const perYear = 52 / interval;
  return {
    ok: true, rate, weeksToTrip, interval, perYear,
    steps: [
      `떨어지는 속도 = (${f(first)} − ${f(last)}) ÷ ${weeks}주 = **${fx(rate, 1)} %p/주**`,
      `기준 도달 = (${f(first)} − ${f(trip)}) ÷ ${fx(rate, 1)} = **${f(weeksToTrip, 1)}주**`,
      `청소 주기 = (${f(first)} − ${f(cleanAt)}) ÷ ${fx(rate, 1)} = **${f(interval, 1)}주**`,
      `1년 = 52 ÷ ${f(interval, 2)} = ${fx(perYear, 2)} → 약 **${Math.round(perYear)}번**`,
    ],
  };
}

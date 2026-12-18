// 허가서 빈칸 채우기 — 화기 작업 허가(SF13 현장 카드·풀이 ①②)와 인터록 바이패스 허가(SF11 현장 카드·풀이 ②).
// 숫자 빈칸의 정답은 아래 함수로 계산한다(레슨 값과 같은지 검사). 실제 양식·서명자·유효 시간은 사이트 절차가 우선.

/** vol% = %LEL × LFL ÷ 100 (SF13 공식 카드) */
export const lelToVol = (pctLel: number, lfl: number) => (pctLel * lfl) / 100;
export const volToPpm = (vol: number) => vol * 1e4;
export const FT = 0.3048;
export const circleArea = (r: number) => Math.PI * r * r;
/** «HH:MM» + 분 */
export function addMinutes(hhmm: string, min: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const t = (h * 60 + m + min) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
/** 바이패스 기간 동안 요구가 올 확률 ≈ 요구 빈도(/년) × 일수 ÷ 365 (SF11 풀이 ②) */
export const bypassDemand = (perYear: number, days: number) => (perYear * days) / 365;

const f2 = (v: number) => v.toFixed(2);

export interface Blank {
  id: string;
  /** 허가서 칸 이름 */
  field: string;
  /** 칸에 붙은 설명(상황) */
  prompt: string;
  options: string[];
  answer: string;
  why: string;
}
export interface Form { id: string; title: string; lesson: string; scene: string; blanks: Blank[] }

const LFL_CH4 = 5.0; // 이 앱 기준 메탄 LFL(chem L25) — 메탄 교정 계기
const gap = lelToVol(6, LFL_CH4), duct = lelToVol(15, LFL_CH4);
const demand = bypassDemand(0.2, 14), normal = 0.2 * 0.005;

export const FORMS: readonly Form[] = [
  {
    id: 'hot', lesson: 'SF13', title: '화기 작업 허가 — 덕트 플랜지 볼트 절단',
    scene: '녹슨 덕트 플랜지 볼트가 안 풀려 «잘라야겠다»는 상황. 메탄으로 교정한 계기(LFL 5.0 vol%)로 재 보니 작업 자리 0 %LEL, 플랜지 틈 6 %LEL, 덕트 안 15 %LEL.',
    blanks: [
      { id: 'first', field: '작업 방법', prompt: '허가를 쓰기 전에 먼저 볼 것',
        options: ['불을 안 쓰는 방법(침투제·볼트 분리 공구·유압 너트 커터)', '바로 가스 절단', '소화기만 옆에 두기', '야간에 빨리 끝내기'],
        answer: '불을 안 쓰는 방법(침투제·볼트 분리 공구·유압 너트 커터)',
        why: '가장 좋은 대책은 불을 안 쓰는 방법이에요. 되면 화기 허가가 필요 없어요(SF01 제거·대체).' },
      { id: 'gap', field: '측정 — 플랜지 틈', prompt: '6 %LEL 은 몇 vol%?',
        options: [`${f2(gap)} vol%`, `${f2(gap / 10)} vol%`, `${f2(gap * 10)} vol%`, `${f2(6 / LFL_CH4)} vol%`],
        answer: `${f2(gap)} vol%`, why: `6 × 5.0 ÷ 100 = ${f2(gap)} vol% = ${volToPpm(gap).toLocaleString('en-US')} ppm.` },
      { id: 'duct', field: '측정 — 덕트 안', prompt: '15 %LEL 은 몇 vol%?',
        options: [`${f2(duct)} vol%`, `${f2(duct / 10)} vol%`, `${f2(duct * 10)} vol%`, `${f2(15 / LFL_CH4)} vol%`],
        answer: `${f2(duct)} vol%`, why: `15 × 5.0 ÷ 100 = ${f2(duct)} vol% = ${volToPpm(duct).toLocaleString('en-US')} ppm — OSHA 밀폐 공간의 «위험 분위기» 선(10 %LFL)마저 넘어요.` },
      { id: 'go', field: '판정', prompt: '이 측정값으로 시작해도 되나?',
        options: ['시작하지 않는다 — 가스 원인 제거·퍼지·환기 뒤 다시 잰다', '작업 자리가 0 %LEL 이니 시작', '화재 감시자를 두고 시작', '덕트 안은 상관없으니 시작'],
        answer: '시작하지 않는다 — 가스 원인 제거·퍼지·환기 뒤 다시 잰다',
        why: '작업 자리가 0 이어도 자르는 순간 불티와 열이 플랜지 틈·덕트 안 가스로 가요.' },
      { id: 'radius', field: '주변 가연물', prompt: '국내 기준: 반경 몇 m 안에 가연물이 있으면 화재 감시자?',
        options: ['3 m', '5 m', '11 m', '35 m'], answer: '11 m',
        why: `국내 11 m(산업안전보건기준에 관한 규칙). OSHA 35 ft = ${(35 * FT).toFixed(1)} m 로 거의 같아요. 반경 11 m 원은 ${circleArea(11).toFixed(1)} m² — «주변 조금»이 아니에요.` },
      { id: 'detector', field: '화재 감지기', prompt: '작업 동안 화재 감지기를 막아야 한다면?',
        options: ['바이패스 — 허가 + 기간 + 보상 조치(화재 감시자) + 원복 확인', '말없이 덮개를 씌운다', '감지기 전원을 뽑아 둔다', '방재 센터에 구두로만 알린다'],
        answer: '바이패스 — 허가 + 기간 + 보상 조치(화재 감시자) + 원복 확인',
        why: '감지기를 막는 것도 바이패스예요(SF11).' },
      { id: 'watch', field: '화재 감시 종료', prompt: '15:20 에 작업이 끝났다. 사이트 기준이 «끝난 뒤 60분»이면?',
        options: [addMinutes('15:20', 60), addMinutes('15:20', 30), '15:20', addMinutes('15:20', 90)], answer: addMinutes('15:20', 60),
        why: `30분 기준이면 ${addMinutes('15:20', 30)}, 사이트가 60분이면 ${addMinutes('15:20', 60)} — 더 엄한 쪽을 따라요(SF02).` },
      { id: 'sign', field: '서명', prompt: '누가 서명하나?',
        options: ['발행자(구역·장비 책임) + 수행 책임자', '수행자 혼자', '안전 담당만', '서명 없이 구두로'],
        answer: '발행자(구역·장비 책임) + 수행 책임자',
        why: '구역을 책임지는 발행자와 실제로 일하는 수행 책임자가 같은 그림을 보고 서명해요(필요하면 가스 측정자·안전 담당).' },
      { id: 'close', field: '네 덩어리', prompt: '허가서 = 위험 확인 + 대책 + 서명 + ( ? )',
        options: ['종료 확인', '보호구', '사진', '작업 속도'], answer: '종료 확인',
        why: '끝나면 감시 시간 → 감지기 복구 확인 → 정리 → 허가 종료 서명.' },
    ],
  },
  {
    id: 'bypass', lesson: 'SF11', title: '인터록 바이패스 허가 — 저수위 스위치 고장',
    scene: '세정수 탱크 저수위 스위치가 고장 나 «저수위» 신호를 계속 내고 장비가 멈춰요. 교체 부품은 내일 와요. «바이패스하고 돌리자»는 요청.',
    blanks: [
      { id: 'alt', field: '먼저', prompt: '바이패스 전에 볼 것',
        options: ['다른 길 — 같은 사양 예비품? 세운 채 기다릴 수 있나?', '바로 점퍼선 연결', '스위치 배선 분리', '설정값을 낮춰 신호를 끈다'],
        answer: '다른 길 — 같은 사양 예비품? 세운 채 기다릴 수 있나?', why: '바이패스는 마지막 선택이에요.' },
      { id: 'who', field: '승인', prompt: '누가 승인하나?',
        options: ['정해진 승인권자의 서면 승인', '현장 작업자 혼자 판단', '교대장과 구두 합의', '고객사 운전원에게 전화'],
        answer: '정해진 승인권자의 서면 승인', why: '혼자 판단·구두 합의 금지. 공정 장비와 신호를 주고받으면 상대 장비 담당도 포함(SF11).' },
      { id: 'until', field: '기간', prompt: '언제까지?',
        options: ['끝나는 시각을 적는다(부품 교체까지, 최대 몇 시간)', '필요 없어질 때까지', '다음 정기 보수까지', '적지 않는다'],
        answer: '끝나는 시각을 적는다(부품 교체까지, 최대 몇 시간)', why: '기간이 없으면 «임시 다리»가 «길»이 돼요.' },
      { id: 'comp', field: '보상 조치', prompt: '그 인터록이 하던 일을 무엇이 대신하나?',
        options: ['정해진 간격으로 사람이 탱크 수위를 직접 확인·기록 + 이상 시 즉시 정지 기준', '없음 — 짧으니까', '«주의» 표지만 붙인다', '운전원에게 조심하라고 말한다'],
        answer: '정해진 간격으로 사람이 탱크 수위를 직접 확인·기록 + 이상 시 즉시 정지 기준',
        why: '다른 원리의 수위계로 경보, 운전 범위 제한도 보상 조치가 될 수 있어요.' },
      { id: 'mark', field: '표시·인계', prompt: '바이패스 중임을 어떻게 알리나?',
        options: ['제어 화면·현장에 «바이패스 중» 표시 + 교대 인계서에 기록', '내 수첩에 적는다', '알리지 않는다', '다음 날 보고'],
        answer: '제어 화면·현장에 «바이패스 중» 표시 + 교대 인계서에 기록', why: '교대가 바뀌어도 «상태»가 넘어가야 해요(SF13 교대 인계).' },
      { id: 'restore', field: '원복 확인', prompt: '수리 뒤 무엇을 하고 닫나?',
        options: ['바이패스 해제 → 기능 시험으로 실제 동작 확인 → 서명', '해제만 한다', '경보가 안 뜨면 끝', '다음 정기 시험 때 확인'],
        answer: '바이패스 해제 → 기능 시험으로 실제 동작 확인 → 서명', why: '바이패스 = 허가 + 기간 + 보상 조치 + 원복 확인.' },
      { id: 'risk', field: '위험 크기', prompt: `진짜 요구가 연 0.2회, SIF 의 PFD 0.005. 14일을 보상 조치 없이 바이패스하면 그동안 요구가 올 확률은? (평소 1년 ${normal})`,
        options: [demand.toFixed(4), normal.toFixed(4), (0.2 * 14).toFixed(1), (demand * 0.005).toFixed(6)],
        answer: demand.toFixed(4),
        why: `0.2 × 14 ÷ 365 = ${demand.toFixed(4)} — 평소 1년 위험(${normal})의 약 ${(demand / normal).toFixed(1)}배, 2주가 «약 7.7년 치»예요.` },
    ],
  },
];

export function gradeForm(form: Form, picks: Record<string, string | undefined>) {
  const at = form.blanks.map((b) => picks[b.id] === b.answer);
  return { right: at.filter(Boolean).length, total: form.blanks.length, at };
}

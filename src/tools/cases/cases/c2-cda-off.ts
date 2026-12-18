// 사례 2 — CDA 를 껐더니 CO 가 줄었다 (chem L33 의 예시 데이터 그대로)
import type { CaseDef } from '../engine';

const roleText = '공정 가스(수소 등) 희석, 노즐·벽 냉각, 화염 모양, 분석기 시료 흡인·퍼지';

export const CASE_CDA_OFF: CaseDef = {
  id: 'cda-off',
  no: 2,
  title: 'CDA 를 껐더니 CO 가 줄었다',
  difficulty: 3,
  summary: '우연한 CDA 차단에 CO 가 약 300 → 40 ppm. «그럼 CDA 를 아예 끄자»는 말이 나왔어요.',
  lessons: ['L33', 'L34', 'L35', 'MN13', 'SF11'],
  numberSources: ['L33', 'L34', 'L35'],
  start: 'start',
  report: {
    equipment: '버너형 스크러버 B(가상)',
    symptom: '평소 배기 CO 약 300 ppm(건) — 우연한 CDA 차단 때 약 40 ppm 으로 감소',
  },
  nodes: [
    {
      id: 'start',
      title: '우연한 관찰',
      text:
        '버너형 스크러버 B(가상)의 배기 CO 는 늘 **약 300 ppm** 이었어요. 어느 날 CDA 배관 점검으로 CDA 가 차단됐는데, CO 가 **약 40 ppm** 으로 내려갔어요. «CO 가 높으면 공기를 늘린다»는 상식과 반대예요.\n\n팀장이 말해요. «그럼 CDA 를 아예 끄자.» 무엇부터 할까요?',
      data: [
        {
          title: '설정·측정',
          readings: [
            { label: '메탄', now: '10', unit: 'LPM' },
            { label: '순산소', now: '25', unit: 'LPM' },
            { label: 'CDA', before: '200', now: '0', unit: 'LPM', note: '점검으로 차단' },
            { label: '공정 N2', now: '100', unit: 'LPM' },
            { label: '건배기 O2', before: '약 14.9', now: '약 4.3', unit: '%' },
            { label: '배기 CO(건)', before: '약 300', now: '약 40', unit: 'ppm' },
          ],
        },
        {
          title: '배기 CO 트렌드',
          trend: { title: '배기 CO', unit: 'ppm', from: 300, to: 40, shape: 'step', at: 0.6, xLabels: ['평소', 'CDA 차단 뒤'] },
        },
      ],
      choices: [
        {
          id: 'mass', label: 'ppm 을 양(g/h)으로 바꿔, 희석 착시인지부터 본다', minutes: 15, kind: 'evidence', methods: ['양으로 보기'],
          feedback: '좋아요. 공기 양이 바뀐 일은 늘 «양»으로 봐요(L33).',
          next: 'mass',
          report: { 조사: 'CO 를 양으로 환산 — 희석 착시라면 약 822 ppm 으로 «올라야» 했으나 실제 약 40 ppm → 진짜 감소(사실)' },
        },
        {
          id: 'cutNow', label: 'CO 가 줄었으니 오늘부터 CDA 를 끄고 운전한다', minutes: 10, kind: 'swap',
          feedback: '근거도, 검토도 없이 운전 조건을 바꿨어요. CDA 는 연소 공기만 하는 게 아닐 수 있어요.',
          next: 'cutNow',
          report: { 조치: 'CDA 차단 운전으로 바꿈(검토 없음)' },
        },
        {
          id: 'illusion', label: 'CDA 가 빠져 덜 묽어졌으니 낮아 보일 뿐 — 무시한다', minutes: 5, kind: 'guess',
          feedback: '방향이 반대예요. 덜 묽어지면 같은 CO 라도 ppm 이 «올라야» 해요.',
          next: 'illusion',
        },
      ],
    },
    {
      id: 'cutNow',
      title: '검토 없이 끈 뒤',
      text: `CDA 를 끄면 λ 는 1.25 — 산소는 아직 남아요. 그런데 CDA 가 맡던 다른 일(${roleText})을 아무도 확인하지 않았고, 운전 조건 변경에 검토도 없었어요.`,
      choices: [
        {
          id: 'revert', label: 'CDA 를 200 LPM 으로 되돌리고, 숫자부터 확인한다', minutes: 15, kind: 'evidence', methods: ['양으로 보기'],
          feedback: '되돌린 건 잘했어요. 이제 순서대로 가요.',
          next: 'mass',
          report: { 조사: 'CDA 를 200 LPM 으로 되돌린 뒤 CO 를 양으로 환산 — 기대 약 822 ppm 대 실제 약 40 ppm → 진짜 감소(사실)' },
        },
      ],
    },
    {
      id: 'illusion',
      title: '착시일까?',
      text: 'CDA 200 LPM 을 끊으면 건배기가 315 → 115 LPM 으로 줄어요. CO 의 양이 그대로라면 같은 CO 가 더 적은 배기에 담기니 ppm 은 **올라야** 해요.',
      choices: [
        {
          id: 'mass', label: '기대값과 실제를 숫자로 비교한다', minutes: 15, kind: 'evidence', methods: ['양으로 보기'],
          feedback: '좋아요. 방향이 헷갈릴 땐 언제나 절대량으로.',
          next: 'mass',
          report: { 조사: 'CO 를 양으로 환산 — 희석 착시라면 약 822 ppm 으로 «올라야» 했으나 실제 약 40 ppm → 진짜 감소(사실)' },
        },
      ],
    },
    {
      id: 'mass',
      title: '양으로 보기',
      text: '희석 착시라면 ppm 이 약 822 로 올랐어야 해요. 실제는 약 40 ppm — CO 가 **진짜로 덜 생겼어요**. 양으로는 약 20.5배 줄었어요(ppm 으로는 7.5배로 작게 보여요).',
      data: [
        {
          title: 'CO 를 양으로(L33 풀이 ②)',
          readings: [
            { label: '건배기', before: '315', now: '115', unit: 'LPM' },
            { label: 'CO 양이 그대로라면 = 300 × 315 ÷ 115', now: '약 822', unit: 'ppm' },
            { label: '실제 측정', now: '약 40', unit: 'ppm' },
            { label: 'CO 배출량', before: '7.09', now: '0.345', unit: 'g/h' },
            { label: '감소 배율(양 / ppm)', now: '약 20.5배 / 7.5배' },
          ],
        },
      ],
      choices: [
        {
          id: 'curve', label: 'λ 와 화염 온도를 계산해 CO–공기비 곡선의 어디에 있었는지 본다', minutes: 15, kind: 'evidence', methods: ['판별 측정'],
          feedback: 'CDA 를 켠 운전점은 «오른쪽 언덕» — 공기가 너무 많아 불꽃이 식었어요.',
          next: 'curve',
          report: {
            조사: 'λ 3.35 → 1.25, 단열 화염 온도 약 1,049 → 1,953 K(엔진), 체류 시간 약 1.33배 — 측정 O2(약 14.9 → 4.3 %)와 계산이 맞음',
            원인: 'CDA 200 LPM 이 과잉 공기(λ 3.35)로 불꽃을 약 1,049 K 로 식혀 CO 산화가 덜 됨(추정, 계단 시험으로 확인 예정)',
          },
        },
      ],
    },
    {
      id: 'curve',
      title: '곡선 위의 자리',
      text: 'CDA 를 켜면 λ 3.35, 끄면 1.25. 오른쪽 언덕은 완만하지만 **왼쪽 벽은 절벽**이에요. CDA 를 얼마로 줄일지 시험으로 찾아야 해요.',
      data: [
        {
          title: 'CDA 에 따른 λ·단열 화염 온도(엔진, 해리 무시)',
          readings: [
            { label: 'CDA 0', now: 'λ 1.25 · 약 1,953', unit: 'K' },
            { label: 'CDA 50', now: 'λ 1.78 · 약 1,566', unit: 'K' },
            { label: 'CDA 100', now: 'λ 2.30 · 약 1,328', unit: 'K' },
            { label: 'CDA 150', now: 'λ 2.83 · 약 1,167', unit: 'K' },
            { label: 'CDA 200(지금)', now: 'λ 3.35 · 약 1,049', unit: 'K' },
          ],
          note: '왼쪽 벽: 순산소가 18 LPM 뿐인 버너에서 CDA 를 끊으면 λ 0.90 → CO 약 3.6 %(약 36,364 ppm).',
        },
      ],
      choices: [
        {
          id: 'plan', label: '계단 시험을 계획한다: CDA 200 → 150 → 100 → 50 → 0, 단마다 안정 뒤 CO·O2·화염 신호 기록 — 시작 전에 정지 조건(O2 하한·CO 급상승·화염 불안정·%LEL 경보)을 적는다', minutes: 30, kind: 'evidence', methods: ['판별 측정', '안전 먼저'],
          feedback: '계단식이면 곡선도 그리고 안전도 지켜요. 정지 조건을 «먼저» 적은 게 핵심이에요.',
          next: 'roles',
          report: { 조사: '계단 시험(CDA 200 → 150 → 100 → 50 → 0) — 단마다 CO·O2·화염 신호 기록, 정지 조건(O2 하한·CO 급상승·화염 불안정·%LEL 경보) 사전 설정' },
        },
        {
          id: 'once', label: '빨리 보려고 CDA 를 한 번에 0 으로 끊고, 시험 동안 저산소 경보·인터록은 바이패스해 둔다', minutes: 5, kind: 'unsafe',
          feedback: '멈춰요. 한 번에 끊으면 골짜기를 지나 왼쪽 벽까지 갈 수 있고, 그때 막아 줄 장치를 스스로 꺼 둔 셈이에요.',
          next: 'endUnsafe',
        },
        {
          id: 'edge', label: '순산소까지 줄여 λ 를 1 바로 위에 맞춘다 — CO 가 가장 낮은 바닥', minutes: 20, kind: 'swap',
          feedback: '바닥 바로 옆이 절벽이에요. MFC 오차나 연료 조성 변화로 λ 가 몇 % 만 흔들려도 왼쪽 벽으로 떨어져요.',
          next: 'endEdge',
          report: { 조치: '순산소까지 줄여 λ 를 1 바로 위로 — 여유 없는 운전점' },
        },
      ],
    },
    {
      id: 'roles',
      title: 'CDA 의 다른 역할',
      text: `시험 전에 CDA 가 하는 다른 일을 확인해요: ${roleText}. 하나라도 걸리면 «CDA 0» 은 답이 아니에요. 바뀐 운전점에서 화염 감시·저산소 차단 설정이 맞는지도 봐요.`,
      choices: [
        {
          id: 'moc', label: '역할을 확인하고, 계단 시험 결과로 운전 범위를 정해 변경 관리로 올린다(λ 1 아래 금지 · O2·CO·%LEL 감시 · 인터록 설정 확인)', minutes: 90, kind: 'fix',
          feedback: '성능보다 «흔들려도 안전한 것»을 먼저 봤어요. 바닥보다 조금 오른쪽, 여유 있는 자리를 골라요.',
          next: 'verify',
          report: {
            원인: 'CDA 200 LPM 의 과잉 공기(λ 3.35)가 불꽃을 약 1,049 K 로 식혀 CO 산화가 덜 됨 — 계단 시험으로 확인',
            조치: '계단 시험 결과로 CDA 운전 범위를 줄임(λ 1 아래 금지, O2·CO·%LEL 감시) — 변경 관리 승인',
            재발: '운전 조건 변경 검토에 «CDA 의 다른 역할»과 «화염 감시·저산소 차단 설정» 확인 추가 — 같은 구성 설비에 수평 전개',
          },
        },
      ],
    },
    {
      id: 'verify',
      title: '확인',
      text: '새 운전점에서 «좋아졌다»를 어떻게 보일까요?',
      choices: [
        {
          id: 'revert', label: '마지막에 CDA 200 으로 되돌려 CO 가 다시 약 300 ppm 이 되는지 보고(재현), 새 운전점은 CO g/h 로 확인한다', minutes: 40, kind: 'fix', methods: ['복귀 확인', '양으로 보기'],
          feedback: '되돌리면 증상이 돌아오는 재현까지 봤어요 — 가장 강한 근거예요(L35).',
          next: 'endOk',
          report: { 근거: 'CDA 200 으로 되돌리자 CO 가 다시 약 300 ppm(재현) · 새 운전점 CO 를 g/h 로 전후 비교(약 7.09 → 0.345 g/h 수준)' },
        },
        {
          id: 'ppm', label: 'ppm 이 내려갔으니 끝', minutes: 5, kind: 'guess',
          feedback: 'ppm 으로는 7.5배, 양으로는 약 20.5배였어요. 공기 양이 바뀌는 조치는 ppm 이 효과를 틀리게 보여요.',
          next: 'endPpm',
          report: { 근거: 'CO ppm 감소만 확인 — g/h·재현 없음' },
        },
      ],
    },
    {
      id: 'endOk',
      title: '해결',
      text: '착시를 지우고(양으로), 곡선의 자리를 찾고(계산), 안전 조건 안에서 계단으로 시험하고, 다른 역할과 변경 관리까지 챙겼어요.',
      end: { kind: 'solved', title: '상식과 반대인 관찰을 끝까지 풀었어요', text: 'λ 3.35 → 1.25 로 여전히 1 보다 크고, 온도·시간이 함께 좋아졌어요(3T).', status: '새 CDA 운전 범위로 운전 — CO g/h·O2·%LEL 감시 중, 같은 구성 설비 확인 예정' },
    },
    {
      id: 'endEdge',
      title: '절벽 옆에 섰어요',
      text: '지금은 CO 가 낮아도, 흔들림 한 번에 CO 와 미연 연료가 폭증하는 자리예요.',
      end: { kind: 'partial', title: '여유 없는 운전점', text: '오른쪽 언덕은 완만해서, 바닥보다 조금 오른쪽에 있으면 CO 가 약간 높아도 흔들림에 강해요(L33).', status: '운전점을 λ 1 바로 위로 옮김 — 여유·감시·변경 관리 없음' },
    },
    {
      id: 'endPpm',
      title: '검증이 약해요',
      text: '방향은 맞았지만 근거가 약해요. 재현과 양(g/h)이 빠졌어요.',
      end: { kind: 'partial', title: '닫았지만 근거 부족', text: '«같은 조건에서 g/h 로 확인 예정»이라고 남겨야 할 상태예요(L35).', status: 'CDA 줄여 운전 중 — g/h 전후 비교·재현 없음' },
    },
    {
      id: 'endUnsafe',
      title: '안전 실패',
      text: '한 번에 끊으면 λ 가 1 아래로 떨어질 수 있고, CO 와 타지 않은 연료가 덕트에 모여 다시 탈 수 있어요. 그 순간 막아 줄 경보·인터록은 꺼져 있어요.',
      end: {
        kind: 'unsafe', title: '경보를 끄고 한 번에 끊기 — 하지 않는 일', text: '이 길은 여기서 멈춰요.',
        status: '작업 중지 — CDA 원복, 경보·인터록 원복·기능 확인 후 사이트 절차대로 보고',
        why: '공기를 줄일 때는 λ 1 아래 금지, O2·CO·%LEL 감시, 정지 조건을 먼저 정하고 계단으로 줄여요(L33). 시험 때문에 경보·인터록을 끄는 것은 바이패스 관리(허가·기간·보상 조치·원복 확인, SF11) 밖의 «인터록 제거»예요.',
      },
    },
  ],
};

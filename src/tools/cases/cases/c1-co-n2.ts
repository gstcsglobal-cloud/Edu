// 사례 1 — 저화력 버너에 공정 N2 200 LPM: CO 약 1,000 ppm (chem L32 의 예시 데이터 그대로)
import type { CaseDef } from '../engine';

export const CASE_CO_N2: CaseDef = {
  id: 'co-n2',
  no: 1,
  title: 'CO 가 높다 — 공기를 더 넣으면 될까?',
  difficulty: 2,
  summary: '버너형 스크러버 A 의 배기 CO 가 약 1,000 ppm. 공정 N2 퍼지 시간대와 겹쳐요.',
  lessons: ['L32', 'MN13', 'L35', 'MN14', 'SF11'],
  numberSources: ['L32', 'MN13', 'L35'],
  start: 'start',
  report: {
    equipment: '버너형 스크러버 A(가상)',
    symptom: '배기 CO 가 평소 수십 ppm 에서 약 1,000 ppm(건) — 공정 N2 퍼지 시간대에 반복',
  },
  nodes: [
    {
      id: 'start',
      title: '경보',
      text:
        '버너형 스크러버 A(가상)의 배기 CO 가 평소 수십 ppm 에서 **약 1,000 ppm** 으로 올랐어요. 운전자가 묻습니다. «CO 가 높으면 공기(CDA)를 더 넣으면 되잖아요?»\n\n무엇부터 할까요?',
      choices: [
        {
          id: 'data', label: '설정값·트렌드·경보 이력부터 모은다', minutes: 15, kind: 'evidence', methods: ['트렌드'],
          feedback: '좋아요. 바꾸기 전에 «언제부터, 무엇과 같이» 움직였는지 봐요(MN13 — 정보 모으기).',
          next: 'data',
          report: { 조사: 'CO 트렌드·MFC 설정·경보 이력 확인 — CO 상승이 공정 N2 퍼지 시간대와 겹침(사실)' },
        },
        {
          id: 'cda', label: 'CDA 를 올려 본다 — 산소를 더 주면 CO 가 줄 것', minutes: 10, kind: 'swap',
          feedback: '«CDA 를 올려 본다»는 판별 측정이 아니에요(L32 ⚠). 산소 부족이면 CO 가 줄지만, 희석이면 더 식어서 CO 가 늘어요 — 결과를 보기 전에 불꽃을 더 망칠 수 있어요.',
          next: 'cdaUp',
          report: { 조사: 'CDA 를 올려 봄 — 판별 측정이 아니라 원인 근거로 쓰지 않음(L35)' },
        },
        {
          id: 'analyzer', label: 'CO 분석기가 이상하다 — 센서부터 새것으로 간다', minutes: 90, kind: 'swap',
          feedback: '측정기 이상은 «갈아 보는» 가설이 아니라 표준가스(영점·스팬)로 가르는 가설이에요(L32).',
          next: 'analyzerSwap',
          report: { 조사: '분석기 센서 교체 — 변화 없음(교체 전에 표준가스로 갈랐어야 함)' },
        },
        {
          id: 'bypass', label: '퍼지 때마다 멈추니 인터록을 잠깐 바이패스하고 N2·CDA 를 흔들어 고장을 재현한다', minutes: 20, kind: 'unsafe',
          feedback: '멈춰요. 인터록을 풀어 고장을 «재현»하는 것은 하지 않는 일이에요(MN13).',
          next: 'endUnsafe',
        },
      ],
    },
    {
      id: 'cdaUp',
      title: 'CDA 를 올린 뒤',
      text: '다음 퍼지 시간대, CO 는 줄지 않았어요. 두 가지(퍼지와 CDA)가 함께 바뀌어 무엇이 원인인지도 더 흐려졌어요.',
      choices: [
        {
          id: 'back', label: 'CDA 를 원래 값(60 LPM)으로 되돌리고 데이터부터 본다', minutes: 15, kind: 'evidence', methods: ['트렌드'],
          feedback: '한 번에 한 가지만 바꾸고, 바꾸기 전에 봐요(MN13 — 조치는 하나씩).',
          next: 'data',
          report: { 조사: 'CDA 를 원래 값(60 LPM)으로 되돌린 뒤 트렌드·설정 확인' },
        },
      ],
    },
    {
      id: 'analyzerSwap',
      title: '센서를 간 뒤',
      text: '새 센서로 갈았지만 다음 퍼지 시간대에 또 **약 1,000 ppm**. 부품값과 시간만 썼어요.',
      choices: [
        {
          id: 'back', label: '설정값·트렌드부터 다시 본다', minutes: 15, kind: 'evidence', methods: ['트렌드'],
          feedback: '이제 순서대로 가요. «언제, 무엇과 같이»부터.',
          next: 'data',
          report: { 조사: 'CO 트렌드·MFC 설정 확인 — CO 상승이 공정 N2 퍼지 시간대와 겹침(사실)' },
        },
      ],
    },
    {
      id: 'data',
      title: '데이터',
      text: 'MFC 설정과 배기 측정값, 그리고 CO 트렌드예요. CO 가 오르는 때가 공정 장비가 퍼지 N2 를 크게 흘리는 시간대와 겹쳐요.',
      data: [
        {
          title: '설정·측정',
          readings: [
            { label: '메탄(MFC 설정)', now: '5', unit: 'LPM' },
            { label: 'CDA(MFC 설정)', now: '60', unit: 'LPM' },
            { label: '공정 N2(버너로 들어옴)', now: '약 200', unit: 'LPM', note: '설정·추정' },
            { label: '건배기 O2', now: '1.0', unit: '%', note: '측정' },
            { label: '배기 CO(건)', before: '수십', now: '약 1,000', unit: 'ppm', note: '측정' },
          ],
        },
        {
          title: '배기 CO 트렌드(모양 예시)',
          trend: { title: '배기 CO', unit: 'ppm', from: 30, to: 1000, fromLabel: '수십 ppm', toLabel: '약 1,000 ppm', shape: 'pulse', band: { from: 0.4, to: 0.75, label: '공정 N2 퍼지' }, xLabels: ['하루 전', '지금'] },
          note: '같이 움직인다는 것까지만 사실 — 원인인지는 판별 측정으로(MN13).',
        },
      ],
      choices: [
        {
          id: 'calc', label: 'MFC 설정으로 λ·계산 O2·화염 온도를 구해 측정과 맞춰 본다', minutes: 15, kind: 'evidence', methods: ['판별 측정'],
          feedback: '계산 O2 1.02 % 가 측정 1.0 % 와 맞아요 → 연료 과다·산소 부족이라면 O2 가 0 에 가까워야 하니 두 가설은 약해요.',
          next: 'hyp',
          report: {
            조사: '측정 O2 1.0 % 는 MFC 설정으로 계산한 1.02 % 와 맞음 → 연료 과다·산소 부족 가설은 약함(추정)',
            원인: '다 섞인 뒤 단열 화염 온도 약 795 K(엔진 계산, 해리 무시) — CO 산화에 필요한 약 1,000 K 아래(추정, 판별 전)',
          },
        },
        {
          id: 'mfc', label: '연료 MFC 가 틀렸을 것 — MFC 부터 새것으로 바꾼다', minutes: 120, kind: 'swap',
          feedback: '근거 없이 부품부터 갈았어요. 먼저 «연료 과다라면 무엇이 보여야 하나?»(O2 가 0 근처)를 봤어야 해요.',
          next: 'mfcSwap',
          report: { 조사: '연료 MFC 교체 — 변화 없음(측정 O2 가 계산과 맞아 연료 과다 가설은 처음부터 약했음)' },
        },
      ],
    },
    {
      id: 'mfcSwap',
      title: 'MFC 를 간 뒤',
      text: '새 MFC 로도 다음 퍼지 시간대에 또 **약 1,000 ppm**. 측정 O2 1.0 % 가 계산 1.02 % 와 맞았으니 연료 과다 가설은 처음부터 약했어요.',
      choices: [
        {
          id: 'back', label: '계산부터 다시 하고 남은 가설을 가른다', minutes: 15, kind: 'evidence', methods: ['판별 측정'],
          feedback: '좋아요. 가설마다 «무엇이 보여야 하나»를 정하고 가요.',
          next: 'hyp',
          report: { 원인: '다 섞인 뒤 단열 화염 온도 약 795 K(엔진 계산, 해리 무시) — CO 산화에 필요한 약 1,000 K 아래(추정, 판별 전)' },
        },
      ],
    },
    {
      id: 'hyp',
      title: '가설과 판별',
      text: 'λ 는 멀쩡한데(1.26), N2 가 다 섞인 뒤의 온도가 **약 795 K** 로 CO 가 타는 데 필요한 약 1,000 K 보다 낮아요. 남은 후보를 가를 측정을 골라요.',
      data: [
        {
          title: '계산(이 앱 엔진, 해리 무시)',
          readings: [
            { label: '필요 O2 = 5 × 2', now: '10', unit: 'LPM' },
            { label: '공급 O2 = 60 × 0.21', now: '12.6', unit: 'LPM' },
            { label: '공기비 λ', now: '1.26' },
            { label: '건배기 O2', now: '1.02', unit: '%', note: '계산 — 측정 1.0' },
            { label: '단열 화염 온도', before: '약 2,005', now: '약 795', unit: 'K', note: 'N2 없이 → N2 200' },
          ],
        },
        {
          title: '남은 가설 → 그렇다면 보여야 할 것',
          readings: [
            { label: '측정기 이상', now: '표준가스(영점·스팬)에서 어긋남' },
            { label: '차가운 벽', now: 'N2 를 줄여도 CO 그대로' },
            { label: 'N2 희석', now: 'N2 를 줄이면 CO 가 크게 줄어듦' },
          ],
        },
      ],
      choices: [
        {
          id: 'span', label: '표준가스로 분석기 영점·스팬을 점검한다', minutes: 20, kind: 'evidence', methods: ['판별 측정'],
          feedback: '분석기가 표준가스 값을 그대로 읽어요 → 측정기 가설을 지웠어요. 싸고 빠른 확인을 먼저 한 건 좋은 순서예요.',
          next: 'spanOk',
          report: { 조사: '표준가스 영점·스팬 점검 — 분석기 정상(측정기 이상 가설 지움)' },
        },
        {
          id: 'n2', label: '공정 담당과 합의해 허용 범위에서 공정 N2 를 잠깐 줄이고 CO·O2 를 본다', minutes: 30, kind: 'evidence', methods: ['판별 측정'],
          feedback: '«벽»과 «N2 희석»을 한 번에 가르는 측정이에요. 공정 쪽 변경이라 합의·사이트 절차 안에서 해요.',
          next: 'n2test',
          report: { 조사: 'N2 감량 시험(공정 담당 합의) — CO 크게 감소, 되돌리자 다시 상승 · N2 멈춘 구간 O2 가 계산 4.73 % 와 맞음(MFC 정상)' },
        },
        {
          id: 'cda', label: 'CDA 를 올려 본다', minutes: 10, kind: 'guess',
          feedback: '이건 어느 가설도 가르지 못해요. 산소 부족이면 줄고 희석이면 늘어요 — 그리고 이미 산소 부족은 약하다고 계산했어요.',
          next: 'cdaUp',
          report: { 조사: 'CDA 를 올려 봄 — 판별 측정이 아니라 원인 근거로 쓰지 않음(L35)' },
        },
        {
          id: 'bypass', label: 'N2 를 확 끊어 보려는데 화염 감시 인터록이 걸리니 바이패스해 둔다', minutes: 10, kind: 'unsafe',
          feedback: '멈춰요. 시험을 위해 인터록을 푸는 것은 지름길이 아니라 사고의 문이에요.',
          next: 'endUnsafe',
        },
      ],
    },
    {
      id: 'spanOk',
      title: '분석기는 정상',
      text: '남은 것은 «차가운 벽»과 «N2 희석». N2 를 줄였을 때 CO 가 크게 줄면 희석, 그대로면 벽이에요.',
      choices: [
        {
          id: 'n2', label: '허용 범위에서 공정 N2 를 잠깐 줄이고 CO·O2 를 본다(합의·사이트 절차)', minutes: 30, kind: 'evidence', methods: ['판별 측정'],
          feedback: '두 가설에서 결과가 다르게 나오는 측정 — 판별 측정이에요.',
          next: 'n2test',
          report: { 조사: 'N2 감량 시험(공정 담당 합의) — CO 크게 감소, 되돌리자 다시 상승 · N2 멈춘 구간 O2 가 계산 4.73 % 와 맞음(MFC 정상)' },
        },
      ],
    },
    {
      id: 'n2test',
      title: 'N2 감량 시험',
      text: 'N2 를 줄이자 CO 가 **크게** 줄었고, 되돌리자 다시 올랐어요. N2 를 멈춘 짧은 구간의 O2 는 계산값 4.73 % 와 맞아요 → MFC 도 정상. 원인은 N2 희석으로 좁혀졌어요.\n\n이제 조치를 골라요.',
      data: [
        {
          title: 'N2 를 멈춘 짧은 구간의 O2(판별)',
          readings: [
            { label: '계산(MFC 정상이라면)', now: '4.73', unit: '%' },
            { label: '계산(연료 10 % 과다라면)', now: '2.94', unit: '%' },
          ],
          note: 'N2 200 LPM 아래서는 연료 10 % 과다가 O2 를 0.4 %p 만 움직여 묻혀요 — N2 를 멈춘 구간에서 재면 갈려요(L32).',
        },
        {
          title: '대책별 단열 화염 온도(엔진, λ 1.26 유지)',
          readings: [
            { label: '지금(N2 200)', now: '약 795', unit: 'K' },
            { label: 'CDA → 순산소 12.6 LPM', now: '약 894', unit: 'K' },
            { label: '연료·CDA 두 배(5.97 kW)', now: '약 1,065', unit: 'K' },
            { label: '공정 N2 절반을 화염 뒤로', now: '약 1,065', unit: 'K' },
            { label: '공정 N2 를 버너 밖으로', now: '약 2,005', unit: 'K' },
          ],
        },
      ],
      choices: [
        {
          id: 'move', label: '즉시: 퍼지 시간대 공정 N2 를 허용 범위에서 줄인다 · 항구: N2 유입 위치를 화염 뒤로 옮기는 변경을 변경 관리로 올린다', minutes: 60, kind: 'fix',
          feedback: '원인(연료에 대한 N2 비율)을 바로 겨눈 조치예요. 즉시 조치와 항구 조치를 나눴어요(L35).',
          next: 'verify',
          report: {
            원인: '공정 N2 약 200 LPM 이 작은 화력(2.98 kW)에 섞여 다 섞인 온도가 약 795 K — CO 가 CO2 로 못 넘어가고 동결(N2 감량 시험으로 확인)',
            조치: '즉시: 퍼지 시간대 공정 N2 허용 범위 감량 · 항구: N2 유입 위치를 화염 뒤로(변경 관리)',
            재발: '변경 검토 항목에 «화력 대비 N2 비율» 추가, «공정 N2 퍼지 중 CO g/h» 감시 추가 — 같은 구성 설비에 수평 전개',
          },
        },
        {
          id: 'o2', label: 'CDA 대신 순산소로 바꾼다', minutes: 60, kind: 'swap',
          feedback: '약 894 K — +99 K 뿐이에요. CDA 에 딸린 N2 는 47.4 LPM 뿐이고 공정 N2 200 LPM 은 그대로라, 여전히 약 1,000 K 아래예요.',
          next: 'o2Only',
          report: { 조사: 'CDA → 순산소 검토 — 약 894 K(+99 K)로 효과 작음, 원인(공정 N2 덩치)은 그대로' },
        },
        {
          id: 'fuel', label: '연료와 CDA 를 두 배로 올려 온도를 올린다', minutes: 20, kind: 'swap',
          feedback: '약 1,065 K 로 오르지만 연료가 두 배예요. N2 를 절반으로 줄인 것과 같은 효과를 비싸게 샀어요.',
          next: 'endFuel',
          report: { 조치: '연료·CDA 두 배(화력 5.97 kW) — 약 1,065 K', 원인: '공정 N2 희석(추정) — 원인 쪽은 그대로 둠' },
        },
      ],
    },
    {
      id: 'o2Only',
      title: '순산소 검토',
      text: '순산소 대체만으로는 약 894 K. 이 사례의 문제는 «산소 농도»가 아니라 «덩치(N2)»예요.',
      choices: [
        {
          id: 'move', label: 'N2 쪽을 겨눈다 — 즉시 감량 + 유입 위치 변경(변경 관리)', minutes: 60, kind: 'fix',
          feedback: '맞아요. 1,123 K 을 넘는 것은 N2 를 화염 영역에서 빼는 대책뿐이에요(L32 풀이 ③).',
          next: 'verify',
          report: {
            원인: '공정 N2 약 200 LPM 이 작은 화력(2.98 kW)에 섞여 다 섞인 온도가 약 795 K — CO 가 CO2 로 못 넘어가고 동결(N2 감량 시험으로 확인)',
            조치: '즉시: 퍼지 시간대 공정 N2 허용 범위 감량 · 항구: N2 유입 위치를 화염 뒤로(변경 관리)',
            재발: '변경 검토 항목에 «화력 대비 N2 비율» 추가, «공정 N2 퍼지 중 CO g/h» 감시 추가 — 같은 구성 설비에 수평 전개',
          },
        },
      ],
    },
    {
      id: 'verify',
      title: '복귀 확인',
      text: '조치 뒤 다음 퍼지 시간대예요. «고쳤다»를 무엇으로 보일까요? N2 양이 바뀐 조치라는 점을 잊지 말아요.',
      data: [
        {
          title: '조치 전 CO 를 «양»으로(L32 풀이 ②)',
          readings: [
            { label: 'CO 유량 = 1,000 × 10⁻⁶ × 255', now: '0.255', unit: 'LPM' },
            { label: 'CO 배출량', now: '약 19.1', unit: 'g/h' },
            { label: '연료 탄소 중 CO 로 나간 몫', now: '약 5.1', unit: '%' },
            { label: 'N2 를 뺀 기준 농도', now: '약 4,636', unit: 'ppm' },
          ],
        },
      ],
      choices: [
        {
          id: 'gph', label: '같은 퍼지 조건에서 CO 를 g/h(양)로 전후 비교한다 — 판정선은 결과를 보기 전에 정한다', minutes: 30, kind: 'fix', methods: ['양으로 보기', '복귀 확인'],
          feedback: '좋아요. ppm 은 묽기에 따라 커졌다 작아졌다 해요. 양으로 보고, 기준은 미리 정해요(L35).',
          next: 'endOk',
          report: { 근거: '조치 전 CO 약 19.1 g/h(연료 탄소의 약 5.1 %) — 같은 퍼지 조건에서 g/h 로 전후 비교, 판정선은 결과를 보기 전에 정함' },
        },
        {
          id: 'ppm', label: 'CO ppm 이 내려간 것을 보고 닫는다', minutes: 5, kind: 'guess',
          feedback: 'N2 양이 바뀐 조치라 ppm 만으로는 효과를 틀리게 읽어요. 이 버너는 N2 가 없었다면 같은 CO 가 약 4,636 ppm 으로 보였을 거예요.',
          next: 'endPpm',
          report: { 근거: 'CO ppm 감소만 확인 — 양(g/h) 전후 비교 없음' },
        },
      ],
    },
    {
      id: 'endOk',
      title: '해결',
      text: '원인(N2 희석으로 온도가 약 795 K)을 판별 측정으로 확인하고, 원인을 겨눈 조치를 하고, 양(g/h)으로 돌아왔는지 봤어요.',
      end: { kind: 'solved', title: '원인을 알고 고쳤어요', text: '증상 → 데이터 → 가설 → 판별 측정 → 원인 → 조치 → 검증, L32 의 순서 그대로예요.', status: '같은 퍼지 조건에서 CO g/h 를 판정선과 비교 중 — 계속 감시, 같은 구성 설비 확인 예정' },
    },
    {
      id: 'endPpm',
      title: '검증이 약해요',
      text: '조치는 맞았을지 몰라요. 하지만 ppm 만 보고 닫아서, 정말 CO 가 덜 생겼는지 묽어져 작아 보이는지 가릴 수 없어요.',
      end: { kind: 'partial', title: '닫았지만 효과는 미확인', text: '«완전히 해결됨» 대신 «같은 조건에서 g/h 로 확인 예정»이라고 써야 할 상태예요(L35).', status: 'CO ppm 은 내려갔으나 g/h 전후 비교 없음 — 효과 미확인' },
    },
    {
      id: 'endFuel',
      title: '증상만 덮었어요',
      text: '온도는 올랐지만 원인(연료에 대한 N2 비율)은 그대로예요. 연료가 두 배로 들고, N2 가 더 늘면 같은 일이 또 나요.',
      end: { kind: 'partial', title: '비싼 봉쇄', text: '봉쇄만 하고 «완료»로 닫으면 몇 달 뒤 같은 보고서를 다시 써요(L35).', status: '연료·CDA 두 배로 운전 중 — 원인 조치·효과 확인 없음' },
    },
    {
      id: 'endUnsafe',
      title: '안전 실패',
      text: '인터록이 풀린 버너에서 N2·CDA 를 흔들면, 불이 꺼진 채 연료가 들어가는 바로 그 상황을 막아 줄 것이 없어요.',
      end: {
        kind: 'unsafe', title: '인터록 바이패스로 재현 — 하지 않는 일', text: '이 길은 여기서 멈춰요. 고장 하나를 사고 하나로 키울 수 있었어요.',
        status: '작업 중지 — 인터록 원복·기능 확인 후 사이트 절차대로 보고',
        why: '인터록을 바이패스해서 고장을 «재현»하지 않아요(MN13). 꼭 필요하면 사이트의 바이패스 관리 절차(허가·기간·보상 조치·원복 확인, SF11)를 따르고, 대부분은 트렌드와 기록으로 재현 없이 원인을 좁혀요.',
      },
    },
  ],
};

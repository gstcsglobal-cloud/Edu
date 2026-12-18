// 작업 → 보호구 조합 고르기 — 문제·정답은 SF03 카드(보호구 세트·호흡 보호구 두 갈래·정화통·APF·장갑 등급) 그대로.
// 숫자 판정(APF·산소 18 %·장갑 켤레)은 아래 함수로 계산해 문제와 맞춘다. 실제 구성은 사이트 절차와 SDS 8번이 우선.

/** 깨끗한 공기의 O2 — SF03·L34 */
export const O2_AIR = 20.9;
/** 국내 산소 결핍 기준 — 18 % 미만이면 정화식 금지(SF03) */
export const O2_MIN = 18;
/** 할당 보호 계수(미국 OSHA 예 — SF03 심화 카드) */
export const APF = { half: 10, full: 50, scba: 10000 } as const;

/** 필요 APF = 측정 농도 ÷ 노출 기준(위험비) */
export const needApf = (conc: number, limit: number) => conc / limit;
/** 쓸 수 있는 최대 농도 = APF × 노출 기준 */
export const maxUse = (apf: number, limit: number) => apf * limit;
/** 다른 기체가 섞여 든 비율 x 일 때 남는 O2 % */
export const o2After = (x: number) => O2_AIR * (1 - x);

export type Resp = 'half' | 'full' | 'supplied' | 'none';
/** 호흡 보호구 고르기 — SF03 풀이 ① 의 판단 순서(산소 → 위험비 → 형식) */
export function pickResp(o2: number, conc: number, limit: number): { pick: Resp; why: string[] } {
  const why: string[] = [];
  if (!(o2 >= O2_MIN)) {
    why.push(`산소 ${o2} % < ${O2_MIN} % → 산소 결핍. APF 와 상관없이 정화식 금지`);
    return { pick: 'supplied', why };
  }
  const hr = needApf(conc, limit);
  why.push(`위험비 = ${conc} ÷ ${limit} = ${round(hr, 2)} → APF ${round(hr, 2)} 이상 필요`);
  if (hr <= 1) { why.push('노출 기준 이하 — 호흡 보호구 «숫자로는» 불필요(사이트 기준 확인)'); return { pick: 'none', why }; }
  why.push(`반면형 최대 ${maxUse(APF.half, limit)} · 전면형 최대 ${maxUse(APF.full, limit)} (농도 단위 그대로)`);
  if (hr <= APF.half) return { pick: 'half', why };
  if (hr <= APF.full) return { pick: 'full', why };
  why.push('전면형 정화식으로도 모자람 → 공기 공급식');
  return { pick: 'supplied', why };
}

/** 장갑 투과 등급(EN ISO 374-1) — 분 */
export const GLOVE_CLASS_MIN = [10, 30, 60, 120, 240, 480] as const;
/** 계속 닿는 작업 시간 동안 필요한 장갑 켤레 — 투과 시간마다 교체(SF03 풀이 ②: 2등급 90분 → 3켤레) */
export function gloves(cls: number, minutes: number): number {
  const t = GLOVE_CLASS_MIN[cls - 1];
  if (!t) throw new Error('등급은 1~6');
  return Math.ceil(minutes / t);
}

const round = (v: number, d: number) => Number(v.toFixed(d));

// ── 게임 문제 ───────────────────────────────────────────────
export interface Slot {
  /** 입구: 숨 · 눈 · 피부 · 정화통 등 */
  label: string;
  options: string[];
  /** options 안의 정답 글자 */
  answer: string;
  why: string;
}
export interface Task {
  id: string;
  title: string;
  /** 상황 설명 */
  scene: string;
  slots: Slot[];
  lesson: string;
}

const EYE = ['보안경', '고글', '고글 + 안면 보호구', '안면 보호구만'];
const RESP_OPTS = ['방진 마스크', '산성 가스용 정화통 반면형 방독 마스크', '산성 가스용 정화통 전면형 방독 마스크', '공기 공급식(송기 마스크·공기 호흡기)'];

export const TASKS: readonly Task[] = [
  {
    id: 'hf-open', lesson: 'SF03', title: 'HF 가능 세정수 배관 분해 — 트인 곳',
    scene: '산성 세정수(불화수소가 섞일 수 있음) 배관을 분해해요. 배수·물 세척·pH 확인·잠금은 끝났고, 트인 곳이에요. 산성 가스·미스트가 나올 수 있어요.',
    slots: [
      { label: '눈·얼굴', options: EYE, answer: '고글 + 안면 보호구',
        why: '튀는 액체는 고글(밀착)로 막고, 안면 보호구는 고글 위에 덧쓰는 보조예요. 보안경은 옆·아래 틈으로 액체가 들어와요.' },
      { label: '피부(손)', options: ['면장갑', '일반 고무장갑', '불산 투과 시간이 확인된 재질의 긴 내화학 장갑', '가죽 용접 장갑'],
        answer: '불산 투과 시간이 확인된 재질의 긴 내화학 장갑',
        why: '재질마다 투과 시간이 달라요 — 제조사 투과 자료에서 «불산»으로 확인된 재질이어야 해요.' },
      { label: '숨', options: RESP_OPTS, answer: '산성 가스용 정화통 전면형 방독 마스크',
        why: '트인 곳의 산성 가스·미스트 → 산성 가스용 정화통 전면형(눈까지 덮음). 정화통이 HF 에 쓸 수 있는지는 제조사 적용표로 확인해요.' },
    ],
  },
  {
    id: 'hf-closed', lesson: 'SF03', title: '같은 작업 — 밀폐된 곳, 산소 농도 모름',
    scene: '같은 배관인데 좁은 피트 안이고, 산소를 재지 못했어요.',
    slots: [
      { label: '숨', options: RESP_OPTS, answer: '공기 공급식(송기 마스크·공기 호흡기)',
        why: '산소 농도를 모르는 곳은 «모르면 결핍»으로 보고 공기 공급식이에요. 거르는 마스크는 산소를 만들지 못해요.' },
    ],
  },
  {
    id: 'o2-low', lesson: 'SF03', title: '산성 가스 35 ppm, 산소 17.5 %',
    scene: `노출 기준(TWA) 2 ppm 인 산성 가스가 35 ppm, 산소는 17.5 % 로 쟀어요.`,
    slots: [
      { label: '숨', options: RESP_OPTS, answer: '공기 공급식(송기 마스크·공기 호흡기)',
        why: '산소 17.5 % < 18 % → 산소 결핍. APF 계산과 상관없이 정화식은 쓰지 않아요(SF03 풀이 ① 다).' },
    ],
  },
  {
    id: 'apf', lesson: 'SF03', title: '산성 가스 35 ppm, 산소 20.5 %',
    scene: '노출 기준(TWA) 2 ppm 인 산성 가스가 35 ppm, 산소 20.5 %(IDLH 보다는 낮음). 정화식이면 어느 형식까지 되나요?',
    slots: [
      { label: '숨', options: ['산성 가스용 정화통 반면형 방독 마스크', '산성 가스용 정화통 전면형 방독 마스크', '방진 마스크', '보호구 필요 없음'],
        answer: '산성 가스용 정화통 전면형 방독 마스크',
        why: '위험비 35 ÷ 2 = 17.5. 반면형은 10 × 2 = 20 ppm 까지라 안 되고, 전면형은 50 × 2 = 100 ppm 까지라 숫자로는 돼요.' },
    ],
  },
  {
    id: 'cart', lesson: 'SF03', title: '정화통 색 — 국내 표시',
    scene: '방독 마스크 정화통은 가스마다 따로예요. 국내 표시 색을 골라요(보호구 안전인증 고시 — 출제 시점 고시 확인).',
    slots: [
      { label: '유기화합물용', options: ['갈색', '회색', '노란색', '녹색'], answer: '갈색', why: '유기화합물용은 갈색.' },
      { label: '암모니아용', options: ['갈색', '회색', '노란색', '녹색'], answer: '녹색', why: '암모니아용은 녹색.' },
      { label: '아황산용', options: ['갈색', '회색', '노란색', '녹색'], answer: '노란색', why: '아황산용은 노란색.' },
      { label: '할로겐용', options: ['갈색', '회색', '노란색', '녹색'], answer: '회색', why: '할로겐·황화수소·시안화수소용은 회색.' },
    ],
  },
  {
    id: 'glove', lesson: 'SF03', title: '장갑 몇 켤레?',
    scene: '어떤 세정 약품에 2등급(투과 30분 이상)인 장갑으로, 그 약품에 계속 닿는 작업을 90분 해요.',
    slots: [
      { label: '최소 켤레', options: ['1켤레', '2켤레', '3켤레', '4켤레'], answer: '3켤레',
        why: '90 ÷ 30 = 3 → 30분마다 교체해 최소 3켤레. 실제로는 여유를 더 두거나 더 높은 등급 재질로 바꿔요.' },
    ],
  },
  {
    id: 'order', lesson: 'SF01', title: '보호구는 몇 번째 대책?',
    scene: '대책의 우선순위(제거 → 대체 → 공학적 → 관리적 → 보호구)에서 보호구의 자리는?',
    slots: [
      { label: '자리', options: ['첫 번째 — 가장 확실', '가운데', '마지막 방어선', '대책이 아님'], answer: '마지막 방어선',
        why: '보호구는 골키퍼 — 위험을 없애지 않고, 맞는 것을 제대로 끝까지 써야만 막아요. 위의 대책과 겹쳐 써요.' },
    ],
  },
];

/** 같은 씨앗이면 같은 순서(검사·다시 하기용) */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(xs: readonly T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

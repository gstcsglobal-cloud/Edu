// 위험성 평가 행렬 — SF01 의 예시 잣대 그대로(가능성 1~5 × 중대성 1~5, 등급 1~4 낮음 · 5~9 보통 · 10~25 높음).
// 잣대·등급 경계는 «레슨이 예시로 든 것»이고 실제는 사업장 기준표가 정한다 — 화면에 그렇게 밝힌다.

export const LIKELIHOOD = ['거의 없음', '드묾', '가끔', '자주', '매우 자주'] as const;
export const SEVERITY = ['응급 처치 정도', '가벼운 치료', '일을 쉬는 부상', '장해가 남는 부상', '사망'] as const;

export type Grade = 'low' | 'mid' | 'high';
export const GRADE_LABEL: Record<Grade, string> = { low: '낮음', mid: '보통', high: '높음' };
export const GRADE_ACT: Record<Grade, string> = {
  low: '지금 관리 유지',
  mid: '계획을 세워 개선',
  high: '작업 전에 개선 — 개선 전엔 작업하지 않음',
};

const lvl = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5;

/** 위험성 = 가능성 × 중대성 (SF01 공식 카드) */
export function score(l: number, s: number): number {
  if (!lvl(l) || !lvl(s)) throw new Error('가능성·중대성은 1~5 정수');
  return l * s;
}

/** SF01 예시 등급 — 1~4 낮음 · 5~9 보통 · 10~25 높음 */
export function grade(sc: number): Grade {
  if (sc >= 10) return 'high';
  if (sc >= 5) return 'mid';
  return 'low';
}

/** 감소율(%) = (전 − 후) ÷ 전 × 100 — SF01 풀이 ① (15 → 5 = 66.7 %) */
export function reduction(before: number, after: number): number {
  return ((before - after) / before) * 100;
}

export interface RiskRow {
  hazard: string;
  l: number; s: number;
  measure: string;
  /** 대책 후 — 비우면 아직 안 매김 */
  l2?: number; s2?: number;
}

export interface RatedRow extends RiskRow {
  score: number; grade: Grade;
  /** 중대성 5(사망) — 점수와 상관없이 따로 본다(SF01) */
  fatal: boolean;
  after?: { score: number; grade: Grade; cut: number; fatal: boolean };
}

export function rate(r: RiskRow): RatedRow {
  const sc = score(r.l, r.s);
  const out: RatedRow = { ...r, score: sc, grade: grade(sc), fatal: r.s === 5 };
  if (r.l2 !== undefined && r.s2 !== undefined && lvl(r.l2) && lvl(r.s2)) {
    const a = score(r.l2, r.s2);
    out.after = { score: a, grade: grade(a), cut: reduction(sc, a), fatal: r.s2 === 5 };
  }
  return out;
}

/** 고칠 순서 — 점수 큰 것부터, 같으면 중대성 큰 것부터(SF01 풀이 ②: 다 12 → 가 10 → 나 8 → 라 5) */
export function priority(rows: RiskRow[]): RatedRow[] {
  return rows.map(rate).sort((a, b) => b.score - a.score || b.s - a.s);
}

/** 레슨 예시 — 그대로 불러 볼 수 있게 */
export const PRESETS: Record<'tank' | 'entry' | 'four', { label: string; sub: string; rows: RiskRow[] }> = {
  tank: {
    label: '탱크 청소 평가표', sub: 'SF01 현장 카드',
    rows: [
      { hazard: '세정수 배수 중 튐(산성, HF 가능)', l: 3, s: 4, measure: '배수 후 물로 헹굼·pH 확인, 고글·안면 보호구·내산 장갑' },
      { hazard: '탱크 내부 진입 — N2 퍼지 라인이 열려 질식', l: 2, s: 5, measure: 'N2 라인 잠금(SF04), 진입 전 산소 측정, 강제 환기, 감시인' },
      { hazard: '순환 펌프가 갑자기 기동', l: 2, s: 4, measure: '전원 잠금·표지(SF04)' },
      { hazard: '젖은 바닥에서 미끄러짐', l: 3, s: 2, measure: '물기 제거, 미끄럼 방지 장화' },
    ],
  },
  entry: {
    label: '대책 전후', sub: 'SF01 풀이 ① — 15 → 5',
    rows: [
      { hazard: '탱크 내부 진입 — N2 라인 열려 질식(대책 A: 이중 차단·잠금 + 측정 + 환기)', l: 3, s: 5, measure: '대책 A', l2: 1, s2: 5 },
      { hazard: '같은 위험(대책 B: «주의하라» 교육만)', l: 3, s: 5, measure: '대책 B', l2: 2, s2: 5 },
    ],
  },
  four: {
    label: '무엇부터 고치나', sub: 'SF01 풀이 ② — 가·나·다·라',
    rows: [
      { hazard: '가: 공압 실린더 잔압 해소 생략', l: 2, s: 5, measure: '' },
      { hazard: '나: 무거운 펌프를 혼자 들기', l: 4, s: 2, measure: '' },
      { hazard: '다: 산성 세정수 튐', l: 3, s: 4, measure: '' },
      { hazard: '라: 공구 떨어뜨림(발등)', l: 5, s: 1, measure: '' },
    ],
  },
};

const pct = (v: number) => `${v.toFixed(1)} %`;

/** 표를 글로 — 복사·저장용 */
export function toText(rows: RiskRow[]): string {
  const lines = ['위험성 평가표 (가능성 × 중대성, SF01 예시 잣대 — 사업장 기준표가 우선)', ''];
  priority(rows).forEach((r, i) => {
    lines.push(`${i + 1}. ${r.hazard || '(이름 없음)'}`);
    lines.push(`   대책 전: ${r.l} × ${r.s} = ${r.score} ${GRADE_LABEL[r.grade]}${r.fatal ? ' · 중대성 5 따로 검토' : ''}`);
    if (r.measure) lines.push(`   대책: ${r.measure}`);
    if (r.after) lines.push(`   대책 후: ${r.l2} × ${r.s2} = ${r.after.score} ${GRADE_LABEL[r.after.grade]} (감소 ${pct(r.after.cut)})`);
  });
  return lines.join('\n');
}

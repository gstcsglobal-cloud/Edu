// 열화상 판독 퀴즈(MN07) — 가상 열화상(그림) 한 장 + 세 상 전류로 «무엇이 문제이고 얼마나 급한가»를 고른다.
// 판정 구간은 레슨이 옮긴 NETA 정비 시험 기준의 상간 비교 예(1~3 조사 · 4~15 일정 수리 · 15 초과 즉시) — 사이트·제조사 기준이 우선.
import { f, fx, rng, shuffle } from './fmt';

export type Neta = '정상' | '조사 필요' | '일정 잡아 수리' | '즉시 수리';
/** 같은 부품·비슷한 부하 비교 ΔT(°C) → 구간 */
export function netaClass(dT: number): Neta {
  if (dT > 15) return '즉시 수리';
  if (dT >= 4) return '일정 잡아 수리';
  if (dT >= 1) return '조사 필요';
  return '정상';
}
/** 낮은 부하에서 잰 ΔT 를 정격으로 어림 보정 ΔT × (I정격/I측정)^k (레슨: k = 2) */
export const loadCorrect = (dT: number, iRated: number, iMeas: number, k = 2) => dT * (iRated / iMeas) ** k;
/** NEMA 전류 불평형 = 평균에서 가장 먼 차이 ÷ 평균 × 100 */
export function unbalancePct(a: number[]): number {
  const m = a.reduce((s, x) => s + x, 0) / a.length;
  return (Math.max(...a.map((x) => Math.abs(x - m))) / m) * 100;
}

export type Kind = 'conn' | 'load' | 'shiny' | 'lowload' | 'normal';
export const PH = ['R', 'S', 'T'] as const;
export interface Scene {
  kind: Kind; ambient: number; temps: [number, number, number]; currents: [number, number, number];
  rated: number; shiny: number | null; /** 반짝이는 단자 자리(그 상) */ hot: number; note: string;
}
export interface TQuestion { scene: Scene; options: string[]; answer: string; why: string[] }

const r1 = (v: number) => Math.round(v * 10) / 10;

export function makeScene(kind: Kind, seed: number): Scene {
  const r = rng(seed);
  const ambient = Math.round(28 + r() * 10);
  const hot = Math.floor(r() * 3);
  const rated = [16, 25, 32, 40][Math.floor(r() * 4)];
  const base = ambient + 14 + Math.round(r() * 6);
  const near = () => r1(base + (r() - 0.5) * 0.8);
  let temps: [number, number, number] = [near(), near(), near()];
  const cur = (p: number) => r1(rated * p * (0.99 + r() * 0.02));
  let currents: [number, number, number] = [cur(0.95), cur(0.95), cur(0.95)];
  let shiny: number | null = null;
  let note = '히터 정격 부하에 가까운 상태에서 촬영.';
  switch (kind) {
    case 'conn': {
      const dT = [8, 11, 17, 22, 26][Math.floor(r() * 5)];
      temps[hot] = r1(Math.max(...temps.filter((_, i) => i !== hot)) + dT);
      break;
    }
    case 'load': {
      const extra = 0.25 + r() * 0.1;
      currents = currents.map((c, i) => (i === hot ? r1(c * (1 + extra)) : c)) as [number, number, number];
      // 발열 ∝ I² — 단자 저항은 같고 전류만 크다
      const rise = (base - ambient) * ((1 + extra) ** 2 - 1);
      temps[hot] = r1(temps[hot] + rise);
      break;
    }
    case 'shiny': {
      shiny = hot;
      temps[hot] = r1(ambient + 2 + r() * 2); // 반짝이는 금속: 실제보다 낮게(주위 반사) 읽힘
      note = '정격 부하 근처. 판넬 사진(일반 카메라)을 보면 이 단자만 새 구리 러그로 반짝인다.';
      break;
    }
    case 'lowload': {
      const pct = [0.4, 0.5][Math.floor(r() * 2)];
      currents = [cur(pct), cur(pct), cur(pct)];
      const dT = pct === 0.4 ? 5 : 4;
      const lowBase = ambient + 4 + Math.round(r() * 2);
      temps = [r1(lowBase + (r() - 0.5) * 0.4), r1(lowBase + (r() - 0.5) * 0.4), r1(lowBase + (r() - 0.5) * 0.4)];
      temps[hot] = r1(Math.max(...temps.filter((_, i) => i !== hot)) + dT);
      note = `야간이라 부하가 낮았다 — 정격 ${rated} A 의 약 ${Math.round(pct * 100)} %.`;
      break;
    }
    case 'normal':
      break;
  }
  return { kind, ambient, temps, currents, rated, shiny, hot, note };
}

/** 정답 하나 + 그럴듯한 오답 셋, 자리 섞음 */
export function makeTQuestion(seed: number, kind?: Kind): TQuestion {
  const r = rng(seed ^ 0x51ed27);
  const kinds: Kind[] = ['conn', 'load', 'shiny', 'lowload', 'normal'];
  const k = kind ?? kinds[Math.floor(r() * kinds.length)];
  const s = makeScene(k, seed);
  const P = PH[s.hot];
  const other = PH[(s.hot + 1 + Math.floor(r() * 2)) % 3];
  const others = s.temps.filter((_, i) => i !== s.hot);
  const dT = r1(s.temps[s.hot] - Math.max(...others));
  const ub = unbalancePct(s.currents);
  let answer: string, wrong: string[], why: string[];
  const cur = `전류 ${s.currents.map((c, i) => `${PH[i]} ${fx(c, 1)}`).join(' · ')} A → 불평형 ${fx(ub, 1)} %`;
  switch (k) {
    case 'conn': {
      const c = netaClass(dT);
      const wrongC = c === '즉시 수리' ? '일정 잡아 수리' : '즉시 수리';
      answer = `${P}상 연결부 저항 증가 — ${c}`;
      wrong = [`${P}상 전류가 많아서 — 부하부터 확인`, `${other}상 연결부 저항 증가 — ${c}`, `${P}상 연결부 저항 증가 — ${wrongC}`];
      why = [cur + ' — 세 상 전류가 고르다', `전류가 같은데 ${P}상만 뜨겁다 → 열은 «많이 흘러서»가 아니라 **연결 자리 저항**(P = I²R)`,
        `같은 부품끼리 차이 ${fx(s.temps[s.hot], 1)} − ${fx(Math.max(...others), 1)} = **${fx(dT, 1)} °C** → ${c}`];
      break;
    }
    case 'load': {
      answer = `${P}상 전류가 많아서 생긴 열 — 단자보다 부하·전원 불평형부터`;
      wrong = [`${P}상 단자 풀림 — 즉시 수리`, `${other}상 단자 풀림 — 일정 잡아 수리`, '세 상 모두 정상 — 기록만'];
      why = [cur + ` — ${P}상만 전류가 크다`, `발열 ∝ I²: 전류가 (${fx(s.currents[s.hot], 1)} ÷ ${fx(s.currents[(s.hot + 1) % 3], 1)})² ≈ ${fx((s.currents[s.hot] / s.currents[(s.hot + 1) % 3]) ** 2, 2)}배 열을 만든다`,
        '온도 차이를 «연결 불량»으로 읽기 전에 **같은 전류인지**부터 본다 — 비교의 전제가 깨졌다(히터 소자·전원 전압 불평형 확인)'];
      break;
    }
    case 'shiny': {
      answer = `${P}상은 실제보다 낮게 읽혔을 수 있다 — 테이프·산화면에서 다시 잰다`;
      wrong = [`${P}상이 가장 건강하다 — 나머지 두 상 즉시 수리`, `${P}상 전류가 끊겼다`, '세 상 모두 정상 — 기록만'];
      why = [cur + ' — 전류는 고르다(끊긴 상 없음)', `${P}상만 주위 온도(${f(s.ambient)} °C) 근처 — 같은 전류가 흐르는 단자가 이렇게 찰 수는 없다`,
        '반짝이는 금속은 **방사율**이 낮아 낮게 읽히고 주위 열을 거울처럼 비춘다 → 절연 피복·전용 테이프 자리에서 방사율을 맞춰 다시'];
      break;
    }
    case 'lowload': {
      const pct = s.currents[0] / s.rated;
      const ratio = 1 / (Math.round(pct * 10) / 10);
      const corr = loadCorrect(dT, 1, Math.round(pct * 10) / 10);
      const c = netaClass(corr);
      answer = `정격으로 보정하면 약 ${f(corr, 0)} °C — ${c}(부하 높을 때 재측정)`;
      wrong = [`측정 그대로 ${fx(dT, 0)} °C — ${netaClass(dT)}로 끝`, `보정하면 약 ${f(dT * ratio, 1)} °C — ${netaClass(dT * ratio)}`, `낮은 부하라 의미 없다 — 기록만`];
      why = [cur, `같은 부품 차이 **${fx(dT, 0)} °C** 를 부하 ${Math.round(pct * 100)} % 에서 쟀다 → 전류비 ${f(ratio, 2)}`,
        `ΔT(정격) ≈ ${fx(dT, 0)} × ${f(ratio, 2)}² = **${f(corr, 2)} °C** → ${c} (I² 어림 — 가장 좋은 답은 부하 높을 때 다시 재기)`];
      break;
    }
    default: {
      answer = '세 상 차이 1 °C 미만 — 정상(값과 부하를 기록)';
      wrong = [`${P}상 연결부 — 조사 필요`, '세 상 모두 뜨겁다 — 즉시 수리', '판넬 공기가 뜨겁다 — 즉시 정지'];
      const spread = r1(Math.max(...s.temps) - Math.min(...s.temps));
      why = [cur + ' — 고르다', `세 상 온도 차 ${fx(spread, 1)} °C < 1 °C → 같은 조건 비교에서 이상 없음`, '절대 온도는 부하·주위 온도에 따라 달라 — 다음 촬영과 비교하도록 전류·주위 온도를 같이 기록'];
    }
  }
  return { scene: s, options: shuffle([answer, ...wrong], r), answer, why };
}

/** 가짜 색(아이언보 비슷): 0 → 검정·보라 → 빨강 → 주황 → 노랑 → 흰색 */
const STOPS: [number, [number, number, number]][] = [
  [0, [10, 6, 40]], [0.2, [90, 20, 120]], [0.42, [190, 30, 90]], [0.62, [235, 90, 30]], [0.82, [252, 190, 40]], [1, [255, 252, 220]],
];
export function ironbow(x: number): string {
  const t = Math.max(0, Math.min(1, x));
  for (let i = 1; i < STOPS.length; i++) {
    const [b, cb] = STOPS[i];
    const [a, ca] = STOPS[i - 1];
    if (t <= b) {
      const u = (t - a) / (b - a);
      const c = ca.map((v, k) => Math.round(v + (cb[k] - v) * u));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    }
  }
  return 'rgb(255,252,220)';
}

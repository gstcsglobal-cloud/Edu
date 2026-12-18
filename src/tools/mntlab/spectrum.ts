// 스펙트럼 판독 퀴즈(MN05) — 가상의 진동 스펙트럼(속도 rms, mm/s)을 원인별 규칙으로 만들어 «무엇이 큰가»를 읽게 한다.
// 진짜 FFT 를 흉내 내지 않고, 레슨 표의 «큰 막대 → 첫 후보» 규칙을 그대로 그림으로 옮긴 연습 문제다.
import { f, fx, rng, shuffle } from './fmt';

export type Cause = 'unbalance' | 'misalign' | 'bearing' | 'looseness' | 'vanepass' | 'electrical';
export const CAUSE_TEXT: Record<Cause, string> = {
  unbalance: '불평형',
  misalign: '정렬 불량',
  bearing: '베어링 결함',
  looseness: '기계적 풀림',
  vanepass: '날개 통과(유체·간극)',
  electrical: '전기적 원인',
};
export type Dir = 'H' | 'V' | 'A';
export const DIRS: readonly Dir[] = ['H', 'V', 'A'];
export const DIR_TEXT: Record<Dir, string> = { H: '수평 H', V: '수직 V', A: '축 방향 A' };

export interface Peak { f: number; amp: Record<Dir, number>; label: string }
export interface Spectrum {
  machine: string; rpm: number; fr: number; blades: number; peaks: Peak[]; fmax: number;
  bearing: { n: number; r: number; bpfo: number; bpfi: number };
  cause: Cause; clue: string; overall: number; zone: 'A' | 'B' | 'C' | 'D';
}

/** BPFO·BPFI·FTF·BSF (접촉각 0°) — MN05 풀이 ② 식 */
export function bearingFreqs(n: number, dOverD: number, fr: number) {
  return {
    bpfo: (n / 2) * fr * (1 - dOverD),
    bpfi: (n / 2) * fr * (1 + dOverD),
    ftf: (fr / 2) * (1 - dOverD),
    bsf: (1 / (2 * dOverD)) * fr * (1 - dOverD * dOverD),
  };
}
/** 레슨 예시표(ISO 10816-1 부록 일반 예시, 소형 기계 클래스 I): 0.71 / 1.8 / 4.5 mm/s */
export const zoneOf = (v: number): 'A' | 'B' | 'C' | 'D' => (v <= 0.71 ? 'A' : v <= 1.8 ? 'B' : v <= 4.5 ? 'C' : 'D');
/** 성분들의 rms 를 합친 전체 값 √Σv² */
export const overallRms = (amps: number[]) => Math.sqrt(amps.reduce((a, v) => a + v * v, 0));

const pk = (fq: number, H: number, V: number, A: number, label: string): Peak => ({ f: fq, amp: { H, V, A }, label });

export interface GenOpts { cause: Cause; seed: number }

export function makeSpectrum({ cause, seed }: GenOpts): Spectrum {
  const r = rng(seed);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const jit = (v: number, s = 0.15) => v * (1 - s + 2 * s * r());
  const isFan = r() < 0.5;
  const machine = isFan ? '배기 팬' : '순환 펌프';
  // 전기적 원인은 유도 전동기 슬립이 있는 회전수(1×의 정수배가 120 Hz 와 안 겹치게)
  const rpm = cause === 'electrical' ? pick([1750, 1150] as const) : pick([1200, 1500, 1750, 1800, 3000, 3600] as const);
  const fr = rpm / 60;
  let blades: number;
  // 전기 문제의 120 Hz 가 날개 통과와 겹치면 읽을 수 없으니 다시 고른다
  do { blades = isFan ? pick([5, 6, 7, 8] as const) : pick([5, 6, 7] as const); } while (cause === 'electrical' && Math.abs(blades * fr - 120) < 10);
  // 베어링 봉우리가 1×의 정수배 근처에 오면 «정수배가 아니다»라는 단서가 사라지니 다시 고른다
  let n: number, dD: number;
  do {
    n = pick([7, 8, 9, 10, 11, 12] as const);
    dD = pick([0.15, 0.2, 0.25, 0.3] as const);
  } while (Math.abs(((n / 2) * (1 - dD)) % 1 - 0.5) > 0.3);
  const bf = bearingFreqs(n, dD, fr);
  // 평소 바탕: 작은 1×·2×·날개 통과
  const peaks: Peak[] = [
    pk(fr, jit(0.4), jit(0.35), jit(0.15), '1×'),
    pk(2 * fr, jit(0.12), jit(0.1), jit(0.08), '2×'),
    pk(blades * fr, jit(0.15), jit(0.12), jit(0.06), `날개 통과 ${blades}×`),
  ];
  const at = (k: number) => peaks.find((p) => Math.abs(p.f - k * fr) < 1e-9);
  let clue = '';
  switch (cause) {
    case 'unbalance': {
      const big = jit(3.2, 0.2);
      Object.assign(at(1)!.amp, { H: big, V: big * jit(0.8, 0.1), A: big * jit(0.18, 0.3) });
      clue = '최근 진동 값이 몇 주에 걸쳐 서서히 올랐다.';
      break;
    }
    case 'misalign': {
      const big = jit(2.6, 0.2);
      Object.assign(at(2)!.amp, { H: big * 0.8, V: big * 0.6, A: big * jit(1.2, 0.1) });
      Object.assign(at(1)!.amp, { H: big * 0.5, V: big * 0.4, A: big * jit(0.9, 0.1) });
      clue = '지난달 모터를 교체하며 커플링을 풀었다 다시 맞췄다.';
      break;
    }
    case 'bearing': {
      const a = jit(1.4, 0.2);
      peaks.push(pk(bf.bpfo, a, a * 0.8, a * 0.4, 'BPFO'), pk(2 * bf.bpfo, a * 0.55, a * 0.45, a * 0.2, '2×BPFO'), pk(3 * bf.bpfo, a * 0.3, a * 0.25, a * 0.1, '3×BPFO'));
      clue = '베어링 하우징을 청진봉으로 들으면 «사각사각» 소리, 온도는 아직 평소 수준.';
      break;
    }
    case 'looseness': {
      for (let k = 1; k <= 9; k++) {
        const a = jit(1.6 / Math.sqrt(k), 0.15);
        const ex = at(k);
        if (ex) Object.assign(ex.amp, { H: ex.amp.H * 0.2 + a * 0.6, V: a, A: a * 0.25 });
        else peaks.push(pk(k * fr, a * 0.6, a, a * 0.25, `${k}×`));
      }
      clue = '받침 볼트 하나에 녹 가루가 보이고, 수직 방향이 특히 크다.';
      break;
    }
    case 'vanepass': {
      const big = jit(2.4, 0.2);
      Object.assign(at(blades)!.amp, { H: big, V: big * 0.85, A: big * 0.3 });
      peaks.push(pk(2 * blades * fr, big * 0.3, big * 0.25, big * 0.1, `날개 통과 ×2`));
      clue = isFan ? '댐퍼를 거의 닫고 운전 중이다.' : '유량을 최소로 줄여 운전 중이다(설계점에서 멂).';
      break;
    }
    case 'electrical': {
      const big = jit(2.2, 0.2);
      peaks.push(pk(120, big, big * 0.9, big * 0.3, '120 Hz(전원 2배)'));
      clue = '전원을 끊는 순간 진동이 바로 사라졌다(회전은 아직 돌고 있었다).';
      break;
    }
  }
  const fmax = Math.max(12 * fr, 1.25 * Math.max(...peaks.map((p) => p.f)));
  const radial = peaks.map((p) => Math.max(p.amp.H, p.amp.V));
  const overall = overallRms(radial);
  return { machine, rpm, fr, blades, peaks, fmax, bearing: { n, r: dD, bpfo: bf.bpfo, bpfi: bf.bpfi }, cause, clue, overall, zone: zoneOf(overall) };
}

/** MN05 현장 카드 그대로: 배기 팬 1,800 rpm·날개 6장, 1× 반경 방향 우세, 전체 3.6 mm/s */
export function lessonCase(): Spectrum {
  const fr = 30;
  const bf = bearingFreqs(9, 0.2, fr);
  const peaks: Peak[] = [pk(30, 3.5, 2.9, 0.45, '1×'), pk(60, 0.35, 0.3, 0.12, '2×'), pk(180, 0.6, 0.5, 0.1, '날개 통과 6×')];
  const overall = overallRms(peaks.map((p) => Math.max(p.amp.H, p.amp.V)));
  return {
    machine: '배기 팬', rpm: 1800, fr, blades: 6, peaks, fmax: 12 * fr, bearing: { n: 9, r: 0.2, bpfo: bf.bpfo, bpfi: bf.bpfi },
    cause: 'unbalance', clue: '평소 1.2 mm/s(구역 B)에서 3.6 mm/s(구역 C)로 3배. 파우더 많은 배기 라인.', overall, zone: zoneOf(overall),
  };
}

/** 방향별 가장 큰 봉우리 */
export function dominant(s: Spectrum, d: Dir): Peak {
  return s.peaks.reduce((a, b) => (b.amp[d] > a.amp[d] ? b : a));
}

/** 정답 풀이 — 숫자가 들어간 근거 문장 */
export function explain(s: Spectrum): string[] {
  const top = dominant(s, 'H');
  const order = top.f / s.fr;
  const base = [`1× = ${f(s.rpm)} ÷ 60 = **${fx(s.fr, 2)} Hz**`, `가장 큰 막대(수평) = ${fx(top.f, 1)} Hz = ${fx(order, 2)}× (${top.label})`];
  switch (s.cause) {
    case 'unbalance': return [...base, '1× 가 거의 전부, 수평·수직이 크고 축 방향은 작다 → **불평형**(한 바퀴에 한 번 쏠림). 배기 팬이면 임펠러 파우더 부착부터.'];
    case 'misalign': return [...base, '2× 가 1× 만큼 크고 **축 방향**이 반경 방향보다 크다 → **정렬 불량**. 정비 뒤에 시작됐다면 1순위(MN08 소프트 풋 → 정렬).'];
    case 'bearing': {
      const { n, r, bpfo } = s.bearing;
      return [...base, `봉우리 ${fx(bpfo, 1)} Hz 는 1× 의 ${fx(bpfo / s.fr, 2)}배 — **정수배가 아니다**`,
        `BPFO = (${n}/2) × ${fx(s.fr, 2)} × (1 − ${f(r, 2)}) = **${fx(bpfo, 1)} Hz** → 외륜 쪽 **베어링 결함**(고조파 2×·3×BPFO 도 보인다). 초기라면 엔벨로프로 확인.`];
    }
    case 'looseness': return [...base, '1× 의 정수배가 **줄줄이**(1×, 2×, 3× … 9×), 수직이 특히 크다 → **기계적 풀림**(받침 볼트·베이스).'];
    case 'vanepass': return [...base, `날개 ${s.blades}장 × ${fx(s.fr, 2)} = ${fx(s.blades * s.fr, 1)} Hz 가 크다 → **날개 통과** 성분 증가 — 설계점에서 먼 운전·간극 문제(FL14).`];
    case 'electrical': return [...base, `120 Hz = 60 Hz 전원의 2배. 1× 의 정수배가 아니고(${fx(120 / s.fr, 2)}×), 전원을 끊자 **바로** 사라졌다 → **전기적 원인**(기계적이면 회전이 느려지며 서서히 준다).`];
  }
}

export interface Question { spec: Spectrum; options: Cause[]; answer: Cause }
const ALL: readonly Cause[] = ['unbalance', 'misalign', 'bearing', 'looseness', 'vanepass', 'electrical'];
/** 원인 하나 고르고 보기 넷(정답 포함, 자리 섞음) */
export function makeQuestion(seed: number, cause?: Cause): Question {
  const r = rng(seed ^ 0x9e3779b9);
  const answer = cause ?? ALL[Math.floor(r() * ALL.length)];
  const others = shuffle(ALL.filter((c) => c !== answer), r).slice(0, 3);
  return { spec: makeSpectrum({ cause: answer, seed }), options: shuffle([answer, ...others], r), answer };
}
export function lessonQuestion(seed: number): Question {
  const r = rng(seed);
  const others = shuffle(ALL.filter((c) => c !== 'unbalance'), r).slice(0, 3);
  return { spec: lessonCase(), options: shuffle(['unbalance' as Cause, ...others], r), answer: 'unbalance' };
}

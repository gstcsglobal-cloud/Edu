// 적정 난이도 — 최근 정답률을 70–85 % 안에 두도록 난이도(1–5)를 한 칸씩 움직인다.
// 난이도가 바꾸는 것: 보기 수 · 재인(고르기)↔회상(철자) 비율 · 그림 대신 글자 · 스피드 퀴즈 시간.

export const TARGET_LOW = 0.7;
export const TARGET_HIGH = 0.85;
export const WINDOW = 20;
export const MIN_SAMPLES = 8;

export type AdaptState = { difficulty: number; recent: boolean[]; sinceChange: number };

export const defaultDifficulty = (grade: number) => (grade <= 3 ? 1 : grade <= 4 ? 2 : 3);

export function accuracy(recent: boolean[]): number {
  return recent.length ? recent.filter(Boolean).length / recent.length : 0;
}

/** 답 몇 개를 넣고 새 난이도를 받는다. 바꾼 뒤에는 MIN_SAMPLES 만큼 새로 쌓일 때까지 다시 바꾸지 않는다(출렁임 방지). */
export function adapt(s: AdaptState, answers: boolean[]): AdaptState {
  const recent = [...s.recent, ...answers].slice(-WINDOW);
  let { difficulty } = s;
  let sinceChange = s.sinceChange + answers.length;
  if (recent.length >= MIN_SAMPLES && sinceChange >= MIN_SAMPLES) {
    // 바꾼 뒤의 답만 본다
    const acc = accuracy(recent.slice(-Math.min(sinceChange, WINDOW)));
    if (acc > TARGET_HIGH && difficulty < 5) { difficulty++; sinceChange = 0; }
    else if (acc < TARGET_LOW && difficulty > 1) { difficulty--; sinceChange = 0; }
  }
  return { difficulty, recent, sinceChange };
}

export const optionCount = (d: number) => [3, 3, 4, 4, 5][Math.max(0, Math.min(4, d - 1))];
/** 철자 쓰기 같은 «떠올리기» 문제의 비율 */
export const recallRatio = (d: number) => [0, 0.1, 0.2, 0.3, 0.4][Math.max(0, Math.min(4, d - 1))];
/** 그림 없이 글자만 보이는 비율 */
export const textOnlyRatio = (d: number) => [0, 0.1, 0.3, 0.5, 0.6][Math.max(0, Math.min(4, d - 1))];
/** 철자 블록에 섞는 가짜 글자 수 */
export const decoyLetters = (d: number) => [0, 0, 1, 2, 3][Math.max(0, Math.min(4, d - 1))];

// 사용자 지적(2026-12): 분해는 끓는점처럼 «조건만 정하면 하나로 정해지는 온도»가 없다 —
// 분해율은 온도 × 체류 시간 × H 공급(+ 농도·장치)이 함께 정한다. 조건 없는 «○○ °C 이상에서 분해» 숫자를 다시 넣지 않도록 막는다.
import { describe, expect, it } from 'vitest';

// 빌드 시점에 src 의 글 파일을 문자열로 모은다(테스트 파일 제외).
const SRC = import.meta.glob(['/src/**/*.{json,ts,tsx}', '!/src/**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('PFC 분해 온도 — 조건 없는 숫자 금지', () => {
  it('«대략 1,200~1,400 °C 이상» 같은 CF4 분해 온도 범위가 레슨·도구·엔진 어디에도 없다', () => {
    expect(Object.keys(SRC).length).toBeGreaterThan(300);
    const hits = Object.entries(SRC).filter(([, t]) => /1,?200 ?~ ?1,?400 ?°C/.test(t)).map(([f]) => f);
    expect(hits).toEqual([]);
  });
});

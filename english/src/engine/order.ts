// 문장 기차(order) — 토큰을 이어 붙이는 규칙 한 벌. 게임 채점과 콘텐츠 검사가 같이 쓴다.

/** 토큰을 공백으로 잇고, 문장부호 앞 공백은 지운다: ['I','am','.'] → 'I am.' */
export function joinTokens(tokens: string[]): string {
  return tokens.join(' ').replace(/\s+([.,!?;:])/g, '$1').replace(/\s+/g, ' ').trim();
}

/** 비교용 정규화 — 대소문자·여분 공백·곧은/굽은 따옴표 차이는 무시 */
export function normSentence(s: string): string {
  return s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+([.,!?;:])/g, '$1').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** tokens 를 «전부» 어떤 순서로 이어서 target 을 만들 수 있나(되추적 — 토큰은 많아야 십여 개) */
export function canBuild(tokens: string[], target: string): boolean {
  const goal = normSentence(target);
  const toks = tokens.map((t) => t.trim()).filter(Boolean);
  const used = new Array(toks.length).fill(false);
  const seen = new Set<string>();
  const step = (built: string[], count: number): boolean => {
    const cur = normSentence(joinTokens(built));
    if (count === toks.length) return cur === goal;
    if (!goal.startsWith(cur)) return false;
    const key = used.map((u) => (u ? 1 : 0)).join('');
    if (seen.has(key)) return false;
    for (let i = 0; i < toks.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      built.push(toks[i]);
      if (step(built, count + 1)) return true;
      built.pop();
      used[i] = false;
    }
    seen.add(key);
    return false;
  };
  return step([], 0);
}

/** 아이가 고른 순서가 정답(또는 다른 정답)인가 */
export function isOrderCorrect(picked: string[], answer: string, alts: string[] = []): boolean {
  const got = normSentence(joinTokens(picked));
  return [answer, ...alts].some((a) => normSentence(a) === got);
}

/** 예문으로 order 문제 토큰 만들기: 'I like apples.' → ['I','like','apples','.'] */
export function tokenize(sentence: string): string[] {
  return sentence.match(/[A-Za-z0-9'’-]+|[.,!?]/g) ?? [];
}

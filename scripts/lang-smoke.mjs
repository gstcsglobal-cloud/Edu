// 외국어 화면 연기 검사 — 이미 떠 있는 preview(기본 http://localhost:4174/)를 390×844 크로미움으로 돈다.
// 새 화면(본토 중국어 zs · 단어장 · 설정)과 예전 화면을 열어 콘솔 오류 0 · 가로 넘침 0 을 확인하고,
// 단어 카드(뒤집기 → 알았어요)·퀴즈·설정(다크·아주 큰 글자·목소리 종류)·«목소리 없음» 안내를 눌러 본다.
// 사용: npm run build && npx vite preview --port 4174 --strictPort &  node scripts/lang-smoke.mjs
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const BASE = process.env.SMOKE_URL || 'http://localhost:4174/';
const errors = [];
const log = (...a) => console.log('·', ...a);

const ROUTES = [
  '#/', '#/lang', '#/lang/settings',
  '#/lang/en', '#/lang/ja', '#/lang/zh', '#/lang/zs', '#/lang/zs/exam', '#/lang/zs/field', '#/lang/zs/book', '#/lang/zs/chart', '#/lang/zh/chart',
  '#/lang/en/words', '#/lang/ja/words', '#/lang/zh/words', '#/lang/zs/words', '#/lang/zs/words/t/gas',
  '#/lang/en/words/cards/all', '#/lang/ja/words/quiz/meaning/all', '#/lang/zh/words/quiz/listen/elec', '#/lang/zs/words/cards/fix/3',
];

const browser = await pw.chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${page.url()} console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${page.url()} pageerror: ${e.message}`));
  const overflow = async (where) => {
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > 390) errors.push(`${where}: 가로 넘침 ${w}px`);
  };
  const open = async (hash) => {
    await page.goto(BASE + hash);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(150);
    const text = await page.evaluate(() => document.body.innerText);
    if (/찾을 수 없어요|문제가 생겼/.test(text) && hash !== '#/') errors.push(`${hash}: «찾을 수 없어요/문제가 생겼어요» 화면`);
    await overflow(hash);
  };

  for (const r of ROUTES) { await open(r); log('열림', r); }

  // 홈에 본토 중국어 카드
  await open('#/');
  if (!(await page.getByText('중국어(간체·본토)').count())) errors.push('홈에 «중국어(간체·본토)» 카드 없음');

  // 단어 카드: 뒤집기 → 알았어요 → 진도 저장
  await open('#/lang/ja/words/cards/all');
  await page.getByRole('button', { name: '뒤집기' }).click();
  await page.getByRole('button', { name: '알았어요' }).click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('chemlab.lang.v1') || '{}').vocab?.deck ?? {});
  if (!Object.keys(saved).some((k) => k.startsWith('ja:'))) errors.push('단어 카드 «알았어요»가 단어장 상자에 저장되지 않음');
  log('카드 저장', Object.keys(saved));

  // 퀴즈 한 문제
  await open('#/lang/zs/words/quiz/meaning/all');
  await page.locator('.lg-choice').first().click();
  await page.getByRole('button', { name: '계속' }).click();
  log('퀴즈 한 문제');

  // 설정: 다크 · 아주 크게 · 학생 목소리 → 여러 화면에서 넘침 없는지
  await open('#/lang/settings');
  await page.getByRole('button', { name: '다크' }).click();
  await page.getByRole('button', { name: '아주 크게' }).click();
  await page.getByRole('button', { name: '학생' }).click();
  await page.getByRole('button', { name: '청록' }).click();
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('chemlab.lang.settings.v1') || '{}'));
  if (st.theme !== 'dark' || st.font !== 3 || st.persona !== 'student' || st.accent !== 'teal') errors.push(`설정 저장 안 됨: ${JSON.stringify(st)}`);
  for (const r of ['#/lang/settings', '#/lang/zs', '#/lang/zh/words', '#/lang/en/words/cards/all', '#/lang']) await open(r);
  // 초기화(확인 단계) — 학습 기록은 남는다
  await open('#/lang/settings');
  await page.getByRole('button', { name: '설정 초기화' }).click();
  await page.getByRole('button', { name: '초기화', exact: true }).click();
  const after = await page.evaluate(() => ({ s: localStorage.getItem('chemlab.lang.settings.v1'), p: JSON.parse(localStorage.getItem('chemlab.lang.v1') || '{}') }));
  if (after.s !== null) errors.push('초기화 뒤에도 설정이 남음');
  if (!Object.keys(after.p.vocab?.deck ?? {}).length) errors.push('설정 초기화가 단어장 기록을 지움');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (bg !== 'rgb(247, 248, 250)') errors.push(`초기화 뒤 바탕이 라이트가 아님: ${bg}`);
  log('설정 바꾸기·초기화');

  // 언어 화면을 떠나면 다크·글자 크기가 앱 전체에 남지 않는다
  await open('#/lang/settings');
  await page.getByRole('button', { name: '다크' }).click();
  await open('#/');
  const rootMark = await page.evaluate(() => ({ t: document.documentElement.dataset.lgTheme ?? null, bg: getComputedStyle(document.body).backgroundColor }));
  if (rootMark.t || rootMark.bg !== 'rgb(247, 248, 250)') errors.push(`언어 화면 밖에 다크가 남음: ${JSON.stringify(rootMark)}`);
  await page.evaluate(() => localStorage.removeItem('chemlab.lang.settings.v1'));

  // «목소리 없음»: 한국어 목소리만 있는 기기 — 일본어 듣기를 눌러도 읽지 않고 설치 방법을 보인다
  const p2 = await ctx.newPage();
  p2.on('console', (m) => { if (m.type() === 'error') errors.push(`noVoice console: ${m.text()}`); });
  p2.on('pageerror', (e) => errors.push(`noVoice pageerror: ${e.message}`));
  await p2.addInitScript(() => {
    const ko = { lang: 'ko-KR', name: 'Korean', voiceURI: 'ko', localService: true, default: true };
    window.__spoken = [];
    Object.defineProperty(window.speechSynthesis, 'getVoices', { value: () => [ko] });
    Object.defineProperty(window.speechSynthesis, 'speak', { value: (u) => window.__spoken.push(u.text) });
  });
  await p2.goto(BASE + '#/lang/ja/words/t/food');
  await p2.waitForLoadState('networkidle');
  await p2.locator('.lg-say').first().click();
  const help = await p2.getByText('이 기기에 일본어 목소리가 없습니다').count();
  const spoken = await p2.evaluate(() => window.__spoken.length);
  if (!help) errors.push('목소리 없음 안내가 안 보임');
  if (spoken) errors.push(`맞는 목소리가 없는데 ${spoken}번 읽음(한국어 목소리로 읽었을 것)`);
  log('목소리 없음 안내', help, '읽은 횟수', spoken);
} finally {
  await browser.close();
}

if (errors.length) {
  console.error('실패\n' + errors.join('\n'));
  process.exit(1);
}
console.log('통과 — 콘솔 오류 0 · 가로 넘침 0');

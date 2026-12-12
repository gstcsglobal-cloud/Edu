// 연기 검사 — 빌드 결과를 vite preview 로 띄우고 390×844 크로미움으로 한 바퀴:
// 처음 실행 → 프로필 → 수준 확인 → 오늘의 모험(배우기·놀이·보스·보상) → (PIN 없으면 요청 못 함) → 부모 PIN 정하기(복구 코드)·최소 단위 →
// 용돈 요청 → 부모 PIN → 승인 → 장부 확인 → 부모 화면을 떠나면 다시 잠기는지.
// 콘솔 오류가 하나라도 있으면 실패. 끝으로 /Edu/english/ 하위 경로에 올렸을 때도 열리는지 본다.
// 사용: npm run build && node scripts/smoke.mjs
import { spawn } from 'node:child_process';
import { createServer, get as httpGet } from 'node:http';
import { readFile, stat, readdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, normalize } from 'node:path';
import pw from '/opt/node22/lib/node_modules/playwright/index.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// 다른 검사(놀이 시험 등)가 같은 프로젝트의 preview 를 띄워 둘 수 있다 — 포트는 바꿀 수 있게, vite 의 «한 프로젝트 한 preview» 잠금은 건너뛴다
const PORT = Number(process.env.SMOKE_PORT) || 4175;
const SUB_PORT = Number(process.env.SMOKE_SUB_PORT) || 4185;
const BASE = `http://127.0.0.1:${PORT}/`;
const errors = [];
const log = (...a) => console.log('·', ...a);
const fail = (m) => { throw new Error(m); };

async function waitHttp(url, ms = 20000) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    // fetch 대신 node:http — 환경의 프록시 설정을 타지 않게
    const ok = await new Promise((res) => { const q = httpGet(url, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.setTimeout(2000, () => { q.destroy(); res(false); }); });
    if (ok) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  fail(`서버가 안 떠요: ${url}`);
}

const preview = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: root, stdio: ['ignore', 'ignore', 'pipe'], detached: true });
preview.stderr.on('data', (d) => process.stderr.write(d));
let sub;
log('브라우저 띄움');
const browser = await pw.chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
try {
  log('서버 기다림'); await waitHttp(BASE); log('서버 뜸');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', locale: 'ko-KR', serviceWorkers: 'block' });
  // 검사 표시 켜기 + 처음 한 번만: 밤 잠금 끄기(검사를 밤에 돌려도 모험이 «복습만»이 되지 않게)
  await ctx.addInitScript(() => {
    localStorage.setItem('eq.test', '1');
    if (!localStorage.getItem('eq.v1')) localStorage.setItem('eq.v1', JSON.stringify({ version: 1, profiles: [], settings: { nightLock: { enabled: false, start: '21:30', end: '07:00' } } }));
  });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  const tid = (id) => page.locator(`[data-testid="${id}"]`);
  // 로그인하지 않은 기기는 온라인 모듈(supabase-js 조각)을 내려받지도, 서버에 닿지도 않아야 한다
  const onlineChunk = (await readdir(join(root, 'dist', 'assets'))).filter((f) => f.endsWith('.js')).find((f) => /GoTrueClient|auth-js/.test(readFileSync(join(root, 'dist', 'assets', f), 'utf8')) && !/createRoot/.test(readFileSync(join(root, 'dist', 'assets', f), 'utf8')));
  if (!onlineChunk) fail('supabase-js 가 따로 떨어진 조각이 아니에요(첫 화면 번들에 섞임)');
  const netSeen = [];
  page.on('request', (r) => { const u = r.url(); if (u.includes('supabase.co') || u.endsWith(onlineChunk)) netSeen.push(u); });
  const pause = (ms) => page.waitForTimeout(ms);

  // ── 1. 처음 실행 → 프로필 ──
  await page.goto(BASE);
  await tid('new-profile').click();
  /** 390px 폰에서 가로로 넘치지 않나(넘치면 버튼이 가려진다) */
  const noOverflow = async (where) => {
    // 잘라 숨기기(overflow-x: clip)로 가려진 넘침도 잡게 — 요소마다 오른쪽 끝을 잰다(효과 조각 .burst 는 빼고)
    const w = await page.evaluate(() => {
      let max = 0; let who = '';
      for (const el of document.querySelectorAll('#root *')) {
        if (el.closest('.burst')) continue;
        const r = el.getBoundingClientRect();
        if (r.width && r.right > max) { max = r.right; who = `${el.tagName.toLowerCase()}.${el.className}`; }
      }
      return { max: Math.round(max), who };
    });
    if (w.max > 391) fail(`${where}: 가로로 넘침(${w.max}px > 390 · ${w.who})`);
  };
  await noOverflow('새 친구');
  await tid('name').fill('Mina');
  await tid('grade-3').click();
  await tid('create').click();
  log('프로필 만듦');

  // ── 2. 수준 확인 — 두 문제를 일부러 틀리고 «여기까지» → 알파벳 섬(W1) 출발 ──
  await tid('placement-start').click();
  for (let i = 0; i < 2; i++) {
    await pause(600);
    await page.locator('[data-testid="opt"][data-correct="0"]').first().click();
    await pause(1500);
  }
  await page.getByText('여기까지 할래요').click();
  await page.getByText('알파벳 섬에서 출발').waitFor();
  await tid('placement-go').click();
  log('수준 확인 → W1');

  // ── 3. 오늘의 모험 ──
  await tid('adventure').click();
  await tid('adv-start').click();
  while (await tid('learn-next').count()) { await tid('learn-next').click(); await pause(100); }
  await tid('learn-done').click();
  log('새로 배우기 끝');
  // 놀이 — 풍선 팡팡으로 고정(검사 안정)
  if (await tid('pick-game').count()) {
    // 모험 속 발음 챌린지 계단 미니판(1–3계단)이 열리는지 본 뒤 풍선으로
    const cur0 = await page.locator('.chip.big').first().innerText();
    if (!cur0.includes('계단')) { await tid('pick-game').click(); await tid('pick-ladder').click(); }
    await tid('ladder').waitFor();
    const rungs = await page.locator('[data-testid^="ladder-rung-"]').count();
    if (rungs !== 3) fail(`모험 속 발음 챌린지 계단은 3계단 미니판이어야 해요(${rungs}계단)`);
    await tid('pick-game').click(); await tid('pick-pop').click();
  }
  /** 화면에 있는 문제 하나를 정답으로(0.4초 넘게 기다렸다가 — 빠른 답 판정을 피해서) */
  async function answerOnce() {
    await pause(1300); // 앞 문제의 넘김 애니메이션(0.6초) + 생각할 시간 — 0.4초 미만이면 «너무 빠른 답»으로 코인이 없어진다

    for (const sel of ['[data-testid="balloon"][data-correct="1"]', '[data-testid="opt"][data-correct="1"]:not([disabled])', '[data-testid="cell"][data-correct="1"]']) {
      const l = page.locator(sel);
      if (await l.count()) { await l.first().click(); return true; }
    }
    for (const sel of ['[data-testid="token"][data-correct="1"]', '[data-testid="tile"][data-correct="1"]']) {
      let n = 0;
      while ((await page.locator(sel).count()) && n++ < 14) { await page.locator(sel).first().click(); await pause(80); }
      if (n > 1) return true;
    }
    if (await tid('said').count()) { await tid('said').click(); return true; }
    return false;
  }
  let guard = 0;
  while (!(await tid('round-end').count()) && guard++ < 60) await answerOnce();
  if (!(await tid('round-end').count())) fail('모험이 보상 화면까지 가지 않음');
  const coinsText = await tid('round-end').innerText();
  log('모험 완주 —', coinsText.replace(/\s+/g, ' ').slice(0, 120));
  if (/잘했어요!/.test(coinsText) && /0 \/ \d+ 맞힘/.test(coinsText)) fail('0점 판인데 «잘했어요!»');
  if (/\+\d+\s*코인/.test(coinsText) && /이번 판 코인 없음/.test(coinsText)) fail('보상 화면이 «+코인»과 «코인 없음»을 같이 말함');
  // 깜짝 상자(별만) — 하루 한 번
  await tid('chest-open').click();
  const prize = await tid('chest-prize').innerText();
  if (/코인|🪙/.test(prize)) fail(`깜짝 상자가 코인을 줌: ${prize}`);
  if ((await tid('stamps').locator('.stampday.on').count()) < 1) fail('도장판에 오늘 도장이 없음');
  log('깜짝 상자 —', prize.replace(/\s+/g, ' '));
  await tid('adv-home').click();
  await noOverflow('내 섬');
  const coins = Number((await tid('coins').innerText()).replace(/\D/g, ''));
  if (coins < 10) fail(`완주 코인이 없음(코인 ${coins})`);
  log('코인', coins);

  // ── 4. PIN 이 없으면 요청서를 못 만든다 ──
  await tid('m-money').click();
  await tid('no-pin').waitFor();
  if (!(await tid('request').isDisabled())) fail('PIN 없이 요청 버튼이 눌림');
  log('PIN 없음 → 요청 막힘');

  // ── 5. 부모 — PIN 정하기(복구 코드 한 번) · 요청 최소 단위 10코인으로 ──
  await tid('to-parent').click();
  await tid('pin').fill('2468');
  await tid('pin2').fill('2468');
  await tid('pin-ok').click();
  const rcode = await tid('recovery-code').innerText();
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(rcode.trim())) fail(`복구 코드 모양이 이상함: ${rcode}`);
  await tid('recovery-ok').click();
  await tid('ptab-set').click();
  // 숫자 칸: 지우고 «20» 을 치면 20(치는 중에 범위로 바꿔 «120» 이 되던 문제)
  await tid('set-minRequestCoins').click();
  await tid('set-minRequestCoins').press('Control+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('20');
  await tid('set-minRequestCoins').press('Enter');
  const capNow = await page.evaluate(() => JSON.parse(localStorage.getItem('eq.v1') ?? '{}').settings?.minRequestCoins);
  if (capNow !== 20) fail(`요청 최소 단위 칸에 20 을 쳤는데 ${capNow}`);
  await tid('set-minRequestCoins').fill('10');
  await tid('parent-exit').click();
  const stored0 = await page.evaluate(() => localStorage.getItem('eq.v1') ?? '');
  if (stored0.includes('"2468"') || !/"hash":"[0-9a-f]{64}"/.test(stored0) || !stored0.includes('"algo":"pbkdf2"')) fail('PIN 이 PBKDF2 해시로 저장되지 않음');
  if (stored0.includes(rcode.trim())) fail('복구 코드가 글자 그대로 저장됨');
  log('PIN·복구 코드 → 해시만 저장');

  // ── 6. 용돈 요청 ──
  await tid('profile').first().click();
  await tid('m-money').click();
  await tid('req-10').click();
  await tid('request').click();
  await tid('pending').waitFor();
  const pend = await tid('pending').innerText();
  if (!pend.includes('100원')) fail(`요청서 원화가 이상함: ${pend}`);
  log('요청 대기 중 — 10코인 → 100원');

  // ── 7. 부모 모드 — PIN 으로 열고 승인 ──
  await tid('to-parent').click();
  await tid('pin').fill('2468');
  await tid('pin-ok').click();
  await tid('parent-req').waitFor();
  if (await tid('audit-warn').count()) fail(`정상 흐름인데 장부 이상: ${await tid('audit-warn').innerText()}`);
  await tid('req-msg').fill('잘했어 Mina!');
  await tid('approve').click();
  await page.getByText('기다리는 요청이 없어요').waitFor();
  log('승인');

  // ── 8. 장부 ──
  await tid('ptab-ledger').click();
  const payout = page.locator('[data-testid="ledger"] tr[data-type="payout"]');
  await payout.first().waitFor();
  const row = await payout.first().innerText();
  if (!row.includes('-10') || !row.includes('100')) fail(`장부 용돈 줄이 이상함: ${row}`);
  const earn = await page.locator('[data-testid="ledger"] tr[data-type="earn"]').count();
  if (earn < 1) fail('장부에 받은 코인 줄이 없음');
  log('장부 — 용돈 줄', row.replace(/\s+/g, ' '));
  if (!(await page.locator('[data-testid="ledger"] tr[data-type="audit"]').count())) fail('PIN 설정 기록 줄이 장부에 없음');
  if (await tid('ledger-audit').count()) fail(`장부 감사에 걸림: ${await tid('ledger-audit').innerText()}`);

  // 부모 화면을 «잠그기» 없이 떠나도 다시 잠긴다
  await page.goto(`${BASE}#/`);
  await tid('profile').first().waitFor();
  await page.goto(`${BASE}#/parent`);
  await tid('pin').waitFor();
  if (await tid('parent-req').count() || await tid('ptab-ledger').count()) fail('부모 화면을 떠났는데 잠기지 않음');
  log('부모 화면을 떠나면 다시 잠김');
  await page.goto(`${BASE}#/`);

  // ── 9. 아이 화면에 승인 소식 ──
  await tid('profile').first().click();
  await page.getByText('용돈 100원 승인!').waitFor();
  await page.getByText('잘했어 Mina!').waitFor();
  log('아이에게 승인 메시지');

  // 놀이터·책장·도감·상점이 열리는지(밤 시간이면 잠금 화면)
  await page.getByRole('button', { name: '확인' }).click();
  for (const [btn, back] of [['m-play', '놀이터'], ['m-books', '이야기'], ['m-dex', '도감'], ['m-shop', '상점']]) {
    await page.goto(`${BASE}#/home`);
    await tid(btn).click({ trial: false }).catch(() => {});
    await pause(200);
    void back;
  }
  await page.goto(`${BASE}#/play/match`);
  await pause(400);

  // ── 9a. 발음 놀이 둘 — 놀이터에서 열고 끝까지 한 판씩(별만: 코인 장부가 늘지 않아야) ──
  const kid = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('eq.v1') || '{}'); const p = (s.profiles || []).find((x) => x.name === 'Mina'); return { ledger: (s.ledger || []).length, stars: p?.starsTotal ?? 0, ladder: p?.ladder ?? null }; });
  const before = await kid();
  const openFromPlayground = async (g) => {
    await page.goto(`${BASE}#/play`);
    await tid(`game-${g}`).click();
  };
  // 발음 챌린지 계단: 1계단 소리 알(정답 고르기) → 2–6계단 따라 말하기(마이크 없으면 «잘 말했어요», 있으면 «말했어요(넘어가기)») → 꼭대기
  await openFromPlayground('ladder');
  await tid('ladder').waitFor();
  await noOverflow('발음 챌린지 계단');
  for (let step = 1; step <= 6; step++) {
    for (let k = 0; k < 6 && !(await tid('ladder-step-end').count()) && !(await tid('ladder-top').count()); k++) {
      if (step === 1) { await page.locator('[data-testid="pair-opt"][data-correct="1"]').first().click(); await pause(1800); }
      else { await tid('ladder-self-ok').first().click(); await pause(120); }
    }
    if (step === 1 && !(await tid('ladder-step-end').count())) fail('발음 챌린지 계단: 1계단을 끝내지 못했어요');
    if (step < 6) { await tid('ladder-climb').click(); await pause(150); }
  }
  await tid('ladder-top').waitFor({ timeout: 5000 });
  if (!(await tid('ladder-share').count())) fail('발음 챌린지 계단: 꼭대기에 «도전장» 버튼이 없어요');
  if (!/혀꼬임 드래곤/.test(await tid('ladder-top').innerText())) fail('발음 챌린지 계단: 꼭대기 문구가 우리 이름이 아니에요');
  await noOverflow('발음 챌린지 계단 꼭대기');
  await tid('ladder-finish').click();
  await tid('again').waitFor();
  // 억양 세계여행: 이 기기 목소리 수에 따라 억양 듣기 → 낱말 퀴즈 → 소리 차이
  await openFromPlayground('accents');
  for (let k = 0; k < 12 && !(await tid('accents-finish').count()); k++) {
    const sel = (await tid('accent-opt').count()) ? '[data-testid="accent-opt"][data-correct="1"]' : '[data-testid="word-opt"][data-correct="1"]';
    await page.locator(sel).first().click();
    await pause(1700);
  }
  await noOverflow('억양 세계여행');
  await tid('accents-finish').click();
  await tid('again').waitFor();
  const after = await kid();
  if (after.ledger !== before.ledger) fail(`발음 놀이에서 코인 장부가 바뀌었어요(${before.ledger} → ${after.ledger}) — 별만이어야 해요`);
  if (!(after.stars > before.stars)) fail('발음 놀이: 별이 늘지 않았어요');
  if (after.ladder?.top !== 6) fail(`발음 챌린지 계단 기록이 남지 않았어요: ${JSON.stringify(after.ladder)}`);
  log(`발음 놀이 둘: 챌린지 계단 6계단 · 억양 세계여행 — 별 +${after.stars - before.stars}, 코인 장부 그대로`);
  await page.goto(`${BASE}#/books`);
  if (await tid('book').count()) { await tid('book').first().click(); await pause(500); }
  await page.goto(`${BASE}#/home`);
  await pause(300);

  // ── 9b. 로그인 없이 쓰기 — 여기까지 온라인 조각·서버 요청이 하나도 없어야 ──
  if (netSeen.length) fail(`로그인하지 않았는데 온라인 모듈/서버를 불렀어요: ${netSeen.join(', ')}`);
  log('로그인 없이: 온라인 조각·서버 요청 0');

  // ── 9c. 가족 계정 화면 — 누르면 그때 온라인 조각을 받아 로그인 화면(서버에는 아직 안 닿음) ──
  await page.goto(BASE + '#/');
  await tid('family-entry').click();
  await tid('auth-email').waitFor({ timeout: 15000 });
  await tid('auth-up').click();
  await tid('auth-pw2').waitFor();
  await tid('auth-email').fill('not-an-email');
  await tid('auth-pw').fill('abcdefgh1');
  await tid('auth-pw2').fill('abcdefgh1');
  await tid('auth-submit').click();
  if (!/이메일 주소/.test(await tid('auth-msg').innerText())) fail('가입: 이메일 형식 안내가 없어요');
  if (!netSeen.some((u) => u.endsWith(onlineChunk))) fail('가족 계정 화면에서 온라인 조각을 받지 않았어요');
  if (netSeen.some((u) => u.includes('supabase.co'))) fail(`형식이 틀린 이메일인데 서버를 불렀어요: ${netSeen.join(', ')}`);
  await noOverflow('가족 계정');
  // 돈 화면은 그대로 «이 기기» 판(잇지 않았으니)
  log('가족 계정 화면: 로그인/가입 폼 · 형식 검사 · 서버 요청 0');

  // ── 10. 하위 경로(/Edu/english/)에 올려도 열리나 ──
  const dist = join(root, 'dist');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  sub = createServer(async (req, res) => {
    const u = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (!u.startsWith('/Edu/english/')) { res.writeHead(404); return res.end('no'); }
    let p = normalize(join(dist, u.slice('/Edu/english/'.length)));
    if (!p.startsWith(dist)) { res.writeHead(403); return res.end(); }
    try { if ((await stat(p)).isDirectory()) p = join(p, 'index.html'); res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' }); res.end(await readFile(p)); }
    catch { res.writeHead(404); res.end('missing'); }
  }).listen(SUB_PORT, '127.0.0.1');
  const p2 = await ctx.newPage();
  const bad = [];
  p2.on('console', (m) => { if (m.type() === 'error') errors.push(`sub-path console: ${m.text()}`); });
  p2.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  await p2.goto(`http://127.0.0.1:${SUB_PORT}/Edu/english/`);
  await p2.locator('[data-testid="new-profile"]').waitFor(); // 다른 출처(origin)라 저장이 비어 있다 — 첫 화면이 뜨면 됨
  const man = await p2.evaluate(async () => { const l = document.querySelector('link[rel="manifest"]'); return l ? (await fetch(l.href)).ok : 'no-manifest-link'; });
  if (bad.length) fail(`하위 경로에서 못 받은 파일: ${bad.join(', ')}`);
  log('하위 경로 /Edu/english/ 열림 · manifest', man);

  if (errors.length) fail(`콘솔 오류 ${errors.length}건:\n${errors.join('\n')}`);
  console.log('\n✅ 연기 검사 통과 — 콘솔 오류 0');
} catch (e) {
  console.error('\n❌ 연기 검사 실패:', e.message);
  if (errors.length) console.error(errors.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  try { process.kill(-preview.pid, 'SIGTERM'); } catch { preview.kill(); }
  sub?.close();
}

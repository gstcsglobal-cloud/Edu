// public/icon.svg → PNG 아이콘들(192·512·maskable·apple-touch). 한 번 돌려 public/ 에 넣어 두면 된다.
// 사용: node scripts/make-icons.mjs  (Playwright 크로미움으로 그린다 — 외부 네트워크 없음)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pw from '/opt/node22/lib/node_modules/playwright/index.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'public/icon.svg'), 'utf8');
const browser = await pw.chromium.launch();
const page = await browser.newPage();
async function shot(size, file, pad = 0) {
  await page.setViewportSize({ width: size, height: size });
  const inner = size - pad * 2;
  await page.setContent(`<html><body style="margin:0;background:${pad ? '#8ecae6' : 'transparent'}">
    <div style="padding:${pad}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`);
  writeFileSync(join(root, 'public', file), await page.screenshot({ omitBackground: !pad }));
}
await shot(192, 'icon-192.png');
await shot(512, 'icon-512.png');
await shot(512, 'icon-maskable-512.png', 56);
await shot(180, 'apple-touch-icon.png', 0);
await browser.close();
console.log('icons written');

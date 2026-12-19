#!/usr/bin/env node
// 녹음 목소리 옮기기 — 만든 mp3(<원본>/<lang>/<voice>/<hash>.mp3)를 public/tts 로 옮기고 public/tts/index.json 을 다시 만든다.
//   node scripts/tts-sync.mjs <원본 폴더> [대상 폴더=public/tts]
// · 같은 파일(크기·내용)이 이미 있으면 건너뛴다. 대상에만 있는 파일은 지우지 않는다(이어 만들기).
// · 빈 파일과 방금(10초 안) 바뀐 파일은 건너뛴다 — 만드는 중인 파일을 반쪽으로 옮기지 않게.
// · index.json = { "<lang>/<voice>": "<정렬된 16자리 hash 를 이어 붙인 한 줄>" } — 앱(src/lang/clips.ts)이 이분 탐색한다.
//   대상 폴더에 실제로 있는 파일로 만든다(원본에서 옮긴 것 + 예전에 옮긴 것).
import fs from 'node:fs';
import path from 'node:path';

const LANGS = new Set(['en', 'ja', 'zh', 'zs']);
const NAME = /^[0-9a-f]{16}\.mp3$/;
const VOICE = /^[a-z]{2}_[a-z]+$/;

export function syncTts(src, dest, { now = Date.now(), quietMs = 10_000 } = {}) {
  const stat = { copied: 0, same: 0, skipped: 0 };
  if (src && fs.existsSync(src)) {
    for (const lang of fs.readdirSync(src)) {
      if (!LANGS.has(lang)) continue;
      const ld = path.join(src, lang);
      if (!fs.statSync(ld).isDirectory()) continue;
      for (const voice of fs.readdirSync(ld)) {
        const vd = path.join(ld, voice);
        if (!VOICE.test(voice) || !fs.statSync(vd).isDirectory()) continue;
        for (const f of fs.readdirSync(vd)) {
          if (!NAME.test(f)) continue;
          const from = path.join(vd, f);
          const st = fs.statSync(from);
          if (!st.isFile() || st.size === 0 || now - st.mtimeMs < quietMs) { stat.skipped++; continue; }
          const to = path.join(dest, lang, voice, f);
          if (fs.existsSync(to)) {
            const ts = fs.statSync(to);
            if (ts.size === st.size && fs.readFileSync(to).equals(fs.readFileSync(from))) { stat.same++; continue; }
          }
          fs.mkdirSync(path.dirname(to), { recursive: true });
          fs.copyFileSync(from, to);
          stat.copied++;
        }
      }
    }
  }
  const index = {};
  if (fs.existsSync(dest)) {
    for (const lang of fs.readdirSync(dest).sort()) {
      const ld = path.join(dest, lang);
      if (!LANGS.has(lang) || !fs.statSync(ld).isDirectory()) continue;
      for (const voice of fs.readdirSync(ld).sort()) {
        const vd = path.join(ld, voice);
        if (!VOICE.test(voice) || !fs.statSync(vd).isDirectory()) continue;
        const hs = fs.readdirSync(vd).filter((f) => NAME.test(f) && fs.statSync(path.join(vd, f)).size > 0).map((f) => f.slice(0, 16)).sort();
        if (hs.length) index[`${lang}/${voice}`] = hs.join('');
      }
    }
  }
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, 'index.json'), JSON.stringify(index));
  const counts = Object.fromEntries(Object.entries(index).map(([k, v]) => [k, v.length / 16]));
  return { ...stat, counts };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const [src, destArg] = process.argv.slice(2);
  if (!src) {
    console.error('쓰는 법: node scripts/tts-sync.mjs <원본 폴더> [대상 폴더=public/tts]');
    process.exit(2);
  }
  const dest = destArg ?? path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'public', 'tts');
  const r = syncTts(src, dest);
  console.log(`옮김 ${r.copied} · 같음 ${r.same} · 건너뜀(빈 파일·만드는 중) ${r.skipped}`);
  for (const [k, n] of Object.entries(r.counts)) console.log(`  ${k}: ${n}`);
}

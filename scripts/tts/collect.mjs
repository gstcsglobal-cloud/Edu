// 쓰기: node scripts/tts/collect.mjs <저장소 뿌리> <texts.json> — 녹음 목소리로 만들 글 목록.
// 소리 낼 글을 모은다 — 단원 JSON 의 대상 언어 글 + 단어장. 한글이 섞인 글은 뺀다.
import fs from 'fs'; import path from 'path';
const root = process.argv[2];
const S = { en: new Set(), ja: new Set(), zh: new Set(), zs: new Set() };
const KEYS = new Set(['term','text','t','audio','say','char','model','prompt','answer','sentence','ex']);
const ok = { en: s => /[A-Za-z]/.test(s), ja: s => /[\u3040-\u30ff\u4e00-\u9fff]/.test(s), zh: s => /[\u4e00-\u9fff]/.test(s), zs: s => /[\u4e00-\u9fff]/.test(s) };
function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (p.includes('/units/') && p.endsWith('.json')) {
  const u = JSON.parse(fs.readFileSync(p)); const set = S[u.lang]; if (!set) continue;
  JSON.stringify(u, (k, v) => { if (KEYS.has(k) && typeof v === 'string') { const s = v.trim(); if (s && s.length < 400 && !/[\uac00-\ud7a3]/.test(s) && ok[u.lang](s) && !s.includes('___')) set.add(s); } return v; }); } } }
walk(path.join(root, 'src/lang/content'));
const W = JSON.parse(fs.readFileSync(path.join(root, 'src/lang/vocab/words.json')));
const words = Array.isArray(W) ? W : W.words;
for (const w of words) { S.en.add(w.en.replace(/\s*\(.*?\)\s*/g, ' ').trim()); S.ja.add(w.ja); S.zh.add(w.zh); S.zs.add(w.zs); }
const out = {}; for (const l in S) out[l] = [...S[l]];
fs.writeFileSync(process.argv[3], JSON.stringify(out));
for (const l in out) console.log(l, out[l].length);

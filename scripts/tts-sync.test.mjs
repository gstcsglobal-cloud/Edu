// scripts/tts-sync.mjs — 옮기기 · 목록 만들기 (JS 로 둔다: 앱 tsconfig 에는 node 타입이 없다)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { syncTts } from './tts-sync.mjs';
import { clipHash, findClip, setClipIndex } from '../src/lang/clips.ts';

describe('scripts/tts-sync.mjs', () => {
  it('옮기고 정렬된 목록을 만든다 · 같은 파일은 건너뛴다 · 빈 파일은 뺀다', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-'));
    const src = path.join(dir, 'out'), dest = path.join(dir, 'pub');
    const h = ['Hello', 'Bye'].map(clipHash);
    fs.mkdirSync(path.join(src, 'en', 'am_michael'), { recursive: true });
    fs.writeFileSync(path.join(src, 'en', 'am_michael', `${h[0]}.mp3`), 'a');
    fs.writeFileSync(path.join(src, 'en', 'am_michael', `${h[1]}.mp3`), 'b');
    fs.writeFileSync(path.join(src, 'en', 'am_michael', `${'0'.repeat(16)}.mp3`), '');
    const later = Date.now() + 60_000;
    const r1 = syncTts(src, dest, { now: later });
    expect(r1).toMatchObject({ copied: 2, same: 0, skipped: 1 });
    const index = JSON.parse(fs.readFileSync(path.join(dest, 'index.json'), 'utf8'));
    expect(index).toEqual({ 'en/am_michael': [...h].sort().join('') });
    expect(syncTts(src, dest, { now: later })).toMatchObject({ copied: 0, same: 2 });
    // 앱이 그 목록으로 찾는다
    setClipIndex(index);
    expect(findClip('Bye', 'en', 'male')?.voice).toBe('am_michael');
    setClipIndex(null);
    // 원본이 없어도 빈 목록
    const empty = path.join(dir, 'e');
    syncTts(path.join(dir, 'none'), empty);
    expect(JSON.parse(fs.readFileSync(path.join(empty, 'index.json'), 'utf8'))).toEqual({});
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

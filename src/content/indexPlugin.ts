// Vite 플러그인 — 레슨 JSON 을 «목차 한 줄»(lessonMeta)로 줄여 싣는다.
// load.ts 가 import.meta.glob(…, { query: '?lesson-index', eager: true }) 로 부르면 파일마다 작은 모듈 하나가 첫 화면 묶음에 들어가고,
// 레슨 본문은 같은 파일을 query 없이 나중에(과목별 묶음) 받는다. glob 이라 새 레슨 파일도 저절로 잡히고, 만들어 둔 목차 파일이 없으니 낡을 일도 없다.
//
// 가상 id 로 바꿔 싣는 까닭: id 가 «.json» 으로 끝나거나 «.json?» 이면 Vite 의 JSON 플러그인이 우리 JS 를 JSON 으로 다시 읽으려 한다.
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { lessonMeta } from './lessonMeta.ts'; // 확장자: vite.config 를 읽는 쪽(native 설정 읽기)이 요구한다

export const LESSON_INDEX_QUERY = '?lesson-index';
const PREFIX = '\0lesson-index:';
const SUFFIX = '.meta.js';

export function lessonIndexPlugin(): Plugin {
  return {
    name: 'learn-lesson-index',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (!source.endsWith(LESSON_INDEX_QUERY)) return null;
      const r = await this.resolve(source.slice(0, -LESSON_INDEX_QUERY.length), importer, { skipSelf: true });
      return r ? PREFIX + r.id + SUFFIX : null;
    },
    load(id) {
      if (!id.startsWith(PREFIX)) return null;
      const file = id.slice(PREFIX.length, -SUFFIX.length);
      this.addWatchFile(file);
      let meta = null;
      try { meta = lessonMeta(JSON.parse(readFileSync(file, 'utf8'))); }
      catch (e) { this.warn(`레슨 JSON 을 읽지 못해 목차에서 뺌: ${file} — ${String(e)}`); }
      return `export default ${JSON.stringify(meta)};`;
    },
  };
}

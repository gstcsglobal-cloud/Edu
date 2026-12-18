// 레슨 → 도구(탭) 역색인을 만든다. 도구마다 TABS 의 lessons 가 «이 탭이 맡는 레슨»의 정본이라,
// 손으로 따로 적으면 어긋난다 — 여기서 읽어 src/tools/lessonTools.gen.ts 로 쓴다.
// 실행: node scripts/gen-lesson-tools.mjs  (검사: src/tools/lessonTools.test.ts 가 파일이 최신인지 본다)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const toolsDir = path.join(root, 'src/tools');
const ID = /'((?:MA|EL|IN|FL|TH|MD|DR|MN|MT|SF|SE)\d{2}|L\d{2})'/g;
// 한 장짜리 도구는 «관련 레슨» 링크(#/lesson/XX00)와 lessons 배열에서만 읽는다 — 본문 글 속 언급은 연결이 아니다
const LINK = /#\/lesson\/((?:MA|EL|IN|FL|TH|MD|DR|MN|MT|SF|SE)\d{2}|L\d{2})\b/g;
const LESSONS_ARR = /lessons:\s*\[([^\]]*)\]/g;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);

export function build() {
  const map = {};
  const add = (lesson, entry) => {
    const list = (map[lesson] ??= []);
    if (!list.some((e) => e.href === entry.href)) list.push(entry);
  };
  const dirs = fs.readdirSync(toolsDir).filter((d) => fs.existsSync(path.join(toolsDir, d, 'index.tsx'))).sort();
  for (const d of dirs) {
    const src = fs.readFileSync(path.join(toolsDir, d, 'index.tsx'), 'utf8');
    const title = /export const meta[^=]*=\s*\{\s*title:\s*'([^']+)'/.exec(src)?.[1];
    if (!title) continue;
    // 탭 묶음: { id: 'x', label: 'y', lessons: ['A', 'B'] ... }
    const tabRe = /\{\s*id:\s*'([a-z0-9]+)',\s*label:\s*'([^']+)',\s*lessons:\s*\[([^\]]*)\]/g;
    let m, tabbed = false;
    while ((m = tabRe.exec(src))) {
      tabbed = true;
      for (const [, l] of m[3].matchAll(ID)) add(l, { href: `#/tool/${d}/${m[1]}`, name: title, tab: m[2] });
    }
    if (tabbed) continue;
    // 한 장짜리 도구: 폴더의 코드(테스트 제외)에 적힌 레슨 id 전부 — 관련 레슨 목록이 데이터 파일에 있기도 하다
    const files = walk(path.join(toolsDir, d)).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f)).sort();
    for (const f of files) {
      const body = fs.readFileSync(f, 'utf8');
      const ids = [...body.matchAll(LINK)].map((x) => x[1]);
      for (const [, arr] of body.matchAll(LESSONS_ARR)) for (const [, l] of arr.matchAll(ID)) ids.push(l);
      // 목록 상수(const LESSONS = [...])·<Lessons ids={[...]}>·LessonLink 도 관련 레슨이다
      for (const [, arr] of body.matchAll(/(?:LESSONS[^=]*=|ids=\{)\s*\[([\s\S]*?)\]/g)) for (const [, l] of arr.matchAll(ID)) ids.push(l);
      for (const [, arr] of body.matchAll(/\[((?:\s*'[A-Z]{1,2}\d{2}',?)+)\s*\]\.map\(/g)) for (const [, l] of arr.matchAll(ID)) ids.push(l);
      for (const l of ids) add(l, { href: `#/tool/${d}`, name: title });
    }
  }
  // 탭으로 콕 집은 것이 먼저, 장비 지도처럼 넓게 걸린 것은 뒤로
  const rank = (e) => (e.tab ? 0 : e.href === '#/tool/pnid' ? 2 : 1);
  return Object.fromEntries(Object.keys(map).sort().map((k) => [k, [...map[k]].sort((a, b) => rank(a) - rank(b))]));
}

export function render(map) {
  return `// 자동 생성 — 손대지 말 것. node scripts/gen-lesson-tools.mjs 로 다시 만든다.\n` +
    `export type LessonTool = { href: string; name: string; tab?: string };\n` +
    `export const LESSON_TOOLS: Record<string, LessonTool[]> = ${JSON.stringify(map, null, 1)};\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  fs.writeFileSync(path.join(toolsDir, 'lessonTools.gen.ts'), render(build()));
  console.log('lessonTools.gen.ts', Object.keys(build()).length, 'lessons');
}

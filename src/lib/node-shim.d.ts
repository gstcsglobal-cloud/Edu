// @types/node 없이 validate.test.ts 가 쓰는 fs 함수만 선언한다(의존성 추가 금지).
declare module 'node:fs' {
  export function readFileSync(path: string | URL, encoding: 'utf8'): string;
  export function readdirSync(path: string | URL): string[];
  export function existsSync(path: string | URL): boolean;
}

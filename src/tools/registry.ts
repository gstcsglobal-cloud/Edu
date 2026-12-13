// 과목 공용 도구 등록부 — #/tool/<id>.
// 도구 하나 = src/tools/<id>/index.tsx 폴더 하나. 그 파일이 `meta`(이름·뒤로 갈 곳)와 default 컴포넌트를 내보내면
// 여기서 저절로 찾아 나눠 싣는다(import.meta.glob). 그래서 도구를 더해도 App.tsx 는 손대지 않는다.
import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';

export interface ToolMeta {
  /** 화면 제목 */
  title: string;
  /** 뒤로 단추가 갈 곳(보통 그 도구를 가장 많이 쓰는 과목 홈) */
  back: string;
  /** 제목 위 작은 글씨(과목 이름) */
  kicker?: string;
}

type ToolModule = { default: ComponentType; meta: ToolMeta };

const metas = import.meta.glob<ToolMeta>('./*/index.tsx', { import: 'meta', eager: true });
const loaders = import.meta.glob<ToolModule>('./*/index.tsx');

const idOf = (path: string) => path.replace(/^\.\//, '').replace(/\/index\.tsx$/, '');

export const TOOL_IDS: readonly string[] = Object.keys(loaders).map(idOf).sort();

export function toolMeta(id: string): ToolMeta | undefined {
  return metas[`./${id}/index.tsx`];
}

const cache = new Map<string, LazyExoticComponent<ComponentType>>();
export function toolComponent(id: string): LazyExoticComponent<ComponentType> | undefined {
  const load = loaders[`./${id}/index.tsx`];
  if (!load) return undefined;
  let c = cache.get(id);
  if (!c) { c = lazy(load); cache.set(id, c); }
  return c;
}

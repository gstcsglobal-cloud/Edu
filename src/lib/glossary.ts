// 용어집 JSON 을 한 가지 모양(GlossaryEntry[])으로 맞춘다.
// 콘텐츠 쪽이 배열·{entries:[]}·{용어: "설명"} 중 어느 모양으로 내도 화면과 검사가 같은 결과를 보게 한다.
import type { GlossaryEntry } from '../content/schema';

function asEntry(v: unknown, keyTerm?: string): GlossaryEntry | null {
  if (typeof v === 'string' && keyTerm) return { term: keyTerm, plain: v };
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const term = typeof o.term === 'string' ? o.term : keyTerm;
  const plain = typeof o.plain === 'string' ? o.plain : typeof o.desc === 'string' ? o.desc : undefined;
  if (!term || !plain) return null;
  const e: GlossaryEntry = { term, plain };
  if (typeof o.lesson === 'string') e.lesson = o.lesson;
  if (typeof o.subject === 'string' && o.subject.trim()) e.subject = o.subject.trim();
  return e;
}

export function normalizeGlossary(raw: unknown): GlossaryEntry[] {
  if (raw == null) return [];
  let list: unknown[] | null = null;
  if (Array.isArray(raw)) list = raw;
  else if (typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    for (const k of ['entries', 'terms', 'glossary', 'default']) {
      if (Array.isArray(o[k])) { list = o[k] as unknown[]; break; }
    }
    if (!list) {
      return Object.entries(o)
        .map(([k, v]) => asEntry(v, k))
        .filter((e): e is GlossaryEntry => e !== null);
    }
  }
  if (!list) return [];
  return list.map((v) => asEntry(v)).filter((e): e is GlossaryEntry => e !== null);
}

/** 본문에서 [[용어]] 를 모두 뽑는다(검사·화면 공용). */
export function termsIn(text: string): string[] {
  const out: string[] = [];
  const re = /\[\[([^\]]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) out.push(m[1].trim());
  return out;
}

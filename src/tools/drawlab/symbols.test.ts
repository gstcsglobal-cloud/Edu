import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PAIRABLE, SYMBOLS, search, symById } from './symbols';

const lessonText = (id: string) => {
  const subj = id.startsWith('MD') ? 'mech' : 'draw';
  return readFileSync(new URL(`../../content/subjects/${subj}/lessons/${id}.json`, import.meta.url), 'utf8');
};

describe('기호 사전', () => {
  it('모든 기호는 레슨이 가르친 것 — 근거 글귀가 그 레슨 JSON 에 그대로 있다', () => {
    for (const s of SYMBOLS) {
      const raw = JSON.parse(lessonText(s.lesson));
      const all = JSON.stringify(raw);
      expect(all.includes(s.evidence), `${s.id}: «${s.evidence}» not in ${s.lesson}`).toBe(true);
    }
  });
  it('id 는 하나씩, 짝은 서로를 가리키고 체계가 다르다', () => {
    expect(new Set(SYMBOLS.map((s) => s.id)).size).toBe(SYMBOLS.length);
    for (const s of SYMBOLS) if (s.pair) {
      const p = symById(s.pair)!;
      expect(p, s.id).toBeTruthy();
      expect(p.pair).toBe(s.id);
      expect(p.sys).not.toBe(s.sys);
    }
    expect(PAIRABLE.length).toBeGreaterThanOrEqual(4);
  });
  it('검색 — «b접점» 은 IEC·ANSI 둘 다, «NC» 도, «깃발» 은 현장 용접, «52» 는 장치 번호', () => {
    const b = search('b접점').map((s) => s.id);
    expect(b).toEqual(expect.arrayContaining(['iec-nc', 'ansi-nc']));
    expect(search('nc').map((s) => s.id)).toEqual(expect.arrayContaining(['iec-nc', 'ansi-nc']));
    expect(search('깃발').map((s) => s.id)).toEqual(['weld-field']);
    expect(search('52').map((s) => s.id)).toContain('ieee52');
    expect(search('', 'weld').every((s) => s.cat === 'weld')).toBe(true);
    expect(search('없는낱말xyz')).toEqual([]);
  });
});

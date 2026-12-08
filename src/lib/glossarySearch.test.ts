import { describe, expect, it } from 'vitest';
import { choseong, indexGlossary, normalizeQuery, searchGlossary, sortGlossary } from './glossarySearch';
import { loadGlossary } from '../content/load';

const sample = [
  { term: 'LFL', plain: '연소 하한' },
  { term: '몰분율', plain: '전체 몰 중 그 성분 몰의 비율' },
  { term: '가스', plain: '기체' },
  { term: 'CO2', plain: '이산화탄소' },
  { term: '몰', plain: '6.022×10²³ 개 묶음' },
  { term: '화학량론', plain: '반응식의 몰 비로 양을 계산' },
];

describe('glossary 정렬·검색', () => {
  it('한글 가나다 먼저, 영문·약어는 뒤', () => {
    const t = sortGlossary(sample).map((e) => e.term);
    expect(t.slice(0, 4)).toEqual(['가스', '몰', '몰분율', '화학량론']);
    expect(t.slice(4).sort()).toEqual(['CO2', 'LFL']);
  });
  it('«몰» 검색: 용어 앞부분 일치 → 설명 일치 순', () => {
    const r = searchGlossary(indexGlossary(sample), '몰').map((e) => e.term);
    expect(r.slice(0, 2)).toEqual(['몰', '몰분율']);
    expect(r).toContain('화학량론'); // 설명에 «몰»
  });
  it('대소문자·아래첨자·띄어쓰기 무시, 초성 검색', () => {
    expect(normalizeQuery('CO₂ ')).toBe('co2');
    expect(searchGlossary(indexGlossary(sample), 'co₂').map((e) => e.term)).toEqual(['CO2']);
    expect(choseong('몰분율')).toBe('ㅁㅂㅇ');
    expect(searchGlossary(indexGlossary(sample), 'ㅁㅂ').map((e) => e.term)).toEqual(['몰분율']);
  });
  it('실제 용어집: 빈 검색은 전부, «몰» 은 하나 이상', async () => {
    const glossaryList = (await loadGlossary()).list;
    const idx = indexGlossary(glossaryList);
    expect(searchGlossary(idx, '').length).toBe(glossaryList.length);
    expect(searchGlossary(idx, '몰').length).toBeGreaterThan(0);
  });
});

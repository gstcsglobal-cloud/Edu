import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PARTS, REVISIONS, TITLE, bomRowsTopDown, checkPartNo, pairOf, partByNo, quizOrder, totalQty } from './assy';

const DR07 = readFileSync(new URL('../../content/subjects/draw/lessons/DR07.json', import.meta.url), 'utf8');

describe('가상 조립도 탐색기(DR07)', () => {
  it('이 탭이 기대는 레슨 글귀가 DR07 에 그대로 있다', () => {
    for (const q of [
      '풍선 숫자 = 부품표 품번',
      '**아래에서 위로** 번호를 매기는',
      '도면 하나 = 도번 + 개정   (예: DWG-0000 REV C)',
      '«M8 × 25» 처럼 적기만',
      '볼트(M6 × 16) 4',
      '**삼각형 안 개정 기호**',
      '«구멍 2곳 φ10 → φ12» 처럼 구체적으로',
      '4 × 2 × 3 = 24',
      'O링 24 개, 볼트 48 개',
      '3 × 2 × 2 = 12 장',
      '분해한 곳의 O링은 새것으로 바꾸는 게 일반 원칙',
    ]) expect(DR07.includes(q), q).toBe(true);
  });

  it('표제란은 레슨 예와 같은 도번·개정, 개정 이력 마지막 줄 = 지금 판', () => {
    expect(`${TITLE.dwgNo} REV ${TITLE.rev}`).toBe('DWG-0000 REV C');
    expect(REVISIONS.at(-1)!.rev).toBe(TITLE.rev);
    expect(REVISIONS.map((r) => r.rev)).toEqual(['A', 'B', 'C']);
    // 개정 표시(△)가 붙은 품번은 이력 표에 그 품번이 적혀 있다
    for (const p of PARTS.filter((x) => x.rev)) {
      const r = REVISIONS.find((x) => x.rev === p.rev)!;
      expect(r.what.includes(`품번 ${p.no}`), `${p.no} △${p.rev}`).toBe(true);
    }
    // 개정 내용은 «→» 로 무엇이 어떻게 바뀌었나
    for (const r of REVISIONS.slice(1)) expect(r.what).toMatch(/→/);
  });

  it('품번은 1 부터 빈틈없이 하나씩, 부품표는 아래에서 위로(위 줄이 큰 번호)', () => {
    expect(PARTS.map((p) => p.no)).toEqual(PARTS.map((_, i) => i + 1));
    const rows = bomRowsTopDown();
    expect(rows[0].no).toBe(PARTS.length);
    expect(rows.at(-1)!.no).toBe(1);
  });

  it('풍선 ↔ 부품표 줄 짝: 풍선 숫자 = 품번, 없는 번호는 null', () => {
    for (const p of PARTS) {
      const r = pairOf(p.no)!;
      expect(r.part.no).toBe(p.no);
      expect(bomRowsTopDown()[r.row].no).toBe(p.no);
    }
    expect(pairOf(0)).toBeNull();
    expect(pairOf(99)).toBeNull();
  });

  it('볼트는 레슨 예처럼 M6 × 16, 4개 — 규격품이라 비고에 규격', () => {
    const b = partByNo(10)!;
    expect(b.qty).toBe(4);
    expect(b.std).toBe(true);
    expect(b.note).toContain('M6 × 16');
  });

  it('퀴즈 판정과 순서(씨앗이 같으면 같은 순서, 모든 품번 한 번씩)', () => {
    expect(checkPartNo(6, 6).ok).toBe(true);
    const w = checkPartNo(6, 4);
    expect(w.ok).toBe(false);
    expect(w.msg).toContain('시트');
    expect(w.msg).toContain('정답 6번');
    expect(quizOrder(7)).toEqual(quizOrder(7));
    expect([...quizOrder(3)].sort((a, b) => a - b)).toEqual(PARTS.map((p) => p.no));
  });

  it('DR07 풀이 — 3대 × 노즐 조립품 4 × O링 2 = 24, 볼트 4 → 48 · 문항 3 × 2 × 2 = 12 (곱한다, 더하지 않는다)', () => {
    expect(totalQty([{ label: '스크러버', qty: 3 }, { label: '노즐 조립품', qty: 4 }, { label: 'O링', qty: 2 }]).total).toBe(24);
    expect(totalQty([{ label: '스크러버', qty: 3 }, { label: '노즐 조립품', qty: 4 }, { label: '볼트', qty: 4 }]).total).toBe(48);
    const g = totalQty([{ label: '장비', qty: 2 }, { label: '필터 조립품', qty: 3 }, { label: '가스켓', qty: 2 }]);
    expect(g.total).toBe(12);
    expect(g.steps.join(' ')).toContain('2 + 3 + 2 = 7');
    expect(() => totalQty([{ label: 'x', qty: 1.5 }])).toThrow();
    expect(totalQty([]).total).toBe(0);
  });
});

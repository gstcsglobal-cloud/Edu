import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getLessonMeta } from '../../content/load';
import { FLOW, ITEMS, LAYERS, SECTIONS, STUDY, itemById } from './map';
import { BOXES, FLOW_BADGES, VIEW_H, VIEW_W } from './geom';

const svgSrc = readFileSync(new URL('./PnidSvg.tsx', import.meta.url), 'utf8');
const hitIds = [...svgSrc.matchAll(/<Hit id="([^"]+)"/g)].map((m) => m[1]);

describe('P&ID 지도 데이터', () => {
  it('항목 id 는 하나뿐이다', () => {
    const ids = ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('태그는 하나뿐이다(같은 태그 두 자리 금지)', () => {
    const tags = ITEMS.flatMap((i) => (i.tag ? [i.tag] : []));
    const dup = tags.filter((t, k) => tags.indexOf(t) !== k);
    expect(dup).toEqual([]);
  });

  it('태그가 있으면 id 가 곧 태그다', () => {
    for (const it of ITEMS) if (it.tag) expect(it.id).toBe(it.tag);
  });

  it('레슨이 가르친 태그는 레슨 글자 그대로 들어 있다(DR12·DR13)', () => {
    for (const t of ['PT-004', 'BE-001', 'TI-103', 'TT-102', 'TSHH-102', 'PDIT-202', 'PDIT-201', 'PT-501', 'PSH-501',
      'T-301', 'P-301', 'HV-301', 'FT-301', 'FT-101', 'FSL-101', 'FT-203', 'FO-305', 'LT-301', 'LIC-301', 'LV-301',
      'AT-302', 'AIC-302', 'P-302', 'AT-303', 'XV-303', 'HV-005', 'PCV-006', 'PSL-003', 'XV-001A', 'XV-001B', 'XV-002',
      'FCV-008', 'XV-401', 'FT-401', 'FCV-401', 'XV-402', 'FI-403', 'PSL-402']) {
      expect(itemById(t), t).toBeDefined();
      expect(itemById(t)!.extra, `${t} 는 레슨에 있는 태그`).toBeUndefined();
    }
  });

  it('페일 위치는 레슨과 같다 — 연료 차단 FC, 벤트 FO', () => {
    expect(itemById('XV-001A')!.fail).toBe('FC');
    expect(itemById('XV-001B')!.fail).toBe('FC');
    expect(itemById('XV-002')!.fail).toBe('FO');
  });

  it('모든 레슨 연결은 실제 있는 레슨이다', () => {
    const refs = [...ITEMS.flatMap((i) => i.lessons), ...STUDY.flatMap((s) => s.lessons)];
    const missing = [...new Set(refs)].filter((id) => !getLessonMeta(id));
    expect(missing).toEqual([]);
  });

  it('항목마다 레슨이 하나 이상, 같은 레슨을 두 번 걸지 않는다', () => {
    for (const it of ITEMS) {
      expect(it.lessons.length, it.id).toBeGreaterThan(0);
      expect(new Set(it.lessons).size, it.id).toBe(it.lessons.length);
    }
    for (const s of STUDY) expect(new Set(s.lessons).size, s.section).toBe(s.lessons.length);
  });

  it('층·구역은 정해진 것만, 구역마다 학습 순서가 하나씩', () => {
    const L = new Set(LAYERS.map((l) => l.id));
    const S = new Set(SECTIONS.map((s) => s.id));
    for (const it of ITEMS) { expect(L.has(it.layer), it.id).toBe(true); expect(S.has(it.section), it.id).toBe(true); }
    expect(STUDY.map((s) => s.section).sort()).toEqual([...S].sort());
  });

  it('인터록 항목은 원인과 결과를 둘 다 적는다', () => {
    for (const it of ITEMS.filter((i) => i.layer === 'ilk')) { expect(it.cause, it.id).toBeTruthy(); expect(it.effect, it.id).toBeTruthy(); }
  });

  it('흐름 따라가기 — 1부터 차례로, 걸음의 자리는 모두 있는 항목', () => {
    FLOW.forEach((s, k) => {
      expect(s.no).toBe(k + 1);
      for (const id of s.ids) expect(itemById(id), id).toBeDefined();
    });
    // 걸음 번호 표지는 걸음마다 하나, 그림 안에
    expect(FLOW_BADGES.length).toBe(FLOW.length);
    for (const [x, y] of FLOW_BADGES) expect(x >= 10 && y >= 10 && x <= VIEW_W - 10 && y <= VIEW_H - 10).toBe(true);
  });
});

describe('P&ID 그림과 데이터가 맞물린다', () => {
  it('모든 항목에 그림 속 자리(칸)가 있고, 칸은 그림 안에 있다', () => {
    for (const it of ITEMS) {
      const b = BOXES[it.id];
      expect(b, it.id).toBeDefined();
      const [x, y, w, h] = b;
      expect(x >= 0 && y >= 0 && x + w <= VIEW_W && y + h <= VIEW_H, it.id).toBe(true);
    }
    for (const id of Object.keys(BOXES)) expect(itemById(id), `칸만 있고 항목 없음: ${id}`).toBeDefined();
  });

  it('모든 항목이 그림에 한 번씩 그려진다', () => {
    expect([...hitIds].sort()).toEqual(ITEMS.map((i) => i.id).sort());
  });
});

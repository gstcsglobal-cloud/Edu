// 계 경계 그리기 — TH01 카드·퀴즈의 판정(개방·밀폐·고립)과 «버너 반응실» 출입 목록을 모듈이 그대로 내는지 본다.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { analyze, BLOCKS, inRect, PRESETS, STREAMS } from './boundary';

const TH01 = readFileSync(new URL('../../content/subjects/thermo/lessons/TH01.json', import.meta.url), 'utf8');
const names = (v: ReturnType<typeof analyze>, dir: 'in' | 'out', kind?: string) =>
  v.crossings.filter((c) => c.dir === dir && (!kind || c.s.kind === kind)).map((c) => c.s.name);

describe('boundary — TH01', () => {
  it('버너 반응실만: 개방계 — 현장 카드의 목록 그대로', () => {
    const v = analyze(['burner']);
    expect(v.type).toBe('open');
    const inMass = names(v, 'in', 'mass').join(' | ');
    for (const k of ['연료(LNG·메탄)', 'CDA·O2(연소용)', 'N2 퍼지', '공정 배기(PFC 등)']) expect(inMass).toContain(k);
    expect(names(v, 'out', 'mass')).toEqual(['뜨거운 배기(CO2·H2O·N2·남은 O2·분해 생성물)']);
    expect(names(v, 'in', 'work')).toEqual(['전기(점화기·히터)']);
    expect(names(v, 'out', 'heat').join()).toContain('벽으로 새는 열(복사·대류)');
    expect(names(v, 'out', 'heat').join()).toContain('냉각 재킷');
    for (const k of ['연료(LNG·메탄)', '처리할 공정 배기(PFC 등)', '뜨거운 배기(CO2·H2O·N2·남은 O2·분해 생성물)', '전기(점화기·히터) → 일', '벽을 통해 새는 열(복사·대류), 냉각 재킷으로 가는 열']) expect(TH01).toContain(k);
    expect(TH01).toContain('경계를 반응실 벽에 그었으니 이건 **개방계**예요');
  });

  it('밸브 잠근 실린더: 밀폐계(q1) — 열은 넘는다 · 단열 + 짧은 시간이면 고립계', () => {
    const v = analyze(['cyl']);
    expect(v.type).toBe('closed');
    expect(v.crossings.map((c) => [c.s.kind, c.dir])).toEqual([['heat', 'in']]);
    expect(analyze(['cyl'], true).type).toBe('isolated');
    expect(analyze(['cyl'], true).crossings).toHaveLength(0);
    // 단열 이상화는 실린더 열만 지운다 — 버너 벽 열은 그대로
    expect(names(analyze(['burner', 'cyl'], true), 'out', 'heat')).toHaveLength(2);
    expect(TH01).toContain('밸브를 잠근 가스 실린더');
    expect(TH01).toContain('아주 좋은 보온병을 짧은 시간 동안 본 것');
    expect(TH01).toContain('강철 실린더는 밀폐계지만 햇볕의 열은 잘 받아요');
  });

  it('스크러버 전체: 안에서 오가는 흐름은 경계를 넘지 않는다', () => {
    const v = analyze(PRESETS.find((p) => p.id === 'all')!.inside);
    expect(v.type).toBe('open');
    expect(v.internal.map((s) => s.id).sort()).toEqual(['drop', 'hot', 'spray', 'suct', 'wet'].sort());
    expect(names(v, 'out', 'mass').sort()).toEqual(['배기(배기 덕트로)', '배수(폐수 처리로)'].sort());
    expect(names(v, 'in', 'work')).toHaveLength(3);
    // 모든 흐름은 넘거나 / 안이거나 / 상관없거나 — 실린더 열만 상관없음
    expect(v.crossings.length + v.internal.length).toBe(STREAMS.length - 1);
  });

  it('세정수 순환(탑·펌프·탱크)과 펌프만', () => {
    const loop = analyze(['tower', 'pump', 'tank']);
    expect(loop.internal.map((s) => s.id).sort()).toEqual(['drop', 'spray', 'suct']);
    expect(names(loop, 'in', 'mass').sort()).toEqual(['보충수', '뜨거운 배기(CO2·H2O·N2·남은 O2·분해 생성물)'].sort());
    const p = analyze(['pump']);
    expect(p.type).toBe('open');
    expect(p.crossings.map((c) => `${c.s.id}:${c.dir}`).sort()).toEqual(['pmot:in', 'spray:out', 'suct:in']);
  });

  it('아무것도 없으면 경계 없음 · 들어옴과 나감은 서로 반대', () => {
    expect(analyze([]).type).toBe('none');
    const a = analyze(['tower']), b = analyze(['burner', 'fan', 'pump', 'tank', 'cyl']);
    // 탑의 바깥 = 나머지 전부(+주위) — 블록끼리 흐름은 방향이 뒤집힌다
    expect(a.crossings.find((c) => c.s.id === 'hot')!.dir).toBe('in');
    expect(b.crossings.find((c) => c.s.id === 'hot')!.dir).toBe('out');
  });

  it('사각형으로 끌어 고르기 — 가운데가 든 블록만', () => {
    expect(inRect(0, 100, 130, 230)).toEqual(['burner']);
    expect(inRect(360, 420, 150, 60).sort()).toEqual(['pump', 'tank', 'tower']);
    expect(inRect(0, 0, 360, 420)).toHaveLength(BLOCKS.length);
  });
});

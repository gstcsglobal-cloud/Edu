import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DRAWING, FIELD_NOTES, METHODS, TARGETS, UNIT_CASES, answerKey, convert, grade, gradeHeader, gradeTarget, memoLines, type Header } from './redline';

// 레슨의 글 전부(JSON 이스케이프 없이) — «1/4"» 같은 따옴표도 그대로 찾는다
const strings = (v: unknown): string[] => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];
const DR14 = strings(JSON.parse(readFileSync(new URL('../../content/subjects/draw/lessons/DR14.json', import.meta.url), 'utf8'))).join('\n');
const t = (id: string) => TARGETS.find((x) => x.id === id)!;
const GOOD: Header = { date: '2026-12-18', role: '설비 엔지니어', dwg: `${DRAWING.dwgNo} REV ${DRAWING.rev}`, method: METHODS[0] };

describe('레드라인 연습(DR14)', () => {
  it('이 탭이 기대는 레슨 글귀가 DR14 에 그대로 있다', () => {
    for (const q of [
      '**더한 것·바뀐 것**: 빨간 글씨·빨간 선.',
      '**없앤 것**: 빨간 줄 하나로 긋기 — 원래 글자가 **읽히게**. 수정액·지우개는 쓰지 않아요.',
      '바뀐 곳은 **구름 모양**으로 두르고 번호를 붙여 메모와 짝지어요.',
      '«지울 것은 초록, 메모는 파랑»',
      '**꼭 함께 적기**: 날짜 · 확인한 사람(직무) · [[도면 번호]]·[[개정]] · 확인 방법(눈·도통·사진 번호).',
      '맞은 곳은 형광펜으로 체크, 다른 곳은 레드라인',
      '**P-301 토출 → 체크 밸브 → HV-301(수동 차단)** 인데, 현장은 **HV-301 → 체크 밸브** 순서예요.',
      '레드라인·보고서에는 **단위를 빼지 않아요**: «15» 가 아니라 «15 psig».',
      '1/4" 튜브 = 6.35 mm 로 6 mm 튜브와 0.35 mm 차이',
      '«15 psig(103.4 kPa(g))»',
      '약 205 kPa(a)',
      '12 psig: 12 × 6.895 = 82.7 kPa(g)',
      '108 ÷ 1.8 = 60.0 °C',
      '정상 48.9 °C, 경보 60.0 °C, 차이 11.1 °C.',
    ]) expect(DR14.includes(q), q).toBe(true);
  });

  it('도면 조각의 «순서» 대상은 레슨 현장 카드 그대로(도면 체크 → HV-301 / 현장 HV-301 → 체크)', () => {
    expect(t('order').drawn).toBe('체크 밸브 → HV-301');
    expect(t('order').want).toEqual({ kind: 'red', value: 'HV-301 → 체크 밸브' });
    // 현장 상태 설명에 정답의 근거가 다 적혀 있다
    const notes = FIELD_NOTES.join(' ');
    for (const s of ['HV-301(수동 차단) → 체크 밸브', 'HV-303', '6 mm', '마개', 'PI-301', 'P-301']) expect(notes).toContain(s);
    // 빨강으로 쓰는 대상의 정답은 고를 수 있는 값 안에
    for (const x of TARGETS) if (x.want.kind === 'red') expect(x.options).toContain(x.want.value);
  });

  it('정답 한 벌은 만점', () => {
    const k = answerKey();
    const g = grade(k.marks, k.clouds, GOOD);
    expect(g.perfect).toBe(true);
    expect(g.score).toBe(TARGETS.length + 4);
    expect(memoLines(k.marks, k.clouds)[0]).toMatch(/^1\. /);
    expect(memoLines(k.marks, k.clouds).join('\n')).toContain('도면: 체크 밸브 → HV-301 / 현장: HV-301 → 체크 밸브');
  });

  it('레슨 규칙 하나씩 — 지우개 금지 · 구름 빠짐 · 맞은 곳 표시 없음 · 맞은 곳에 구름 · 단위 빠짐', () => {
    expect(gradeTarget(t('hv302'), { kind: 'erase' }, true).msg).toContain('수정액·지우개');
    expect(gradeTarget(t('hv302'), { kind: 'strike' }, false).ok).toBe(false);
    expect(gradeTarget(t('hv302'), { kind: 'strike' }, true).ok).toBe(true);
    expect(gradeTarget(t('pi301'), undefined, false).msg).toContain('안 본 곳');
    expect(gradeTarget(t('pi301'), { kind: 'hl' }, true).msg).toContain('구름은 바뀐 곳에만');
    expect(gradeTarget(t('tube'), { kind: 'red', value: '6 튜브' }, true).msg).toContain('단위를 빼지 않아요');
    expect(gradeTarget(t('tube'), { kind: 'red', value: '6 mm 튜브' }, true).ok).toBe(true);
    // 현장에 더 있는 것을 «긋기»로 하면 틀림, 맞은 곳을 고치면 틀림
    expect(gradeTarget(t('segB'), { kind: 'strike' }, true).ok).toBe(false);
    expect(gradeTarget(t('p301'), { kind: 'red', value: 'x' }, true).ok).toBe(false);
  });

  it('기록 칸 — 도번에 개정이 빠지면 틀림, 확인 방법은 «눈 + 사진 번호»', () => {
    expect(gradeHeader(GOOD).every((x) => x.ok)).toBe(true);
    const noRev = gradeHeader({ ...GOOD, dwg: DRAWING.dwgNo });
    expect(noRev.find((x) => x.id === 'dwg')!.ok).toBe(false);
    expect(gradeHeader({ ...GOOD, dwg: 'dwg-0000 rev b' }).find((x) => x.id === 'dwg')!.ok).toBe(true);
    expect(gradeHeader({ ...GOOD, method: METHODS[1] }).find((x) => x.id === 'method')!.ok).toBe(false);
    expect(gradeHeader({ ...GOOD, date: '' }).find((x) => x.id === 'date')!.ok).toBe(false);
  });

  it('DR14 풀이 숫자 — 15 psig 103.4 kPa(g)·약 204.7 kPa(a) · 12 psig 82.7 · 140 °F 60.0 °C · 120 °F 48.9 · 차이 20 °F 11.1 °C(함정 −6.7) · 1/4" 6.35 mm · 80 psig 551.6', () => {
    const c = (id: string) => convert(UNIT_CASES.find((x) => x.id === id)!);
    expect(c('pcv').memo).toBe('15 psig(103.4 kPa(g))');
    expect(c('pcv').steps.join(' ')).toContain('204.7 kPa(a)');
    expect(c('psl').memo).toBe('12 psig(82.7 kPa(g))');
    expect(c('tshh').memo).toBe('140 °F(60.0 °C)');
    const d = c('tsh').steps.join(' ');
    for (const s of ['48.9 °C', '60.0 °C', '11.1 °C', '-6.7 °C']) expect(d).toContain(s);
    expect(c('tube').memo).toBe('1/4"(6.35 mm)');
    expect(c('tube').steps.join(' ')).toContain('0.35 mm');
    expect(c('n2').memo).toBe('80 psig(551.6 kPa(g))');
    expect(DR14.includes('551.6 kPa(g)')).toBe(true);
  });
});

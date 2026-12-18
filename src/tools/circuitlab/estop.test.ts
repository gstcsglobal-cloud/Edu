import { describe, it, expect } from 'vitest';
import { initial, inject, press, release, reset, resetCheck, running } from './estop';
import { crc16, decode, parseHex, withCrc } from './modbus';

describe('EL25 단일 고장 — 2채널 + 직렬 접촉기 + 미러 감시', () => {
  it('정상: 누르면 멈추고, 풀어도 그대로, 리셋하면 다시', () => {
    let s = initial('dual'); expect(running(s)).toBe(true);
    s = press(s); expect(running(s)).toBe(false);
    s = release(s); expect(running(s)).toBe(false);
    expect(resetCheck(press(s)).ok).toBe(false); // 눌린 채로는 리셋 안 됨
    s = reset(s); expect(running(s)).toBe(true);
  });
  it('K1 용착: 겉으론 계속 돈다 → 비상정지에 K2 로 멈춘다 → 리셋은 미러 b 가 막는다', () => {
    let s = inject(initial('dual'), 'weldK1'); expect(running(s)).toBe(true);
    s = press(s); expect(running(s)).toBe(false);
    s = release(s); const chk = resetCheck(s);
    expect(chk.ok).toBe(false); expect(chk.reasons.join(' ')).toContain('K1');
    s = reset(s); expect(running(s)).toBe(false);
  });
  it('단일 채널·접촉기 하나: 용착되면 비상정지를 눌러도 안 멈춘다', () => {
    let s = inject(initial('single'), 'weldK1');
    s = press(s); expect(running(s)).toBe(true);
    expect(s.log[s.log.length - 1]).toContain('안 멈춤');
  });
  it('채널 1 접점 붙음: 누르면 채널 2 로 멈추고, 불일치를 기억해 리셋을 막는다', () => {
    let s = inject(initial('dual'), 'ch1Stuck');
    s = press(s); expect(running(s)).toBe(false); expect(s.discrepancy).toBe(true);
    s = release(s); s = reset(s); expect(running(s)).toBe(false);
  });
  it('채널 1 선 끊김: 바로 멈춘다(안전 쪽 고장) · 리셋 안 됨', () => {
    let s = inject(initial('dual'), 'ch1Cut'); expect(running(s)).toBe(false);
    s = reset(s); expect(running(s)).toBe(false);
  });
  it('고장 둘이 쌓이면(K1·K2 용착) 이중화도 못 멈춘다 — 첫 고장을 리셋에서 잡는 이유', () => {
    let s = inject(inject(initial('dual'), 'weldK1'), 'weldK2');
    s = press(s); expect(running(s)).toBe(true);
  });
});

describe('EL26 Modbus', () => {
  it('01 03 00 00 00 0A → CRC C5 CD(낮은 바이트 먼저) · 읽기 요청 10칸 → 응답 20바이트(0x14)', () => {
    expect(withCrc([0x01, 0x03, 0x00, 0x00, 0x00, 0x0a])).toBe('01 03 00 00 00 0A C5 CD');
    expect(crc16([0x01, 0x03, 0x00, 0x00, 0x00, 0x0a])).toBe(0xcdc5);
    const p = parseHex('01 03 00 00 00 0A C\u20605 CD'); expect(p.ok).toBe(true);
    const d = decode(p.ok ? p.bytes : []);
    expect(d.kind).toBe('읽기 요청'); expect(d.crcOk).toBe(true);
    expect(d.fields.map((x) => x.value).join(' ')).toContain('0x14');
    expect(d.fields.map((x) => x.value).join(' ')).toContain('40001');
  });
  it('응답 0x01F4 → 500 · 0xFF9C → 65,436 = −100 · CRC 틀리면 잡는다', () => {
    const fr = withCrc([0x01, 0x03, 0x04, 0x01, 0xf4, 0xff, 0x9c]);
    const p = parseHex(fr); const d = decode(p.ok ? p.bytes : []);
    expect(d.kind).toBe('읽기 응답'); expect(d.crcOk).toBe(true);
    expect(d.regs.map((r) => r.raw)).toEqual([500, 65436]);
    expect(d.regs.map((r) => r.signed)).toEqual([500, -100]);
    const bad = parseHex(fr.slice(0, -2) + '00'); expect(decode(bad.ok ? bad.bytes : []).crcOk).toBe(false);
  });
  it('예외 응답: 03 + 0x80 = 0x83, 02 없는 주소 · 붙여 쓴 글자·0x 표기도 읽는다', () => {
    const p = parseHex(withCrc([0x01, 0x83, 0x02]).replace(/ /g, ''));
    const d = decode(p.ok ? p.bytes : []);
    expect(d.kind).toBe('예외 응답'); expect(d.crcOk).toBe(true);
    expect(d.fields.map((x) => x.value).join(' ')).toContain('없는 주소');
    expect(parseHex('0x01,0x03').ok).toBe(true);
    expect(parseHex('01 0G').ok).toBe(false);
  });
});

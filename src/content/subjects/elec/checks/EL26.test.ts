import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL26');
const WJ = '⁠';

/** Modbus RTU CRC-16 (다항식 0xA001 반사형, 초기값 0xFFFF) — 결과는 낮은 바이트 먼저 보낸다 */
function crc16(bytes: number[]): number {
  let crc = 0xffff;
  for (const b of bytes) { crc ^= b; for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >> 1) ^ 0xa001 : crc >> 1; }
  return crc;
}
const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');

describe('EL26 산업 통신 — 숫자 검산', () => {
  it('요청 프레임 01 03 00 00 00 0A + CRC(C5 CD, 낮은 바이트 먼저) · 응답 0x14 = 20바이트', () => {
    const req = [0x01, 0x03, 0x00, 0x00, 0x00, 0x0a];
    const c = crc16(req);
    const lo = hex(c & 0xff), hi = hex(c >> 8);
    expect(`${lo} ${hi}`).toBe('C5 CD');
    has(txt, `01 03 00 00 00 0A C${WJ}5 CD`);
    expect(0x14).toBe(20); expect(10 * 2).toBe(20); has(txt, '0x14 = 20바이트 = 10칸 × 2바이트');
    expect(0x03 + 0x80).toBe(0x83); has(txt, '03 → 0x83');
  });

  it('16진수 0x0A = 10 · 0xFF = 255 · 0x01F4 = 500 · 2¹⁶ = 65,536', () => {
    expect(0x0a).toBe(10); expect(0xff).toBe(255); expect(0x01f4).toBe(500);
    expect(1 * 256 + 15 * 16 + 4).toBe(500); has(txt, '0x01F4 = 1 × 256 + 15 × 16 + 4 = 500');
    expect(fc(2 ** 16)).toBe('65,536'); has(txt, '2¹⁶ = **65,536**');
    expect(65536 - 1).toBe(65535); expect(65536 - 100).toBe(65436); has(txt, '−100은 65,436');
  });

  it('풀이 ①: 0x01F4 → 50.0 °C · 0xFF9C = 65,436 → −100 → −10.0 °C · 부호 착오 6,543.6 °C · 40001 → 0', () => {
    expect(f(0x01f4 * 0.1, 1)).toBe('50.0'); has(txt, '500 × 0.1 = **50.0 °C**');
    expect(0xf4).toBe(244); has(txt, '0xF4(= 15 × 16 + 4 = 244)');
    expect(0xff9c).toBe(65436); expect(255 * 256 + 156).toBe(65436); expect(0x9c).toBe(156); expect(9 * 16 + 12).toBe(156);
    has(txt, '0xFF9C = 255 × 256 + 0x9C(= 9 × 16 + 12 = 156) = **65,436**');
    const signed = 0xff9c >= 0x8000 ? 0xff9c - 0x10000 : 0xff9c;
    expect(signed).toBe(-100); has(txt, '65,436 − 65,536 = **−100**'); has(txt, '−100 × 0.1 = **−10.0 °C**');
    expect(fc(65436 * 0.1, 1)).toBe('6,543.6'); has(txt, '65,436 × 0.1 = **6,543.6 °C**');
    expect(40001 - 40001).toBe(0); has(txt, '통신 시작 주소 **0**');
  });

  it('비트 시간 1 ÷ 9,600 ≈ 104 µs · 1 ÷ 115,200 ≈ 8.7 µs · 11비트 글자', () => {
    expect(f(1e6 / 9600, 0)).toBe('104'); has(txt, '1 ÷ 9,600 ≈ **104 µs**');
    expect(f(1e6 / 115200, 1)).toBe('8.7'); has(txt, '1 ÷ 115,200 ≈ **8.7 µs**');
    expect(1 + 8 + 1 + 1).toBe(11); has(txt, '시작 1 + 데이터 8 + [[패리티]] 1 + 정지 1 = **11비트**');
  });

  it('종단 120 ∥ 120 = 60 Ω · 4개 30 Ω · 6개 20 Ω(q2)', () => {
    const par = (n: number) => 120 / n;
    expect(par(2)).toBe(60); has(txt, '120 ∥ 120 = **60 Ω**');
    expect(par(4)).toBe(30); has(txt, '120 ÷ 4 = **30 Ω**');
    expect(par(6)).toBe(20); has(txt, '6개가 병렬이면 20 Ω');
    right(lesson, 'EL26-q2', '양 끝 두 곳');
  });

  it('풀이 ② 폴링: 11 ÷ 9,600 = 1.146 ms · 응답 25바이트 · 40글자 45.8 ms · 10대 458 ms · 19,200이면 229 ms', () => {
    const tc = 11 / 9600;
    expect(f(tc * 1000, 3)).toBe('1.146'); has(txt, '11 ÷ 9,600 = 0.001146 s ≈ **1.146 ms**');
    expect(1 + 1 + 1 + 20 + 2).toBe(25); has(txt, '주소 1 + 기능 1 + 바이트 수 1 + 데이터 20 + CRC 2 = **25바이트**');
    const chars = 8 + 25 + 3.5 * 2;
    expect(chars).toBe(40); has(txt, '8 + 25 + 쉼 3.5 × 2 = **40글자**');
    expect(f(chars * tc * 1000, 1)).toBe('45.8'); has(txt, '40 × 1.146 ms ≈ **45.8 ms**');
    expect(f(10 * chars * tc * 1000, 0)).toBe('458'); has(txt, '10대 × 45.8 ms ≈ **458 ms**');
    const tc2 = 11 / 19200;
    expect(f(tc2 * 1000, 3)).toBe('0.573'); expect(f(10 * chars * tc2 * 1000, 0)).toBe('229'); has(txt, '한 바퀴 ≈ **229 ms**');
  });

  it('q4: 0x0384 = 900 → 90.0 kPa · 함정 38.4 / 900 / 9.0', () => {
    expect(0x0384).toBe(900); expect(3 * 256 + 8 * 16 + 4).toBe(900); has(txt, '0x0384 = 3 × 256 + 8 × 16 + 4 = 900');
    expect(f(900 * 0.1, 1)).toBe('90.0'); expect(f(384 * 0.1, 1)).toBe('38.4'); expect(f(900 * 0.01, 1)).toBe('9.0');
    right(lesson, 'EL26-q4', '90.0 kPa'); opt(lesson, 'EL26-q4', '38.4 kPa'); opt(lesson, 'EL26-q4', '900 kPa'); opt(lesson, 'EL26-q4', '9.0 kPa');
  });

  it('q5: 3.5 × 11 ÷ 19,200 ≈ 2.0 ms · 함정 0.18 / 1.5 / 4.0 ms', () => {
    expect(f((3.5 * 11) / 19200, 6)).toBe('0.002005'); has(txt, '3.5 × 11 ÷ 19,200 ≈ 0.002005 s');
    expect(f((3.5 / 19200) * 1000, 2)).toBe('0.18');
    expect(f(((3.5 * 8) / 19200) * 1000, 1)).toBe('1.5');
    expect(f(((3.5 * 11) / 9600) * 1000, 1)).toBe('4.0');
    right(lesson, 'EL26-q5', '2.0 ms'); opt(lesson, 'EL26-q5', '0.18 ms'); opt(lesson, 'EL26-q5', '1.5 ms'); opt(lesson, 'EL26-q5', '4.0 ms');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL26-q1', '차이로'); right(lesson, 'EL26-q3', '0'); expect(lesson.quiz.find((q) => q.id === 'EL26-q3')!.answer).toBe(0);
    right(lesson, 'EL26-q6', '주소가 장비 범위'); right(lesson, 'EL26-q7', '하트비트');
  });
});

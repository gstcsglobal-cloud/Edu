// EL26 Modbus RTU 프레임 해독기 — 16진수 글자 → 주소·기능·레지스터·CRC 확인.
// CRC-16/MODBUS: 다항식 0xA001(반사형), 초기값 0xFFFF, 결과는 «낮은 바이트 먼저» 보낸다.

export function crc16(bytes: readonly number[]): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >> 1) ^ 0xa001 : crc >> 1;
  }
  return crc;
}

export const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');
export const hex4 = (n: number) => n.toString(16).toUpperCase().padStart(4, '0');

/** «01 03 00 00 00 0A C5 CD», «0103…», «0x01,0x03» 모두 받는다 */
export function parseHex(s: string): { ok: true; bytes: number[] } | { ok: false; error: string } {
  const t = s.replace(/\u2060/g, '').replace(/0x/gi, ' ').replace(/[\s,;:-]+/g, ' ').trim();
  if (!t) return { ok: false, error: '16진수 바이트를 넣어 주세요.' };
  const parts = t.includes(' ') ? t.split(' ') : (t.match(/.{1,2}/g) ?? []);
  const out: number[] = [];
  for (const p of parts) {
    if (!/^[0-9a-fA-F]{1,2}$/.test(p)) return { ok: false, error: `«${p}» 는 16진수 한 바이트(00–FF)가 아니에요.` };
    out.push(parseInt(p, 16));
  }
  return { ok: true, bytes: out };
}

export const FN_NAME: Record<number, string> = {
  0x01: '코일 읽기', 0x02: '접점 입력 읽기', 0x03: '보유 레지스터 읽기', 0x04: '입력 레지스터 읽기',
  0x05: '코일 하나 쓰기', 0x06: '레지스터 하나 쓰기', 0x0f: '코일 여러 개 쓰기', 0x10: '레지스터 여러 개 쓰기',
};
export const EXC_NAME: Record<number, string> = {
  0x01: '없는 기능', 0x02: '없는 주소', 0x03: '잘못된 값', 0x04: '장비 고장',
};

export interface Field { bytes: string; name: string; value: string }
export interface Decoded {
  ok: boolean;
  kind: string;
  fields: Field[];
  regs: { addr: number | null; raw: number; signed: number }[];
  crcOk: boolean | null;
  crcCalc: string;   // «C5 CD» (보내는 순서)
  crcGot: string;
  notes: string[];
}

export type Dir = 'auto' | 'req' | 'resp';

export function decode(bytes: readonly number[], dir: Dir = 'auto'): Decoded {
  const notes: string[] = [];
  const fields: Field[] = [];
  const regs: Decoded['regs'] = [];
  const bad = (msg: string): Decoded => ({ ok: false, kind: '알 수 없음', fields, regs, crcOk: null, crcCalc: '', crcGot: '', notes: [msg] });
  if (bytes.length < 4) return bad('너무 짧아요 — 주소·기능·CRC 2바이트만 해도 4바이트예요.');
  const body = bytes.slice(0, -2);
  const c = crc16(body);
  const crcCalc = `${hex2(c & 0xff)} ${hex2(c >> 8)}`;
  const crcGot = `${hex2(bytes[bytes.length - 2])} ${hex2(bytes[bytes.length - 1])}`;
  const crcOk = crcCalc === crcGot;
  const addr = bytes[0], fn = bytes[1];
  const word = (i: number) => (body[i] << 8) | body[i + 1];
  fields.push({ bytes: hex2(addr), name: '장비 주소', value: addr === 0 ? '0 (방송 — 응답 없음)' : String(addr) });

  let kind = '';
  if (fn & 0x80) {
    kind = '예외 응답';
    fields.push({ bytes: hex2(fn), name: '기능 코드', value: `0x${hex2(fn)} = 0x${hex2(fn & 0x7f)} + 0x80 → «${FN_NAME[fn & 0x7f] ?? '?'}» 요청이 거절됐어요` });
    if (body.length >= 3) fields.push({ bytes: hex2(body[2]), name: '예외 코드', value: `${hex2(body[2])} ${EXC_NAME[body[2]] ?? '(기타)'}` });
    if (body.length !== 3) notes.push('예외 응답은 주소·기능·예외 코드 + CRC = 5바이트여야 해요.');
  } else {
    fields.push({ bytes: hex2(fn), name: '기능 코드', value: `${fn} ${FN_NAME[fn] ?? '(이 도구가 모르는 기능)'}` });
    const isRead = fn === 0x03 || fn === 0x04;
    const area = fn === 0x04 ? 30001 : 40001;
    if (isRead) {
      const respLike = body.length >= 3 && body[2] === body.length - 3;
      const asReq = dir === 'req' || (dir === 'auto' && !respLike && body.length === 6);
      if (asReq) {
        kind = '읽기 요청';
        if (body.length !== 6) notes.push('읽기 요청은 6바이트 + CRC 2 = 8바이트예요.');
        if (body.length >= 6) {
          const start = word(2), qty = word(4);
          fields.push({ bytes: `${hex2(body[2])} ${hex2(body[3])}`, name: '시작 주소', value: `${start} (${area} 식 표기로 ${area + start})` });
          fields.push({ bytes: `${hex2(body[4])} ${hex2(body[5])}`, name: '개수', value: `${qty}칸 → 응답 데이터 ${qty * 2}바이트(0x${hex2((qty * 2) & 0xff)})` });
          if (qty < 1 || qty > 125) notes.push('한 번에 읽는 레지스터는 1–125칸이에요.');
        }
      } else {
        kind = '읽기 응답';
        const n = body[2];
        fields.push({ bytes: hex2(n), name: '바이트 수', value: `${n}바이트 = ${n / 2}칸 × 2바이트` });
        if (n !== body.length - 3) notes.push(`바이트 수 ${n} 과 실제 데이터 ${body.length - 3}바이트가 달라요.`);
        if (n % 2) notes.push('레지스터는 2바이트씩이라 바이트 수는 짝수여야 해요.');
        for (let i = 3; i + 1 < body.length; i += 2) {
          const raw = word(i);
          regs.push({ addr: null, raw, signed: raw >= 0x8000 ? raw - 0x10000 : raw });
        }
      }
    } else if (fn === 0x06) {
      kind = '하나 쓰기(요청 = 응답 메아리)';
      if (body.length >= 6) {
        const a = word(2), raw = word(4);
        fields.push({ bytes: `${hex2(body[2])} ${hex2(body[3])}`, name: '레지스터 주소', value: `${a} (${40001 + a})` });
        fields.push({ bytes: `${hex2(body[4])} ${hex2(body[5])}`, name: '쓰는 값', value: `0x${hex4(raw)}` });
        regs.push({ addr: a, raw, signed: raw >= 0x8000 ? raw - 0x10000 : raw });
      } else notes.push('하나 쓰기는 6바이트 + CRC 2 = 8바이트예요.');
    } else if (fn === 0x10) {
      if (body.length === 6 || dir === 'resp') {
        kind = '여러 개 쓰기 응답';
        if (body.length >= 6) {
          fields.push({ bytes: `${hex2(body[2])} ${hex2(body[3])}`, name: '시작 주소', value: `${word(2)} (${40001 + word(2)})` });
          fields.push({ bytes: `${hex2(body[4])} ${hex2(body[5])}`, name: '쓴 개수', value: `${word(4)}칸` });
        }
      } else {
        kind = '여러 개 쓰기 요청';
        if (body.length >= 7) {
          const a = word(2);
          fields.push({ bytes: `${hex2(body[2])} ${hex2(body[3])}`, name: '시작 주소', value: `${a} (${40001 + a})` });
          fields.push({ bytes: `${hex2(body[4])} ${hex2(body[5])}`, name: '개수', value: `${word(4)}칸` });
          fields.push({ bytes: hex2(body[6]), name: '바이트 수', value: `${body[6]}바이트` });
          for (let i = 7, k = 0; i + 1 < body.length; i += 2, k++) {
            const raw = word(i);
            regs.push({ addr: a + k, raw, signed: raw >= 0x8000 ? raw - 0x10000 : raw });
          }
        }
      }
    } else {
      kind = '기타';
      notes.push('이 도구는 03·04·06·16(0x10) 기능과 예외 응답을 풀어요.');
    }
  }
  fields.push({ bytes: crcGot, name: 'CRC (낮은 바이트 먼저)', value: crcOk ? `맞음 — 계산 ${crcCalc}` : `틀림 — 계산하면 ${crcCalc}` });
  if (!crcOk) notes.push('CRC 가 틀리면 받는 쪽은 프레임을 조용히 버려요(응답 없음 = 타임아웃).');
  return { ok: true, kind, fields, regs, crcOk, crcCalc, crcGot, notes };
}

/** CRC 를 붙인 프레임 글자 */
export function withCrc(body: readonly number[]): string {
  const c = crc16(body);
  return [...body, c & 0xff, c >> 8].map(hex2).join(' ');
}

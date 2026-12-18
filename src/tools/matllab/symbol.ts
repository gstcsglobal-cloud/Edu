// 재질 기호 해독기(MT05·MT02) — 이름표의 «문법»만 읽는다. 성분 범위·시험값은 규격서·재질 증명서가 정본이다.
// 표에 없는 등급은 지어내지 않고 «모양은 맞지만 이 도구 표에 없다»고 밝힌다.
import { f, WJ, type Fail } from './fmt';

export interface Decoded {
  ok: true;
  /** 정리한 기호 */
  code: string;
  /** 무슨 재료인가 */
  what: string;
  /** 어느 규격 문법인가 */
  std: string;
  /** 읽은 줄 — 화면에 그대로 */
  lines: string[];
  /** 대응 기호(«대응 ≠ 같다») */
  peers?: string[];
  /** 레슨 */
  lessons: string[];
  /** 이 등급이 이 도구 표에 없을 때 */
  partial?: boolean;
}

/** 대응표 — MT05 «KS·JIS·ASTM·EN 대응표» 카드 그대로 */
export const PEERS: readonly { key: string; label: string; names: string[] }[] = [
  { key: '304', label: '304', names: ['STS304(KS)', 'SUS304(JIS)', 'ASTM A240 Type 304(판)', 'EN 1.4301'] },
  { key: '316L', label: '316L', names: ['STS316L(KS)', 'SUS316L(JIS)', 'ASTM A240 Type 316L(판)', 'EN 1.4404'] },
  { key: '1045', label: '1045', names: [`SM45C(KS)`, `S${WJ}45C(JIS)`, 'AISI 1045', `EN C${WJ}45`] },
  { key: '4140', label: '4140', names: ['SCM440(KS·JIS)', 'AISI 4140', 'EN 42CrMo4'] },
];
const peersOf = (key: string) => PEERS.find((p) => p.key === key)?.names;

const STAINLESS: Record<string, { fam: string; note: string }> = {
  '304': { fam: '오스테나이트계', note: 'Cr 약 18 %, Ni 약 8 %(«18-8») — 자석에 거의 안 붙음(MT06)' },
  '316': { fam: '오스테나이트계', note: '304 + 몰리브덴(Mo) 2~3 % → 염화물 점 부식에 더 강함(MT06)' },
  '430': { fam: '페라이트계', note: '니켈 없음, 자석에 붙음(MT06)' },
  '410': { fam: '마르텐사이트계', note: '담금질로 단단하게 — 밸브 시트·펌프 축(MT06)' },
  '420': { fam: '마르텐사이트계', note: '담금질로 단단하게 — 칼·밸브 시트(MT06)' },
};
const DUPLEX: Record<string, string> = {
  '2205': '듀플렉스(2상) 스테인리스 — Cr 약 22 %, Ni 약 5 %, Mo 약 3 %, N 약 0.17 %. 최소 항복 강도 약 450 MPa(316L 170 의 약 2.6배)(MT06)',
  '2507': '슈퍼 듀플렉스 스테인리스 — PREN 약 42.5(MT06)',
};
// KS D 3503(2018~)은 항복 강도, JIS G 3101 은 인장 강도로 이름 붙인다
const KS_SS = [235, 275, 315, 410, 450, 550];
const JIS_SS = [330, 400, 490, 540];
const BOLT = ['4.6', '4.8', '5.6', '5.8', '6.8', '8.8', '9.8', '10.9', '12.9'];

/** ISO 898-1 강도 등급 → 호칭 인장·항복 강도(MPa) */
export function boltClass(cls: string): { Rm: number; Re: number } | undefined {
  if (!BOLT.includes(cls)) return undefined;
  const [a, b] = cls.split('.').map(Number);
  return { Rm: a * 100, Re: a * 100 * (b / 10) };
}

const tidy = (s: string) => s.normalize('NFKC').replace(/\u2060/g, '').replace(/[‐‑–—−]/g, '-').toUpperCase().replace(/\s+/g, ' ').trim();

export function decode(raw: string): Decoded | Fail {
  const s = tidy(raw);
  if (!s) return { ok: false, errors: ['기호를 넣어 주세요(예: SCM440, STS316L, A4-80, 10.9).'] };
  const c = s.replace(/[\s.]/g, (m) => (m === '.' ? '.' : ''));

  // 볼트 강도 등급 8.8 · 10.9 · 12.9 (ISO 898-1, MT02)
  const bc = /^(\d{1,2}\.\d)$/.exec(c);
  if (bc) {
    const b = boltClass(bc[1]);
    if (!b) return { ok: false, errors: [`«${bc[1]}» 은 ISO 898-1 강도 등급 목록(${BOLT.join(' · ')})에 없어요.`] };
    const [a, d] = bc[1].split('.');
    return {
      ok: true, code: bc[1], what: '탄소강·합금강 볼트의 강도 등급', std: 'ISO 898-1', lessons: ['MT02', 'MT05'],
      lines: [`앞 숫자 ${a} × 100 = 호칭 인장 강도 ${f(b.Rm)} MPa`, `뒤 숫자 ${d} = 항복 강도가 인장 강도의 ${d}할 → ${f(b.Rm)} × 0.${d} = ${f(b.Re)} MPa`,
        ...(b.Rm >= 1000 ? ['인장 강도 1,000 MPa급 이상 — 산성·젖은 곳에서는 수소 취성 주의가 커져요(MT02)'] : [])],
    };
  }

  // 스테인리스 볼트 A2-70 · A4-80 (ISO 3506-1)
  const ab = /^A([24])-?(50|70|80)$/.exec(c);
  if (ab) {
    const Rm = Number(ab[2]) * 10;
    return {
      ok: true, code: `A${ab[1]}-${ab[2]}`, what: '스테인리스 볼트(오스테나이트계)', std: 'ISO 3506-1', lessons: ['MT05'],
      lines: [ab[1] === '2' ? 'A2 = 304 계열(Mo 없음)' : 'A4 = 316 계열(Mo 포함) — 염화물에 더 강함',
        `뒤 숫자 ${ab[2]} × 10 = 최소 인장 강도 ${f(Rm)} MPa`, '자석으로는 A2 와 A4(304 와 316)를 못 가려요 — 머리 표시 → 재질 증명서 → 성분 분석 순서'],
      peers: peersOf(ab[1] === '2' ? '304' : '316L'),
    };
  }

  // ASTM A193 볼트 B7 · B8 · B8M
  const b7 = /^(?:ASTM ?)?(?:A193 ?)?(?:GR\.? ?)?(B7|B8M|B8)$/.exec(c);
  if (b7) {
    const g = b7[1];
    return {
      ok: true, code: g.replace('B7', `B${WJ}7`), what: '볼트용 강(ASTM A193)', std: 'ASTM A193', lessons: ['MT05'],
      lines: [g === 'B7' ? `B${WJ}7 = Cr–Mo 강(4140 계열) 볼트` : g === 'B8M' ? 'B8M = 316 계열 스테인리스 볼트' : 'B8 = 304 계열 스테인리스 볼트'],
      peers: g === 'B7' ? peersOf('4140') : peersOf(g === 'B8M' ? '316L' : '304'),
    };
  }

  // ASTM 제품 규격 + 등급(A240 316L · A312 TP316L · A182 F316L)
  const am = /^(?:ASTM ?)?A(240|312|182|193)(?: ?(?:TYPE|TP|GR\.?|F)? ?(\d{3}L?))?$/.exec(c);
  if (am) {
    const prod: Record<string, string> = { '240': '판·띠', '312': '배관', '182': '단조 플랜지·이음', '193': '볼트' };
    const lines = [`ASTM A${am[1]} = ${prod[am[1]]} 제품 규격 — 같은 316L 이라도 판·배관·플랜지·볼트 규격 번호가 달라요`];
    if (am[2]) { const st = STAINLESS[am[2].replace('L', '')]; lines.push(`등급 ${am[2]}${st ? ` — ${st.fam} 스테인리스` : ''}${am[2].endsWith('L') ? ', L = 저탄소(C ≤ 0.030 %)' : ''}`); }
    lines.push('판 규격 번호로 배관을 주문하면 맞는 물건이 안 와요(MT05 함정 ②)');
    return { ok: true, code: `ASTM A${am[1]}${am[2] ? ` ${am[2]}` : ''}`, what: `${prod[am[1]]} 규격`, std: 'ASTM', lessons: ['MT05'], lines,
      peers: am[2] ? peersOf(am[2] === '304' ? '304' : am[2] === '316L' ? '316L' : '') : undefined };
  }

  // EN 강번 1.4301 · 1.4404
  const en = /^(?:EN ?)?1\.(\d{4})$/.exec(c);
  if (en) {
    const map: Record<string, string> = { '4301': '304', '4404': '316L' };
    const k = map[en[1]];
    return {
      ok: true, code: `EN 1.${en[1]}`, what: k ? `${k} 스테인리스(유럽 강번)` : '유럽 강번', std: 'EN 10027-2(강번)', lessons: ['MT05'], partial: !k,
      lines: k ? [`1.${en[1]} ↔ ${k}`, '«대응» ≠ «같다» — 성분 범위·시험 방법이 조금씩 달라요'] : ['1.4xxx 는 스테인리스 강번 갈래 — 이 도구 대응표에는 1.4301·1.4404 만 있어요. 규격 표를 확인해요.'],
      peers: k ? peersOf(k) : undefined,
    };
  }

  // EN 이름 C45 · 42CrMo4
  if (/^C(\d{2})$/.test(c)) {
    const n = Number(c.slice(1));
    return { ok: true, code: `C${WJ}${n}`, what: '비합금(탄소)강 — 유럽 이름', std: 'EN 10027-1', lessons: ['MT05'],
      lines: [`C + 숫자 ${n} → 탄소 약 ${f(n / 100, 2)} %`], peers: n === 45 ? peersOf('1045') : undefined };
  }
  const enA = /^(\d{2})((?:CR|MO|NI|MN|V|SI)+)(\d+)$/.exec(c);
  if (enA) {
    const n = Number(enA[1]);
    const el = enA[2].replace(/CR/g, 'Cr ').replace(/MO/g, 'Mo ').replace(/NI/g, 'Ni ').replace(/MN/g, 'Mn ').replace(/SI/g, 'Si ').trim().split(' ');
    return { ok: true, code: `${n}${el.join('')}${enA[3]}`, what: `${el.join('–')} 합금강 — 유럽 이름`, std: 'EN 10027-1', lessons: ['MT05'],
      lines: [`앞 숫자 ${n} → 탄소 약 ${f(n / 100, 2)} %`, `${el.join('·')} = 주인공 합금 원소, 끝 숫자는 그 양의 갈래(규격 표 확인)`],
      peers: c === '42CRMO4' ? peersOf('4140') : undefined };
  }

  // KS·JIS 스테인리스 STS316L · SUS304
  const st = /^(STS|SUS)(\d{3})(L?)$/.exec(c);
  if (st) {
    const info = STAINLESS[st[2]];
    const lines = [`${st[1]} = 스테인리스(${st[1] === 'STS' ? 'KS' : 'JIS'}), 숫자 ${st[2]} 는 미국 번호를 따라요`];
    if (info) lines.push(`${info.fam} — ${info.note}`); else lines.push('이 번호의 조직·성분은 이 도구 표에 없어요 — 규격 표를 확인해요');
    if (st[3]) lines.push('L = 저탄소(C ≤ 0.030 %) — 용접부 예민화를 막아요(MT04·MT06)');
    const key = st[2] === '304' && !st[3] ? '304' : st[2] === '316' && st[3] ? '316L' : '';
    return { ok: true, code: `${st[1]}${st[2]}${st[3]}`, what: '스테인리스강', std: st[1] === 'STS' ? 'KS' : 'JIS', lessons: ['MT05', 'MT06'], lines, partial: !info, peers: key ? peersOf(key) : undefined };
  }

  // 3자리(+L) 만: AISI 스테인리스 번호
  const ai3 = /^(?:AISI ?|TYPE ?)?(\d{3})(L?)$/.exec(c);
  if (ai3 && STAINLESS[ai3[1]]) {
    const info = STAINLESS[ai3[1]];
    return { ok: true, code: `${ai3[1]}${ai3[2]}`, what: `${info.fam} 스테인리스(미국 번호)`, std: 'AISI', lessons: ['MT06'],
      lines: [info.note, ...(ai3[2] ? ['L = 저탄소(C ≤ 0.030 %)'] : [])], peers: peersOf(ai3[1] === '304' && !ai3[2] ? '304' : ai3[1] === '316' && ai3[2] ? '316L' : '') };
  }

  // 듀플렉스 2205 · 2507
  const dx = /^(?:UNS ?S3)?(2205|2507)$/.exec(c);
  if (dx) return { ok: true, code: dx[1], what: '듀플렉스 스테인리스', std: '통용 이름', lessons: ['MT06'], lines: [DUPLEX[dx[1]], 'PREN 은 PREN 탭에서 성분으로 계산해요'] };

  // AISI·SAE 4자리 1045 · 4140 · 4340
  const ai = /^(?:AISI ?|SAE ?)?(\d{2})(\d{2})$/.exec(c);
  if (ai) {
    const fam: Record<string, string> = { '10': '탄소강', '41': 'Cr–Mo 강', '43': 'Ni–Cr–Mo 강' };
    const n = Number(ai[2]);
    const known = fam[ai[1]];
    return { ok: true, code: `${ai[1]}${ai[2]}`, what: known ?? '합금강(미국 4자리 번호)', std: 'AISI·SAE', lessons: ['MT05'], partial: !known,
      lines: [`앞 두 자리 ${ai[1]} = ${known ?? '합금 계열 번호 — 이 도구 표에 없어요(규격 표 확인)'}`, `뒤 두 자리 ${ai[2]} = 탄소 × 100 → 탄소 약 ${f(n / 100, 2)} %`],
      peers: peersOf(`${ai[1]}${ai[2]}`) };
  }

  // KS·JIS 일반 구조용 SS275 · SS400
  const ss = /^SS(\d{3})$/.exec(c);
  if (ss) {
    const n = Number(ss[1]);
    const ks = KS_SS.includes(n), jis = JIS_SS.includes(n);
    return { ok: true, code: `SS${WJ}${n}`, what: '일반 구조용 압연 강재', std: ks ? 'KS D 3503(2018~)' : jis ? 'JIS G 3101(옛 KS 도 같은 이름)' : 'KS·JIS', lessons: ['MT05'], partial: !ks && !jis,
      lines: ks ? [`KS: ${n} = 최소 항복 강도 ${n} MPa(두께 16 mm 이하)`] : jis ? [`JIS: ${n} = 최소 인장 강도 ${n} MPa`, '같은 SS 라도 KS 는 «항복», JIS 는 «인장» 강도 숫자예요'] : ['SS 뒤 숫자 등급이 이 도구 표(KS 235·275·315·410·450·550 / JIS 330·400·490·540)에 없어요'] };
  }

  // KS 용접 구조용 SM275A 등
  const sm = /^SM(\d{3})([ABC]?)$/.exec(c);
  if (sm) return { ok: true, code: `SM${sm[1]}${sm[2]}`, what: '용접 구조용 압연 강재', std: 'KS D 3515', lessons: ['MT05'],
    lines: [`${sm[1]} = 최소 항복 강도 ${sm[1]} MPa`, ...(sm[2] ? [`끝 ${sm[2]} = 충격(샤르피) 요구 등급 — A 없음, B·C 는 규격 표의 온도·값`] : [])] };

  // 기계 구조용 탄소강 SM45C(KS) · S45C(JIS)
  const mc = /^(SM|S)(\d{2})C$/.exec(c);
  if (mc) {
    const n = Number(mc[2]);
    return { ok: true, code: mc[1] === 'S' ? `S${WJ}${n}C` : `SM${n}C`, what: '기계 구조용 탄소강', std: mc[1] === 'SM' ? 'KS' : 'JIS', lessons: ['MT05'],
      lines: [`숫자 ${n} → 탄소 약 ${f(n / 100, 2)} %`, n >= 25 && n <= 60 ? '중탄소강(약 0.25~0.60 %) — 담금질·뜨임으로 강하게 써요' : n < 25 ? '저탄소강(약 0.25 % 미만) — 용접이 쉬워요' : '고탄소강 쪽 — 단단하지만 잘 깨지고 용접이 어려워요'],
      peers: n === 45 ? peersOf('1045') : undefined };
  }

  // 합금강 SCM440 · SCr440 · SNCM439 · SNC836
  const al = /^S(NCM|NC|CM|CR)(\d)(\d{2})$/.exec(c);
  if (al) {
    const name: Record<string, string> = { CM: 'C(Cr) + M(Mo) → 크롬–몰리브덴강', CR: 'Cr → 크롬강', NC: 'N(Ni) + C(Cr) → 니켈–크롬강', NCM: 'N(Ni) + C(Cr) + M(Mo) → 니켈–크롬–몰리브덴강' };
    const n = Number(al[3]);
    const code = `S${al[1] === 'CR' ? 'Cr' : al[1]}${al[2]}${al[3]}`;
    return { ok: true, code, what: name[al[1]].split('→ ')[1], std: 'KS·JIS', lessons: ['MT05'],
      lines: [`S(강) + ${name[al[1]]}`, `가운데 ${al[2]} = 합금 양의 갈래 번호(규격 표 확인)`, `끝 두 자리 ${al[3]} → 탄소 약 ${f(n / 100, 2)} %`],
      peers: code === 'SCM440' ? peersOf('4140') : undefined };
  }

  return { ok: false, errors: [`«${raw.trim()}» 은 이 도구가 아는 문법(KS·JIS·AISI·EN·ISO 볼트·ASTM)에 맞지 않아요. 띄어쓰기·하이픈을 확인하거나 재질 증명서의 규격란을 그대로 넣어 보세요.`] };
}

// ── 볼트 최소 파단 하중 ─────────────────────────────────────────────
/** ISO 898-1 보통 나사 유효 단면적 Aₛ(mm²) */
export const AS: Record<string, number> = { M6: 20.1, M8: 36.6, M10: 58.0, M12: 84.3, M16: 157, M20: 245, M24: 353 };
const NOM: Record<string, number> = { M6: 6, M8: 8, M10: 10, M12: 12, M16: 16, M20: 20, M24: 24 };

export interface BoltLoad { ok: true; Rm: number; As: number; F: number; Fnom: number; ratio: number; steps: string[] }
export function boltLoad(size: string, Rm: number, label: string): BoltLoad | Fail {
  const As = AS[size];
  if (!As) return { ok: false, errors: ['나사 크기를 골라 주세요.'] };
  if (!(Rm > 0)) return { ok: false, errors: ['인장 강도는 0보다 커야 해요.'] };
  const F = Rm * As, Anom = (Math.PI * NOM[size] ** 2) / 4, Fnom = Rm * Anom;
  return {
    ok: true, Rm, As, F, Fnom, ratio: Anom / As,
    steps: [
      `${label} → 최소 인장 강도 ${f(Rm)} MPa = ${f(Rm)} N/mm²`,
      `${size} 보통 나사 유효 단면적 Aₛ = ${f(As, 1)} mm²(ISO 898-1 표)`,
      `최소 파단 하중 = ${f(Rm)} N/mm² × ${f(As, 1)} mm² = ${f(F)} N ≈ ${f(F / 1000, 1)} kN`,
      `함정: 바깥 지름으로 넓이를 잡으면 π × ${NOM[size]}² ÷ 4 = ${f(Anom, 1)} mm² → ${f(Rm)} × ${f(Anom, 1)} = ${f(Fnom)} N(${f(Anom / As, 2)}배 부풀림)`,
      '실제 설계는 이 값에 안전율을 두고, 조임 토크·하중 조건은 설계 기준을 따라요',
    ],
  };
}

// ── 탄소 당량(IIW) ─────────────────────────────────────────────────
export interface Comp { C: number; Mn: number; Cr: number; Mo: number; V: number; Ni: number; Cu: number }
export function carbonEq(c: Comp): { ok: true; CE: number; steps: string[]; easy: boolean } | Fail {
  const vals = Object.values(c);
  if (vals.some((v) => !Number.isFinite(v) || v < 0)) return { ok: false, errors: ['성분은 0 이상의 질량 % 로 넣어 주세요(없으면 0).'] };
  const a = c.Mn / 6, b = (c.Cr + c.Mo + c.V) / 5, d = (c.Ni + c.Cu) / 15;
  const CE = c.C + a + b + d;
  const steps = [
    `Mn/6 = ${f(c.Mn, 3)}/6 = ${f(a, 3)}`,
    `(Cr + Mo + V)/5 = (${f(c.Cr, 3)} + ${f(c.Mo, 3)} + ${f(c.V, 3)})/5 = ${f(b, 3)}`,
    `(Ni + Cu)/15 = (${f(c.Ni, 3)} + ${f(c.Cu, 3)})/15 = ${f(d, 3)}`,
    `CE = ${f(c.C, 3)} + ${f(a, 3)} + ${f(b, 3)} + ${f(d, 3)} = ${f(CE, 3)}`,
    CE <= 0.4 ? '어림 기준: 약 0.40 이하 — 대체로 용접이 쉬운 쪽(문헌·규격마다 다름)' : '어림 기준: 약 0.40 을 넘음 — 예열·후열·저수소 용접봉 등 별도 용접 절차(WPS)가 필요해지는 쪽',
  ];
  return { ok: true, CE, steps, easy: CE <= 0.4 };
}

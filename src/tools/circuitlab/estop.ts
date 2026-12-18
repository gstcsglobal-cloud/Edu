// EL25 단일 고장 주입 — 비상정지 2채널 + 안전 릴레이 + 직렬 접촉기 K1·K2(강제 가이드 미러 접점) 감시.
// 화면(TabEstop)은 이 상태 기계만 부른다. 실제 회로 구성·변경은 제조사 설계와 사이트 절차가 우선이다.
//
// 강제 가이드(기계적으로 묶인) 접점: 주 접점(a)이 붙어 있으면 미러 b 접점은 절대 닫히지 않는다.
// 그래서 «미러 b 가 닫혀 있다» = «주 접점이 정말 열려 있다»를 믿을 수 있다.

export type Design = 'dual' | 'single';
export type EFault = 'weldK1' | 'weldK2' | 'ch1Stuck' | 'ch1Cut';

export interface EState {
  design: Design;
  pressed: boolean;          // 비상정지 버튼이 눌려 걸려 있나
  armed: boolean;            // 안전 릴레이 출력(코일 K1·K2 에 전기)
  discrepancy: boolean;      // 채널 불일치 기억(두 채널이 함께 열렸다 닫혀야 풀림)
  faults: EFault[];
  log: string[];
}

export function initial(design: Design, faults: EFault[] = []): EState {
  // 처음엔 정상 운전 중(리셋까지 끝난 상태)에서 출발 — 고장은 «운전 중에» 생긴 것으로 본다
  return { design, pressed: false, armed: true, discrepancy: false, faults, log: [] };
}

const has = (s: EState, f: EFault) => s.faults.includes(f);

/** 비상정지 접점 두 채널이 «닫혀 있나»(b 접점: 안 누르면 닫힘) */
export function channels(s: EState): { ch1: boolean; ch2: boolean } {
  let ch1 = !s.pressed;
  if (has(s, 'ch1Stuck')) ch1 = true;   // 접점이 붙어 눌러도 안 열림
  if (has(s, 'ch1Cut')) ch1 = false;    // 선이 끊겨 늘 열림
  const ch2 = s.design === 'single' ? ch1 : !s.pressed;
  return { ch1, ch2 };
}

/** 주 접점이 닫혀 있나 · 미러 b 가 닫혀 있나 */
export function contactors(s: EState) {
  const k1 = s.armed || has(s, 'weldK1');
  const k2 = s.design === 'single' ? true : s.armed || has(s, 'weldK2');
  return { k1, k2, m1: !k1, m2: s.design === 'single' ? true : !k2 };
}

export const running = (s: EState) => { const c = contactors(s); return c.k1 && c.k2; };

/** 입력이 바뀐 뒤 안전 릴레이가 판단 */
function evaluate(s: EState): EState {
  const { ch1, ch2 } = channels(s);
  let { armed, discrepancy } = s;
  if (s.design === 'dual') {
    if (ch1 !== ch2) discrepancy = true;
    else if (!ch1 && !ch2) discrepancy = false; // 두 채널이 함께 열림 = 정상 조작 확인
  }
  if (!ch1 || !ch2 || discrepancy) armed = false;
  return { ...s, armed, discrepancy };
}

export function press(s: EState): EState {
  const n = evaluate({ ...s, pressed: true });
  const stop = !running(n);
  const c = contactors(n);
  const why = stop
    ? (c.k1 !== c.k2 ? `한쪽 접촉기(${c.k1 ? 'K1' : 'K2'})가 붙어 있어도 다른 쪽이 직렬 길을 끊어 멈췄어요.` : '전원 길이 끊겨 멈췄어요.')
    : (s.design === 'single' ? '접촉기가 하나뿐이고 그게 용착돼 있어 — 버튼을 눌러도 계속 돌아요(위험).' : '두 접촉기가 모두 용착돼 직렬 길이 끊기지 않아요(위험) — 첫 고장을 리셋에서 잡았어야 했어요.');
  return { ...n, log: [...s.log, `비상정지 누름 → ${stop ? '멈춤' : '안 멈춤!'} — ${why}`] };
}

export function release(s: EState): EState {
  const n = evaluate({ ...s, pressed: false });
  return { ...n, log: [...s.log, '비상정지 풂 → 저절로 다시 돌지 않아요(리셋 필요).'] };
}

/** 리셋 버튼을 «눌렀다 뗌». 허용 = 두 채널 닫힘 · 불일치 없음 · 미러 b 둘 다 닫힘 */
export function resetCheck(s: EState): { ok: boolean; reasons: string[] } {
  const { ch1, ch2 } = channels(s);
  const c = contactors(s);
  const r: string[] = [];
  if (s.armed) return { ok: false, reasons: ['이미 운전 중이에요.'] };
  if (!ch1 || !ch2) r.push(s.pressed ? '비상정지가 아직 눌려 있어요.' : `채널 ${!ch1 ? '1' : '2'}이 열려 있어요(선 끊김?).`);
  if (s.design === 'dual') {
    if (s.discrepancy) r.push('두 채널이 함께 열리고 닫히지 않았어요(불일치 기억) — 접점이 붙었거나 선이 끊긴 채널이 있어요.');
    if (!c.m1) r.push('K1 미러 b 가 열려 있어요 → K1 주 접점이 붙어 있다(용착)는 뜻.');
    if (!c.m2) r.push('K2 미러 b 가 열려 있어요 → K2 주 접점이 붙어 있다(용착)는 뜻.');
  }
  return { ok: r.length === 0, reasons: r };
}

export function reset(s: EState): EState {
  const chk = resetCheck(s);
  if (!chk.ok) return { ...s, log: [...s.log, `리셋 → 거부. ${chk.reasons.join(' ')}`] };
  const n = { ...s, armed: true };
  return { ...n, log: [...s.log, s.design === 'single' ? '리셋 → 받아들임(이 설계는 접촉기 상태를 보지 않아요).' : '리셋 → 받아들임 — 두 채널 정상, 미러 b 둘 다 닫힘.'] };
}

export function inject(s: EState, f: EFault): EState {
  if (s.faults.includes(f)) return s;
  const n = evaluate({ ...s, faults: [...s.faults, f] });
  const tail = running(s) && !running(n) ? ' → 바로 멈춤(안전 쪽으로 난 고장)' : running(n) ? ' → 겉으로는 아무 일 없이 계속 돌아요(숨은 고장)' : '';
  return { ...n, log: [...s.log, `고장 넣음: ${FAULT_LABEL[f]}${tail}`] };
}

export const FAULT_LABEL: Record<EFault, string> = {
  weldK1: 'K1 주 접점 용착',
  weldK2: 'K2 주 접점 용착',
  ch1Stuck: '비상정지 채널 1 접점 붙음',
  ch1Cut: '채널 1 전선 끊김',
};

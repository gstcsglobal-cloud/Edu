// 탭 — 단일 고장 주입 (EL25): 접점 하나를 용착시키면 여전히 멈추나? 리셋 때 감시가 잡나?
import { useState } from 'react';
import { FAULT_LABEL, channels, contactors, initial, inject, press, release, reset, resetCheck, running, type Design, type EFault, type EState } from './estop';
import { Fig, Safety, Seg } from './ui';

const FAULTS: EFault[] = ['weldK1', 'weldK2', 'ch1Stuck', 'ch1Cut'];

export default function TabEstop() {
  const [s, setS] = useState<EState>(() => initial('dual'));
  const run = running(s);
  const ch = channels(s);
  const k = contactors(s);
  const chk = resetCheck(s);
  const dual = s.design === 'dual';

  return (
    <section className="cl-sec" aria-labelledby="cl-es-h">
      <h2 id="cl-es-h" className="cl-h">고장 하나를 넣어도 멈추나?</h2>
      <p className="small cl-p">운전 중인 모터에 고장을 하나 넣고 → 비상정지를 눌러 멈추는지 → 풀고 리셋할 때 감시가 잡는지 확인해요.</p>
      <Seg label="회로 설계" value={s.design} onChange={(d: Design) => setS(initial(d))} options={[
        { v: 'dual', label: '2채널 + K1·K2 직렬 + 감시' }, { v: 'single', label: '1채널 · 접촉기 하나' },
      ]} />

      <div className={`cl-status ${run ? 'run' : 'stop'}`} aria-live="polite" data-testid="cl-es-status">
        모터 <b>{run ? '돌고 있음' : '멈춤'}</b> · 비상정지 {s.pressed ? '눌림(걸림)' : '풀림'} · 안전 출력 {s.armed ? '켜짐' : '꺼짐'}
      </div>

      <Fig caption="굵은 선 = 모터 전원 길(직렬 = 하나만 열려도 끊김). 점선 = 안전 릴레이가 보는 신호.">
        <svg viewBox="0 0 360 215" className="cl-svg" role="img" aria-label={`모터 ${run ? '운전' : '정지'}`}>
          {/* 전원 길 */}
          <text x={14} y={30} fontSize={10} fill="#475569">전원</text>
          <line x1={14} y1={40} x2={92} y2={40} stroke="#111827" strokeWidth={3} />
          <Contact x={92} y={40} closed={k.k1} label="K1" weld={s.faults.includes('weldK1')} />
          <line x1={132} y1={40} x2={dual ? 182 : 290} y2={40} stroke="#111827" strokeWidth={3} />
          {dual && <><Contact x={182} y={40} closed={k.k2} label="K2" weld={s.faults.includes('weldK2')} />
            <line x1={222} y1={40} x2={290} y2={40} stroke="#111827" strokeWidth={3} /></>}
          <circle cx={308} cy={40} r={17} fill={run ? '#dcfce7' : '#fff'} stroke="#111827" strokeWidth={2} />
          <text x={308} y={44} fontSize={12} fontWeight={800} textAnchor="middle">M</text>
          <text x={308} y={72} fontSize={10} fontWeight={700} textAnchor="middle">{run ? '돎' : '멈춤'}</text>
          {/* 비상정지 */}
          <rect x={14} y={110} width={52} height={52} rx={8} fill="#fde047" stroke="#854d0e" />
          <circle cx={40} cy={136} r={16} fill={s.pressed ? '#991b1b' : '#dc2626'} stroke="#7f1d1d" strokeWidth={2} />
          <text x={40} y={178} fontSize={10} textAnchor="middle" fontWeight={700}>{s.pressed ? '눌림' : '비상정지'}</text>
          <Contact x={78} y={122} closed={ch.ch1} label="CH1 b" small cut={s.faults.includes('ch1Cut')} weld={s.faults.includes('ch1Stuck')} />
          {dual && <Contact x={78} y={152} closed={ch.ch2} label="CH2 b" small />}
          <line x1={110} y1={122} x2={150} y2={122} stroke="#475569" strokeDasharray="4 3" />
          {dual && <line x1={110} y1={152} x2={150} y2={152} stroke="#475569" strokeDasharray="4 3" />}
          {/* 안전 릴레이 */}
          <rect x={150} y={104} width={92} height={70} rx={6} fill="#eef2ff" stroke="#4338ca" strokeWidth={1.5} />
          <text x={196} y={122} fontSize={10.5} fontWeight={800} textAnchor="middle" fill="#312e81">안전 릴레이</text>
          <text x={196} y={138} fontSize={9.5} textAnchor="middle" fill="#312e81">출력 {s.armed ? '켜짐' : '꺼짐'}</text>
          {dual && <text x={196} y={152} fontSize={9.5} textAnchor="middle" fill={s.discrepancy ? '#b91c1c' : '#312e81'}>{s.discrepancy ? '채널 불일치 기억' : '채널 일치'}</text>}
          <text x={196} y={166} fontSize={9.5} textAnchor="middle" fill={chk.ok ? '#166534' : '#312e81'}>리셋 {s.armed ? '—' : chk.ok ? '가능' : '막힘'}</text>
          {/* 코일로 가는 선 */}
          <line x1={112} y1={104} x2={112} y2={56} stroke="#4338ca" strokeDasharray="4 3" />
          {dual && <line x1={202} y1={104} x2={202} y2={56} stroke="#4338ca" strokeDasharray="4 3" />}
          {/* 미러 접점 감시 */}
          {dual && (
            <g>
              <Contact x={258} y={140} closed={k.m1} label="K1 미러 b" small />
              <Contact x={258} y={176} closed={k.m2} label="K2 미러 b" small />
              <line x1={242} y1={150} x2={258} y2={140} stroke="#475569" strokeDasharray="4 3" />
              <line x1={290} y1={140} x2={300} y2={140} stroke="#475569" strokeDasharray="4 3" />
              <line x1={300} y1={140} x2={300} y2={176} stroke="#475569" strokeDasharray="4 3" />
              <line x1={290} y1={176} x2={300} y2={176} stroke="#475569" strokeDasharray="4 3" />
              <line x1={258} y1={176} x2={242} y2={166} stroke="#475569" strokeDasharray="4 3" />
              <text x={346} y={110} fontSize={9} textAnchor="end" fill="#475569">리셋 감시 고리</text>
            </g>
          )}
        </svg>
      </Fig>

      <div className="cl-row2">
        <button type="button" className={`btn${s.pressed ? '' : ' btn-primary'}`} onClick={() => setS(s.pressed ? release(s) : press(s))}>
          {s.pressed ? '비상정지 풀기(돌려 빼기)' : '비상정지 누르기'}
        </button>
        <button type="button" className="btn" onClick={() => setS(reset(s))}>리셋(눌렀다 떼기)</button>
      </div>

      <fieldset className="conv-box">
        <legend>고장 넣기(운전 중에 생긴 것으로)</legend>
        <div className="cl-answers">
          {FAULTS.filter((x) => dual || x === 'weldK1' || x === 'ch1Stuck').map((x) => (
            <button key={x} type="button" className="btn" disabled={s.faults.includes(x)} aria-pressed={s.faults.includes(x)} onClick={() => setS(inject(s, x))}>
              {s.faults.includes(x) ? `✓ ${FAULT_LABEL[x]}` : FAULT_LABEL[x]}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-wide" onClick={() => setS(initial(s.design))}>처음부터(고장 없이 운전 중)</button>
      </fieldset>

      <div className="cl-log">
        <p className="small muted cl-p">일어난 일</p>
        {s.log.length === 0 ? <p className="small cl-p">해 볼 순서: ① «K1 주 접점 용착» 넣기 → ② 비상정지 누르기(멈추나?) → ③ 풀기 → ④ 리셋(감시가 잡나?). 설계를 «1채널»로 바꿔 같은 순서로 비교해 보세요.</p>
          : <ol className="small" data-testid="cl-es-log">{s.log.map((l, i) => <li key={i}>{l}</li>)}</ol>}
      </div>

      <p className="small cl-p"><b>강제 가이드 접점</b>: 주 접점과 미러 b 접점이 기계적으로 묶여 있어, 주 접점이 붙어(용착) 있으면 미러 b 는 절대 닫히지 않아요. 그래서 «미러 b 가 닫힘»을 리셋 조건에 넣으면 용착을 다음 리셋에서 잡아요 — 고장이 둘로 쌓이기 전에.</p>
      <Safety>이 화면은 생각하는 연습이에요. 실제 안전 회로의 구성·변경·시험은 위험성 평가와 제조사 설계, 사이트 절차가 우선이에요. 안전 입력을 전선으로 잇거나 강제 출력으로 «일단 운전»하지 않아요 — 필요하면 바이패스 허가 절차로(EL25·SF11).</Safety>
    </section>
  );
}

function Contact({ x, y, closed, label, small, weld, cut }: { x: number; y: number; closed: boolean; label: string; small?: boolean; weld?: boolean; cut?: boolean }) {
  const w = small ? 32 : 40;
  const ink = '#111827';
  return (
    <g>
      <line x1={x} y1={y} x2={x + 8} y2={y} stroke={ink} strokeWidth={small ? 1.8 : 3} />
      <line x1={x + w - 8} y1={y} x2={x + w} y2={y} stroke={ink} strokeWidth={small ? 1.8 : 3} />
      <line x1={x + 8} y1={y} x2={closed ? x + w - 8 : x + w - 10} y2={closed ? y : y - 11} stroke={ink} strokeWidth={small ? 1.8 : 3} strokeLinecap="round" />
      {weld && <circle cx={x + w - 8} cy={y} r={3.5} fill="#dc2626" />}
      {cut && <text x={x + 2} y={y + 12} fontSize={9} fill="#dc2626" fontWeight={800}>✕ 끊김</text>}
      <text x={x + w / 2} y={y - (small ? 8 : 14)} fontSize={small ? 9.5 : 10.5} textAnchor="middle" fontWeight={700} fill="#1f2937">
        {label} {weld ? '용착' : closed ? '닫힘' : '열림'}
      </text>
    </g>
  );
}

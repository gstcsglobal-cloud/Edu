// 작업 → 보호구 조합 고르기 — 문제는 ppe.ts(SF03 그대로). 보기 자리는 판마다 섞고, 점수를 남긴다.
import { useMemo, useState } from 'react';
import { TASKS, pickResp, rng, shuffle, O2_MIN } from './ppe';
import { Sec, SiteFirst, ScoreLine } from './ui';

export default function TabPpe() {
  const [seed, setSeed] = useState(() => (Date.now() & 0xffff) + 1);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [shown, setShown] = useState(false);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const order = useMemo(() => shuffle(TASKS, rng(seed)), [seed]);
  const task = order[i];
  const opts = useMemo(() => task.slots.map((s, k) => shuffle(s.options, rng(seed * 31 + i * 7 + k))), [task, seed, i]);
  const done = i >= order.length - 1 && shown;

  const check = () => {
    if (shown) return;
    const r = task.slots.filter((s) => picks[s.label] === s.answer).length;
    setScore((x) => ({ right: x.right + r, total: x.total + task.slots.length }));
    setShown(true);
  };
  const next = () => { setI((x) => x + 1); setPicks({}); setShown(false); };
  const again = () => { setSeed((s) => s + 101); setI(0); setPicks({}); setShown(false); setScore({ right: 0, total: 0 }); };
  const allPicked = task.slots.every((s) => picks[s.label]);

  return (
    <>
      <Sec id="pp-q" title={`${i + 1} / ${order.length} · ${task.title}`}>
        <p>{task.scene}</p>
        {task.slots.map((s, k) => (
          <fieldset key={s.label} className="sl-q">
            <legend>{s.label}</legend>
            {opts[k].map((o) => {
              const on = picks[s.label] === o;
              const st = shown ? (o === s.answer ? ' ok' : on ? ' bad' : '') : '';
              return (
                <button key={o} type="button" aria-pressed={on} disabled={shown} className={`sl-opt${on ? ' on' : ''}${st}`}
                  onClick={() => setPicks((p) => ({ ...p, [s.label]: o }))}>
                  {shown && o === s.answer ? '정답 · ' : shown && on ? '내 답 · ' : ''}{o}
                </button>
              );
            })}
            {shown && <p className="small sl-why">{picks[s.label] === s.answer ? '맞았어요. ' : '다시 보기: '}{s.why}</p>}
          </fieldset>
        ))}
        <div className="sl-row2">
          {!shown ? (
            <button type="button" className="btn btn-primary" disabled={!allPicked} onClick={check}>확인</button>
          ) : done ? (
            <button type="button" className="btn btn-primary" onClick={again}>새로 섞어 다시</button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={next}>다음 문제</button>
          )}
          <button type="button" className="btn" onClick={again}>처음부터</button>
        </div>
        <ScoreLine right={score.right} total={score.total} />
      </Sec>
      <ApfCheck />
      <SiteFirst>실제 보호구 구성은 사이트 절차와 SDS 8번 항목, 제조사 투과·적용표가 정해요.</SiteFirst>
    </>
  );
}

/** 측정값으로 호흡 보호구 판단 — SF03 풀이 ① 의 순서 */
function ApfCheck() {
  const [o2, setO2] = useState('20.5'), [c, setC] = useState('35'), [lim, setLim] = useState('2');
  const n = (s: string) => Number(s.replace(/,/g, ''));
  const ok = n(o2) > 0 && n(c) >= 0 && n(lim) > 0;
  const r = ok ? pickResp(n(o2), n(c), n(lim)) : null;
  const LABEL = { half: '반면형 정화식(APF 10)까지 숫자로 가능', full: '전면형 정화식(APF 50) — 반면형은 안 됨', supplied: '공기 공급식(송기 마스크·공기 호흡기)', none: '숫자로는 호흡 보호구 불필요' } as const;
  const f = (id: string, label: string, unit: string, v: string, set: (s: string) => void) => (
    <label className="conv-field" htmlFor={id}><span className="calc-label">{label}</span>
      <span className="conv-input-wrap"><input id={id} className="sim-input conv-input" inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} /><span className="conv-unit">{unit}</span></span></label>
  );
  return (
    <Sec id="pp-apf" title="측정값으로 호흡 보호구 판단">
      <div className="sl-row3">{f('pp-o2', '산소', '%', o2, setO2)}{f('pp-c', '측정 농도', 'ppm', c, setC)}{f('pp-l', '노출 기준', 'ppm', lim, setLim)}</div>
      {r && (
        <>
          <p className="sl-verdict" aria-live="polite"><b>{LABEL[r.pick]}</b></p>
          <ol className="step-lines small">
            <li>산소 {n(o2)} % {n(o2) >= O2_MIN ? `≥ ${O2_MIN} % → 정화식 검토 가능` : `< ${O2_MIN} %`}</li>
            {r.why.map((w) => <li key={w}>{w}</li>)}
          </ol>
        </>
      )}
      <p className="small muted">APF 값은 미국 OSHA 호흡 보호 규정의 예(SF03). 생명에 즉시 위험한 농도(IDLH) 이상이면 숫자와 상관없이 공기 호흡기예요. 정화통이 그 가스에 맞는지는 제조사 적용표로.</p>
    </Sec>
  );
}

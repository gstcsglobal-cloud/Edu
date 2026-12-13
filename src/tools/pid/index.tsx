// PID 제어 시뮬레이터 — IN13–IN17(되먹임·ON/OFF·PID·튜닝·FOPDT)을 한 화면에서 돌려 본다.
// 계산은 전부 ./pidSim(순수 함수, 검사 있음). 이 파일은 입력·그림·글만.
import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react';
import type { ToolMeta } from '../registry';
import { PidChart } from './Chart';
import {
  autoScenario, distMetrics, onOffMetrics, OP, pOnlyLoadOffset, pOnlyOffset, recommend, RULES, simulate, stepMetrics, ultimateFOPDT, windows,
  type Controller, type Kind, type Mode, type Process, type Rule,
} from './pidSim';
import { PRESETS, type Range } from './presets';
import './pid.css';

export const meta: ToolMeta = { title: 'PID 제어 시뮬레이터', back: '#/s/inst', kicker: '계측·센서·제어' };

const f = (v: number, d = 2) => {
  if (!Number.isFinite(v)) return '—';
  const x = Number(v.toFixed(d));
  return (x === 0 ? 0 : x).toLocaleString('ko-KR', { maximumFractionDigits: d }); // −0 을 0 으로
};
const sgn = (v: number, d = 2) => (v > 0 ? '+' : '') + f(v, d);

function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setW(Math.round(el.getBoundingClientRect().width));
    set();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const MODES: { id: Mode; label: string }[] = [
  { id: 'onoff', label: 'ON/OFF' }, { id: 'p', label: 'P' }, { id: 'pi', label: 'PI' }, { id: 'pid', label: 'PID' },
];
const KINDS: { id: Kind; label: string }[] = [
  { id: 'sp', label: 'SP 계단' }, { id: 'dist', label: '부하 외란' }, { id: 'both', label: '둘 다' },
];

function Slider({ label, unit, value, range, onChange, hint }: {
  label: string; unit: string; value: number; range: Range; onChange: (v: number) => void; hint?: string;
}) {
  const id = useId();
  const [min, max0, step] = range;
  const max = Math.max(max0, value);
  const dec = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
  return (
    <div className="pid-slider">
      <label htmlFor={id} className="pid-slider-head">
        <span>{label}</span>
        <b className="num">{f(value, dec)}{unit && <small> {unit}</small>}</b>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

function Seg<T extends string>({ label, items, value, onChange }: {
  label: string; items: { id: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div className="seg pid-seg" role="radiogroup" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" role="radio" aria-checked={value === it.id}
          className={`seg-btn${value === it.id ? ' on' : ''}`} onClick={() => onChange(it.id)}>{it.label}</button>
      ))}
    </div>
  );
}

const LESSONS: { id: string; title: string }[] = [
  { id: 'IN13', title: '제어의 기본 — 되먹임과 블록 선도' },
  { id: 'IN14', title: 'ON/OFF 제어와 히스테리시스' },
  { id: 'IN15', title: 'PID 제어' },
  { id: 'IN16', title: 'PID 튜닝' },
  { id: 'IN17', title: '전달 함수·라플라스·안정도' },
  { id: 'TH19', title: '비정상 열전달 — 히터 승온과 냉각 시간' },
  { id: 'EL19', title: '히터와 전력 제어 — SSR·SCR·제로 크로스' },
  { id: 'MA11', title: '지수 함수 — 성장과 감쇠, 시상수' },
];

export default function PidTool() {
  const [presetId, setPresetId] = useState(PRESETS[0].id);
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const [proc, setProc] = useState<Process>(preset.proc);
  const [ctrl, setCtrl] = useState<Controller>(preset.ctrl);
  const [kind, setKind] = useState<Kind>('sp');
  const [spStep, setSpStep] = useState(preset.spStep);
  const [dist, setDist] = useState(preset.dist);
  const [rule, setRule] = useState<Rule>('lambda-slow');
  const [openSteps, setOpenSteps] = useState(false);
  const [ref, width] = useWidth<HTMLDivElement>();

  const load = (id: string) => {
    const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
    setPresetId(p.id); setProc(p.proc); setCtrl(p.ctrl); setSpStep(p.spStep); setDist(p.dist);
  };
  const setP = (k: keyof Process, v: number) => setProc((p) => ({ ...p, [k]: v }));
  const setC = <K extends keyof Controller>(k: K, v: Controller[K]) => setCtrl((c) => ({ ...c, [k]: v }));

  const sc = useMemo(() => autoScenario(proc, kind, OP.pv, spStep, dist), [proc, kind, spStep, dist]);
  const res = useMemo(() => simulate(proc, ctrl, sc), [proc, ctrl, sc]);
  const w = windows(sc);
  const isOnOff = ctrl.mode === 'onoff';
  const mSp = !isOnOff && w.sp ? stepMetrics(res, w.sp[0], w.sp[1], sc.spStep) : null;
  const mD = !isOnOff && w.dist ? distMetrics(res, w.dist[0], w.dist[1]) : null;
  const mOn = isOnOff ? onOffMetrics(res, w.sp ? w.sp[0] : w.dist ? w.dist[0] : 0, w.sp ? w.sp[1] : sc.T) : null;
  const ult = ultimateFOPDT(proc);
  const rec = recommend(proc, rule);

  // 출력 0–100 % 로 SP 를 지킬 수 있나(정상 상태): 필요한 MV = 50 + (SP − 50) ÷ K − 외란
  const spEnd = OP.pv + sc.spStep;
  const needU = proc.K > 0 ? OP.mv + (spEnd - OP.pv) / proc.K - sc.dist : NaN;
  const reachable = needU >= 0 && needU <= 100;

  const events = [
    ...(w.sp ? [{ t: w.sp[0], label: `SP ${sgn(sc.spStep, 1)}` }] : []),
    ...(w.dist ? [{ t: w.dist[0], label: `외란 ${sgn(sc.dist, 1)}` }] : []),
  ];
  const ranges = preset.ranges;
  const loopGain = proc.K * ctrl.Kc;

  const steps: string[] = [
    `공정: G(s) = K·e^(−θs) ÷ (τs + 1) = ${f(proc.K, 2)}·e^(−${f(proc.theta, 2)}s) ÷ (${f(proc.tau, 2)}s + 1)`,
    `계산 간격 dt = ${f(sc.dt, 3)} s → 한 칸 계수 a = e^(−dt/τ) = e^(−${f(sc.dt, 3)}/${f(proc.tau, 2)}) = ${f(res.a, 4)}`,
    `데드타임 θ ÷ dt = ${f(proc.theta / sc.dt, 2)} → ${res.thetaSteps} 칸(= ${f(res.thetaUsed, 3)} s)`,
    `한 칸: PV ← a·PV + (1 − a)·[50 + K·(θ 전의 MV + 외란 − 50)]  (운전점 MV 50 % ↔ PV 50 %)`,
    isOnOff
      ? `ON/OFF(대칭형, 낮으면 켬): 켜는 점 = SV − ${f(ctrl.gap / 2, 2)}, 끄는 점 = SV + ${f(ctrl.gap / 2, 2)}, 사이에선 상태 유지`
      : `제어기(표준형): u = 50 + Kc·[e + (1/Ti)∫e dt + Td·de/dt]${ctrl.mode === 'pid' && ctrl.dOn === 'pv' ? ' — D 는 −Td·dPV/dt(PV 에)' : ''}, 0~100 % 로 자름`,
    ...(!isOnOff ? [`이 값: Kc ${f(ctrl.Kc, 2)} (비례대 PB = 100 ÷ Kc = ${f(100 / ctrl.Kc, 1)} %)${ctrl.mode !== 'p' ? ` · Ti ${f(ctrl.Ti, 2)} s` : ''}${ctrl.mode === 'pid' ? ` · Td ${f(ctrl.Td, 2)} s` : ''}`] : []),
    ...(ctrl.mode === 'p' && sc.spStep !== 0 ? [`P 만 — 예상 남는 오차 = ΔSP ÷ (1 + K·Kc) = ${f(sc.spStep, 1)} ÷ (1 + ${f(proc.K, 2)} × ${f(ctrl.Kc, 2)}) = ${f(pOnlyOffset(proc.K, ctrl.Kc, sc.spStep), 2)} %`] : []),
    ...(ctrl.mode === 'p' && sc.dist !== 0 ? [`P 만 — 외란 뒤 남는 PV 변화 = K·d ÷ (1 + K·Kc) = ${f(pOnlyLoadOffset(proc.K, ctrl.Kc, sc.dist), 2)} %`] : []),
    Number.isFinite(ult.Ku)
      ? `한계 이득(P 만): 위상 −atan(ωτ) − ωθ = −180° 인 ω = ${f(ult.omega, 4)} rad/s → Ku = √(1 + (ωτ)²) ÷ K = ${f(ult.Ku, 2)}, Pu = 2π ÷ ω = ${f(ult.Pu, 1)} s`
      : '한계 이득: θ = 0 인 1차 고리는 이득을 키워도 불안정해지지 않아요(IN17).',
    ...(!isOnOff && Number.isFinite(ult.Ku) ? [`이득 여유(P 몫만 본 어림) = Ku ÷ Kc = ${f(ult.Ku / ctrl.Kc, 2)} 배`] : []),
  ];

  return (
    <div className="pid" data-noswipe>
      <p className="muted small pid-lead">공정을 고르고, 제어 방식과 숫자를 바꿔 SP 계단·외란에 PV 가 어떻게 따라오는지 봐요. 숫자는 모두 «스팬의 %».</p>

      <div className="pid-presets" role="group" aria-label="프리셋">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" aria-pressed={presetId === p.id}
            className={`chip-btn pid-preset${presetId === p.id ? ' on' : ''}`} onClick={() => load(p.id)}>
            {p.label}<span className="chip-sub">{p.sub}</span>
          </button>
        ))}
      </div>
      <p className="muted small pid-note">{preset.note}</p>

      <div className="sim-row">
        <span className="sim-q">제어 방식</span>
        <Seg label="제어 방식" items={MODES} value={ctrl.mode} onChange={(m) => setC('mode', m)} />
      </div>
      <div className="sim-row">
        <span className="sim-q">무엇을 넣어 볼까요?</span>
        <Seg label="시험" items={KINDS} value={kind} onChange={setKind} />
      </div>
      <button type="button" className="btn btn-wide" onClick={() => load(presetId)}>↺ 이 프리셋 처음 값으로</button>

      <div ref={ref} className="sim-chart-wrap">
        {width > 0 && <PidChart res={res} width={width} events={events} gap={isOnOff ? ctrl.gap : null} />}
      </div>
      <p className="muted small sim-legend pid-legend">
        <span className="sim-key"><svg width="26" height="10" aria-hidden="true"><line x1="0" y1="5" x2="26" y2="5" stroke="#2563eb" strokeWidth="3" /></svg> PV 측정값(굵은 실선)</span>
        <span className="sim-key"><svg width="26" height="10" aria-hidden="true"><line x1="0" y1="5" x2="26" y2="5" stroke="#111827" strokeWidth="1.6" strokeDasharray="6 4" /></svg> SP 설정값(점선)</span>
        <span className="sim-key"><svg width="26" height="10" aria-hidden="true"><line x1="0" y1="5" x2="26" y2="5" stroke="#c2410c" strokeWidth="2" /></svg> MV 출력(아래 칸)</span>
        {isOnOff && <span className="sim-key"><span className="sw pid-sw-band" aria-hidden="true" /> 켜는 점~끄는 점</span>}
      </p>

      {!reachable && (
        <p className="warn small" role="status">
          출력 0~100 % 로는 이 SP 를 지킬 수 없어요(필요한 출력 ≈ {f(needU, 0)} %). 출력이 한계에 붙어 있는 동안 적분이 쌓이는 «와인드업»이 보이는 자리예요.
        </p>
      )}

      <dl className="sim-read pid-read" aria-live="polite">
        {isOnOff && mOn && (
          <>
            <div><dt>켜는 점 · 끄는 점</dt><dd>{f(spEnd - ctrl.gap / 2, 1)} · {f(spEnd + ctrl.gap / 2, 1)} <small>%</small></dd></div>
            <div><dt>출렁임 폭(최저~최고)</dt><dd data-testid="pid-swing">{f(mOn.swing, 2)} <small>%</small></dd>
              <span className="pid-dd-sub">{f(mOn.lo, 1)} ~ {f(mOn.hi, 1)} %</span></div>
            <div><dt>한 주기</dt><dd>{mOn.period ? <>{f(mOn.period, 1)} <small>s</small></> : '—'}</dd></div>
            <div><dt>켜짐 횟수</dt><dd>{mOn.perHour ? <>{f(mOn.perHour, 0)} <small>회/h</small></> : '—'}</dd>
              {mOn.perHour ? <span className="pid-dd-sub">하루 {f(mOn.perHour * 24, 0)} 회</span> : null}</div>
          </>
        )}
        {mSp && (
          <>
            <div><dt>오버슈트</dt><dd data-testid="pid-os">{f(mSp.overshoot, 1)} <small>%</small></dd></div>
            <div><dt>정착 시간(±5 %)</dt><dd data-testid="pid-ts">{mSp.settling != null ? <>{f(mSp.settling, 1)} <small>s</small></> : '창 안에서 못 듦'}</dd></div>
            <div><dt>남는 오차(SP − PV)</dt><dd data-testid="pid-off">{mSp.settled ? <>{f(mSp.offset, 2)} <small>%</small></> : '아직 출렁임'}</dd>
              {ctrl.mode === 'p' && <span className="pid-dd-sub">식 {f(pOnlyOffset(proc.K, ctrl.Kc, sc.spStep), 2)} %</span>}</div>
          </>
        )}
        {mD && (
          <>
            <div><dt>외란 뒤 최대 벗어남</dt><dd>{f(mD.maxDev, 2)} <small>%</small></dd></div>
            <div><dt>회복(끝값 ±1 %)</dt><dd>{mD.recovery != null ? <>{f(mD.recovery, 1)} <small>s</small></> : '창 안에서 못 듦'}</dd></div>
            <div><dt>외란 뒤 남는 오차</dt><dd>{mD.settled ? <>{f(mD.offset, 2)} <small>%</small></> : '아직 출렁임'}</dd></div>
          </>
        )}
        {!isOnOff && <div><dt>출력이 한계에 붙은 시간</dt><dd>{f(res.saturatedTime, 1)} <small>s</small></dd></div>}
        {!isOnOff && (
          <div><dt>고리 이득 K·Kc</dt><dd>{f(loopGain, 2)}</dd>
            <span className="pid-dd-sub">{Number.isFinite(ult.Ku) ? `한계 Kc ≈ ${f(ult.Ku, 2)}` : '한계 없음(θ = 0)'}</span></div>
        )}
      </dl>

      <fieldset className="conv-box">
        <legend>제어기</legend>
        {isOnOff ? (
          <Slider label="동작 간격(켜는 점 ~ 끄는 점)" unit="%" value={ctrl.gap} range={ranges.gap} onChange={(v) => setC('gap', v)}
            hint="대칭형: 켜는 점 = SV − 간격 ÷ 2, 끄는 점 = SV + 간격 ÷ 2 (IN14)" />
        ) : (
          <>
            <Slider label="비례 이득 Kc" unit="" value={ctrl.Kc} range={ranges.Kc} onChange={(v) => setC('Kc', v)}
              hint={`비례대 PB = 100 ÷ Kc = ${f(100 / ctrl.Kc, 1)} %`} />
            {(ctrl.mode === 'pi' || ctrl.mode === 'pid') && (
              <Slider label="적분 시간 Ti" unit="s" value={ctrl.Ti} range={ranges.Ti} onChange={(v) => setC('Ti', v)} hint="짧을수록 세게 쌓아요" />
            )}
            {ctrl.mode === 'pid' && (
              <Slider label="미분 시간 Td" unit="s" value={ctrl.Td} range={ranges.Td} onChange={(v) => setC('Td', v)} hint="클수록 세게 미리 밟아요" />
            )}
            {(ctrl.mode === 'pi' || ctrl.mode === 'pid') && (
              <label className="conv-toggle">
                <input type="checkbox" checked={ctrl.antiWindup} onChange={(e) => setC('antiWindup', e.target.checked)} />
                <span>와인드업 방지(한계에서 적분 멈춤)</span>
              </label>
            )}
            {ctrl.mode === 'pid' && (
              <label className="conv-toggle">
                <input type="checkbox" checked={ctrl.dOn === 'pv'} onChange={(e) => setC('dOn', e.target.checked ? 'pv' : 'error')} />
                <span>D 를 PV 에만(미분 킥 없음)</span>
              </label>
            )}
          </>
        )}
      </fieldset>

      <fieldset className="conv-box">
        <legend>추천값 — 튜닝 규칙(IN16)</legend>
        <div className="pid-rules" role="radiogroup" aria-label="튜닝 규칙">
          {RULES.map((r) => (
            <button key={r.id} type="button" role="radio" aria-checked={rule === r.id}
              className={`chip-btn pid-rule${rule === r.id ? ' on' : ''}`} onClick={() => setRule(r.id)}>
              {r.label}<span className="chip-sub">{r.sub}</span>
            </button>
          ))}
        </div>
        {rec.ok && rec.tuning ? (
          <>
            <ol className="step-lines">{rec.steps.map((l, i) => <li key={i}>{l}</li>)}</ol>
            {rec.note && <p className="muted small conv-hint">{rec.note}</p>}
            <button type="button" className="btn btn-primary btn-wide" data-testid="pid-apply" onClick={() => setCtrl((c) => ({
              ...c, mode: rec.tuning!.mode, Kc: Number(rec.tuning!.Kc.toFixed(2)),
              Ti: rec.tuning!.Ti > 0 ? Number(rec.tuning!.Ti.toFixed(2)) : c.Ti, Td: rec.tuning!.Td,
            }))}>
              추천값 넣기 ({rec.tuning.mode.toUpperCase()} · Kc {f(rec.tuning.Kc, 2)}{rec.tuning.Ti > 0 ? ` · Ti ${f(rec.tuning.Ti, 1)} s` : ''}{rec.tuning.Td > 0 ? ` · Td ${f(rec.tuning.Td, 1)} s` : ''})
            </button>
          </>
        ) : (
          <p className="warn small" role="status">{rec.note}</p>
        )}
        <p className="muted small conv-hint">K·θ·τ 는 아래 «공정» 숫자를 그대로 써요(계단 시험으로 읽었다고 봐요). 지글러–니콜스는 약 1/4 감쇠를 겨냥한 공격적 값 — 현장에선 덜어서, 보수적인 값부터.</p>
      </fieldset>

      <fieldset className="conv-box">
        <legend>공정 — 1차 지연 + 데드타임</legend>
        <Slider label="공정 이득 K" unit="" value={proc.K} range={ranges.K} onChange={(v) => setP('K', v)} hint="ΔPV % ÷ ΔMV %" />
        <Slider label="시상수 τ" unit="s" value={proc.tau} range={ranges.tau} onChange={(v) => setP('tau', v)} hint="움직이기 시작한 뒤 63.2 % 까지" />
        <Slider label="데드타임 θ" unit="s" value={proc.theta} range={ranges.theta} onChange={(v) => setP('theta', v)} hint="MV 를 바꾼 뒤 PV 가 움직이기 시작할 때까지" />
      </fieldset>

      <fieldset className="conv-box">
        <legend>시험 크기</legend>
        <Slider label="SP 계단" unit="%" value={spStep} range={[-30, 30, 1]} onChange={setSpStep} hint={`SP ${f(OP.pv, 0)} → ${f(OP.pv + spStep, 0)} %`} />
        <Slider label="부하 외란(출력 자리에 더함)" unit="%" value={dist} range={[-30, 30, 1]} onChange={setDist}
          hint={dist < 0 ? `출력이 ${f(-dist, 0)} % 더 필요해지는 부하 증가` : dist > 0 ? `출력이 ${f(dist, 0)} % 덜 필요해지는 부하 감소` : '외란 없음'} />
      </fieldset>

      <div className="calc-steps">
        <button type="button" className="btn btn-wide" aria-expanded={openSteps} onClick={() => setOpenSteps((o) => !o)}>
          {openSteps ? '계산 과정 접기' : '계산 과정 보기'}
        </button>
        {openSteps && <ol className="step-lines">{steps.map((l, i) => <li key={i}>{l}</li>)}</ol>}
      </div>

      <p className="calc-note warn small">
        <b>이 값의 전제</b>: 선형 FOPDT 모델 하나(실제 공정은 자리마다 K·τ·θ 가 달라요 — pH·밸브·포화), 잡음 없음, 운전점 MV 50 % ↔ PV 50 %,
        데드타임은 계산 간격 단위로 반올림, 표준형(ISA) PID — 제조사마다 형식·단위가 달라요. 숫자는 설명용이고, 실제 튜닝은 허가·사이트 절차·제조사 매뉴얼 우선. 안전 연동(인터록·SIS) 설정점은 튜닝 대상이 아니에요.
      </p>

      <section className="pid-tasks">
        <h2 className="pid-h">관찰 과제</h2>
        <ol className="calc-notes pid-task-list">
          <li><b>P 만 쓰면 남는 오차</b> — «P» 로 바꾸고 Kc 를 1 → 4 로. 남는 오차가 ΔSP ÷ (1 + K·Kc) 로 줄지만 0 은 안 돼요. 다시 «PI» 로 돌리면? (IN15)</li>
          <li><b>Ti 를 짧게</b> — 오차는 빨리 사라지지만 넘침·출렁임이 커져요(헌팅). (IN15)</li>
          <li><b>규칙 비교</b> — 레슨 공정에서 «람다 λ = τ» 와 «Z–N PI» 추천값을 번갈아 넣고 오버슈트를 비교해요(Kc 0.94 vs 3.4). (IN16 풀이 ②)</li>
          <li><b>D 를 키우면</b> — PID 에서 Td 를 올리면 넘침이 줄다가, 너무 크면 출력이 떨려요. «D 를 PV 에만» 을 끄면 SP 계단 순간 출력이 한계로 튀어요(미분 킥). (IN15)</li>
          <li><b>데드타임이 길면</b> — θ 를 τ 만큼 늘려 보세요. 같은 Kc 가 출렁이고, «한계 Kc» 숫자가 내려와요. 기다림은 튜닝으로 못 지워요. (IN16·IN17)</li>
          <li><b>히터 ON/OFF</b> — 간격을 넓히면 주기가 길어지고(켜짐 횟수↓, 수명↑) 폭이 커져요. θ 를 늘리면 간격보다 더 넘쳐요. (IN14)</li>
          <li><b>와인드업</b> — SP 계단을 +30 % 로 키우고 «와인드업 방지»를 끄고 켜 보세요. 출력이 100 % 에 붙은 뒤 넘침이 달라져요. (IN15)</li>
        </ol>
      </section>

      <section className="pid-tasks">
        <h2 className="pid-h">관련 레슨</h2>
        <ul className="calc-notes">
          {LESSONS.map((l) => <li key={l.id}><a href={`#/lesson/${l.id}`}>{l.id} {l.title}</a></li>)}
        </ul>
      </section>
    </div>
  );
}

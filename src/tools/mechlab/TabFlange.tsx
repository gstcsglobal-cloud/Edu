// 플랜지 체결 순서 (MD15) — 볼트 수를 고르면 별(대각선) 순서와 단계(30 → 60 → 100 % → 둘레 확인)를 한 볼트씩 보여 준다.
// 움직임 줄이기 설정이면 저절로 넘기지 않는다(단추로 한 걸음씩). 계산은 flange.ts.
import { useEffect, useMemo, useState } from 'react';
import { BOLT_COUNTS, badPasses, lessonPasses, maxTilt, passTorque, simulate, starOrder, type BoltCount } from './flange';
import { n } from './fmt';
import { COL, NumField, Out, Sec, Seg, Verdict, parse } from './ui';

const reduce = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function TabFlange() {
  const [N, setN] = useState<BoltCount>(8);
  const [mode, setMode] = useState<'good' | 'bad'>('good');
  const [i, setI] = useState(-1); // 지금까지 조인 걸음(−1 = 시작 전)
  const [playing, setPlaying] = useState(false);
  const [tq, setTq] = useState('100');
  const passes = useMemo(() => (mode === 'good' ? lessonPasses(N) : badPasses(N)), [N, mode]);
  const steps = useMemo(() => simulate(N, passes), [N, passes]);
  const good = useMemo(() => maxTilt(simulate(N, lessonPasses(N))), [N]);
  const badT = useMemo(() => maxTilt(simulate(N, badPasses(N))), [N]);
  const total = steps.length;
  const cur = i >= 0 ? steps[i] : undefined;
  const levels = cur ? cur.levels : new Array<number>(N).fill(0);
  const target = parse(tq);

  useEffect(() => { setI(-1); setPlaying(false); }, [N, mode]);
  useEffect(() => {
    if (!playing) return;
    if (i >= total - 1) { setPlaying(false); return; }
    const id = setTimeout(() => setI((k) => k + 1), 550);
    return () => clearTimeout(id);
  }, [playing, i, total]);

  const play = () => {
    if (reduce()) { setI((k) => Math.min(total - 1, k + 1)); return; } // 움직임 줄이기: 한 걸음만
    if (i >= total - 1) setI(-1);
    setPlaying(true);
  };

  // ── 그림 ──
  const W = 360, cx = 180, cy = 182, R = 104;
  const pos = (b: number, rad = R) => { const a = (2 * Math.PI * (b - 1)) / N; return { x: cx + rad * Math.sin(a), y: cy - rad * Math.cos(a) }; };
  const seq = starOrder(N);
  const tiltPct = (cur?.tilt ?? 0) * 100;

  return (
    <Sec id="ml-fl-h" title="플랜지 볼트 체결 순서 — 별 순서로, 단계적으로">
      <p className="warn small ml-p" role="note">압력·약액이 남은 배관은 조이지 않아요(LOTO·배액). 번호표·단계 비율·토크는 <b>사이트 절차·제조사 토크표가 우선</b>이에요 — 여기 순서는 레슨의 원칙(맞은편 → 90° 옆 …)으로 짠 한 가지 예예요.</p>
      <Seg label="볼트 수" value={N} onChange={setN} cols={4} options={BOLT_COUNTS.map((k) => ({ v: k, label: `${k}개` }))} />
      <Seg label="조이는 방법" value={mode} onChange={setMode} options={[{ v: 'good', label: '별 순서 + 단계' }, { v: 'bad', label: '나쁜 예: 1번부터 끝까지' }]} />
      <p className="ml-p ml-seq" aria-label="별 순서"><b>별 순서</b> {seq.join(' → ')}</p>
      <figure className="ml-fig">
        <svg viewBox={`0 0 ${W} 336`} role="img"
          aria-label={cur ? `${passes[cur.pass].label}: ${cur.bolt}번 볼트를 ${cur.pct} %까지. 한쪽 쏠림 ${n(tiltPct, 1)} %` : '시작 전 — 모든 볼트 0 %'}>
          <circle cx={cx} cy={cy} r={R + 22} fill="#f1f5f9" stroke={COL.axis} />
          <circle cx={cx} cy={cy} r={R - 26} fill="#fff" stroke={COL.axis} />
          <text x={12} y={18} fontSize="12" fill={COL.ink} fontWeight={700}>{cur ? `${passes[cur.pass].label} · ${cur.bolt}번` : '시작 전'}</text>
          <text x={W - 12} y={18} fontSize="10" textAnchor="end" fill={COL.text}>{i + 1} / {total} 걸음 · 쏠림 {n(tiltPct, 1)} %</text>
          {/* 힘의 무게 중심(쏠림) */}
          {cur && (() => {
            let x = 0, y = 0;
            levels.forEach((v, k) => { const a = (2 * Math.PI * k) / N; x += v * Math.sin(a); y += v * Math.cos(a); });
            const s = (R - 30) / (N * 100) * 3; // 보이게 3배
            return <line x1={cx} y1={cy} x2={cx + x * s} y2={cy - y * s} stroke={COL.b} strokeWidth={3} markerEnd="url(#ml-fl-ar)" />;
          })()}
          <defs><marker id="ml-fl-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={COL.b} /></marker></defs>
          {Array.from({ length: N }, (_, k) => k + 1).map((b) => {
            const p = pos(b), lv = levels[b - 1], now = cur?.bolt === b;
            const rr = N > 12 ? 13 : 15;
            return (
              <g key={b}>
                <circle cx={p.x} cy={p.y} r={rr} fill="#fff" stroke={now ? COL.d : COL.ink} strokeWidth={now ? 3 : 1.2} />
                {/* 채움 높이 = 그 볼트의 % */}
                <clipPath id={`ml-fl-c${b}`}><circle cx={p.x} cy={p.y} r={rr - 1} /></clipPath>
                <rect x={p.x - rr} y={p.y + rr - (2 * rr * lv) / 100} width={2 * rr} height={(2 * rr * lv) / 100} fill={COL.a} fillOpacity={0.35} clipPath={`url(#ml-fl-c${b})`} />
                <text x={p.x} y={p.y + 4} fontSize="11" textAnchor="middle" fill={COL.ink} fontWeight={800}>{b}</text>
                {(() => { const q = pos(b, R + rr + (N > 12 ? 12 : 13)); return <text x={q.x} y={q.y + 3} fontSize={N > 12 ? 7.5 : 9} textAnchor="middle" fill={COL.text}>{lv}%</text>; })()}
              </g>
            );
          })}
        </svg>
        <figcaption className="muted small">원 안의 파란 채움과 숫자 = 그 볼트가 목표의 몇 %까지 조여졌나. 보라 테두리 = 지금 조이는 볼트. 주황 화살표 = 볼트 힘이 한쪽으로 쏠린 방향(보이게 3배).</figcaption>
      </figure>
      <div className="ml-row3">
        <button type="button" className="btn" onClick={() => { setPlaying(false); setI(-1); }}>처음으로</button>
        <button type="button" className="btn" onClick={() => { setPlaying(false); setI((k) => Math.max(-1, k - 1)); }} disabled={i < 0}>이전</button>
        <button type="button" className="btn" onClick={() => { setPlaying(false); setI((k) => Math.min(total - 1, k + 1)); }} disabled={i >= total - 1}>다음 볼트</button>
      </div>
      <button type="button" className="btn btn-wide" onClick={() => (playing ? setPlaying(false) : play())} aria-pressed={playing}>
        {playing ? '멈춤' : i >= total - 1 ? '처음부터 다시 재생' : '재생'}
      </button>
      <NumField id="ml-fl-t" label="목표 토크(제조사 토크표·절차 값)" unit="N·m" value={tq} onChange={setTq} />
      <ol className="step-lines ml-steps" aria-label="단계">
        {passes.map((p, k) => (
          <li key={k} aria-current={cur?.pass === k ? 'step' : undefined} className={cur?.pass === k ? 'ml-cur' : undefined}>
            <b>{p.label}</b> — {p.kind === 'snug' ? '손으로 고르게 맞춤' : Number.isFinite(target) && target > 0 ? `${n(passTorque(target, p.pct), 0)} N·m` : `${p.pct} %`} · 순서 {p.kind === 'round' ? `둘레(1 → 2 → … → ${N})` : '별'}
          </li>
        ))}
      </ol>
      <Out items={[
        { k: '별 + 단계: 가장 큰 쏠림', v: n(good * 100, 1), u: '%', id: 'ml-fl-good' },
        { k: '1번부터 끝까지: 가장 큰 쏠림', v: n(badT * 100, 1), u: '%', id: 'ml-fl-bad' },
      ]} />
      <Verdict ok={mode === 'good'}>
        {mode === 'good'
          ? `맞은편을 바로 조여 힘이 한쪽에 몰릴 틈이 없어요. 단계마다 조금씩 올려 쏠림이 ${n(good * 100, 1)} % 안에 머물러요. 마지막 둘레 한 바퀴로 덜 조인 볼트를 찾아요.`
          : `반 바퀴쯤 조였을 때 힘이 한쪽에 ${n(badT * 100, 0)} % 몰려 플랜지가 기울어요 → 가스켓이 고르게 안 눌리고 먼저 조인 볼트 축력이 빠져요(MD15 현장: 한쪽이 샌다).`}
      </Verdict>
    </Sec>
  );
}

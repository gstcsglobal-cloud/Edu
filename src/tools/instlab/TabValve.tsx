// 탭 — 밸브 특성 곡선(IN18): 선형·등비율·급개의 고유 특성과 설치 특성(밸브 권한), Kv·Cv 와 필요한 개도
import { useState } from 'react';
import { CHAR_NAME, eqpStepRatio, gpmFromCv, inherent, installed, kvNeeded, KV_PER_CV, L_PER_GAL, openingFor, type Char } from './valve';
import { f } from './fmt';
import { Chart, COL, Errors, Hero, Legend, NumField, Out, Presets, Seg, Slider, Steps, useDraft } from './ui';

const CHARS: readonly Char[] = ['linear', 'eqp', 'quick'];
const COLOR: Record<Char, string> = { linear: COL.a, eqp: COL.b, quick: COL.c };

export default function TabValve() {
  return (<><Curves /><Sizing /></>);
}

function Curves() {
  const [N, setN] = useState(1);
  const [R, setR] = useState(50);
  const [x, setX] = useState(50);
  const xs = Array.from({ length: 101 }, (_, i) => i / 100);
  const inh = (c: Char) => xs.map((v) => inherent(v, c, R) * 100);
  const ins = (c: Char) => xs.map((v) => installed(inherent(v, c, R), N) * 100);
  const at = (c: Char) => installed(inherent(x / 100, c, R), N) * 100;
  return (
    <section className="il-sec" aria-labelledby="il-va-h">
      <h2 id="il-va-h" className="il-h">밸브 특성 — 열린 정도에 따라 유량이 느는 모양</h2>
      <Presets items={[
        { label: '고유 특성(권한 1)', sub: 'IN18 — 등비율 50 % → 14 %', on: () => { setN(1); setR(50); setX(50); } },
        { label: '권한 0.2 로 설치', sub: '배관 손실이 큰 계통', on: () => { setN(0.2); setR(50); setX(50); } },
      ]} />
      <figure className="il-fig">
        <Chart x={[0, 100]} y={[0, 100]} yLabel="유량 % (최대 대비)" xLabel="행정(열림) %" height={230}
          aria={`밸브 특성 곡선. 권한 ${f(N, 2)}, 범위비 ${R}. 행정 ${x} % 에서 선형 ${f(at('linear'), 1)} %, 등비율 ${f(at('eqp'), 1)} %, 급개 ${f(at('quick'), 1)} %`}
          series={[
            ...(N < 1 ? CHARS.map((c) => ({ xs: xs.map((v) => v * 100), ys: inh(c), color: COLOR[c], width: 1, dash: '2 3' })) : []),
            ...CHARS.map((c) => ({ xs: xs.map((v) => v * 100), ys: ins(c), color: COLOR[c], width: 2.4, dash: c === 'eqp' ? '7 3' : c === 'quick' ? '2 2' : undefined })),
          ]}
          vlines={[{ x, color: COL.ink }]}
          dots={CHARS.map((c) => ({ x, y: at(c), color: COLOR[c] }))} />
        <Legend items={[{ color: COL.a, label: '선형' }, { color: COL.b, label: '등비율', dash: true }, { color: COL.c, label: '급개(√x 어림)', dash: true }]} />
        {N < 1 && <figcaption className="muted small">가는 점선 = 고유 특성(차압 일정), 굵은 선 = 권한 {f(N, 2)} 으로 설치했을 때.</figcaption>}
      </figure>
      <fieldset className="conv-box">
        <legend>바꿔 보기</legend>
        <Slider id="il-v-x" label="행정(열림)" value={x} min={0} max={100} step={1} unit="%" onChange={setX} />
        <Slider id="il-v-n" label="밸브 권한 N(완전 열림 밸브 차압 ÷ 계통 전체)" value={N} min={0.05} max={1} step={0.05} unit="" onChange={setN} fmt={(v) => f(v, 2)} />
        <Slider id="il-v-r" label="등비율 범위비 R" value={R} min={20} max={100} step={5} unit="" onChange={setR} />
      </fieldset>
      <Out items={CHARS.map((c) => ({ k: `${CHAR_NAME[c]} @ ${x} %`, v: f(at(c), 1), u: '%', id: `il-va-${c}` }))} />
      <p className="il-say small">
        등비율 R {R}: 행정 +10 % 마다 지금 유량 × {f(eqpStepRatio(R), 2)}배 — 같은 행정 변화가 지금 유량의 같은 비율만큼 바꿔요.
        {N < 0.5 ? ' 권한이 작으면 밸브를 열수록 배관 손실이 커져 밸브 차압이 줄어요. 그래서 등비율은 «거의 선형»으로 펴지고, 선형은 급개처럼 앞쪽에 몰려요 — 많은 공정 고리에 등비율을 쓰는 이유예요.' : ' 권한을 줄여 보세요 — 계통에 설치된 «실제» 모양이 고유 특성과 달라져요.'}
      </p>
    </section>
  );
}

function Sizing() {
  const s = useDraft({ q: 120, dp: 0.5, sg: 1, kvMax: 16, R: 50 });
  const [c, setC] = useState<Char>('linear');
  const need = kvNeeded(s.n.q, s.n.dp, s.n.sg);
  const open = need.ok ? openingFor(need.kv, s.n.kvMax, c, s.n.R) : need;
  const pick = (kvMax: number, ch: Char) => { s.load({ q: 120, dp: 0.5, sg: 1, kvMax, R: 50 }); setC(ch); };
  return (
    <section className="il-sec" aria-labelledby="il-vs-h">
      <h2 id="il-vs-h" className="il-h">밸브 크기 — 필요한 Kv 와 운전 개도</h2>
      <Presets items={[
        { label: '(가) 선형 Kv 16', sub: 'IN18 풀이 ② → 약 64 %·1.6 %', on: () => pick(16, 'linear') },
        { label: '(나) 선형 Kv 63', sub: '너무 큰 밸브 → 약 16 %·6.2 %', on: () => pick(63, 'linear') },
        { label: '(다) 등비율 Kv 25', sub: 'R 50 → 약 77 %', on: () => pick(25, 'eqp') },
      ]} />
      <fieldset className="conv-box">
        <legend>필요 조건</legend>
        <div className="il-row3">
          <NumField id="il-vs-q" label="유량" unit="L/min" value={s.d.q} onChange={s.set('q')} />
          <NumField id="il-vs-dp" label="밸브 차압" unit="bar" value={s.d.dp} onChange={s.set('dp')} />
          <NumField id="il-vs-sg" label="비중" unit="" value={s.d.sg} onChange={s.set('sg')} />
        </div>
      </fieldset>
      {!need.ok ? <Errors errors={need.errors} /> : (
        <>
          <Out items={[{ k: '필요 Kv', v: f(need.kv, 2), id: 'il-vs-kv' }, { k: '필요 Cv', v: f(need.cv, 1) }]} />
          <Steps steps={need.steps} formula="Kv = Q(m³/h) ÷ √(ΔP(bar) ÷ SG) · Cv = Kv ÷ 0.865" />
        </>
      )}
      <fieldset className="conv-box">
        <legend>고를 밸브</legend>
        <Seg label="고유 특성" value={c} options={CHARS.map((v) => ({ v, label: CHAR_NAME[v] }))} onChange={setC} />
        <div className="conv-row2">
          <NumField id="il-vs-max" label="최대 Kv(다 열림)" unit="" value={s.d.kvMax} onChange={s.set('kvMax')} />
          {c === 'eqp' && <NumField id="il-vs-R" label="범위비 R" unit="" value={s.d.R} onChange={s.set('R')} />}
        </div>
      </fieldset>
      {!open.ok ? <Errors errors={open.errors} /> : (
        <>
          <Hero label="운전 개도" value={f(open.x * 100, 0)} unit="%" tone={open.x < 0.2 || open.x > 0.9 ? 'bad' : 'ok'}
            sub={open.x < 0.2 ? '닫힘 근처 — 너무 큰 밸브, 작은 움직임이 크게 흔들어요' : open.x > 0.9 ? '거의 다 열림 — 여유가 없어요' : '조절하기 좋은 자리'} testId="il-vs-open" />
          <Steps steps={open.steps} />
        </>
      )}
      <p className="muted small">미국 단위 확인: Cv 10 밸브, 물, 16 psi → {f(gpmFromCv(10, 16, 1), 0)} gpm ≈ {f(40 * L_PER_GAL, 0)} L/min (Kv ≈ {KV_PER_CV} Cv).</p>
    </section>
  );
}

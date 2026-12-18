// 탭 — 마노미터(FL02): 계기 액·위쪽 유체·눈금(U자·경사)으로 압력 차, 그리고 탱크 바닥 압력 ↔ 수위.
import { useState } from 'react';
import { fx, level, manometer } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Select, Steps, useDraft } from './ui';

const LIQ = [
  { v: 'water', label: '물 (1,000 kg/m³)', rho: 1000 },
  { v: 'hg', label: '수은 (비중 13.6)', rho: 13600 },
  { v: 'oil', label: '계기용 기름 (비중 0.8 가정)', rho: 800 },
  { v: 'custom', label: '직접 넣기', rho: NaN },
] as const;
const UP = [
  { v: 'air', label: '공기 (무게 무시)', rho: 0 },
  { v: 'water', label: '물 (1,000 kg/m³)', rho: 1000 },
  { v: 'custom', label: '직접 넣기', rho: NaN },
] as const;
type LiqId = (typeof LIQ)[number]['v'];
type UpId = (typeof UP)[number]['v'];

export default function TabMano() {
  const [liq, setLiq] = useState<LiqId>('hg');
  const [up, setUp] = useState<UpId>('water');
  const [incl, setIncl] = useState(false);
  const s = useDraft({ L: 100, th: 30, rm: 13600, rf: 1000 });
  const rhoM = liq === 'custom' ? s.n.rm : LIQ.find((x) => x.v === liq)!.rho;
  const rhoF = up === 'custom' ? s.n.rf : UP.find((x) => x.v === up)!.rho;
  const r = manometer(rhoM, rhoF, s.n.L / 1000, incl ? s.n.th : 90);

  return (
    <>
      <Sec id="fl-m-h" title="마노미터 — 액주 차로 압력 차">
        <Presets items={[
          { label: '수은–물 100 mm', sub: 'FL02 풀이 ① → 12.4 kPa', on: () => { setLiq('hg'); setUp('water'); setIncl(false); s.load({ L: 100 }); } },
          { label: '경사 30°, 40 mm 물', sub: 'FL02 풀이 ① → 196 Pa', on: () => { setLiq('water'); setUp('air'); setIncl(true); s.load({ L: 40, th: 30 }); } },
          { label: '물 15.3 mm', sub: 'FL02 → 약 −150 Pa 부압', on: () => { setLiq('water'); setUp('air'); setIncl(false); s.load({ L: 15.3 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>계기</legend>
          <Select id="fl-m-liq" label="계기 속 액체" value={liq} onChange={setLiq} options={LIQ} />
          {liq === 'custom' && <NumField id="fl-m-rm" label="계기 액 밀도" unit="kg/m³" value={s.d.rm} onChange={s.set('rm')} />}
          <Select id="fl-m-up" label="액 위에 닿은 유체(재는 쪽)" value={up} onChange={setUp} options={UP} />
          {up === 'custom' && <NumField id="fl-m-rf" label="위쪽 유체 밀도" unit="kg/m³" value={s.d.rf} onChange={s.set('rf')} />}
          <Seg label="관 모양" value={incl ? 'i' : 'u'} onChange={(v) => setIncl(v === 'i')} options={[{ v: 'u', label: '세운 U자' }, { v: 'i', label: '경사관' }]} />
          <div className="conv-row2">
            <NumField id="fl-m-l" label={incl ? '관을 따라 읽은 길이' : '두 액면의 높이 차'} unit="mm" value={s.d.L} onChange={s.set('L')} />
            {incl && <NumField id="fl-m-th" label="기울기 θ (수평에서)" unit="°" value={s.d.th} onChange={s.set('th')} />}
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <UTube readMm={s.n.L} hMm={r.h * 1000} incl={incl} theta={s.n.th} heavy={rhoM > 5000} />
            <Hero label="압력 차 ΔP" value={fx(r.dP, 1)} unit="Pa" testId="fl-m-dp" sub={`${fx(r.dP / 1000, 3)} kPa · ${fx(r.mmAq, 1)} mmH2O`} />
            <Steps steps={r.steps} formula={rhoF > 0 ? 'ΔP = (ρₘ − ρ) g h' : 'ΔP = ρₘ g h'} />
            {rhoF > 0 && <p className="muted small conv-hint">위쪽 물기둥을 빼지 않으면 {fx(rhoM / (rhoM - rhoF), 3)}배로 과대 — 시차 액주계 시험의 단골 함정(FL02).</p>}
          </>
        )}
      </Sec>
      <Level />
    </>
  );
}

function UTube({ readMm, hMm, incl, theta, heavy }: { readMm: number; hMm: number; incl: boolean; theta: number; heavy: boolean }) {
  const fill = heavy ? '#9ca3af' : '#93c5fd';
  if (incl) {
    const th = (Math.max(3, Math.min(90, theta)) * Math.PI) / 180;
    const Lp = 210, x0 = 70, y0 = 150, x1 = x0 + Lp * Math.cos(th), y1 = y0 - Lp * Math.sin(th);
    const fr = 0.7; // 그림은 모양만 — 숫자는 글자로
    const xm = x0 + Lp * fr * Math.cos(th), ym = y0 - Lp * fr * Math.sin(th);
    return (
      <figure className="fl-fig">
        <svg viewBox="0 0 340 170" role="img" aria-label={`경사관: 관을 따라 ${fx(readMm, 1)} mm, 세로 높이 ${fx(hMm, 2)} mm`}>
          <rect x="20" y="120" width="50" height="40" fill="#eef2f7" stroke="#1f2937" />
          <rect x="21" y="140" width="48" height="19" fill={fill} />
          <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#1f2937" strokeWidth="9" strokeLinecap="round" />
          <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <line x1={x0} y1={y0} x2={xm} y2={ym} stroke={fill} strokeWidth="5" />
          <line x1={xm} y1={ym} x2={xm} y2={y0} stroke="#6d28d9" strokeDasharray="4 3" />
          <line x1={x0} y1={y0} x2={xm} y2={y0} stroke="#6d28d9" strokeDasharray="4 3" />
          <text x={xm + 4} y={(ym + y0) / 2} fontSize="12" fill="#6d28d9" fontWeight="700">h = {fx(hMm, 1)} mm</text>
          <text x={(x0 + xm) / 2 - 14} y={(y0 + ym) / 2 - 12} textAnchor="end" fontSize="12" fill="#1f2937">L = {fx(readMm, 1)} mm</text>
          <text x={x0 + 34} y={y0 - 4} fontSize="11" fill="#5b6472">θ = {fx(theta, 0)}°</text>
        </svg>
        <figcaption className="muted small">경사관은 같은 높이 차를 길게 늘여 읽어요 — 작은 부압(수십 Pa)을 정밀하게 볼 때 써요.</figcaption>
      </figure>
    );
  }
  const d = Math.min(55, Math.max(4, readMm / 4));
  const base = 95;
  return (
    <figure className="fl-fig">
      <svg viewBox="0 0 340 170" role="img" aria-label={`U자관: 오른쪽 액면이 ${fx(readMm, 1)} mm 높다`}>
        <path d="M120,10 V140 a30,30 0 0 0 60,0 V10 M140,10 V140 a10,10 0 0 0 20,0 V10" fill="none" stroke="#1f2937" strokeWidth="2" />
        <path d={`M121,${base + d / 2} V140 a29,29 0 0 0 58,0 V${base - d / 2} H161 V140 a11,11 0 0 1 -22,0 V${base + d / 2} Z`} fill={fill} />
        <line x1="185" x2="240" y1={base - d / 2} y2={base - d / 2} stroke="#6d28d9" strokeDasharray="4 3" />
        <line x1="115" x2="240" y1={base + d / 2} y2={base + d / 2} stroke="#6d28d9" strokeDasharray="4 3" />
        <line x1="232" x2="232" y1={base - d / 2} y2={base + d / 2} stroke="#6d28d9" strokeWidth="2" />
        <text x="238" y={base + 4} fontSize="12" fill="#6d28d9" fontWeight="700">{fx(readMm, 1)} mm</text>
        <text x="130" y="8" textAnchor="middle" fontSize="11" fill="#1f2937">P₁ ↓</text>
        <text x="170" y="8" textAnchor="middle" fontSize="11" fill="#1f2937">P₂</text>
        <text x="40" y="60" fontSize="11" fill="#5b6472">압력이 큰 쪽이</text>
        <text x="40" y="75" fontSize="11" fill="#5b6472">액면을 누른다</text>
      </svg>
    </figure>
  );
}

function Level() {
  const [dir, setDir] = useState<'p2h' | 'h2p'>('p2h');
  const s = useDraft({ v: 19.6, sg: 1 });
  const r = level(dir, s.n.v, s.n.sg);
  return (
    <Sec id="fl-lv-h" title="탱크 바닥 압력 ↔ 수위 (P = ρgh)">
      <Presets items={[
        { label: '19.6 kPa, 물', sub: 'FL02 q1 → 2.0 m', on: () => { setDir('p2h'); s.load({ v: 19.6, sg: 1 }); } },
        { label: '19.6 kPa, 비중 1.25', sub: 'FL02 밀도 보정 → 1.60 m', on: () => { setDir('p2h'); s.load({ v: 19.6, sg: 1.25 }); } },
        { label: '물 10 m', sub: 'FL02 → 약 98 kPa', on: () => { setDir('h2p'); s.load({ v: 10, sg: 1 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>무엇을 아나요</legend>
        <Seg label="계산 방향" value={dir} onChange={setDir} options={[{ v: 'p2h', label: '압력 → 수위' }, { v: 'h2p', label: '수위 → 압력' }]} />
        <div className="conv-row2">
          <NumField id="fl-lv-v" label={dir === 'p2h' ? '바닥 압력(게이지)' : '수위'} unit={dir === 'p2h' ? 'kPa' : 'm'} value={s.d.v} onChange={s.set('v')} />
          <NumField id="fl-lv-sg" label="액 비중" unit="" value={s.d.sg} onChange={s.set('sg')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Out items={dir === 'p2h' ? [{ k: '수위', v: fx(r.h, 3), u: 'm', id: 'fl-lv-h' }] : [{ k: '바닥 압력', v: fx(r.P, 2), u: 'kPa', id: 'fl-lv-p' }]} />
          <Steps steps={r.steps} />
          <p className="muted small conv-hint">레벨 계기를 물(비중 1)로 설정해 두고 비중 1.25 약액을 담으면 실제 2.0 m 를 2.5 m 로 읽어요(FL02·IN09).</p>
        </>
      )}
    </Sec>
  );
}

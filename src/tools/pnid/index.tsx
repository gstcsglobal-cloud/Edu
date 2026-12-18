// 인터랙티브 P&ID — 앱의 «장비 지도». 가상 Burn-Wet 스크러버 한 장을 눌러 보며 장비·계기·인터록과 레슨을 잇는다.
// 글·태그·레슨 연결은 map.ts 한 곳, 그림은 PnidSvg.tsx, 자리는 geom.ts.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta, lessonSubject } from '../../content/load';
import { Sheet } from '../../components/Sheet';
import { FLOW, ITEMS, LAYERS, SECTIONS, STUDY, itemById, type LayerId, type MapItem } from './map';
import { BOXES, VIEW_W } from './geom';
import { PnidSvg } from './PnidSvg';
import './pnid.css';

export const meta: ToolMeta = { title: '인터랙티브 P&ID — 장비 지도', back: '#/s/draw', kicker: '도면 읽기' };

type Zoom = 'fit' | 'mid' | 'big';
const ZOOM: Record<Zoom, { label: string; px: number | '100%' }> = {
  fit: { label: '한눈에', px: '100%' },
  mid: { label: '보통', px: 760 },
  big: { label: '크게', px: 1000 },
};

const layerLabel = (l: LayerId) => LAYERS.find((x) => x.id === l)?.label ?? l;
const sectionLabel = (s: string) => SECTIONS.find((x) => x.id === s)?.label ?? s;

export default function PnidTool() {
  const [visible, setVisible] = useState<Set<LayerId>>(() => new Set(LAYERS.map((l) => l.id)));
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<'look' | 'flow'>('look');
  const [step, setStep] = useState(0);
  const [zoom, setZoom] = useState<Zoom>('mid');
  const wrapRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<string | null>(null);

  const flowMode = mode === 'flow';
  const cur = FLOW[step];
  const focus = flowMode ? cur.ids : [];

  // 흐름 따라가기 — 그 걸음이 보이도록 가로로 옮기고, 공정 층은 켠다(가스 길이 숨어 있으면 따라갈 수 없다).
  useEffect(() => {
    if (!flowMode) return;
    setVisible((v) => (v.has('proc') ? v : new Set([...v, 'proc'])));
    const wrap = wrapRef.current;
    const b = BOXES[cur.ids[0]];
    if (!wrap || !b || zoom === 'fit') return;
    const scale = (ZOOM[zoom].px as number) / VIEW_W;
    const cx = (b[0] + b[2] / 2) * scale;
    const left = Math.max(0, cx - wrap.clientWidth / 2);
    if (typeof wrap.scrollTo === 'function') wrap.scrollTo({ left, behavior: 'smooth' });
    else wrap.scrollLeft = left;
  }, [flowMode, step, zoom, cur.ids]);

  const pick = useCallback((id: string) => { lastFocus.current = id; setSelected(id); }, []);
  const close = useCallback(() => {
    setSelected(null);
    const id = lastFocus.current;
    // 닫으면 누른 자리로 초점을 돌려준다(키보드·화면 읽기)
    if (id) requestAnimationFrame(() => wrapRef.current?.querySelector<SVGGElement>(`[data-id="${CSS.escape(id)}"]`)?.focus());
  }, []);

  // 흐름 따라가기를 켜면 그림이 화면에 오도록 내려 준다(걸음 판은 그림 아래에 붙어 따라온다)
  const startFlow = () => {
    setMode('flow'); setSelected(null);
    requestAnimationFrame(() => {
      const w = wrapRef.current;
      if (w) window.scrollTo({ top: Math.max(0, w.getBoundingClientRect().top + window.scrollY - 70), behavior: 'smooth' });
    });
  };

  const toggle = (l: LayerId) => setVisible((v) => {
    const n = new Set(v);
    if (n.has(l)) n.delete(l); else n.add(l);
    return n;
  });

  const item = selected ? itemById(selected) : undefined;
  const hiddenCount = LAYERS.length - visible.size;

  return (
    <div className="pn">
      <p className="muted small pn-intro">가상 연소–습식(Burn-Wet) 스크러버 한 장이에요. 장비·밸브·계기·인터록을 누르면 «무엇인지 · 무엇이 잘못될 수 있는지 · 어느 레슨을 보면 되는지»가 떠요.</p>

      <fieldset className="pn-box">
        <legend>층 보이기·숨기기</legend>
        <div className="pn-layers">
          {LAYERS.map((l) => (
            <button key={l.id} type="button" className={`pn-layer${visible.has(l.id) ? ' on' : ''}`} aria-pressed={visible.has(l.id)}
              onClick={() => toggle(l.id)} title={l.hint}>
              <span aria-hidden="true" className="pn-check">{visible.has(l.id) ? '✓' : ''}</span>{l.label}
            </button>
          ))}
        </div>
        {hiddenCount > 0 && <p className="small muted pn-tight">숨긴 층 {hiddenCount}개 — 그 층의 선·기호는 그림에서 빠지고 누를 수도 없어요.</p>}
      </fieldset>

      <div className="pn-row">
        <div className="seg" role="radiogroup" aria-label="보기 방식">
          <button type="button" role="radio" aria-checked={!flowMode} className={`seg-btn${!flowMode ? ' on' : ''}`} onClick={() => setMode('look')}>둘러보기</button>
          <button type="button" role="radio" aria-checked={flowMode} className={`seg-btn${flowMode ? ' on' : ''}`} onClick={startFlow}>흐름 따라가기</button>
        </div>
        <div className="seg" role="radiogroup" aria-label="그림 크기">
          {(Object.keys(ZOOM) as Zoom[]).map((z) => (
            <button key={z} type="button" role="radio" aria-checked={zoom === z} className={`seg-btn${zoom === z ? ' on' : ''}`} onClick={() => setZoom(z)}>{ZOOM[z].label}</button>
          ))}
        </div>
      </div>

      <div ref={wrapRef} className={`pn-wrap${zoom === 'fit' ? ' pn-fit' : ''}`} data-noswipe tabIndex={-1}>
        <PnidSvg visible={visible} selected={selected} focus={focus} step={cur.no} flowMode={flowMode}
          width={ZOOM[zoom].px} onPick={pick} />
      </div>
      {flowMode && (
        <section className="pn-flow" aria-label="흐름 따라가기 — 가스 길">
          <p className="pn-flow-head" aria-live="polite">
            <span className="pn-flow-no">{cur.no} / {FLOW.length}</span> <b>{cur.title}</b>
          </p>
          <p className="pn-flow-text">{cur.text}</p>
          <div className="pn-flow-chips">
            {cur.ids.map((id) => {
              const it = itemById(id)!;
              return <button key={id} type="button" className="pn-chip" onClick={() => pick(id)}>{it.tag ?? it.name} 자세히</button>;
            })}
          </div>
          <div className="pn-flow-btns">
            <button type="button" className="btn" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>← 이전</button>
            <button type="button" className="btn btn-primary" disabled={step === FLOW.length - 1} onClick={() => setStep((s) => s + 1)}>다음 →</button>
          </div>
        </section>
      )}

      {zoom !== 'fit' && !flowMode && <p className="small muted pn-tight">그림 안에서 옆으로 밀어 보세요. «한눈에»는 전체 모양, «크게»는 글자 읽기용이에요.</p>}
      {flowMode && <p className="small muted pn-tight">지금 걸음의 자리는 굵은 테두리, 가스 길 순서는 동그라미 번호(지금 걸음은 꽉 찬 큰 번호)예요.</p>}

      <label className="pn-find">
        <span className="small">목록에서 고르기</span>
        <select value="" onChange={(e) => { if (e.target.value) pick(e.target.value); }}>
          <option value="">— 장비·계기·인터록 고르기 —</option>
          {SECTIONS.map((s) => (
            <optgroup key={s.id} label={s.label}>
              {ITEMS.filter((it) => it.section === s.id).map((it) => (
                <option key={it.id} value={it.id}>{it.tag ? `${it.tag} ` : ''}{it.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <details className="pn-legend">
        <summary>기호 읽는 법</summary>
        <ul className="small">
          <li><b>굵은 실선</b> = 공정 배기가 지나는 주 배관 · <b>가는 실선</b> = 가스·물 공급선 · 화살표 = 흐름 방향</li>
          <li><b>파선</b> = 전기 신호(4–20 mA 등) · 짧은 가는 선 = 계기와 공정의 연결</li>
          <li><b>빈 원</b> = 현장 계기(위 글자 = 무엇을·어떻게, 아래 숫자 = 루프 번호) · <b>사각형 속 마름모</b> = PLC 안의 기능</li>
          <li><b>나비넥타이</b> = 밸브. 위의 네모 S = 솔레노이드 · 돔 = 공압 다이어프램 · T 자 = 손잡이</li>
          <li><b>FC</b> = 에너지를 잃으면 닫힘 · <b>FO</b> = 열림. (FO-305 의 FO 는 «유량 오리피스» 태그예요)</li>
          <li><b>마름모 I</b> = 인터록이 걸린 자리(이 지도의 약속). 무엇이 무엇을 멈추는지는 원인–결과 매트릭스가 정본</li>
          <li>둥근 다리(⌒) = 두 배관이 엇갈릴 뿐 이어지지 않음</li>
        </ul>
      </details>

      <p className="calc-note small"><b>이 지도의 전제.</b> 연습용 가상 P&ID 예요(DR13 의 PID-001 바탕). 실제 장비의 배치·태그·설정값·페일 위치와 다르고, 실제 판단은 그 장비의 P&ID·원인–결과 매트릭스·제조사 매뉴얼이 정본이에요. XV-010·XV-011·XV-009·HX-301·EF-501·SC-501·AT-601 은 레슨 도면에 없어 이 지도에서 더한 태그예요(설명 판에 ★).</p>

      <section className="pn-study" aria-labelledby="pn-study-h">
        <h3 id="pn-study-h">구역별 학습 순서</h3>
        <p className="small muted pn-tight">한 구역을 이해하려면 위에서부터 차례로 읽어요. 과목을 넘나들어요.</p>
        <ol className="pn-sections">
          {STUDY.map((row) => (
            <li key={row.section}>
              <p className="pn-sec-title"><b>{sectionLabel(row.section)}</b> <span className="small muted">— {row.why}</span></p>
              <ol className="pn-lessons">
                {row.lessons.map((id) => <LessonLink key={id} id={id} />)}
              </ol>
            </li>
          ))}
        </ol>
      </section>

      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          {['DR12', 'DR13', 'SE08', 'DR14', 'SF10', 'IN19'].map((id) => {
            const m = getLessonMeta(id);
            if (!m) return null;
            return (
              <a key={id} className="tool-tile" href={`#/lesson/${id}`}>
                <span className="tool-ico" aria-hidden="true">{id.replace(/\d+$/, '')}</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>

      {item && <ItemSheet item={item} onClose={close} />}
    </div>
  );
}

function LessonLink({ id }: { id: string }) {
  const m = getLessonMeta(id);
  if (!m) return null;
  const s = lessonSubject(id);
  return (
    <li>
      <a href={`#/lesson/${id}`} className="pn-lesson">
        <span className="pn-lid">{id}</span>
        <span className="pn-ltitle">{m.title}{s && <span className="small muted"> · {s.title}</span>}</span>
      </a>
    </li>
  );
}

function ItemSheet({ item, onClose }: { item: MapItem; onClose: () => void }) {
  const title = `${item.tag ? `${item.tag} ` : ''}${item.name}`;
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="small muted pn-tight">{layerLabel(item.layer)} 층 · {sectionLabel(item.section)}{item.extra ? ' · ★ 이 지도에서 더한 연습용 태그' : ''}</p>
      <dl className="pn-facts">
        <div><dt>무엇</dt><dd>{item.what}</dd></div>
        <div><dt>잘못되면</dt><dd>{item.wrong}</dd></div>
        {item.fail && (
          <div><dt>페일 위치</dt><dd><b>{item.fail}</b> — {item.fail === 'FC' ? '신호·공기·전기를 잃으면 닫혀요.' : '신호·공기·전기를 잃으면 열려요.'}</dd></div>
        )}
        {item.cause && (
          <div><dt>원인 → 결과</dt><dd>{item.cause} → {item.effect}</dd></div>
        )}
      </dl>
      {item.cause && <p className="small muted">연습용 요약이에요. 실제 동작·설정값은 원인–결과 매트릭스와 제조사 매뉴얼이 정본이고, 인터록은 우회하지 않아요.</p>}
      <p className="tools-head pn-sheet-h">관련 레슨 — 이 순서로</p>
      <ol className="pn-lessons">
        {item.lessons.map((id) => <LessonLink key={id} id={id} />)}
      </ol>
    </Sheet>
  );
}

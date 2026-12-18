// 전기 계산기 묶음 — 화면만. 계산·판정·풀이 문장은 elec.ts 한 곳.
// 탭은 주소 세 번째 조각으로 바로 열 수 있다: #/tool/elecalc/vdrop (App 의 parseHash 는 parts[1] 만 도구 id 로 쓰고 뒤는 무시한다).
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise } from './ui';
import TabOhm from './TabOhm';
import TabNet from './TabNet';
import TabPower from './TabPower';
import TabVdrop from './TabVdrop';
import TabMotor from './TabMotor';
import './elecalc.css';

export const meta: ToolMeta = { title: '전기 계산기', back: '#/s/elec', kicker: '전기·제어' };

type TabId = 'ohm' | 'net' | 'power' | 'vdrop' | 'motor';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'ohm', label: '옴·전력', lessons: ['EL02', 'EL04'] },
  { id: 'net', label: '직렬·병렬', lessons: ['EL03'] },
  { id: 'power', label: '역률', lessons: ['EL11', 'EL12'] },
  { id: 'vdrop', label: '전압 강하', lessons: ['EL28', 'EL02'] },
  { id: 'motor', label: '전동기', lessons: ['EL15', 'EL16', 'EL17'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.replace(/^#\/?/, '').split('/')[2];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  ohm: '저항은 그대로(온도·전압에 따라 안 변하는 선형 저항)라고 봐요. 교류에서 P = V × I 는 역률 1(히터·백열등)일 때만 맞아요. 전선 저항은 ρL/A 로 낸 값이라 꼬임선의 실제 도체 저항표(IEC 60228)보다 조금 작아요.',
  net: '이상적인 저항과 전원(전원 내부 저항 0)이라고 봐요. 계기를 대면 그 입력 저항이 회로에 붙어 값이 달라질 수 있어요(EL03 부하 효과).',
  power: '전압·전류가 깨끗한 사인파이고, 부하는 지상(전류가 늦는), 3상은 평형이라고 봐요. 3상의 V 는 선간 전압이에요. 인버터·SMPS 처럼 일그러진 전류의 낮은 역률은 콘덴서로 고쳐지지 않아요(EL11 전문).',
  vdrop: '간이식은 표준 연동선(도전율 97 %)·역률 1 로 본 시험용 어림, 정밀식은 R·X 를 넣은 근사예요(송·수전 전압의 각 차이는 무시). 허용 전류 Iz 는 규정 표에서 설치 조건대로 찾아 넣어요 — 이 도구는 표를 담지 않아요. 한도와 배수는 EL28 이 적은 KEC·IEC 값 그대로이고, 조건·예외는 시행 시점 원문을 확인해요.',
  motor: '3상 유도 전동기의 명판 값 기준이에요. 토크는 축 출력 ÷ 실제 각속도. 인버터 회전수는 동기 속도(실제는 슬립만큼 조금 낮음)이고, 동력 ∝ 회전수³ 은 원심 팬·펌프의 이상적 상사 법칙(절감의 상한)이에요. 기동 배수·토크는 예시 값 — 명판·제조사 자료로 바꿔 넣어요.',
};

export default function ElecCalc() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'ohm');

  // 같은 도구 안에서 다른 탭 주소로 오면(링크) 탭만 바꾼다
  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    // 주소만 맞춰 둔다(hashchange 를 일으키지 않아 화면이 맨 위로 튀지 않는다)
    history.replaceState(history.state, '', `#/tool/elecalc/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv ec" data-noswipe>
      <div className="ec-tabs" role="tablist" aria-label="계산 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`ec-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="ec-panel"
            className={`ec-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="ec-panel" role="tabpanel" aria-labelledby={`ec-tab-${tab}`} className="ec-panel">
        {tab === 'ohm' && <TabOhm />}
        {tab === 'net' && <TabNet />}
        {tab === 'power' && <TabPower />}
        {tab === 'vdrop' && <TabVdrop />}
        {tab === 'motor' && <TabMotor />}
      </div>

      <Premise>{PREMISE[tab]}</Premise>

      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          {cur.lessons.map((id) => {
            const m = getLessonMeta(id);
            if (!m) return null;
            return (
              <a key={id} className="tool-tile" href={`#/lesson/${id}`}>
                <span className="tool-ico" aria-hidden="true">EL</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}

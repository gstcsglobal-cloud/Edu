// 도면·측정 연습장 — 도면 읽기(DR)와 측정(MD24)의 «손으로 해 보는» 연습 묶음. 계산·판정은 탭마다 .ts 모듈 한 곳.
// 탭은 주소 세 번째 조각으로 바로 연다: #/tool/drawlab/section (App 은 parts[1] 만 도구 id 로 쓰고 뒤는 무시).
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise } from './ui';
import TabProj from './TabProj';
import TabSection from './TabSection';
import TabDims from './TabDims';
import TabGdt from './TabGdt';
import TabSymbols from './TabSymbols';
import TabSld from './TabSld';
import TabGauge from './TabGauge';
import TabAssy from './TabAssy';
import TabSignal from './TabSignal';
import TabRedline from './TabRedline';
import './drawlab.css';

export const meta: ToolMeta = { title: '도면·측정 연습', back: '#/s/draw', kicker: '도면 읽기' };

type TabId = 'proj' | 'section' | 'dims' | 'gdt' | 'symbols' | 'assy' | 'signal' | 'sld' | 'redline' | 'gauge';
const TABS: readonly { id: TabId; label: string; lessons: string[]; tools?: { href: string; name: string }[] }[] = [
  { id: 'proj', label: '투상 퍼즐', lessons: ['DR01'] },
  { id: 'section', label: '단면 자르기', lessons: ['DR02', 'DR01'] },
  { id: 'dims', label: '치수 읽기', lessons: ['DR03', 'DR04'], tools: [{ href: '#/tool/fits', name: '끼워맞춤 계산기(공차 해독)' }] },
  { id: 'gdt', label: '기하 공차', lessons: ['DR05', 'DR04'], tools: [{ href: '#/tool/fits', name: '끼워맞춤 계산기' }] },
  { id: 'symbols', label: '기호 사전', lessons: ['DR06', 'DR08', 'DR11', 'DR01', 'DR02'], tools: [{ href: '#/tool/ladder', name: '래더 시뮬레이터(DR09)' }, { href: '#/tool/pnid', name: '인터랙티브 P&ID(DR12–13)' }] },
  { id: 'assy', label: '조립도·부품표', lessons: ['DR07', 'DR02'] },
  { id: 'signal', label: '신호 경로', lessons: ['DR10', 'DR09'], tools: [{ href: '#/tool/ma420', name: '4–20 mA 환산기(루프 전류 → 값)' }] },
  { id: 'sld', label: '단선도', lessons: ['DR11'], tools: [{ href: '#/tool/elecalc/power', name: '전기 계산기 — 3상 전류' }] },
  { id: 'redline', label: '레드라인', lessons: ['DR14', 'DR10', 'DR07'], tools: [{ href: '#/tool/units', name: '단위 변환기' }, { href: '#/tool/pnid', name: '인터랙티브 P&ID(DR12–13)' }] },
  { id: 'gauge', label: '버니어·마이크로', lessons: ['MD24', 'MD23'], tools: [{ href: '#/tool/fits', name: '끼워맞춤 계산기(한계 치수)' }] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.replace(/^#\/?/, '').split('/')[2];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  proj: '정육면체 블록으로 만든 가상 부품이에요. 보기 그림은 손으로 그린 게 아니라 블록 모형에서 계산했어요 — 보이는 모서리는 굵은 실선, 가려진 모서리는 파선, 겹치면 외형선이 이겨요(DR01). 곡면·중심선은 다루지 않아요.',
  section: '부품은 상자와 세운 원기둥으로만 만든 가상 모형이에요. 단면도에는 잘린 면(해칭)만 그리고, 잘린 면 뒤로 보이는 모서리는 생략했어요. 볼트를 해칭하지 않는 것은 KS 기계 제도의 약속(축·핀·볼트·키·리브)이에요.',
  dims: '1 inch = 25.4 mm 는 정의값이라 정확해요. 공차 누적은 «최악의 경우» 단순 합이에요(통계적 합은 MD23). 척도와 상관없이 치수 숫자는 실물 크기예요.',
  gdt: '기호 14가지와 무리 나눔은 ISO 1101(레슨 DR05)대로예요. 해석은 기본 뜻만 — ISO 와 ASME 는 크기·모양의 관계(독립 원칙/규칙 1) 등 해석이 다를 수 있으니 표제란의 적용 규격과 판을 먼저 확인해요. 보너스 공차는 Ⓜ 이 붙은 경우만이에요.',
  symbols: '레슨에서 배운 기호만, 레슨의 뜻 그대로 모았어요. 실제 도면은 회사·판마다 모양이 조금씩 달라요 — 정본은 그 도면 묶음의 범례(LEGEND)예요.',
  sld: '레슨 DR11 의 가상 단선도예요(실제 설비 값 아님). 전류는 평형 3상, 역률·효율을 따로 넣지 않은 피상 전력 기준이에요. 실제 잠금 지점과 순서는 사이트 LOTO 절차서가 정하고, 잠근 뒤엔 검전으로 확인해요.',
  assy: '일반적인 수동 볼 밸브를 단순하게 그린 가상 조립도예요(특정 제품·실제 치수 아님). 풍선·부품표·표제란·개정 표시의 약속은 DR07 그대로 — 부품표는 표제란 위라 아래에서 위로 번호를 매겼어요. 단면은 잘린 몸체·엔드 캡·볼·시트만 해칭하고, 스템(축)·볼트·너트는 길이 방향으로 해칭하지 않는 약속(DR02)대로 그렸어요. 가스켓 같은 작은 부품은 뺐어요. 실제 주문은 그 도면의 최신 판·관리본 부품표로 해요.',
  signal: '가상 배선도예요. PT-101 의 길(W-101 → X2:5·X2:6 → 아날로그 입력 3번 채널)과 W-300 케이블 목록 줄은 레슨 DR10 그대로, 나머지 단자·채널 배치는 연습용이에요. 전선 번호는 «같은 점이면 같은 번호»(전위 번호) 방식 하나만 썼어요 — 실제 도면은 회사마다 규칙이 달라 첫 장의 범례가 정본이에요. 2선식 루프 전원·차폐 접지 단자는 그리지 않았어요.',
  redline: '레슨 DR14 현장 카드(P-301 토출 순서 반대)를 본뜬 연습용 도면 조각이에요. 표시 약속(더한 것 빨강 · 없앤 것 한 줄로 긋기 · 구름 + 번호 · 날짜·직무·도번·개정·확인 방법)은 DR14 그대로이고, 세부는 사이트 규칙이 정본이에요(초록으로 지우는 회사도 있어요). 1 psi = 6.895 kPa, 대기압 101.325 kPa, 1 inch = 25.4 mm(정의값).',
  gauge: '버니어 0.05 mm(아들자 20 칸 = 39 mm)·0.02 mm(50 칸 = 49 mm), 마이크로미터 0.01 mm(피치 0.5 ÷ 50 칸) — MD24 그대로예요. 연습용 눈금은 언제나 선 하나가 딱 맞게 그렸어요. 실제로는 영점·측정력(래칫)·온도(20 °C 기준)·시차를 먼저 챙겨요.',
};

export default function DrawLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'proj');

  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    history.replaceState(history.state, '', `#/tool/drawlab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv dl" data-noswipe>
      <div className="dl-tabs" role="tablist" aria-label="연습 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`dl-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="dl-panel"
            className={`dl-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="dl-panel" role="tabpanel" aria-labelledby={`dl-tab-${tab}`} className="dl-panel">
        {tab === 'proj' && <TabProj />}
        {tab === 'section' && <TabSection />}
        {tab === 'dims' && <TabDims />}
        {tab === 'gdt' && <TabGdt />}
        {tab === 'symbols' && <TabSymbols />}
        {tab === 'assy' && <TabAssy />}
        {tab === 'signal' && <TabSignal />}
        {tab === 'sld' && <TabSld />}
        {tab === 'redline' && <TabRedline />}
        {tab === 'gauge' && <TabGauge />}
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
                <span className="tool-ico" aria-hidden="true">{id.slice(0, 2)}</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
          {cur.tools?.map((t) => (
            <a key={t.href} className="tool-tile" href={t.href}>
              <span className="tool-ico" aria-hidden="true">🛠</span>
              <span className="tool-name">{t.name}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

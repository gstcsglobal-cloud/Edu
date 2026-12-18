// 보전 실험실 — 화면만. 계산·채점은 rel.ts·weibull.ts·interval.ts·rop.ts·pareto.ts·fmea.ts·spectrum.ts·thermal.ts·games.ts.
// 탭은 주소 세 번째 조각으로 바로 열 수 있다: #/tool/mntlab/weibull
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise, SeeAlso } from './ui';
import TabRel from './TabRel';
import TabWeibull from './TabWeibull';
import TabInterval from './TabInterval';
import TabRop from './TabRop';
import TabPareto from './TabPareto';
import TabFmea from './TabFmea';
import TabSpectrum from './TabSpectrum';
import TabThermal from './TabThermal';
import { TabSort, TabOrder } from './TabGames';
import './mntlab.css';

export const meta: ToolMeta = { title: '보전 실험실', back: '#/s/maint', kicker: '설비 보전·신뢰성' };

type TabId = 'sort' | 'rel' | 'weibull' | 'fmea' | 'spectrum' | 'thermal' | 'order' | 'interval' | 'rop' | 'pareto';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'rel', label: '신뢰성 지표', lessons: ['MN02', 'MN12'] },
  { id: 'weibull', label: '와이블', lessons: ['MN03'] },
  { id: 'interval', label: '교체 주기', lessons: ['MN10', 'MN03'] },
  { id: 'rop', label: '재주문점', lessons: ['MN11'] },
  { id: 'pareto', label: '파레토', lessons: ['MN12'] },
  { id: 'fmea', label: 'FMEA', lessons: ['MN04'] },
  { id: 'spectrum', label: '스펙트럼 퀴즈', lessons: ['MN05'] },
  { id: 'thermal', label: '열화상 퀴즈', lessons: ['MN07'] },
  { id: 'sort', label: '방식 분류', lessons: ['MN01'] },
  { id: 'order', label: '순서 맞추기', lessons: ['MN08', 'MN05', 'MN07', 'MN09', 'MN13'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.split('/')[3];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  rel: 'MTBF·MTTR·A 는 «시간 합 ÷ 건수» 정의라 분포와 상관없어요. λ = 1/MTBF 와 R(t) = e^(−t/MTBF) 만 일정 고장률(지수 분포)을 가정해요. 직렬·병렬은 부품끼리 독립이라고 봐요 — 실제로는 공통 원인 고장이 있어 이중화 효과가 줄어요(아래 β 계산). 고장이 몇 건뿐이면 MTBF 가 한 건에 두 배씩 흔들려요.',
  weibull: '2모수 와이블(위치 모수 0), 메디안 랭크는 베나드 근사 (i − 0.3)/(n + 0.4), 직선은 y 를 x 로 맞춘 최소제곱(레슨과 같은 방법)이에요. 검열은 존슨 수정 순위. 점이 5개 안팎이면 β 의 불확도가 커서 «1보다 크다/작다» 정도로만 읽어요. 점이 휘면 고장 모드가 섞였거나 3모수가 필요할 수 있어요.',
  interval: '실선은 레슨 식(최소 수리 주기 교체: 고장 나면 그 자리만 고쳐 쓰다가 주기 T 마다 새것), 점선은 연령 교체(고장 나면 새것으로 바꾸고 나이를 0으로)를 심프슨 적분으로 푼 값이에요. 비용은 연습용 가상값 — Cf 에는 정지 손실을 넣어요. η·β 는 같은 부품의 실제 이력(와이블 탭)에서 가져와야 의미가 있어요.',
  rop: '소비가 서로 독립인 드문 사건(포아송)이라고 봐요 — 한 번에 여러 개 쓰거나 계절을 타면 맞지 않아요. 정규 근사의 z 는 레슨 관례(95 % = 1.65)를 써요. 리드 타임 흔들림은 정규 근사에만 넣었어요. 한 주 = 1/52 년.',
  pareto: '같은 이름끼리 모아요(띄어쓰기·표기가 다르면 다른 종류로 세요 — 기록 양식을 먼저 맞추세요). 누적 80 % 는 관례적 기준일 뿐이에요. 대당 비교의 흔들림 ±√n 은 고장이 서로 독립인 포아송 가정의 어림이에요.',
  fmea: '점수 척도와 «먼저 볼 심각도(9 이상)»는 연습용 예시예요 — 사이트·고객 기준이 우선. RPN 은 순위 도구일 뿐, 숫자 크기 자체(168 이 96 의 1.75배 위험)는 뜻이 없어요. 표는 이 브라우저 저장소에만 있어요(지우면 사라져요).',
  spectrum: '그림은 레슨 표의 «큰 막대 → 첫 후보» 규칙으로 만든 연습용 가상 스펙트럼이에요(실제 FFT 아님). 실제 기계는 여러 원인이 겹치고, 판정은 위상·엔벨로프·추세와 제조사·사이트 기준으로 확인해요. 구역은 ISO 10816-1 부록의 소형 기계 일반 예시(0.71 / 1.8 / 4.5 mm/s)예요.',
  thermal: '그림은 연습용 가상 열화상이에요 — 색은 보조이고 숫자(Sp)가 정본이에요. 구간은 레슨이 옮긴 NETA 정비 시험 기준의 «같은 부품·비슷한 부하 비교» 예이고, 부하 보정 ×(I정격/I측정)² 는 어림이에요(냉각 때문에 지수를 2보다 작게 쓰기도 해요). 실제 판정은 사이트·제조사 기준.',
  sort: '정답은 MN01 의 예시 분류와 다른 레슨 문장에서 가져왔어요. 실제 방식은 설비·고장 이력·비용에 따라 달라지고, 정답이 둘인 부품은 둘 다 맞게 쳐요.',
  order: '순서는 레슨에 적힌 절차 그대로예요(같은 번호끼리는 레슨이 순서를 정하지 않은 묶음). 실제 작업은 사이트 절차·제조사 매뉴얼·작업 허가가 우선이고, 인터록 우회·통전 작업·불꽃 누설 시험은 하지 않아요.',
};

const SEE: Partial<Record<TabId, { href: string; label: string; sub: string }[]>> = {
  rel: [{ href: '#/tool/mathlab/hist', label: '히스토그램', sub: '수리 시간 분포 보기(MA22)' }],
  weibull: [{ href: '#/tool/mathlab/log', label: '로그 눈금', sub: '와이블 종이의 가로축(MA05)' }],
  spectrum: [
    { href: '#/tool/waves/harm', label: '파형 실험실 — 고조파 합성', sub: '봉우리를 더해 파형 만들기(MA21)' },
    { href: '#/tool/mechlab/vib', label: '기계 계산기 — 진동', sub: '고유 진동수·공진(MD25)' },
  ],
  order: [
    { href: '#/tool/mechlab/align', label: '기계 계산기 — 축 정렬', sub: '소프트 풋 → 평행·각도(MD16·MN08)' },
    { href: '#/tool/cases', label: '고장 분기 시뮬레이터', sub: '트러블슈팅을 처음부터 끝까지(MN13)' },
    { href: '#/tool/instlab/ph', label: '계측 실험실 — pH 교정', sub: '센서 PM(MN09)' },
  ],
  pareto: [{ href: '#/tool/cases', label: '고장 분기 시뮬레이터', sub: '파레토 1등을 사례로 풀기(MN13)' }],
};

export default function MntLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'rel');

  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    history.replaceState(history.state, '', `#/tool/mntlab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;
  const see = SEE[tab];

  return (
    <div className="conv mn" data-noswipe>
      <div className="mn-tabs" role="tablist" aria-label="도구 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`mn-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="mn-panel"
            className={`mn-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="mn-panel" role="tabpanel" aria-labelledby={`mn-tab-${tab}`} className="mn-panel">
        {tab === 'rel' && <TabRel />}
        {tab === 'weibull' && <TabWeibull />}
        {tab === 'interval' && <TabInterval />}
        {tab === 'rop' && <TabRop />}
        {tab === 'pareto' && <TabPareto />}
        {tab === 'fmea' && <TabFmea />}
        {tab === 'spectrum' && <TabSpectrum />}
        {tab === 'thermal' && <TabThermal />}
        {tab === 'sort' && <TabSort />}
        {tab === 'order' && <TabOrder />}
      </div>

      <Premise>{PREMISE[tab]}</Premise>

      {see && <SeeAlso items={see} />}

      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          {cur.lessons.map((id) => {
            const m = getLessonMeta(id);
            if (!m) return null;
            return (
              <a key={id} className="tool-tile" href={`#/lesson/${id}`}>
                <span className="tool-ico" aria-hidden="true">MN</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// 안전 실험실 — 안전(SF) 과목의 «도구:» 묶음. 화면만, 판정·계산·정답표는 탭마다 같은 이름의 .ts 한 곳.
// 탭은 주소 세 번째 조각으로 바로 연다: #/tool/safelab/loto (App 은 parts[1] 만 도구 id 로 쓰고 뒤는 무시한다).
// 줄걸이(SF09)·환기 시간(SF12)·덕트 희석(SF06)은 이미 있는 도구로 보낸다 — 아래 «함께 쓰는 도구».
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise, SeeAlso } from './ui';
import TabRisk from './TabRisk';
import TabLoto from './TabLoto';
import TabPpe from './TabPpe';
import TabOrder from './TabOrder';
import TabFlam from './TabFlam';
import TabHazop from './TabHazop';
import TabFta from './TabFta';
import TabRca from './TabRca';
import TabPermit from './TabPermit';
import TabAid from './TabAid';
import TabVerify from './TabVerify';
import TabDrill from './TabDrill';
import TabTbm from './TabTbm';
import { LEAK_DRILLS } from './leak';
import { EMERGENCY_DRILLS } from './emergency';
import './safelab.css';

export const meta: ToolMeta = { title: '안전 실험실', back: '#/s/safety', kicker: '안전' };

type TabId = 'risk' | 'loto' | 'ppe' | 'order' | 'flam' | 'hazop' | 'fta' | 'rca' | 'permit' | 'aid' | 'verify' | 'leak' | 'emergency' | 'tbm';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'risk', label: '위험성 평가', lessons: ['SF01', 'SF10'] },
  { id: 'loto', label: 'LOTO 지점', lessons: ['SF04', 'SF12'] },
  { id: 'ppe', label: '보호구 게임', lessons: ['SF03'] },
  { id: 'order', label: '순서 카드', lessons: ['SF05', 'SF04', 'SF14', 'SF11', 'SF15', 'SF16'] },
  { id: 'flam', label: '연소 범위', lessons: ['SF06', 'L25'] },
  { id: 'hazop', label: 'HAZOP 표', lessons: ['SF10'] },
  { id: 'fta', label: 'FTA 게이트', lessons: ['SF10', 'SF11'] },
  { id: 'rca', label: '5 Why·피시본', lessons: ['SF15', 'L35'] },
  { id: 'permit', label: '허가서', lessons: ['SF13', 'SF11'] },
  { id: 'aid', label: '응급 카드', lessons: ['SF08', 'SF14', 'SF07'] },
  { id: 'verify', label: '확인 경로', lessons: ['SF02'] },
  { id: 'leak', label: '누출 대응', lessons: ['SF07'] },
  { id: 'emergency', label: '비상 대응', lessons: ['SF14'] },
  { id: 'tbm', label: 'TBM 대본', lessons: ['SF16'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.split('/')[3];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  risk: '위험성 = 가능성 × 중대성(각 1~5). 잣대 문장과 등급 경계(1~4 낮음 · 5~9 보통 · 10~25 높음)는 SF01 이 든 예시이고, 실제는 사업장 기준표가 정해요. 곱셈은 «순서»를 곱한 것이라 진짜 양이 아니에요 — 그래서 중대성 5(사망)는 점수와 상관없이 따로 표시해요.',
  loto: '그림은 연습용 가상 스크러버(pnid 장비 지도와 같은 태그 + 이 연습에만 있는 수동 밸브·차단기)예요. 정답표는 SF04 현장·전문 카드와 SF01·SF12 탱크 진입에서 왔어요. 잔류 힘은 F = P × A(게이지압, 마찰·스프링 무시), 커패시터는 방전 저항으로 지수 감소한다고 봐요(V = V0·e^(−t/RC)).',
  ppe: '문제·정답은 SF03 그대로예요. APF(반면형 10 · 전면형 50 · 공기 호흡기 10,000)는 미국 OSHA 규정의 예, 산소 결핍 18 % 는 국내 기준(미국 OSHA 19.5 %), 정화통 색은 국내 고시(출제 시점 고시 확인), 장갑 등급은 EN ISO 374-1 이에요. 실험실 투과 시간은 새 장갑·정해진 온도 기준이라 실제는 더 빨라요.',
  order: '카드 글자는 레슨 본문의 단계 이름 그대로예요. 어떤 단계는 실제로 겹치거나(알리면서 비상 정지 누르기) 사이트마다 더 잘게 나뉘어요.',
  flam: '«불이 번지는 섬»은 L25 의 세 선(공기선·양론선·LOC선)과 표 값(교과서·NFPA = Zabetakis, 또는 IEC)으로 그린 직선 어림이에요 — 실제 경계는 곡선이고 온도·압력에 따라 달라요. 공기를 N2 로 묽힌 쪽만 다루고 산소 부화 쪽은 그리지 않아요. 퍼지 목표는 같은 직선 섬에서 나온 기하 값이라 실제 목표는 더 큰 여유를 둬요.',
  hazop: '가이드워드 일곱은 IEC 61882(SF10) 글자예요. «퀜치 유량 없음» 정답 줄은 SF10 현장 카드 그대로, «탱크 수위 감소»·«배기 부압 감소»는 장비 지도의 인터록(I-04·I-06) 설명에서 엮은 연습용이에요.',
  fta: '기본사건은 서로 독립이라고 봐요(곱하기). OR 정확식 1 − Π(1 − P), 어림 ΣP 는 작은 확률일 때만 가까워요. 사건 나무의 시작은 «빈도(/년)», 갈래는 «확률». SIL 범위는 저빈도 요구(IEC 61508·61511) — 구조 제약·체계적 능력은 숫자 밖이에요.',
  rca: '검사는 낱말로 찾는 어림이에요(«부주의»·«조심» 같은 말). 걸리지 않았다고 좋은 분석이라는 뜻은 아니에요 — 답마다 사실로 확인됐는지가 먼저예요. 저장은 이 기기의 브라우저에만 돼요.',
  permit: '%LEL → vol% 는 메탄 교정 계기, LFL 5.0 vol%(이 앱 기준, L25)로 계산해요 — IEC 4.4 로 교정한 계기면 값이 달라요. 반경 11 m 는 국내 규칙, 감시 30분은 미국 OSHA 1910.252 의 예. 바이패스 위험은 «요구 빈도 × 기간»의 어림이에요(SF11 풀이 ②).',
  verify: '카드 글자는 SF02 본문 그대로예요. 법령 숫자는 개정되므로 담지 않았고, «어느 층에 있나»를 보이려고 레슨이 예로 든 두 값(적정 공기·CO TWA)만 썼어요 — 출제·작업 시점 원문으로 확인해요.',
  leak: '상황·선택지는 SF07 본문(첫 1분 · 범프 테스트 · 경보 피로)에서만 엮은 가상 연습이에요. 분기 형식과 검사는 고장 분기 시뮬레이터(사례 엔진)를 그대로 써요. 경보 단계별 행동·대피로·연락처는 사이트가 정해요.',
  emergency: '상황·선택지는 SF14 본문(네 동사 · 대피·집결지 · 초기 진압의 한계 · 비상 샤워)에서만 엮은 가상 연습이에요. 세척 약 15분 이상은 일반 화학 물질의 원칙 — SDS 4번 항목·사이트 의료 절차가 정해요.',
  tbm: '마디는 SF16 의 TBM 항목(오늘 할 일·위험·대책·역할·비상·질문)과 위험 예지 4라운드의 «목표 설정», 작업별 위험·대책 글은 SF04·SF09·SF12·SF13·SF02 본문이에요. 목표 한 줄은 예시라 팀이 바꿔 써요. 저장은 이 기기의 브라우저에만 돼요.',
  aid: '카드는 레슨(SF07·SF08·SF12·SF14)이 적은 «첫 행동»의 원칙만 담았어요. 씻는 시간·겔 사용·약품·연락처는 SDS 4번 항목과 사이트 의료·비상 절차가 정해요.',
};

export default function SafeLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'risk');

  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    // 주소만 맞춘다(hashchange 를 일으키지 않아 화면이 맨 위로 튀지 않는다)
    history.replaceState(history.state, '', `#/tool/safelab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv sl" data-noswipe>
      <div className="sl-tabs" role="tablist" aria-label="안전 도구 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`sl-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="sl-panel"
            className={`sl-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="sl-panel" role="tabpanel" aria-labelledby={`sl-tab-${tab}`} className="sl-panel">
        {tab === 'risk' && <TabRisk />}
        {tab === 'loto' && <TabLoto />}
        {tab === 'ppe' && <TabPpe />}
        {tab === 'order' && <TabOrder />}
        {tab === 'flam' && <TabFlam />}
        {tab === 'hazop' && <TabHazop />}
        {tab === 'fta' && <TabFta />}
        {tab === 'rca' && <TabRca />}
        {tab === 'permit' && <TabPermit />}
        {tab === 'aid' && <TabAid />}
        {tab === 'verify' && <TabVerify />}
        {tab === 'leak' && <TabDrill key="leak" drills={LEAK_DRILLS} intro="실제 대피로·연락처·경보 단계별 행동은 사이트 비상 절차가 정해요. 이 분기는 SF07 의 «첫 1분» 생각 연습이에요." />}
        {tab === 'emergency' && <TabDrill key="emergency" drills={EMERGENCY_DRILLS} intro="실제 비상 연락처·대피 경로·장비 조작은 사이트 비상 대응 계획이 정해요. 이 분기는 SF14 의 «네 동사» 생각 연습이에요." />}
        {tab === 'tbm' && <TabTbm />}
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
                <span className="tool-ico" aria-hidden="true">{id.startsWith('SF') ? 'SF' : 'L'}</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="tools" aria-label="함께 쓰는 도구">
        <p className="tools-head">함께 쓰는 도구</p>
        <SeeAlso items={[
          { href: '#/tool/mathlab/vector', label: '줄걸이 각도–장력', sub: '벡터 탭(SF09 · MA14)' },
          { href: '#/tool/mathlab/purge', label: '환기·퍼지 시간', sub: '퍼지 탭(SF12 · MA11)' },
          { href: '#/tool/dilution', label: '희석·%LEL', sub: '덕트 희석 유량(SF06)' },
          { href: '#/tool/pnid', label: '장비 지도', sub: '가상 P&ID 의 태그·인터록(SF10 · SF11)' },
          { href: '#/tool/cases', label: '고장 분기 시뮬레이터', sub: '같은 분기 엔진의 고장 사례(MN13)' },
        ]} />
      </section>
    </div>
  );
}

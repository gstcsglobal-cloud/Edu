// 수학 실험실 — 기초 수학·물리(MA) 레슨의 «도구» 묶음. 화면만, 계산은 calc.ts·quiz.ts·dims.ts.
// 탭은 주소 세 번째 조각으로 바로 연다: #/tool/mathlab/purge (App 은 parts[1] 만 도구 id 로 쓴다).
// 단위 변환(MA02·MA19)·희석(MA03)·4–20 mA(MA07)·사인파(MA13·MA21)는 이미 있는 도구로 보낸다 — 여기서 다시 만들지 않는다.
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise } from './ui';
import TabGuess from './TabGuess';
import TabPower from './TabPower';
import TabLog from './TabLog';
import TabDims from './TabDims';
import TabLine from './TabLine';
import TabSqrt from './TabSqrt';
import TabInterp from './TabInterp';
import TabPurge from './TabPurge';
import TabTank from './TabTank';
import TabVector from './TabVector';
import TabTangent from './TabTangent';
import TabArea from './TabArea';
import TabSankey from './TabSankey';
import TabHist from './TabHist';
import './mathlab.css';

export const meta: ToolMeta = { title: '수학 실험실', back: '#/s/math', kicker: '기초 수학·물리' };

type TabId = 'guess' | 'power' | 'log' | 'dims' | 'line' | 'sqrt' | 'interp' | 'purge' | 'tank' | 'vector' | 'tangent' | 'area' | 'sankey' | 'hist';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'guess', label: '어림 퀴즈', lessons: ['MA01'] },
  { id: 'power', label: '거듭제곱', lessons: ['MA04'] },
  { id: 'log', label: '로그 눈금', lessons: ['MA05'] },
  { id: 'dims', label: '단위 퍼즐', lessons: ['MA06'] },
  { id: 'line', label: '직선 맞추기', lessons: ['MA08', 'MA10'] },
  { id: 'sqrt', label: '차압–유량', lessons: ['MA09'] },
  { id: 'interp', label: '보간', lessons: ['MA10'] },
  { id: 'purge', label: '퍼지', lessons: ['MA11', 'L34'] },
  { id: 'tank', label: '관·탱크', lessons: ['MA12'] },
  { id: 'vector', label: '벡터', lessons: ['MA14', 'SF09'] },
  { id: 'tangent', label: '접선', lessons: ['MA15'] },
  { id: 'area', label: '넓이 적산', lessons: ['MA16'] },
  { id: 'sankey', label: '에너지 흐름', lessons: ['MA18'] },
  { id: 'hist', label: '히스토그램', lessons: ['MA22'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.split('/')[3];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  guess: '보기는 참값의 1/1,000 ~ 1,000배 가운데 넷이에요 — 자릿수(0의 개수)만 맞히면 돼요. 문제 숫자는 레슨에서 쓰는 설명용 값이에요.',
  power: '«결과 ∝ 원인ⁿ» 이 딱 맞는 이상적인 경우예요. 팬 동력 ∝ N³ 은 같은 모양·같은 효율, 배관 저항이 유량²에 비례할 때만 맞아요(정적 양정이 크면 덜 줄어요, MA04 전문).',
  log: '눈금은 10배마다 같은 간격(log₁₀)이에요. 3점 = 약 12 % 안쪽, 2점 = 약 41 % 안쪽, 1점 = 2배 안쪽. 로그 눈금에는 0 이 없어요.',
  dims: '차원은 질량·길이·시간(kg·m·s) 셋만 따져요(온도·몰이 드는 식은 담지 않았어요). ½ 같은 숫자 계수는 단위가 없어서 차원 해석으로는 알 수 없어요.',
  line: '점들이 «직선 하나 + 잡음»이라고 본 맞춤이에요. 최소제곱은 세로(y) 잔차 제곱합을 가장 작게 해요. 양로그는 log₁₀ 값에 직선을 맞춰 기울기 = 지수 n 이에요. 예측은 «지금 추세가 이어지면»이에요.',
  sqrt: '같은 노즐·오리피스(유량 계수 C 가 그대로)이고 흐름이 충분히 빠른(난류) 경우예요. 압력 단위는 두 점이 같기만 하면 돼요. 배관·펌프 허용 압력은 사이트 기준과 제조사 자료가 먼저예요.',
  interp: '두 점 사이를 직선(선형) 또는 ln y 직선(로그 — 증기압처럼 지수로 휘는 곡선)으로 이어요. 표 바깥(외삽)은 가정이에요. 실제 물성은 곡선이라 조금 어긋나요.',
  purge: '완전 혼합(들어온 N2 가 바로 고르게 섞임)을 가정한 C = C₀ e^(−Qt/V) 예요. 실제 퍼지 시간·확인 방법은 사이트 절차와 제조사 매뉴얼이 우선이고, 가능하면 가스 분석기로 확인해요. LEL 은 레슨의 값(메탄 5.0 · 수소 4.0 · 프로판 약 2.1 vol%)이에요.',
  tank: '관은 꽉 찬 원형 관의 평균 유속(안지름 기준 — 공칭 지름이 아님)이에요. 탱크는 바닥이 평평하고 안에 든 것(히터·칸막이)이 없다고 봐요. 누운 원통은 양 끝 접시 부분을 빼요 — 정확한 값은 제조사 수위–부피표로.',
  vector: '평면(2차원) 힘만 다뤄요. 각도는 가로축에서 시계 반대 방향(°). 슬링은 두 줄이 대칭이고 줄 무게를 무시해요 — 정격 하중·허용 각도는 제조사 표와 사이트 절차가 우선이에요.',
  tangent: '접선 기울기는 식을 미분한 값이고, 아래 표는 할선(두 점) 기울기가 간격을 줄이면 같은 값에 다가가는 걸 보여 줘요. 리크 레이트는 압력이 거의 직선으로 오를 때의 값 — 탈기가 섞이면 곡선이 휘어요.',
  area: '사다리꼴은 점 사이를 직선으로 이은 넓이, «앞 값»은 다음 점까지 값이 그대로라고 본 넓이예요. LNG 예는 계단(값 유지) 기록이에요. MFC 의 L/min 은 기준 상태 환산값 — 0 °C 인지 20 °C 인지 함께 적어요.',
  sankey: '물 밀도 1,000 kg/m³, g = 9.80665 m/s². 효율은 정격점의 값으로 늘 같다고 봐요(실제는 부하에 따라 달라요). 명판 kW 는 축 출력이에요. 단가는 설명용 가상 값 — 실제 요금은 계약 종별·시간대로 달라요.',
  hist: '표준편차는 표본 식(n − 1)이에요. 정규 곡선은 평균·s 로 그린 «모양 비교용»이고, 값이 적으면(10개 안팎) 막대는 울퉁불퉁한 게 정상이에요. ±2s 는 «평소 폭»의 어림이지 판정 기준이 아니에요.',
};

export default function MathLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'guess');

  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    history.replaceState(history.state, '', `#/tool/mathlab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv ml" data-noswipe>
      <div className="mth-tabs" role="tablist" aria-label="실험 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`mth-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="mth-panel"
            className={`mth-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="mth-panel" role="tabpanel" aria-labelledby={`mth-tab-${tab}`} className="mth-panel">
        {tab === 'guess' && <TabGuess />}
        {tab === 'power' && <TabPower />}
        {tab === 'log' && <TabLog />}
        {tab === 'dims' && <TabDims />}
        {tab === 'line' && <TabLine />}
        {tab === 'sqrt' && <TabSqrt />}
        {tab === 'interp' && <TabInterp />}
        {tab === 'purge' && <TabPurge />}
        {tab === 'tank' && <TabTank />}
        {tab === 'vector' && <TabVector />}
        {tab === 'tangent' && <TabTangent />}
        {tab === 'area' && <TabArea />}
        {tab === 'sankey' && <TabSankey />}
        {tab === 'hist' && <TabHist />}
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
                <span className="tool-ico" aria-hidden="true">{id.replace(/\d+$/, '')}</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}

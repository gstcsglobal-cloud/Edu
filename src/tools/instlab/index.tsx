// 계측 실험실 — 계측·센서·제어(IN) 과목의 «도구» 묶음. 화면만, 계산·판정·풀이 문장은 탭마다의 .ts 모듈.
// 탭은 주소 세 번째 조각으로 바로 열 수 있다: #/tool/instlab/vote (App 은 parts[1] 만 도구 id 로 쓰고 뒤는 무시한다).
// 4–20 mA 환산(IN03)은 ma420, 제어 시뮬레이터(IN14–IN17)는 pid 도구가 맡아 여기서 겹치지 않는다.
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise } from './ui';
import TabBand from './TabBand';
import TabCal from './TabCal';
import TabImpulse from './TabImpulse';
import TabTc from './TabTc';
import TabRtd from './TabRtd';
import TabOrifice from './TabOrifice';
import TabLevel from './TabLevel';
import TabPh from './TabPh';
import TabValve from './TabValve';
import TabVote from './TabVote';
import TabTrend from './TabTrend';
import './instlab.css';

export const meta: ToolMeta = { title: '계측 실험실', back: '#/s/inst', kicker: '계측·센서·제어' };

type TabId = 'band' | 'cal' | 'impulse' | 'tc' | 'rtd' | 'orifice' | 'level' | 'ph' | 'valve' | 'vote' | 'trend';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'band', label: '오차 띠', lessons: ['IN01', 'L29'] },
  { id: 'cal', label: '교정 기록', lessons: ['IN02', 'IN01'] },
  { id: 'impulse', label: '임펄스 배관', lessons: ['IN04'] },
  { id: 'tc', label: '열전대', lessons: ['IN05', 'L22'] },
  { id: 'rtd', label: 'RTD 결선', lessons: ['IN06'] },
  { id: 'orifice', label: '오리피스', lessons: ['IN07', 'IN03'] },
  { id: 'level', label: '수위', lessons: ['IN09'] },
  { id: 'ph', label: 'pH 교정', lessons: ['IN11', 'L17', 'MN09'] },
  { id: 'valve', label: '밸브 특성', lessons: ['IN18'] },
  { id: 'vote', label: '투표 논리', lessons: ['IN19'] },
  { id: 'trend', label: '트렌드 퍼즐', lessons: ['IN20', 'IN03', 'IN04', 'IN18'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.replace(/^#\/?/, '').split('/')[2];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  band: '사양서 숫자 그대로의 «최대 폭»이에요(실제 오차는 대개 그 안 어딘가). 기준상태·교정 가스 차이, 온도 계수, 드리프트는 따로 더해요(IN01).',
  cal: '오차는 스팬 기준(% 스팬), 영점·기울기는 양 끝 두 점으로 본 어림이에요. 판정은 잰 값만 보는 단순 판정 — 경계 근처는 교정 불확도(IN01 보호 띠)를 같이 따져요. 허용 오차·교정 주기는 사이트 절차·제조사 기준이 먼저예요.',
  impulse: '트렌드는 이 도구가 만든 연습용 모양(팬 맥동을 난수로 흉내)이고, 일부 막힘은 «느린 1차 필터»로 단순화했어요. 물 기둥은 ρ g h(g = 9.80665 m/s²)로, 관 속 기체의 무게는 무시해요.',
  tc: 'K형 기전력은 NIST ITS-90 기준 함수(냉접점 0 °C)로 계산하고, 거꾸로는 그 함수를 수치로 풀었어요 — 레슨 표의 값과 소수 셋째 자리까지 같아요. 보상 도선은 그 온도 범위에서 열전대와 특성이 같다고 보고, 선 저항·잡음·드리프트·복사 오차는 넣지 않았어요.',
  rtd: 'Pt100 직선식 R = R₀(1 + 0.00385 t)로 오차를 세요(레슨과 같음). 구리 저항률은 20 °C 값 1.724×10⁻⁸ Ω·m — 선이 뜨거워지면 저항도 커져요. 3선은 «남는 두 선의 저항 차»만 오차로 보고, 계기 자체 오차·자기 가열은 따로예요.',
  orifice: '액체(비압축, 팽창 계수 1)이고 유출 계수 C 는 주어진 값으로 고정 — 실제 C 는 β·레이놀즈 수에 따라 ISO 5167 식으로 정해요. 직관부 충분·판 방향 정상이라고 봐요. 낮은 유량 오차는 1차 어림(√ 로 절반). 로타미터 보정은 같은 가스·같은 온도, 부자가 기체보다 훨씬 무거울 때예요.',
  level: '탱크 높이 2.0 m, 초음파 센서는 꼭대기, 계기는 20 °C 공기로 계산한다고 봤어요. 차압식은 거품 무게를 무시하고 L 측 관의 고인 물은 1,000 kg/m³. 초음파는 거품 윗면에서 반사된다고 봤지만 실제로는 신호를 잃기도 하고, 수증기가 많으면 소리 빠르기가 또 달라져요. 레이더는 영향 없음으로 단순화(제조사 확인).',
  ph: '이론 기울기는 2.303 RT/F(25 °C 59.16 mV/pH). 버퍼 pH 는 교정 온도에서의 표시값을 넣어요. 전극 식은 직선(pH 7 에서의 전압 = 오프셋)이라고 보고, 자동 온도 보상은 기울기만 고쳐요. 판정 범위는 예시 — 제조사·사이트 기준이 먼저예요.',
  valve: '고유 특성은 밸브 차압이 일정할 때예요. 등비율 R^(x − 1)은 닫힘에서도 1/R 이 남는 이상식(실제 밸브는 닫힘 근처에서 0 으로 떨어져요), 급개는 √x 모양 어림이에요. 설치 특성은 «계통 전체 차압 일정 + 배관 손실 ∝ 유량²» 단순 모델. Kv·Cv 는 액체·캐비테이션 없음 기준(IN18·FL09).',
  vote: '센서마다 «위험·정상» 두 값만 내는 단순 논리예요. 확률표는 센서끼리 독립이고 공통 원인 고장을 무시한 연습용 비교(IN19 풀이 ①) — 실제 SIL 검증은 IEC 61508·61511 원문과 자격 있는 전문가, 사이트 절차를 따라요. 반응 시간 기준(공정 안전 시간의 절반)도 연습용이에요.',
  trend: '트렌드 그림은 레슨의 현장 카드를 흉내 낸 연습용 모양이에요(실제 장비 값 아님). 필터는 1차 지연, 이동평균 늦음은 (N − 1) ÷ 2 점 어림, 에일리어싱은 사인 물결 하나를 가정해요. 원인 확인과 정비는 사이트 절차·작업 허가가 먼저예요.',
};

export default function InstLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'band');

  // 같은 도구 안에서 다른 탭 주소로 오면(링크) 탭만 바꾼다
  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    // 주소만 맞춰 둔다(hashchange 를 일으키지 않아 화면이 맨 위로 튀지 않는다)
    history.replaceState(history.state, '', `#/tool/instlab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv il" data-noswipe>
      <div className="il-tabs" role="tablist" aria-label="실험 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`il-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="il-panel"
            className={`il-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="il-panel" role="tabpanel" aria-labelledby={`il-tab-${tab}`} className="il-panel" key={tab}>
        {tab === 'band' && <TabBand />}
        {tab === 'cal' && <TabCal />}
        {tab === 'impulse' && <TabImpulse />}
        {tab === 'tc' && <TabTc />}
        {tab === 'rtd' && <TabRtd />}
        {tab === 'orifice' && <TabOrifice />}
        {tab === 'level' && <TabLevel />}
        {tab === 'ph' && <TabPh />}
        {tab === 'valve' && <TabValve />}
        {tab === 'vote' && <TabVote />}
        {tab === 'trend' && <TabTrend />}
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

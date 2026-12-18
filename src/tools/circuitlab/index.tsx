// 회로 실험실 — 전기·제어(EL) 레슨의 «도구» 묶음. 탭은 #/tool/circuitlab/<탭> 으로 바로 연다.
// 계산은 circuit.ts·circuits.ts·physics.ts·estop.ts·modbus.ts(순수 함수, 검사 있음). 이 파일과 Tab*.tsx 는 입력·그림·글만.
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import TabFlow from './TabFlow';
import TabMeter from './TabMeter';
import TabRc from './TabRc';
import TabInduce from './TabInduce';
import TabXfmr from './TabXfmr';
import TabRect from './TabRect';
import TabDuty from './TabDuty';
import TabEstop from './TabEstop';
import TabModbus from './TabModbus';
import TabEarth from './TabEarth';
import './circuitlab.css';

export const meta: ToolMeta = { title: '회로 실험실', back: '#/s/elec', kicker: '전기·제어' };

type TabId = 'flow' | 'meter' | 'rc' | 'induce' | 'xfmr' | 'rect' | 'duty' | 'estop' | 'modbus' | 'earth';
const TABS: readonly { id: TabId; label: string; lessons: string[]; premise: string }[] = [
  { id: 'meter', label: '멀티미터', lessons: ['EL30', 'EL03', 'EL05'],
    premise: '저항·램프·코일은 값이 변하지 않는 선형 저항(램프는 켜진 상태 값), 전원은 내부 저항 0 인 직류, 전선·닫힌 접점은 0 Ω 으로 풀어요. 전압계 입력 저항 10 MΩ 까지 넣어 풀어서 «떠 있는 선»도 실제처럼 보여요. 전원을 끈 Ω 측정은 전원 자리를 «열림»(차단기를 내림)으로 봐요. 퓨즈는 정격을 넘으면 바로 끊긴다고 단순화했어요(실제는 시간–전류 특성, EL28).' },
  { id: 'flow', label: '물·전기', lessons: ['EL01', 'EL02'],
    premise: '비유는 감을 잡는 데까지만 맞아요. 물과 달리 전류는 닫힌 고리로만 흐르고, 전선 속 전자는 아주 느리게 움직여요(신호는 전자기장으로 빠르게 전해져요 — EL01 전문). 저항은 온도에 따라 안 변한다고 봐요.' },
  { id: 'rc', label: 'RC·RL', lessons: ['EL07'],
    premise: '이상적인 R·C·L 과 내부 저항 0 인 직류 전원, 스위치는 순간에 바뀐다고 봐요. 코일을 «끊는 순간»의 전압은 끊는 시간 Δt 동안 전류가 고르게 줄었다고 본 어림(v = L × I ÷ Δt)이에요. 실제 첨두는 배선 정전 용량·접점 아크로 정해져요.' },
  { id: 'induce', label: '코일·자석', lessons: ['EL08'],
    premise: '자석이 코일을 지나는 동안 자속이 고르게 바뀐다고 본 평균값(e = N × ΔΦ ÷ Δt)이에요. 코일 저항·부하가 없는 열린 단자 전압이에요.' },
  { id: 'xfmr', label: '권수비', lessons: ['EL13'],
    premise: '손실·누설 자속이 없는 이상 변압기예요(효율 100 %, 전압 변동 0). 실제는 철손·동손만큼 2차 전압이 조금 낮아요(EL13 풀이 ②, 변동률 5 %). 최대 자속은 사인파 전압일 때 V = 4.44 f N Φm 에서 냈어요.' },
  { id: 'rect', label: '정류', lessons: ['EL18'],
    premise: '평균 0.45·0.9 × Vrms 는 다이오드 강하를 무시한 레슨 식이에요. 평활 꼭대기는 √2 Vrms − 다이오드 강하(브리지 2개), 리플은 부하 전류가 일정하다고 본 어림 I ÷ (2fC)(반파는 I ÷ fC)이에요 — 그림의 시간 흉내는 재충전 시간만큼 조금 작게 나와요. 변압기 내부 저항은 무시했어요.' },
  { id: 'duty', label: '듀티·온도', lessons: ['EL19'],
    premise: '히터·블록을 열 시상수 τ 하나짜리 1차 지연으로 본 설명용 숫자예요(«100 % 로 계속 켜면 오르는 폭»도 예시). 히터 저항은 일정, 주변 온도 일정. 실제 승온은 열용량·방열·설치 상태로 정해져요(TH19). 닫힌 고리(PID)는 PID 도구에서.' },
  { id: 'estop', label: '비상정지', lessons: ['EL25', 'EL21'],
    premise: '이 놀이는 «생각하는 법»만 보여 줘요 — 실제 안전 릴레이는 제품마다 감시 방식(교차 단락 시험·시간 창 등)이 다르고, 안전 기능의 구성·변경은 위험성 평가와 제조사 설계, 사이트 절차가 우선이에요. 안전 회로를 전선으로 잇거나 우회하지 않아요.' },
  { id: 'modbus', label: 'Modbus', lessons: ['EL26'],
    premise: 'Modbus RTU(직렬) 프레임이에요. CRC-16 은 다항식 0xA001·초기값 0xFFFF, 낮은 바이트를 먼저 보내요. 레지스터 값의 뜻(배율 ×0.1, 부호 있음/없음)은 장비 매뉴얼의 레지스터 표가 정해요 — 여기 배율은 고를 수 있는 예시예요. «40001» 식 번호는 관례 표기(통신 주소 = 번호 − 40001)예요.' },
  { id: 'earth', label: '접지 고장', lessons: ['EL27', 'EL29'],
    premise: 'EL27 풀이 ①·SF05 풀이 ② 의 설명용 숫자예요(대지 전압 220 V, 사람 1,000 Ω). 순수 저항으로 풀었고, TN 에서는 사람이 보호 도체(0.3 Ω)와 나란해 무시했어요. 차단기는 «정격의 10배 이상이면 순간 동작»만 봐요(C형, EL28). 실제 판정은 설계값·측정값과 KEC 원문으로 해요.' },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.split('/')[3];
  return isTab(seg) ? seg : undefined;
};

export default function CircuitLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'meter');
  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const pick = (t: TabId) => {
    setTab(t);
    history.replaceState(history.state, '', `#/tool/circuitlab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv cl" data-noswipe>
      <div className="cl-tabs" role="tablist" aria-label="실험 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`cl-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="cl-panel"
            className={`cl-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="cl-panel" role="tabpanel" aria-labelledby={`cl-tab-${tab}`} className="cl-panel">
        {tab === 'flow' && <TabFlow />}
        {tab === 'meter' && <TabMeter />}
        {tab === 'rc' && <TabRc />}
        {tab === 'induce' && <TabInduce />}
        {tab === 'xfmr' && <TabXfmr />}
        {tab === 'rect' && <TabRect />}
        {tab === 'duty' && <TabDuty />}
        {tab === 'estop' && <TabEstop />}
        {tab === 'modbus' && <TabModbus />}
        {tab === 'earth' && <TabEarth />}
      </div>

      <p className="calc-note small"><b>이 값의 전제.</b> {cur.premise}</p>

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

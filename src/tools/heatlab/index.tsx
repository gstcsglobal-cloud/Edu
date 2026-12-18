// 열 계산기 묶음 — 화면만. 계산·풀이 문장은 cycle.ts·steam.ts·heat.ts·quench.ts·pipe.ts.
// 탭은 주소 세 번째 조각으로 바로 열 수 있다: #/tool/heatlab/psychro (App 은 parts[1] 만 도구 id 로 쓰고 뒤는 무시한다).
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise } from './ui';
import { TabEnergy, TabCarnot, TabRefrig, TabLoad } from './TabCycle';
import TabSteam from './TabSteam';
import TabPsychro from './TabPsychro';
import { TabResist, TabConv, TabRad } from './TabTransfer';
import { TabHx, TabWarmup } from './TabHx';
import TabQuench from './TabQuench';
import TabPipe from './TabPipe';
import './heatlab.css';

export const meta: ToolMeta = { title: '열 계산기 묶음', back: '#/s/thermo', kicker: '열역학·열전달·냉각' };

type TabId = 'energy' | 'carnot' | 'steam' | 'psychro' | 'refrig' | 'load' | 'resist' | 'conv' | 'rad' | 'hx' | 'warmup' | 'quench' | 'pipe';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'energy', label: '에너지 수지', lessons: ['TH04'] },
  { id: 'carnot', label: '카르노', lessons: ['TH07'] },
  { id: 'steam', label: '증기', lessons: ['TH09'] },
  { id: 'psychro', label: '습공기', lessons: ['TH10'] },
  { id: 'refrig', label: '냉동 COP', lessons: ['TH12', 'TH07'] },
  { id: 'load', label: '열 부하', lessons: ['TH13', 'TH12'] },
  { id: 'resist', label: '열저항', lessons: ['TH15', 'TH22'] },
  { id: 'conv', label: '대류 h', lessons: ['TH16'] },
  { id: 'rad', label: '복사 T⁴', lessons: ['TH17'] },
  { id: 'hx', label: '열교환기', lessons: ['TH18'] },
  { id: 'warmup', label: '승온 곡선', lessons: ['TH19'] },
  { id: 'quench', label: '퀜치', lessons: ['TH21', 'TH04'] },
  { id: 'pipe', label: '배관·결로', lessons: ['TH22', 'TH10'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.split('/')[3];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  energy: '정상 상태(쌓임 없음), 상변화·반응 없음, 흐름마다 c_p 는 일정한 이상기체·액체로 봐요. 섞여 나가는 흐름은 하나이고 위치(높이) 몫은 뺐어요. SLM 은 0 °C·1 atm 기준(22.414 L/mol) — 20 °C 기준이면 24.055 로 바뀌어 약 7 % 차이 나요(TH04).',
  carnot: '두 열원 사이를 오가는 가역 기관의 «넘을 수 없는 상한»이에요. 온도는 반드시 켈빈으로 계산해요. 실제 기계는 마찰·온도 차 때문에 이보다 낮아요(TH07).',
  steam: '포화 압력·온도는 IAPWS-IF⁠97 의 포화선 식(30)·역식(31) 그대로예요(0 ~ 373.946 °C). 엔탈피·비체적은 TH09 가 적은 표 값만 쓰고, 표에 없는 칸은 만들지 않아요 — 보간은 레슨 표 두 줄 사이 직선이에요. 더 넓은 범위는 공인 증기표를 봐요.',
  psychro: '건공기 + 수증기를 이상 혼합으로 보고 TH10 식 그대로 계산해요: x = 0.622 p_v/(P − p_v), h = 1.006 t + x(2,501 + 1.86 t). 포화 증기압은 0 °C 위 IF⁠97, 아래는 얼음 위(IAPWS 2011). 습구는 단열 포화 온도로 풀었어요(실제 습구 온도계와 조금 다를 수 있어요). 선도는 이 식으로 그린 그림이에요.',
  refrig: '증발·응축 압력은 일정, 팽창 밸브는 교축(h₄ = h₃)으로 봐요. 엔탈피는 냉매 물성표에서 읽어 넣어요 — 바로 넣기 값은 TH12 의 R-134a 표 값이에요. 그림은 네 점만 그리고, 포화선(돔)은 냉매 물성 없이 그리지 않아요.',
  load: '물 c_p 4.18 kJ/(kg·K), 1 L ≈ 1 kg 로 봐요(TH13). 1 RT 는 한국 관례 3,320 kcal/h ≈ 3.86 kW. 칠러 COP 는 명판·운전 기록 값을 넣어요.',
  resist: '1차원 정상 전도, k 는 온도에 따라 안 변한다고 봐요(TH15 표 값은 300 K 근처). 원통은 같은 축의 층이 겹친 꼴. 겉면 h 에 복사를 합쳐 넣을 수 있어요. 층 사이 접촉 저항은 따로 얇은 층(예: 스케일)으로 넣어요.',
  conv: 'h 범위는 TH16 이 옮긴 교과서 표의 대표 범위예요 — 설계값이 아니에요. 디투스–뵐터 식은 매끈한 관 속 완전 난류(Re ≳ 10,000, 0.6 ≲ Pr ≲ 160)용이에요.',
  rad: '회색체, 작은 물체가 큰 둘레에 둘러싸인 경우(형상 계수 1)예요. 평행판은 무한히 넓은 두 판. 방사율은 표면 상태에 따라 크게 달라요(TH17).',
  hx: '정상 상태, 바깥으로 새는 열 없음, U 일정, 두 흐름 모두 상변화 없음으로 봐요. 유량은 물(c_p 4.18, 1 L ≈ 1 kg)로 바꿔 C 를 냈어요 — 다른 유체면 c_p 칸을 바꿔요(TH18).',
  warmup: '집중 용량법: 물체 속 온도가 고르다(비오 수 Bi < 0.1)고 보고, hA·P 는 일정, 주위 온도도 일정으로 봐요. 실제 손실 hA 는 온도에 따라 커져(복사) 끝 온도가 조금 낮게 나와요(TH19). 제어(ON/OFF·PID)는 PID 시뮬레이터에서 봐요.',
  quench: '배기 c_p 일정(주어진 평균값), 물은 100 °C 에서 증발(잠열 2,257 kJ/kg)한 뒤 수증기로 데워진다고 봐요 — 실제 증발 온도는 분압에 따라 낮지만 장부 합은 거의 같아요(TH21). 열 손실·반응열은 뺐어요. 물이 다 증발해야 이 장부가 맞아요.',
  pipe: '배관 벽·접촉 저항은 무시한 TH22 단면 식이에요. 길이 방향은 «켜진 히터 구간 = 설정 온도로 붙잡힘», «꺼진 구간 = 벽을 타고 오는 전도와 보온으로 새는 열의 균형(핀 식)»으로 풀었어요. 가스가 실어 오는 열과 양 끝 너머로 새는 열은 뺐어요(끝은 단열). 맺힘 온도는 공정·물질마다 달라 직접 넣어요.',
};

export default function HeatLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'energy');

  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    history.replaceState(history.state, '', `#/tool/heatlab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv hl" data-noswipe>
      <div className="hl-tabs" role="tablist" aria-label="계산 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`hl-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="hl-panel"
            className={`hl-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="hl-panel" role="tabpanel" aria-labelledby={`hl-tab-${tab}`} className="hl-panel">
        {tab === 'energy' && <TabEnergy />}
        {tab === 'carnot' && <TabCarnot />}
        {tab === 'steam' && <TabSteam />}
        {tab === 'psychro' && <TabPsychro />}
        {tab === 'refrig' && <TabRefrig />}
        {tab === 'load' && <TabLoad />}
        {tab === 'resist' && <TabResist />}
        {tab === 'conv' && <TabConv />}
        {tab === 'rad' && <TabRad />}
        {tab === 'hx' && <TabHx />}
        {tab === 'warmup' && <TabWarmup />}
        {tab === 'quench' && <TabQuench />}
        {tab === 'pipe' && <TabPipe />}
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
                <span className="tool-ico" aria-hidden="true">TH</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}

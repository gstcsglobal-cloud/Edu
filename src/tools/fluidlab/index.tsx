// 유체 계산기 묶음 — 화면만. 계산·판정·풀이 문장은 fluid.ts 한 곳.
// 탭은 주소 세 번째 조각으로 바로 열 수 있다: #/tool/fluidlab/bern (App 은 parts[1] 만 도구 id 로 쓰고 뒤는 무시한다).
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise } from './ui';
import TabProps from './TabProps';
import TabMano from './TabMano';
import TabPipeV from './TabPipeV';
import TabBern from './TabBern';
import TabRe from './TabRe';
import TabLoss from './TabLoss';
import TabSystem from './TabSystem';
import TabChoke from './TabChoke';
import TabHammer from './TabHammer';
import TabDuct from './TabDuct';
import TabNozzle from './TabNozzle';
import TabLeak from './TabLeak';
import './fluidlab.css';

export const meta: ToolMeta = { title: '유체 계산기', back: '#/s/fluid', kicker: '유체역학' };

type TabId = 'props' | 'mano' | 'pipev' | 'bern' | 're' | 'loss' | 'system' | 'choke' | 'hammer' | 'duct' | 'nozzle' | 'leak';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'props', label: '물성', lessons: ['FL01'] },
  { id: 'mano', label: '마노미터', lessons: ['FL02'] },
  { id: 'pipev', label: '관 유속', lessons: ['FL04', 'FL07'] },
  { id: 'bern', label: '베르누이', lessons: ['FL05'] },
  { id: 're', label: 'Re', lessons: ['FL07'] },
  { id: 'loss', label: '관 손실', lessons: ['FL08'] },
  { id: 'system', label: '시스템 곡선', lessons: ['FL09', 'FL14'] },
  { id: 'choke', label: '초크', lessons: ['FL12'] },
  { id: 'hammer', label: '수격', lessons: ['FL17'] },
  { id: 'duct', label: '덕트 사다리', lessons: ['FL19'] },
  { id: 'nozzle', label: '노즐', lessons: ['FL20'] },
  { id: 'leak', label: '리크', lessons: ['FL22'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.replace(/^#\/?/, '').split('/')[2];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  props: '1기압의 깨끗한 물과 마른 공기예요. 물 밀도는 Kell(1975) 식, 물 점성은 IAPWS 값을 반올림한 교재 표 사이를 로그로 보간했어요(표 사이 오차 0.5 % 안팎). 공기 밀도는 이상 기체 ρ = PM/(RT), 점성은 서덜랜드 식이에요. 세정수에 염·NaOH 가 녹으면 값이 달라져요(FL01).',
  mano: '액체는 정지해 있고 밀도가 일정해요(g = 9.80665 m/s²). 위쪽 유체가 공기이면 그 무게는 보통 무시해요(0 으로). 수은 비중은 시험 관례 13.6 이에요. 경사 마노미터는 관을 따라 읽은 길이에 sin θ 를 곱해 세로 높이로 바꿔요.',
  pipev: '관 안에서 유속이 고르다고 본 평균 유속이에요(Q = A v). 기체 표준은 0 °C·1 atm(101.325 kPa) — Nm³·SLM 기준이 20 °C 이면 값이 약 7 % 달라져요(L29). 압력은 게이지로 넣고 대기압 101.325 kPa 를 더해 절대로 바꿔요.',
  bern: '수평관·정상류·비압축·마찰 없음이에요 — 실제 관은 마찰(FL08)과 부품 손실(FL09)만큼 압력이 더 빠져요. 공기는 속도가 음속의 약 30 %(약 100 m/s)를 넘으면 압축성을 따져야 해요(FL12). 물은 절대 압력이 증기압(20 °C 약 2.3 kPa) 아래로 떨어지면 끓어서 식이 깨져요.',
  re: '관 유동의 경계는 약 2,300(층류)과 약 4,000(난류) — 그 사이 천이 영역은 흐름이 들쭉날쭉해서 정해진 값이 없어요. 사각 덕트는 수력 직경 4A/P 로 원관처럼 봐요.',
  loss: '꽉 찬 원관의 완전 발달 흐름이에요. 층류는 f = 64/Re, 난류는 콜브룩 식을 반복해 풀고(스와미–제인 근사를 같이 보여 줘요), 천이 영역(2,300~4,000)은 콜브룩 값을 쓰지만 실제 손실은 불확실해요. 조도는 새 관의 교재 값 — 스케일·파우더가 끼면 커지고 안지름도 줄어요(FL08).',
  system: '시스템 곡선은 H = 정적 높이 + kQ² 로, k 는 설계 유량 한 점의 손실로 정해요(f 가 유량에 따라 조금 변하는 것은 무시). 부품 K 는 FL09 교재 대표값 — 크기·모양·제조사마다 달라요. 펌프 곡선 H = H₀ − bQ² 는 예제용 단순화예요(실제 곡선은 펌프·팬 곡선 시뮬레이터에서).',
  choke: '이상 기체의 등엔트로피 노즐 흐름에 유량 계수 C_d 를 곱했어요(날카로운 구멍은 보통 0.6~0.65). 누설 추정은 구멍 지름의 제곱에 비례해서 지름이 조금만 틀려도 크게 달라져요(FL12 «누설량 추정의 한계»). SLM 은 0 °C·1 atm 기준(22.414 L/mol)이에요.',
  hammer: '주코프스키 식은 2L/a 보다 빨리 닫혀 흐름이 한꺼번에 멈출 때의 최댓값이에요. 그보다 천천히 닫으면 2ρLΔv/t 로 어림해요(마찰·밸브 특성 무시). 압력파 속도는 관 고정 방식 보정을 뺀 단순형이에요. 공기가 섞이면 파 속도가 크게 떨어져요(FL17).',
  duct: '구간 손실은 그 풍량에서의 값이에요. 한 곳이 막혀 풍량이 바뀌면 다른 구간의 손실도 바뀌지만 이 사다리는 그 효과를 무시한 어림이에요(FL19 풀이 ②). 덕트 손실은 (f L/D + ΣK) × ½ρv² 로 원형 덕트·일정 밀도로 봤어요. 1 mmH2O = 9.80665 Pa.',
  nozzle: '노즐 유량은 차압의 제곱근에 비례해요(같은 노즐·같은 액체·C_d 일정). ΔP 는 노즐 앞뒤의 차 — 타워 부압 수백 Pa 는 보통 무시해요. 실제 노즐의 유량은 제조사 유량표(K 값)가 기준이고, C_d 는 형식마다 달라요.',
  leak: '잠긴 기체를 이상 기체로 보고, 온도는 배관 기체의 평균 온도라고 봐요(한 점 온도계는 오차가 있어요). 부피는 시험 구간 전체(배관·부품) — 모르면 리크 레이트도 그만큼 틀려요. sccm 은 1 atm 부피로 바꾼 값(1 Pa·m³/s ≈ 592 sccm). 판정 기준은 사이트 절차·제조사·법규 값을 따르고, 새는 자리는 불꽃이 아니라 검지액·감지기로 찾아요(FL22·L34).',
};

const OTHER: readonly { href: string; ico: string; name: string }[] = [
  { href: '#/tool/pumpcurve', ico: '펌', name: '펌프·팬 곡선 · NPSH (FL14–FL16 · FL18)' },
  { href: '#/tool/dilution', ico: '희', name: '펌프 배기 희석 (FL23)' },
  { href: '#/tool/units', ico: '단', name: '단위 변환 — 압력·유량·리크' },
];

export default function FluidLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'bern');

  // 같은 도구 안에서 다른 탭 주소로 오면(링크) 탭만 바꾼다
  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    // 주소만 맞춰 둔다(hashchange 를 일으키지 않아 화면이 맨 위로 튀지 않는다)
    history.replaceState(history.state, '', `#/tool/fluidlab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv fl" data-noswipe>
      <div className="fl-tabs" role="tablist" aria-label="계산 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`fl-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="fl-panel"
            className={`fl-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="fl-panel" role="tabpanel" aria-labelledby={`fl-tab-${tab}`} className="fl-panel">
        {tab === 'props' && <TabProps />}
        {tab === 'mano' && <TabMano />}
        {tab === 'pipev' && <TabPipeV />}
        {tab === 'bern' && <TabBern />}
        {tab === 're' && <TabRe />}
        {tab === 'loss' && <TabLoss />}
        {tab === 'system' && <TabSystem />}
        {tab === 'choke' && <TabChoke />}
        {tab === 'hammer' && <TabHammer />}
        {tab === 'duct' && <TabDuct />}
        {tab === 'nozzle' && <TabNozzle />}
        {tab === 'leak' && <TabLeak />}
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
                <span className="tool-ico" aria-hidden="true">FL</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="tools" aria-label="유체 다른 도구">
        <p className="tools-head">유체 다른 도구</p>
        <div className="tool-grid">
          {OTHER.map((o) => (
            <a key={o.href} className="tool-tile" href={o.href}>
              <span className="tool-ico" aria-hidden="true">{o.ico}</span>
              <span className="tool-name">{o.name}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

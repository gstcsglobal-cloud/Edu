// 재료 실험실 — 화면만. 계산·판정 문장은 crystal·symbol·pren·fec·select·elast·galv·forms·life·derate·compare 모듈.
// 탭은 주소 세 번째 조각으로 바로 연다: #/tool/matllab/pren (App 은 parts[1] 만 도구 id 로 쓴다).
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise } from './ui';
import TabSymbol from './TabSymbol';
import TabPren from './TabPren';
import TabFec from './TabFec';
import TabSelect from './TabSelect';
import TabElast from './TabElast';
import TabGalv from './TabGalv';
import TabForms from './TabForms';
import TabLife from './TabLife';
import TabDerate from './TabDerate';
import TabCompare from './TabCompare';
import TabCrystal from './TabCrystal';
import './matllab.css';

export const meta: ToolMeta = { title: '재료 실험실', back: '#/s/matl', kicker: '재료·부식' };

type TabId = 'crystal' | 'symbol' | 'fec' | 'pren' | 'select' | 'derate' | 'elast' | 'galv' | 'forms' | 'life' | 'compare';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'crystal', label: '결정 구조 3D', lessons: ['MT01'] },
  { id: 'symbol', label: '재질 기호', lessons: ['MT05', 'MT02'] },
  { id: 'fec', label: 'Fe–C 상태도', lessons: ['MT03', 'MT01', 'MT04'] },
  { id: 'pren', label: 'PREN·농축', lessons: ['MT06', 'MT14'] },
  { id: 'select', label: '재질 고르기', lessons: ['MT09', 'MT07', 'MT16'] },
  { id: 'derate', label: '허용 압력', lessons: ['MT08', 'MT09'] },
  { id: 'elast', label: '고무·O링', lessons: ['MT10'] },
  { id: 'galv', label: '갈바닉 쌍', lessons: ['MT12'] },
  { id: 'forms', label: '부식 형태', lessons: ['MT13', 'MT06'] },
  { id: 'life', label: '잔여 수명', lessons: ['MT13', 'MT15', 'MT12'] },
  { id: 'compare', label: '재질 변경', lessons: ['MT07', 'MT16'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.split('/')[3];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  crystal: '원자를 같은 크기의 단단한 공으로 본 모형이에요. 원자 수·이웃 수·채움 비율은 이 모형의 기하로 계산했고(HCP 는 이상적 c/a = 1.633 일 때 — 실제 금속은 조금 달라요), 어느 금속이 어느 구조인지는 1기압에서의 이야기예요(철처럼 온도에 따라 바뀌는 금속은 온도 범위를 붙였어요). 실제 결정에는 빈자리·전위 같은 결함이 있어요. 밀도 칸은 칸 길이 a 를 X선으로 잰 값(MT01 풀이 ① 은 상온 철 0.2866 nm)을 넣는 계산이에요.',
  symbol: '기호의 «문법»만 읽어요(KS·JIS·AISI·EN·ISO 볼트·ASTM). 성분 범위·시험값은 규격서와 재질 증명서(용해 번호로 연결된 3.1)가 정본이고, «대응» 기호는 «같다»가 아니에요 — 설계·압력 기기는 도면이 지정한 규격 그대로. 볼트 하중은 보통 나사 유효 단면적(ISO 898-1 표)×최소 인장 강도, 안전율·토크는 설계 기준을 따라요. 탄소 당량은 IIW 식, 0.40 은 문헌마다 다른 어림 기준이에요.',
  fec: '천천히 식힐 때(평형)의 지도예요. 레슨 값 0.77 %C·727 °C(공석), 0.02 %C(페라이트 최대), 6.67 %C(시멘타이트), 912 °C(순철), 약 2.1 %C·약 1,147 °C 를 직선으로 이었어요 — 실제 A3·Acm 선은 곡선이라 경계 근처는 어림이에요. 비율은 727 °C 바로 아래의 지렛대 원리만 내요. 빨리 식힌 조직(마르텐사이트·용접부)은 이 지도로 읽으면 틀려요(TTT·CCT 선도).',
  pren: 'PREN 은 염화물 점 부식에 버티는 «순위»일 뿐 수명이 아니에요. 성분은 재질 증명서 값으로 넣고, 염산·불산 같은 산에는 쓰지 않아요(MT06). 농축은 물만 증발하고 염·산은 남는다고 본 계산이고, pH 는 강산이 다 해리한다고 본 어림이에요(MT14).',
  select: '참고용 — 제조사 표 우선. 레슨이 말한 경향(MT06·MT07·MT09·MT11)만 칸에 넣었고, 레슨에 없는 조합은 «자료 없음»으로 둬요(빈칸 = 괜찮다가 아님). 온도는 «평소»가 아니라 냉각·퀜치가 끊긴 «고장 때 최고»로 넣어요. 플라스틱 온도는 압력이 거의 없을 때의 대략 위쪽 한계 — 압력·약품이 붙으면 낮아져요. 농도·혼합·응력(ESC)은 이 판단 밖이에요.',
  derate: '감소 계수는 «그 제품의 표»가 정본이라, 이 탭은 넣은 표 값 사이를 직선으로 잇기만 해요(20 °C = 1.0, PN 의 정의). 바로 넣기 값은 레슨의 연습용·예시 값이에요. 표 범위 밖 온도는 계산하지 않아요. PN 식은 물용 압력관의 얇은 관 식(ISO 12162·9080 개념), 선팽창 α 는 제품마다 달라요.',
  elast: '참고용 — 제조사 호환표(농도·온도별) 우선. 표는 MT10 «호환표 읽기» 카드의 대략 경향 그대로이고 «—» 는 레슨에 자료가 없다는 뜻이에요. 온도 범위도 등급·제조사마다 달라요. 찌그러짐 15~30 % 는 정적 실의 흔한 범위일 뿐 — 설계 표·제조사 지침이 우선이에요. 팽윤 계산은 고르게 부풀었다고 본 것.',
  galv: '갈바닉 계열은 흐르는 바닷물·상온에서 잰 대략의 순서예요(물·온도가 바뀌면 순서도 바뀔 수 있고, 피막이 깨진 스테인리스는 훨씬 활성 쪽). 면적비 숫자는 MT12 풀이 ② 의 가정(캐소드 1 cm² 당 10 µA)과 철의 패러데이 환산(Fe → Fe²⁺)이에요 — 실제 전류는 맞닿은 곳 근처에 몰려요. 크기 감각용이에요.',
  forms: '그림은 모두 가상 그림이에요(실제 사진 아님). 형태 판정은 출발점일 뿐 — 원인은 환경 기록·단면 확인 같은 증거로 닫아요(MT13 전문 카드). 배관을 열 때는 약품 배출·세척, 보호구, 사이트 절차가 먼저예요.',
  life: '균일 부식·직선 추세 가정이에요. 남은 수명은 레슨처럼 «마지막으로 잰 두께»에서 세고, 점이 셋 이상이면 최소제곱 기울기를 써요. 매번 같은 측정점을 재야 속도가 나오고, 초음파 두께는 «그 점»이라 공식(구멍)은 놓칠 수 있어요. 다음 점검 «남은 수명의 절반 안»은 레슨이 쓴 관례예요 — 사이트 점검 기준이 우선.',
  compare: '밀도는 상온 대략값(MT07). 비용은 «지수»(316L 부품값 = 1.0)로, 수명은 같은 자리·같은 운전 조건의 기록이어야 비교가 돼요. 재질을 바꿀 때는 갈바닉·열팽창·용접성 같은 부작용도 같이 봐요(MT16).',
};

export default function MatlLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'symbol');

  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pick = (t: TabId) => {
    setTab(t);
    history.replaceState(history.state, '', `#/tool/matllab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;

  return (
    <div className="conv mt" data-noswipe>
      <div className="mt-tabs" role="tablist" aria-label="도구 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`mt-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="mt-panel"
            className={`mt-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="mt-panel" role="tabpanel" aria-labelledby={`mt-tab-${tab}`} className="mt-panel">
        {tab === 'crystal' && <TabCrystal />}
        {tab === 'symbol' && <TabSymbol />}
        {tab === 'fec' && <TabFec />}
        {tab === 'pren' && <TabPren />}
        {tab === 'select' && <TabSelect />}
        {tab === 'derate' && <TabDerate />}
        {tab === 'elast' && <TabElast />}
        {tab === 'galv' && <TabGalv />}
        {tab === 'forms' && <TabForms />}
        {tab === 'life' && <TabLife />}
        {tab === 'compare' && <TabCompare />}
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
                <span className="tool-ico" aria-hidden="true">MT</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}

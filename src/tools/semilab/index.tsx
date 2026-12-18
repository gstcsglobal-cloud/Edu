// 공정·배기 실험실 — 반도체 배기가스·수처리(SE01–SE20)의 «도구:» 항목을 한 도구의 탭으로 모았다. 화면만 — 계산·풀이 문장은 calc.ts, 가스·공정 자료는 data.ts.
// 탭은 주소 세 번째 조각으로 바로 열 수 있다: #/tool/semilab/caf2 · 가스 카드는 네 번째 조각까지: #/tool/semilab/gas/NF3
// 이미 있는 도구가 하는 일(희석·중화 약액·물수지 = dilution, 상세 P&ID = pnid, 사례 = cases, PFC 표 = #/pfc)은 다시 만들지 않고 잇는다.
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { Premise, SeeAlso } from './ui';
import { gasOf } from './data';
import { TabDict, TabFlow } from './TabGas';
import { TabPowder, TabClean } from './TabLoad';
import { TabSelect, TabSection, TabTrend } from './TabDevice';
import { TabDre, TabTrade, TabCo2 } from './TabBurn';
import { TabAbsorb, TabTitr, TabCaf2, TabSludge } from './TabWater';
import { TabRecord } from './TabRecord';
import { TabMove } from './TabMove';
import './semilab.css';

export const meta: ToolMeta = { title: '공정·배기 실험실', back: '#/s/semi', kicker: '반도체 배기가스·수처리' };

type TabId = 'gas' | 'flow' | 'powder' | 'clean' | 'select' | 'section' | 'trend' | 'dre' | 'trade' | 'absorb' | 'titr' | 'caf2' | 'sludge' | 'co2' | 'record' | 'move';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'gas', label: '가스 카드', lessons: ['SE02', 'SE04', 'SE05'] },
  { id: 'flow', label: '공정 지도', lessons: ['SE01'] },
  { id: 'powder', label: '파우더·산', lessons: ['SE03', 'SE04', 'SE05', 'SE11'] },
  { id: 'clean', label: '세정 HF 곡선', lessons: ['SE06'] },
  { id: 'select', label: '방식 선택', lessons: ['SE07'] },
  { id: 'section', label: '스크러버 단면', lessons: ['SE08'] },
  { id: 'trend', label: '압력 추세', lessons: ['SE10', 'SE20'] },
  { id: 'dre', label: 'DRE', lessons: ['SE09'] },
  { id: 'trade', label: '상충 지도', lessons: ['SE11'] },
  { id: 'absorb', label: '흡수탑', lessons: ['SE12'] },
  { id: 'titr', label: '적정 곡선', lessons: ['SE13'] },
  { id: 'caf2', label: 'CaF2 침전', lessons: ['SE14', 'SE16'] },
  { id: 'sludge', label: '함수율·부피', lessons: ['SE15'] },
  { id: 'co2', label: 'CO2 환산', lessons: ['SE18', 'SE04', 'SE06'] },
  { id: 'record', label: '측정 기록 템플릿', lessons: ['SE17', 'SE18'] },
  { id: 'move', label: '사이트 이전 체크리스트', lessons: ['SE19'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const seg = (i: number) => { try { return decodeURIComponent(location.hash.split('/')[i] ?? ''); } catch { return ''; } };
const tabFromHash = (): TabId | undefined => { const s = seg(3); return isTab(s) ? s : undefined; };
const gasFromHash = (): string | undefined => { const s = seg(4); return gasOf(s) ? s : undefined; };

const PREMISE: Record<TabId, string> = {
  gas: '카드에는 SE 레슨 본문에 적힌 사실만 담았어요. 노출 기준은 SE02 표(NIOSH REL·IDLH)의 참고값 — 국내 고시 최신판과 그 가스의 SDS 가 우선이에요. 실제 취급·처리는 사이트 절차·제조사 매뉴얼을 따라요.',
  flow: '공정 순서와 대표 가스는 SE01 의 일반적 그림이에요 — 실제 레시피·가스는 공장·제품마다 달라요.',
  powder: '반응식 그대로 100 % 반응(또는 «반응 몫»)으로 본 이론량이에요. SLM 은 0 °C·1 atm(22.414 L/mol) 기준 — 20 °C 기준이면 약 7 % 작아요. 실제 파우더는 배관·챔버에 붙거나 덜 반응한 몫 때문에 다르게 쌓여요(SE03).',
  clean: '세정 중 NF3 가 일정한 비율로 HF 로 바뀐다고 본 네모 펄스예요. 실제 부하 모양·전환율은 레시피·장비·측정으로 확인해요(SE06).',
  select: '조건 → 방식의 ○△✕ 는 SE07 표의 일반 경향이에요. 실제 선정은 가스 목록·유량·유틸리티·제조사 자료·사이트 기준으로 정해요. 직렬 DRE 는 두 단이 서로 독립이라고 본 곱셈이에요.',
  section: '단면도는 특정 제품이 아닌 일반적 «연소 + 습식» 스크러버예요. 체류 시간은 챔버를 균일 온도의 플러그 흐름으로 본 어림이에요. 점검·분해는 LOTO·사이트 절차·제조사 매뉴얼 우선 — 인터록을 풀고 확인하지 않아요.',
  trend: '두 점을 지나는 직선 외삽이에요 — 막힘은 보통 가속되므로 «가장 늦은 경우»로 읽어요. 처리량 정규화는 차압이 유량에 비례한다고 본 어림이에요(SE10). 경보값은 사이트·제조사 기준.',
  dre: 'DRE = 1 − 출구/입구(질량 유량 기준). 트레이서는 완전히 섞이고 반응하지 않는다고 봐요. 1차 반응 e^(−kτ) 는 경향을 보는 모형이고 실제 DRE 는 측정으로 정해요(SE09).',
  trade: '정성 지도예요 — 화살표는 «어느 쪽으로 움직이나»만 뜻하고 크기는 장비마다 달라요. 숫자 기준은 제조사 자료와 측정으로(SE11).',
  absorb: '경향 판정은 SE12 본문의 정성 규칙이에요. L/G 는 0 °C 기준 SLM 을 탑 안 온도의 실제 부피로 바꿔 냈어요(압력은 1 atm). 탑 높이는 묽고 곧바로 중화되는 가스의 어림(NTU ≈ ln(입구/출구))이에요.',
  titr: '25 °C, 활동도 = 농도, 적정 중 부피 변화와 CO2 흡수는 무시한 전하 수지 정확해예요. HF 의 pKa 는 3.17. 실제 세정수에는 다른 산·염·완충 성분이 있어 곡선이 달라져요 — 약품량은 실측 pH 로 조절해요(SE13).',
  caf2: 'Ksp 3.45 × 10⁻¹¹(25 °C, CRC) 이론값이에요 — 활동도·착물·미세 입자 때문에 실제 잔류는 더 높은 일이 흔해요. 약품량은 이론 당량(과잉·중화 몫 제외). 방류 기준은 허가 조건·최신 법령으로(SE14·SE16).',
  sludge: '고체 무게는 그대로, 밀도는 물과 같다고 본 SE15 식이에요. 실제 케이크는 응집제·과잉 칼슘이 더해져 더 무거워요. 침전조는 이상적인 흐름(침강 속도 ≥ 표면 부하율이면 잡힘)으로 봤어요.',
  record: '칸 이름은 SE17 «기록과 보고»·SE18 «DRE 근거» 카드 그대로예요. DRE 는 입·출구가 같은 기준(습/건·기준 온도)일 때만 «양 = 유량 × 농도»로 셈하고, 불확도 범위는 출구 «양»의 오차만 넣은 어림이에요(입구 오차 무시). 계산 도우미는 SE17 공식(SS·부하량·검량선·중복·회수율)이고, 판정 기준(허가 조건·정도 관리 기준)은 넣지 않았어요 — 허가 조건·최신 법령과 공정시험기준이 정본이에요.',
  move: '항목은 SE19 레슨 본문에서만 뽑았어요 — 모든 사이트의 모든 확인을 담은 목록이 아니에요. 50/60 Hz 배율(0.833 · 0.694 · 0.579 / 1.2 · 1.44 · 1.728)은 직결·닮은 운전 상태(상사 법칙)를 가정한 값이에요. 기준값은 시행 시점 원문과 시설 허가 조건으로 확인해요.',
  co2: 'GWP-100 은 IPCC AR6(chem PFC 표)이에요. 장부는 IPCC Tier 2 꼴(사용률 · 장비 연결률 · 가동률 · DRE) 어림이고, 실제 보고는 그 해 적용 지침·산정 계수·인증된 측정값을 따라요(SE18). 굴뚝 환산은 이상기체 0 °C·1 atm(22.414) 기준이에요.',
};

/** 공정 흐름 지도·가스 카드에서 잇는 옆 도구(SE05 희석, SE16 물수지, SE20 사례) */
const EXTRA: Partial<Record<TabId, { href: string; label: string; sub: string }[]>> = {
  gas: [{ href: '#/tool/dilution', label: '희석·혼합 계산기', sub: 'H2 LEL 희석·질소 희석량(SE05)' }],
  trend: [{ href: '#/tool/cases', label: '고장 사례', sub: '팬·펌프·pH·CDA 사례로 원인 좁히기(SE20)' }],
  record: [{ href: '#/tool/semilab/dre', label: 'DRE 탭', sub: '추적자 가스로 출구 유량 재기·체류 시간(SE09)' }, { href: '#/tool/semilab/co2', label: 'CO2 환산 탭', sub: '습/건·mg/Sm³·배출량(SE18)' }],
  caf2: [{ href: '#/tool/dilution', label: '희석·혼합 계산기', sub: '농축 배수·블로우다운 물수지(SE16)' }],
};

export default function SemiLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'gas');
  const [gas, setGas] = useState<string>(() => gasFromHash() ?? 'SiH4');
  const [powderInit, setPowderInit] = useState<string | undefined>(undefined);
  const [powderKey, setPowderKey] = useState(0);

  useEffect(() => {
    const on = () => {
      const t = tabFromHash(); if (t) setTab(t);
      const g = gasFromHash(); if (g) setGas(g);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const go = (t: TabId, extra = '') => {
    setTab(t);
    history.replaceState(history.state, '', `#/tool/semilab/${t}${extra}`);
  };
  const pick = (t: TabId) => go(t, t === 'gas' ? `/${encodeURIComponent(gas)}` : '');
  const pickGas = (id: string) => { setGas(id); go('gas', `/${encodeURIComponent(id)}`); };
  const toPowder = (id: string) => { setPowderInit(id); setPowderKey((k) => k + 1); go('powder'); };
  const cur = TABS.find((t) => t.id === tab)!;

  useEffect(() => { window.scrollTo?.(0, 0); }, [tab]);

  return (
    <div className="conv sl" data-noswipe>
      <div className="sl-tabs" role="tablist" aria-label="도구 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`sl-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="sl-panel"
            className={`sl-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div id="sl-panel" role="tabpanel" aria-labelledby={`sl-tab-${tab}`} className="sl-panel">
        {tab === 'gas' && <TabDict sel={gas} onSel={pickGas} onCalc={toPowder} />}
        {tab === 'flow' && <TabFlow onGas={pickGas} />}
        {tab === 'powder' && <TabPowder key={powderKey} initial={powderInit} />}
        {tab === 'clean' && <TabClean />}
        {tab === 'select' && <TabSelect />}
        {tab === 'section' && <TabSection />}
        {tab === 'trend' && <TabTrend />}
        {tab === 'dre' && <TabDre />}
        {tab === 'trade' && <TabTrade />}
        {tab === 'absorb' && <TabAbsorb />}
        {tab === 'titr' && <TabTitr />}
        {tab === 'caf2' && <TabCaf2 />}
        {tab === 'sludge' && <TabSludge />}
        {tab === 'co2' && <TabCo2 />}
        {tab === 'record' && <TabRecord />}
        {tab === 'move' && <TabMove />}
        {EXTRA[tab] && <SeeAlso items={EXTRA[tab]!} />}
      </div>

      <Premise>{PREMISE[tab]} 실제 운전·정비는 언제나 사이트 절차·제조사 매뉴얼이 우선이에요.</Premise>

      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          {cur.lessons.map((id) => {
            const m = getLessonMeta(id);
            if (!m) return null;
            return (
              <a key={id} className="tool-tile" href={`#/lesson/${id}`}>
                <span className="tool-ico" aria-hidden="true">SE</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}

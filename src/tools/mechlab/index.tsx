// 기계 계산기 묶음 — 기계설계·재료역학 레슨의 «도구» 17개를 탭 하나씩. 계산·풀이 문장은 beam·statics·elements·vib.ts.
// 탭은 주소 세 번째 조각으로 바로 열린다: #/tool/mechlab/beam (App 의 parseHash 는 parts[1] 만 도구 id 로 쓰고 뒤는 무시한다).
import { useEffect, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import TabBeam from './TabBeam';
import TabVib from './TabVib';
import { TabAxial, TabSection, TabSeesaw, TabShaft } from './TabsBasic';
import { TabBuckle, TabFatigue, TabMohr, TabVessel } from './TabsStrength';
import { TabBearing, TabBolt, TabGear, TabOring } from './TabsElements';
import { TabTensile } from './TabTensile';
import { TabAlign } from './TabAlign';
import { TabFlange } from './TabFlange';
import { TabDefect } from './TabDefect';
import './mechlab.css';

export const meta: ToolMeta = { title: '기계 계산기', back: '#/s/mech', kicker: '기계설계·재료역학' };

type TabId = 'seesaw' | 'section' | 'axial' | 'shaft' | 'beam' | 'buckle' | 'vessel' | 'mohr' | 'fatigue' | 'bolt' | 'bearing' | 'gear' | 'oring' | 'vib' | 'tensile' | 'align' | 'flange' | 'defect';
const TABS: readonly { id: TabId; label: string; lessons: string[] }[] = [
  { id: 'beam', label: '보', lessons: ['MD08', 'MD09', 'MD03'] },
  { id: 'seesaw', label: '시소·평형', lessons: ['MD01', 'MD02'] },
  { id: 'section', label: '단면 I·Z', lessons: ['MD03'] },
  { id: 'axial', label: '인장·열', lessons: ['MD04', 'MD06'] },
  { id: 'tensile', label: '인장 시험', lessons: ['MD05', 'MD04'] },
  { id: 'shaft', label: '축 토크', lessons: ['MD07'] },
  { id: 'buckle', label: '좌굴', lessons: ['MD10'] },
  { id: 'vessel', label: '압력 용기', lessons: ['MD11'] },
  { id: 'mohr', label: '모어 원', lessons: ['MD12'] },
  { id: 'fatigue', label: '피로', lessons: ['MD13'] },
  { id: 'bolt', label: '볼트', lessons: ['MD15'] },
  { id: 'flange', label: '체결 순서', lessons: ['MD15'] },
  { id: 'align', label: '축 정렬', lessons: ['MD16', 'MN08'] },
  { id: 'bearing', label: '베어링', lessons: ['MD18'] },
  { id: 'gear', label: '기어', lessons: ['MD19'] },
  { id: 'oring', label: 'O링', lessons: ['MD21'] },
  { id: 'defect', label: '결함 카드 맞히기', lessons: ['MD22'] },
  { id: 'vib', label: '진동', lessons: ['MD25', 'MD17'] },
];
const isTab = (s: string | undefined): s is TabId => TABS.some((t) => t.id === s);
const tabFromHash = (): TabId | undefined => {
  const seg = location.hash.split('/')[3];
  return isTab(seg) ? seg : undefined;
};

const PREMISE: Record<TabId, string> = {
  beam: '곧은 보·탄성 범위·작은 처짐(오일러–베르누이 보)이라고 봐요. 자중은 빼요(넣으려면 등분포 하중으로 더해요). 지지는 이상적인 핀·롤러·완전 고정이고, 처짐은 EI·y″ = M 을 맥컬레이 함수로 정확히 두 번 적분한 값이에요. 평강·각관의 I·Z 는 MD03·MD08 값(각관은 모서리 둥글기 무시).',
  seesaw: '판의 무게와 받침 마찰은 무시하고, 사람 무게는 한 점에 걸린다고 봐요. 기울어진 그림은 보기용이에요(진짜 시소는 균형이 안 맞으면 끝까지 기울어요). 9.8 이 양쪽에 같이 곱해져 균형 자리는 kg 로만 따져도 같아요.',
  section: '각관 모서리의 둥글기는 무시한 날카로운 모서리 값이에요(규격표 값과 조금 달라요). T형은 플랜지가 위, 하중은 위에서 아래(가로축 굽힘)라고 봐요. 얇은 판의 국부 좌굴은 따로 봐야 해요.',
  axial: '탄성 범위(후크 법칙)·고른 단면·한 재료라고 봐요. E·α·항복은 레슨의 대략값(강 200 GPa·12 × 10⁻⁶·275 MPa 계산용, SUS304 193 GPa·17·205, 알루미늄 70 GPa·23, PVC 3 GPa·70)이에요. 플라스틱은 크리프·온도로 E 가 많이 떨어져요(MD04). 구속은 벽이 전혀 안 밀리는 이상 조건이에요.',
  shaft: '꽉 찬 원형(또는 속 빈 원형) 축의 순수 비틀림이에요. 굽힘이 같이 걸리면 모어 원 탭(상당 비틀림)을 쓰세요. 키 홈·피로는 빠져 있어 실제 지름은 여유를 두고 표준값으로 올려요. 비틀림각의 G 는 강 80 GPa(문헌 77~80).',
  buckle: '곧은 기둥·하중이 가운데·이상적인 끝 조건이에요(고정–핀 K 는 이론 0.699 를 0.7 로). 세장비가 λ_c 보다 작으면 존슨 포물선으로 바꿔 보여 줘요. 실제 기둥은 처음 굽음·잔류 응력 때문에 더 낮은 하중에 무너져요 — 설계는 해당 기준의 기둥 곡선과 안전율을 따라요(MD10).',
  vessel: '얇은 벽(r/t ≥ 10)·안지름 D·끝판 영향과 이음부 집중 응력은 무시해요. 필요 두께 식은 원리 이해용 간이식이고, 실제 설계는 적용 규격(압력 용기·배관 기준)의 식·허용 응력·용접 효율을 따라요. PN 은 20 °C 기준 — 온도가 오르면 낮춰요.',
  mohr: '평면 응력(σz = 0)이에요. 진짜 최대 전단과 트레스카는 세 번째 주응력 0 까지 넣어 셈해요. 각도는 x 축에서 반시계가 +, 그림은 τ 를 아래로 + 로 그려 요소와 원이 같은 쪽으로 돌아요. 파손 이론은 연성 재료(항복) 기준이에요.',
  fatigue: '강의 어림이에요: S_e′ ≈ 0.5 S_u(S_u 1,400 MPa 넘으면 약 700), 수정 계수의 곱은 넣은 값 그대로. Kf 는 진폭·평균에 같이 곱했어요(보수적). S–N 직선(10³번 0.9 S_u ↔ 10⁶번 S_e)은 흔한 교재 어림이라 수명 숫자는 크기만 보세요 — 알루미늄처럼 피로 한도가 없는 재료엔 안 맞아요.',
  bolt: 'T = K·d·F 의 K 는 마찰을 다 넣은 실험 값이고, 여기 쓴 0.2·0.10·0.15 는 레슨의 가정값이에요 — 실제 체결 토크는 제조사 토크표·사이트 절차가 우선이에요. 강도 구분의 항복은 공칭(8.8 은 M16 이하 640 MPa). Aₛ 는 ISO 898-1 식. 체결부 C 는 볼트·부재 강성을 넣은 이상 모델이에요.',
  bearing: 'ISO 281 기본 정격 수명(신뢰도 90 %)이에요. 윤활·오염을 넣은 수정 수명(a_ISO)과 신뢰도 계수는 빠져 있어요 — 깨끗한 윤활이면 더 길고, 오염되면 훨씬 짧아요. X·Y 는 카탈로그 표에서. 해독기는 흔한 기호만 알고, 실 기호는 제조사마다 달라요.',
  gear: '표준 평기어(전위 없음)·압력각 20°·같은 모듈이에요. 효율은 넣은 값 그대로, 루이스 굽힘은 동하중·응력 집중을 뺀 기초식(Y 는 잇수별 표 값)이에요. 언더컷 한계 2/sin²α 는 이론값(20° → 17.1, 실용 약 14).',
  oring: '정적 실의 어림 범위(찌그러짐 15~30 %, 충전 85 % 이하, 늘림 5 % 이하)예요 — 정본은 실 제조사 설계 표와 ISO 3601·AS568 홈 치수예요. 공차·열팽창·팽윤은 따로 봐야 해요. 그림의 눌린 모양은 넓이를 같게 둔 어림이에요.',
  tensile: '곡선의 이정표 값만 자료예요 — 연강은 MD05 풀이 ① 값(275 · 440.5 MPa · 23 %), 스테인리스 304 계열은 풀림 판재 규격 최소값(205 · 515 MPa · 40 %), 알루미늄 합금(6061-T6 계열)은 대표값(276 · 310 MPa · 12 %), E 는 MD04 값(200·193·70 GPa). 이정표 사이 모양(항복 평지 길이·균일 연신·넥킹 내리막·파단 응력)은 그림용 어림이에요. 응력은 처음 넓이 기준 공칭 응력, 상온·느린 당김(ISO 6892-1)이에요. 실제 재료는 제품·열처리마다 달라요 — 밀시트(재료 성적서) 값이 우선.',
  align: '두 축 중심선을 곧은 직선으로 보고, 펌프(고정) 축을 기준선으로 모터만 옮긴다고 봐요(MD16 풀이 ②의 일차식). 다이얼 브래킷 처짐(sag)·축 끝 간격·열 성장은 빼고 계산해요(열 성장은 아래 따로). 다이얼 바늘의 +·− 규칙은 장비마다 달라 «모터가 높다/낮다»로 바로 고르게 했어요. 정렬 허용값은 회전수·커플링별 표와 사이트 기준이 정하고, 소프트 풋 0.05 mm 는 MN08 의 흔한 목표예요.',
  flange: '번호는 12시에서 시계 방향, 별 순서는 «1번 → 맞은편 → 90° 옆 → 그 맞은편»을 그대로 짠 한 가지 예예요(실제 번호표는 사이트 절차·ASME PCC-1 같은 지침). 단계 30 · 60 · 100 % 와 둘레 확인은 MD15 의 예시 비율이에요. «쏠림»은 볼트 힘의 무게 중심이 가운데서 벗어난 정도를 보여 주는 그림용 지표이고, 옆 볼트를 조일 때 먼저 조인 볼트 축력이 빠지는 간섭(탄성 상호 작용)은 계산하지 않았어요.',
  defect: '그림은 사진이 아닌 손그림이라 크기·모양을 과장했어요(V 개선 맞대기 용접 단면·비드 윗면). 이름·원인·검사는 MD22 레슨 본문에 적힌 것만 담았고, 레슨이 원인이나 검사를 짝짓지 않은 카드는 비워 두었어요. 실제 결함 판정·합격 기준은 적용 규격과 자격 있는 검사자가 정해요.',
  vib: '1자유도(질량 하나·스프링 하나·점성 감쇠)이고 기초는 단단하다고 봐요. 실제 기계는 여러 모드·흔들기(로킹)가 있어요. 15.76 = √9,806.65 ÷ 2π 로 정적 처짐이 선형 스프링일 때만 맞아요. 방진 고르기는 감쇠 무시 어림이라 ζ 만큼 차단이 조금 덜 돼요. 움직이는 그림의 박자는 보기용으로 늦췄어요.',
};

export default function MechLab() {
  const [tab, setTab] = useState<TabId>(() => tabFromHash() ?? 'beam');
  useEffect(() => {
    const on = () => { const t = tabFromHash(); if (t) setTab(t); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const pick = (t: TabId) => {
    setTab(t);
    history.replaceState(history.state, '', `#/tool/mechlab/${t}`);
  };
  const cur = TABS.find((t) => t.id === tab)!;
  return (
    <div className="conv ml" data-noswipe>
      <div className="ml-tabs" role="tablist" aria-label="계산 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`ml-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="ml-panel"
            className={`ml-tab${tab === t.id ? ' on' : ''}`} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>
      <div id="ml-panel" role="tabpanel" aria-labelledby={`ml-tab-${tab}`} className="ml-panel">
        {tab === 'beam' && <TabBeam />}
        {tab === 'seesaw' && <TabSeesaw />}
        {tab === 'section' && <TabSection />}
        {tab === 'axial' && <TabAxial />}
        {tab === 'shaft' && <TabShaft />}
        {tab === 'buckle' && <TabBuckle />}
        {tab === 'vessel' && <TabVessel />}
        {tab === 'mohr' && <TabMohr />}
        {tab === 'fatigue' && <TabFatigue />}
        {tab === 'bolt' && <TabBolt />}
        {tab === 'bearing' && <TabBearing />}
        {tab === 'gear' && <TabGear />}
        {tab === 'oring' && <TabOring />}
        {tab === 'vib' && <TabVib />}
        {tab === 'tensile' && <TabTensile />}
        {tab === 'align' && <TabAlign />}
        {tab === 'flange' && <TabFlange />}
        {tab === 'defect' && <TabDefect />}
      </div>
      <p className="calc-note small"><b>이 값의 전제.</b> {PREMISE[tab]}</p>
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
          <a className="tool-tile" href="#/tool/fits"><span className="tool-ico" aria-hidden="true">⌀</span><span className="tool-name">끼워맞춤 계산기 (MD23)</span></a>
        </div>
      </section>
    </div>
  );
}

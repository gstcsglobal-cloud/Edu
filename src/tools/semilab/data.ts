// 공정·배기 실험실 — 글 데이터(가스 카드·공정 흐름·스크러버 단면). 모든 문장은 SE 레슨(과 chem L28) 본문에 적힌 것만.
// 노출 기준은 SE02 «노출 기준 표 한 곳»(NIOSH Pocket Guide REL·IDLH)을 그대로 옮긴다 — 다른 숫자를 더하지 않는다.
import type { PfcId } from '../../engine';

export type HazClass = 'pyro' | 'toxic' | 'corr' | 'oxid' | 'flam' | 'ghg' | 'acidgas';
export const CLASSES: readonly { id: HazClass; label: string; short: string }[] = [
  { id: 'pyro', label: '자연발화성', short: '자발' },
  { id: 'toxic', label: '독성', short: '독성' },
  { id: 'corr', label: '부식성', short: '부식' },
  { id: 'oxid', label: '산화성', short: '산화' },
  { id: 'flam', label: '가연성', short: '가연' },
  { id: 'ghg', label: '온난화', short: '온난' },
  { id: 'acidgas', label: '물과 만나 산', short: '산성' },
];

export interface Gas {
  id: string; name: string; classes: HazClass[];
  /** 대표 위험(짧게) */ hazard: string[];
  /** 어느 공정에서 오나 */ where: string;
  /** 처리 방식 */ treat: string[];
  /** 대표 반응식 */ eq?: string[];
  /** SE02 노출 기준 표(NIOSH) — 그 표에 있는 가스만 */ expo?: string;
  /** chem PFC 표의 AR6 GWP-100 */ gwp?: PfcId;
  /** 파우더·산 계산 탭에 있는 가스 */ calc?: boolean;
  lessons: string[];
}

export const GASES: readonly Gas[] = [
  { id: 'SiH4', name: '실레인', classes: ['pyro', 'flam'], hazard: ['공기만 만나도 저절로 불붙어요(불씨가 필요 없음).', '처리되지 않은 채 덕트로 가면 그 자리에서 불붙거나 가루가 쌓일 수 있어요.'],
    where: '증착(산화막·폴리실리콘), 에피', treat: ['통제된 불꽃에서 태워 SiO2 가루로(연소식·히터식) — 뒤의 습식이 가루를 받아요.', '처리 안 되는 상태에서는 공정 가스가 흐르지 않게 인터록으로 묶어요(우회 금지).'],
    eq: ['SiH4 + 2 O2 → SiO2 + 2 H2O — SiH4 1 mol → SiO2 60.08 g'], expo: 'REL 5 ppm · IDLH 정해지지 않음', calc: true, lessons: ['SE02', 'SE03', 'SE07'] },
  { id: 'AsH3', name: '아르신', classes: ['toxic'], hazard: ['아주 적은 양으로도 치명적 — 양은 적어도 가장 무서운 배기.', '물에 잘 녹지 않아요.'],
    where: '이온 주입·확산(도핑)', treat: ['연소(산화) 또는 건식 흡착 — 습식만으로는 부족해요.', '독성은 «출구 잔량»(ppm)으로 판단해요. 흡착은 파과 관리가 핵심.'],
    eq: ['2 AsH3 + 3 O2 → As2O3 + 3 H2O — 비소 가루는 독성 물질로 세정수·파우더에 남아요'], expo: 'REL 상한 0.002 mg/m³(15분) · IDLH 3 ppm', calc: true, lessons: ['SE02', 'SE05'] },
  { id: 'PH3', name: '포스핀', classes: ['toxic'], hazard: ['아주 독해요.', '물에 잘 녹지 않아요.'],
    where: '이온 주입·확산(도핑)', treat: ['연소(산화) 또는 건식 흡착.'],
    eq: ['2 PH3 + 4 O2 → P2O5 + 3 H2O'], expo: 'REL 0.3 ppm(단시간 1 ppm) · IDLH 50 ppm', calc: true, lessons: ['SE02', 'SE05'] },
  { id: 'B2H6', name: '디보레인', classes: ['toxic', 'pyro'], hazard: ['아주 독하고, 공기 중에서 저절로 불붙을 수 있어요.', '물과 만나면 가연성 H2 를 6배로 내요.'],
    where: '이온 주입·확산·에피(도핑)', treat: ['연소(산화) 또는 건식 흡착. 습식으로 갈 때는 새로 생긴 H2 를 설계에서 놓치지 않아요.'],
    eq: ['B2H6 + 3 O2 → B2O3 + 3 H2O', 'B2H6 + 6 H2O → 2 B(OH)3 + 6 H2'], expo: 'REL 0.1 ppm · IDLH 15 ppm', calc: true, lessons: ['SE02', 'SE05'] },
  { id: 'HF', name: '불화수소', classes: ['corr', 'toxic', 'acidgas'], hazard: ['물에 아주 잘 녹아 산이 돼요 — 부식·피부 화상.', '세정수·노즐·충전물 점검은 HF 노출 위험이 커요(내산 보호구, 칼슘 글루코네이트 겔 위치 확인).'],
    where: '식각·챔버 세정·WF6 증착, 그리고 버너가 F 를 바꾼 결과', treat: ['습식(알칼리 물)이 잡아요 — HF 1 mol ↔ NaOH 1 mol.', '중화 뒤 F⁻ 는 NaF 로 녹아 남아요 → 칼슘으로 CaF2 침전(SE14).'],
    eq: ['HF + NaOH → NaF + H2O', '약산 pKa 3.17'], expo: 'REL 3 ppm(상한 6 ppm, 15분) · IDLH 30 ppm', lessons: ['SE02', 'SE06', 'SE12', 'SE13', 'SE14'] },
  { id: 'HCl', name: '염화수소', classes: ['corr', 'acidgas'], hazard: ['물에 아주 잘 녹아 강산이 돼요.', 'NH3 와 만나면 NH4Cl 흰 가루 → 막힘.'],
    where: '증착(TiCl4·DCS), 염소계 식각, 버너가 Cl 을 바꾼 결과', treat: ['습식이 잘 잡아요 — HCl 1 mol ↔ NaOH 1 mol.'],
    eq: ['HCl + NaOH → NaCl + H2O', 'NH3 + HCl → NH4Cl(고체)'], expo: 'REL 상한 5 ppm · IDLH 50 ppm', lessons: ['SE02', 'SE12', 'SE13'] },
  { id: 'Cl2', name: '염소', classes: ['toxic', 'corr', 'oxid'], hazard: ['독성 + 부식성 + 산화성을 함께 가져요.', '물에는 조금만 녹아요.'],
    where: '염소계 식각(알루미늄·폴리실리콘)', treat: ['물만으로는 덜 잡히고 알칼리에서 반응해 잡혀요.'],
    eq: ['Cl2 + 2 NaOH → NaCl + NaOCl + H2O'], expo: 'REL 상한 0.5 ppm(15분) · IDLH 10 ppm', calc: true, lessons: ['SE02', 'SE04', 'SE12'] },
  { id: 'BCl3', name: '삼염화붕소', classes: ['corr', 'toxic', 'acidgas'], hazard: ['물과 만나면 HCl 을 3배로 내요 — 습기 만나면 배관 안에서 산과 가루.'],
    where: '염소계 식각', treat: ['습식이 잡아요(물과 반응하는 가스).'],
    eq: ['BCl3 + 3 H2O → B(OH)3 + 3 HCl'], calc: true, lessons: ['SE02', 'SE04'] },
  { id: 'NH3', name: '암모니아', classes: ['toxic', 'corr', 'flam'], hazard: ['독성 + 부식성 + 가연성(폭발 범위 약 15~28 vol%).', 'HCl 과 만나면 NH4Cl 흰 가루.'],
    where: '증착(질화막 Si3N4, TiN)', treat: ['산성 물에서 잘 잡혀요(NH3 + H⁺ → NH4⁺) — 알칼리 물에서는 다시 가스로 나와요.', 'N 이 들어 있어 태우면 NOx 가 늘 수 있어요(연료 NOx).'],
    eq: ['3 SiH4 + 4 NH3 → Si3N4 + 12 H2'], expo: 'REL 25 ppm(단시간 35 ppm) · IDLH 300 ppm', lessons: ['SE02', 'SE03', 'SE12', 'SE11'] },
  { id: 'WF6', name: '육불화텅스텐', classes: ['corr', 'toxic', 'acidgas'], hazard: ['물과 만나면 HF 를 6배로 내요.'],
    where: '증착(텅스텐 막)', treat: ['F 원자 6개 → HF 6개 — 습식·중화 부하로 셈해요.'],
    eq: ['WF6 + 3 H2 → W + 6 HF', 'WF6 + 3 H2O → WO3 + 6 HF'], calc: true, lessons: ['SE02', 'SE03'] },
  { id: 'NF3', name: '삼불화질소', classes: ['oxid', 'toxic', 'ghg'], hazard: ['남을 더 잘 타게 하는 산화성 + 독성 + 온난화.', '챔버 세정 시간대에 불소가 한꺼번에 몰려와요.'],
    where: '챔버 세정(원격 플라스마)', treat: ['버너(연료의 H)가 F 를 HF 로 바꿔 두고, 습식이 HF 를 받아요.', '세정 시간대에 버너·화염이 정상인지가 가장 중요해요.'],
    eq: ['4 NF3 + 3 CH4 + 3 O2 → 2 N2 + 12 HF + 3 CO2', 'NF3 1 mol → HF 최대 3 mol'], expo: 'REL 10 ppm · IDLH 1,000 ppm', gwp: 'NF3', calc: true, lessons: ['SE02', 'SE06', 'SE11'] },
  { id: 'F2', name: '불소', classes: ['oxid', 'toxic'], hazard: ['반응성이 아주 커요.', '물로만 받으면 덜 잡혀 출구로 빠지거나, 묽은 NaOH 에서 독성 OF2 가 생길 수 있다고 알려져 있어요.'],
    where: '챔버 세정 배기(남은 F 라디칼끼리 붙어서)', treat: ['버너에서 HF 로 바꿔 두는 것이 기본 원칙(F2 + H2 → 2 HF).'],
    eq: ['F2 + H2 → 2 HF', '2 F2 + 2 H2O → 4 HF + O2'], expo: 'REL 0.1 ppm · IDLH 25 ppm', calc: true, lessons: ['SE02', 'SE06'] },
  { id: 'N2O', name: '아산화질소', classes: ['oxid'], hazard: ['자기는 안 타도 남을 더 잘 타게 해요.', '가연성·자연발화성 가스와 한 배관에서 만나면 처리 장치 앞에서 반응할 수 있어요.'],
    where: '공정 가스(산화성)', treat: ['배기 라인을 나누거나 섞이기 전에 처리·희석해요(혼합 위험).', 'N 이 들어 있어 NOx 쪽으로 갈 수 있어요(연료 NOx).'], lessons: ['SE02', 'SE11'] },
  { id: 'H2', name: '수소', classes: ['flam'], hazard: ['연소 한계가 아주 넓어요(공기 중 약 4.0~75 vol%).', '25 %LEL = 1.0 vol%.'],
    where: '에피·어닐(아주 많은 양)', treat: ['연소식으로 태우거나, N2 로 묽혀 폭발 하한 한참 아래로(희석 N2 가 끊기는 순간이 가장 위험).'],
    eq: ['H2 10 SLM → 1.0 vol% 까지 N2 990 SLM(SE05 풀이)'], lessons: ['SE05'] },
  { id: 'CH4', name: '메탄(LNG)', classes: ['flam'], hazard: ['불씨가 있으면 타는 가연성 가스.'],
    where: '스크러버 버너 연료(LNG 를 메탄으로 봄)', treat: ['버너에서 H 를 대 주어 F 를 HF 로 바꿔요.', '1 LPM ≈ 0.597 kW(저위발열량).'],
    eq: ['CH4 + 2 O2 → CO2 + 2 H2O'], lessons: ['SE07', 'SE08'] },
  { id: 'CF4', name: '사불화탄소', classes: ['ghg'], hazard: ['물에 거의 안 녹고 반응하지 않아요 — PFC 중 가장 깨기 어려워요.', '대기 중에서 수천 년 이상 버텨요.'],
    where: '식각(불소계), 무거운 PFC 처리 때 재생성', treat: ['물로 씻어서는 없어지지 않아요 — 연소(고온 + 충분한 체류 시간 + H 공급) 또는 플라스마로 분해한 뒤 HF 를 물로.', '입구·출구에서 모든 PFC 종을 같이 재요(부산물 CF4 로 DRE 가 음수일 수도).'],
    eq: ['CF4 + 2 H2O → CO2 + 4 HF'], gwp: 'CF4', calc: true, lessons: ['SE04', 'SE07', 'SE09'] },
  { id: 'C2F6', name: '육불화에탄', classes: ['ghg'], hazard: ['«무거운» PFC — 태우면 조각이 식으며 CF4 를 다시 만들 수 있어요.'],
    where: '식각·세정', treat: ['고온·충분한 H·O·체류 시간(3T + H 공급). 배출은 미분해분 + 부산물 CF4 로 셈해요.'], gwp: 'C2F6', calc: true, lessons: ['SE04', 'SE09'] },
  { id: 'C4F8', name: '팔불화사이클로부탄', classes: ['ghg'], hazard: ['«무거운» PFC — C4F8 DRE 는 높아도 출구 CF4 가 입구보다 많을 수 있어요.'],
    where: '식각(불소계)', treat: ['C4F8 만 보고 보고하면 온실가스를 과소평가 — CF4 도 같이 재요.'], gwp: 'c-C4F8', lessons: ['SE04', 'SE09'] },
  { id: 'CHF3', name: '삼불화메탄', classes: ['ghg'], hazard: ['온난화 가스(HFC-23).'],
    where: '식각(불소계)', treat: ['연소·플라스마로 분해 → HF 를 습식으로.'], gwp: 'CHF3', calc: true, lessons: ['SE04'] },
  { id: 'SF6', name: '육불화황', classes: ['ghg'], hazard: ['그 자체 독성은 낮지만 공기를 밀어내 질식 위험.', '아주 큰 온난화.'],
    where: '식각(불소계)', treat: ['분해하면 F → HF(SF6 1 mol → HF 6 mol), S → SOx. SO3 가 있으면 황산 미스트가 생기기 쉬워요.'], gwp: 'SF6', calc: true, lessons: ['SE02', 'SE04', 'SE11'] },
  { id: 'SiF4', name: '사불화규소', classes: ['acidgas'], hazard: ['물을 만나면 가루(SiO2) + 산(HF 4개)으로 갈라져요 — 입구 쪽 젖은 가루 + 부식.', '실제로는 H2SiF6(강산)도 생겨요.'],
    where: '식각(깎인 실리콘), 챔버 세정', treat: ['습식이 잡아요(산성 가스). 중화 계산에 H2SiF6 몫도 넣어요.'],
    eq: ['SiF4 + 2 H2O → SiO2 + 4 HF', '3 SiF4 + 2 H2O → SiO2 + 2 H2SiF6'], calc: true, lessons: ['SE04'] },
  { id: 'HBr', name: '브롬화수소', classes: ['acidgas'], hazard: ['브롬계 식각 라인은 HBr 이 세정수의 주 부하.'],
    where: '식각(브롬계)', treat: ['습식이 잡아요(산성 가스).'], lessons: ['SE04'] },
  { id: 'SiH2Cl2', name: '디클로로실레인(DCS)', classes: [], hazard: ['타면 가루와 산이 함께 나와요(SiF4 와 닮은꼴).'],
    where: '에피(염소계 실리콘 원료)', treat: ['연소식 → 뒤의 습식이 HCl·가루를 받아요.'],
    eq: ['SiH2Cl2 + O2 → SiO2 + 2 HCl'], calc: true, lessons: ['SE05'] },
  { id: 'TEOS', name: '테오스 Si(OC2H5)4', classes: [], hazard: ['액체를 기화해 써요 — 타면 SiO2 가루.'],
    where: '증착(산화막)', treat: ['연소 → SiO2 가루 + CO2 + H2O, 가루는 습식·정비로.'], calc: true, lessons: ['SE03'] },
  { id: 'TiCl4', name: '사염화타이타늄', classes: [], hazard: ['HCl 이 나오고, NH3 와 만나면 NH4Cl 흰 가루.'],
    where: '증착(TiN 막, NH3 와 함께)', treat: ['HCl 은 습식, NH4Cl 은 식는 자리에 붙어 굳으니 히팅 라인으로 막아요.'],
    eq: ['6 TiCl4 + 8 NH3 → 6 TiN + 24 HCl + N2'], calc: true, lessons: ['SE03', 'SE10'] },
  { id: 'TMA', name: '트라이메틸알루미늄', classes: ['pyro'], hazard: ['공기 중에서 저절로 불붙는 액체.'],
    where: 'ALD(알루미늄 산화막)', treat: ['ALD 는 짧은 펄스 + 많은 퍼지 N2 — 산물은 CH4 와 Al2O3 가루.'],
    eq: ['2 Al(CH3)3 + 3 H2O → Al2O3 + 6 CH4'], calc: true, lessons: ['SE03'] },
];
export const gasOf = (id: string) => GASES.find((x) => x.id === id);

// ── 공정 흐름 지도 (SE01) ────────────────────────────────────────────
export interface Proc { id: string; label: string; what: string; gases: string[]; load: string; lessons: string[] }
export const PROCS: readonly Proc[] = [
  { id: 'ox', label: '산화', what: '실리콘 표면에 SiO2 막을 길러요(O2·H2O, 높은 온도).', gases: ['H2'], load: '배기 부담은 작은 편 — H2 를 쓰는 방식도 있어요.', lessons: ['SE01'] },
  { id: 'photo', label: '포토(노광)', what: '빛으로 무늬를 새겨요.', gases: [], load: '액체 약품 중심 → 가스 스크러버 부담은 작아요(다른 배기·폐수 계통).', lessons: ['SE01'] },
  { id: 'etch', label: '식각', what: '무늬대로 깎아요 — F·Cl 이 재료를 기체 분자로 바꿔 떼어 내요.', gases: ['CF4', 'CHF3', 'C4F8', 'SF6', 'NF3', 'Cl2', 'BCl3', 'HBr', 'SiF4'], load: '불소·염소 부하(HF·HCl), PFC, 젖은 가루 + 산 → 부식이 몰려요.', lessons: ['SE04', 'SE01'] },
  { id: 'dep', label: '증착(CVD·ALD)', what: '막을 쌓아요 — 웨이퍼에 붙지 못한 가스가 스크러버로.', gases: ['SiH4', 'TEOS', 'NH3', 'WF6', 'TiCl4', 'TMA'], load: '가루(SiO2 등)·HCl·HF — 막힘의 주범.', lessons: ['SE03', 'SE01'] },
  { id: 'dope', label: '확산·이온 주입·에피', what: '불순물을 넣거나 결정을 키워요.', gases: ['AsH3', 'PH3', 'B2H6', 'H2', 'SiH2Cl2'], load: '적지만 독한 수소화물 + 많지만 타는 H2.', lessons: ['SE05', 'SE01'] },
  { id: 'cmp', label: 'CMP(연마)', what: '슬러리로 갈아요.', gases: [], load: '폐수 쪽 — 가스 스크러버로는 거의 안 와요.', lessons: ['SE01'] },
  { id: 'clean', label: '챔버 세정', what: '장비 안쪽 막을 NF3 원격 플라스마로 닦아요.', gases: ['NF3', 'F2', 'SiF4', 'HF'], load: '불소가 한꺼번에 — 세정 시간대에만 세정수 pH 가 뚝(봉우리 = 평균의 몇 배).', lessons: ['SE06', 'SE01'] },
];

// ── 스크러버 단면도 (SE08) ───────────────────────────────────────────
export type Path = 'gas' | 'water' | 'util';
export interface Part {
  id: string; label: string; path: Path; role: string; watch: string; ilk?: string; fail: string; lessons: string[];
  /** 그림 상자(viewBox 340×330) */ box: [number, number, number, number];
}
export const PARTS: readonly Part[] = [
  { id: 'inlet', label: '인렛', path: 'gas', box: [8, 30, 58, 40], role: '공정 펌프 배기가 들어오는 입구. 가루가 쌓이기 쉬운 막힘의 첫 자리.', watch: '인렛 압력·온도', ilk: '압력 높음(막힘) 경보, 공정 쪽에 알림·정지 요청 신호', fail: '파우더 퇴적 → 인렛 압력 ↑ → 공정 정지 위험', lessons: ['SE08', 'SE10'] },
  { id: 'burner', label: '버너', path: 'gas', box: [76, 14, 64, 34], role: 'LNG(메탄)와 O2 또는 CDA 로 불꽃을 만들어요. 화염 감시기가 늘 지켜봐요.', watch: '화염 신호, LNG·O2/CDA 압력·유량', ilk: '화염 상실 시 연료 차단, 연료 압력 이상 시 차단, 점화 전 퍼지 확인', fail: '노즐 막힘·점화 실패·화염 감시기 창 오염 → 화염 상실·불안정', lessons: ['SE08', 'SE09'] },
  { id: 'chamber', label: '반응실', path: 'gas', box: [76, 52, 64, 74], role: '불꽃 뒤의 뜨거운 공간 — 가스가 충분히 오래 머물며 분해돼요(3T).', watch: '반응실 온도', fail: '내화물 손상·파우더 퇴적 → 온도 분포 변화, DRE ↓', lessons: ['SE08', 'SE09'] },
  { id: 'quench', label: '퀜치', path: 'gas', box: [76, 130, 64, 40], role: '뜨거운 가스에 물을 뿌려 급히 식혀요 — 뒤쪽 장치를 지키고 HF 를 녹이기 시작해요.', watch: '퀜치 물 유량, 퀜치 뒤 가스 온도', ilk: '퀜치 물 부족·출구 온도 높음 시 버너 정지', fail: '노즐 막힘·스케일 → 출구 온도 ↑ → 버너 정지', lessons: ['SE08', 'SE11'] },
  { id: 'tower', label: '습식 타워', path: 'gas', box: [176, 60, 70, 110], role: '충전물을 채운 탑에서 물과 가스가 넓게 맞닿아 산성 가스와 가루를 씻어요.', watch: '타워 차압, 순환 유량, pH', ilk: '순환 유량 낮음 경보·정지', fail: '충전물 막힘·스케일·편류 → 차압 ↑, 출구 HF ↑', lessons: ['SE08', 'SE12'] },
  { id: 'demister', label: '데미스터', path: 'gas', box: [176, 24, 70, 30], role: '가스에 실린 작은 물방울(미스트)을 걸러요.', watch: '데미스터 차압', fail: '막힘 → 차압 ↑ / 손상 → 산성 물방울 배출', lessons: ['SE08', 'SE11'] },
  { id: 'fan', label: '배기 팬·덕트', path: 'gas', box: [262, 14, 70, 40], role: '가스를 빨아내 공장 배기 덕트로 — 덕트 부압이 가스 길 전체를 당겨요.', watch: '덕트 부압·팬 상태', ilk: '부압 상실 시 정지(가스가 장비 밖으로 새지 않게)', fail: '부식·불균형 → 부압 ↓', lessons: ['SE08', 'SE10'] },
  { id: 'tank', label: '탱크', path: 'water', box: [160, 200, 110, 50], role: '물 길의 출발점 — 수위·pH·전도도 센서, NaOH 투입, 보충수와 블로우다운.', watch: '수위·pH·전도도', ilk: '저수위 시 펌프·버너 정지', fail: 'pH 전극 오염·드리프트 → 잘못된 약품 투입 / 바닥 슬러지 → 펌프 흡입 막힘', lessons: ['SE08', 'SE13', 'SE16'] },
  { id: 'pump', label: '순환 펌프·노즐', path: 'water', box: [56, 210, 76, 40], role: '탱크 물을 퀜치·타워 노즐로 보내요(탱크 → 펌프 → 노즐 → 탱크).', watch: '펌프 토출 압력·순환 유량', fail: '저수위 흡입·씰 누설·마모 → 순환 유량 ↓ → 출구 HF ↑', lessons: ['SE08', 'SE12'] },
  { id: 'util', label: '유틸리티', path: 'util', box: [8, 268, 324, 50], role: '바깥에서 대 주는 것 — LNG · O2/CDA · N2(퍼지·희석) · PCW(냉각수) · 전기 · 배기 덕트.', watch: '들어오는 공급 압력·유량', fail: '유틸리티 하나만 흔들려도 스크러버가 멈출 수 있어요.', lessons: ['SE08'] },
];
export const PATHS: readonly { id: Path; label: string; dash?: string; color: string }[] = [
  { id: 'gas', label: '가스 길', color: '#c2410c' },
  { id: 'water', label: '물 길', color: '#2563eb', dash: '6 3' },
  { id: 'util', label: '유틸리티 길', color: '#5b6472', dash: '2 3' },
];

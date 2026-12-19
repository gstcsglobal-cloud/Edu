# 학습 어플리케이션 — 작업 지침

여러 과목을 학습자가 **스스로 골라** 배우는 학습 PWA(앱 이름 «학습 어플리케이션», 짧은 이름 «학습»).
언어(영어·일본어·중국어 번체·대만)는 주 영역이고, 기술 과목 12개는 지식 0 → 자격증 → 현장 전문가까지 간다.
사용자와는 **언제나 한국어**로 이야기한다.

## 사용자 확정 사항
- **화면은 라이트 모드가 기본이다.** 별도 지시가 없으면 새 화면·그림·시안도 라이트로 만든다(다크는 눈이 불편하다는 사용자 요청).
- 첫 화면 = 과목 고르기(정해진 시작 순서 없음). 언어 묶음(#/lang/en·ja·zh·zs — zs = 본토 간체·병음만 · 사용자 설정 #/lang/settings · 단어장 #/lang/<언어>/words) + 기술 묶음(#/s/<과목>) + 모든 과목 복습·용어집·왜?·자격증. 마지막 과목은 `learnapp.lastSubject` 에 기억(«이어서»).
- **언어 학습은 `src/lang/**` 담당이 따로 만든다 — 그 아래는 고치지 않는다.** 앱은 `#/lang[/…]` 에서 `src/lang/LangApp.tsx` 기본 내보내기를 `{ path: string[] }`(lang 뒤 조각)로 띄울 뿐이다(나눠 싣기 + 오류 막이).

## 과목 (등록부 `src/content/subjects.ts` — id·머리글자는 고정, 진도·복습 열쇠라 바꾸지 않는다)
| id | 이름 | 레슨 id 머리글자 |
|---|---|---|
| math | 기초 수학·물리 | MA |
| chem | 연소·화학 | L (L01–L35, 옛 자리 그대로) |
| elec | 전기·제어 | EL |
| inst | 계측·센서·제어 | IN |
| fluid | 유체역학 | FL |
| thermo | 열역학·열전달·냉각 | TH |
| mech | 기계설계·재료역학 | MD |
| draw | 도면 읽기(기계·전기·P&ID) | DR |
| matl | 재료·부식 | MT |
| semi | 반도체 배기가스·수처리 | SE |
| safety | 안전 | SF |
| maint | 설비 보전·신뢰성 | MN |

- 파일 자리: chem 은 옛 자리(`src/content/lessons/LNN.json` · `glossary.json`+`glossary-parts/` · `checks/LNN.test.ts` · `summaries/P<n>.json`) — **옮기지 않는다**.
  다른 과목은 `src/content/subjects/<id>/lessons/<PREFIX><NN>.json` · `subjects/<id>/glossary/*.json` · `subjects/<id>/checks/<ID>.test.ts` · `subjects/<id>/summaries/P<n>.json`.
- 레슨 id = 머리글자 + 두 자리 번호(`no`), 문항 id = `<레슨 id>-q<n>`. 레슨·문항 id·용어는 **모든 과목을 통틀어** 하나뿐(검사).
  과목은 id 머리글자로 정한다(레슨에 subject 칸 없음). 레슨 `part` 는 등록부의 그 과목 `parts` 번호여야 한다.
- 커리큘럼(파트 제목·계획된 레슨 제목)은 등록부 `parts: [{ no, title, lessons: [...] }]` 에 채운다 — 지금 새 과목은 자리표시(TODO). 번호는 파트를 넘어 이어진다.
- 경로: `#/s/<id>` 과목 홈 · `#/s/<id>/summary/<n>` · `#/review[/<id>]` · `#/glossary[/<id>]` · `#/whys[/<id>]` · `#/cert[/<id>][/<라벨>]`.
  chem 옛 경로(`#/lesson/L24` · `#/summary/1` · `#/calc` · `#/sim` · `#/convert` · `#/pfc` · `#/game`)는 그대로 산다. 진도 열쇠 `chemlab.v1` 형식은 바꾸지 않는다.

## 연소·화학(chem) 확정 사항
- 35강(Part 1 = 1–7, Part 2 = 8–17, Part 3 = 18–28, Part 4 = 29–35). L07 반응식 게임 카드는 개념보다 앞 자리 그대로.
- 레슨마다 기초 / 심화 / 전문 세 층. 자격 사다리: 위험물산업기사 → 가스(산업)기사 → 대기환경기사 → 화공기사 → 기술사.

## 고치기 전에
- 집필 기준은 `CONTENT_GUIDE.md` 한 곳. 데이터 형식은 `src/content/schema.ts` 한 곳(그림 id 는 `src/lib/kinds.ts` 와 같이).
- 자격증 라벨은 `src/content/certs.ts` 의 `CERTS` 글자 그대로만, 그리고 그 과목 등록부 `certs` 에 있는 것만(화공기사는 2022 개편 과목명 — «반응공학» 금지).
  기술 과목 라벨은 임시 — 커리큘럼 담당이 확인한 시험·과목명이 오면 `certs.ts` 에서 고친다.
- 레슨의 숫자는 검사 파일로 다시 계산해 대조한다(chem `src/content/checks/LNN.test.ts`, 다른 과목 `subjects/<id>/checks/<ID>.test.ts` — `checks/_lesson.ts` 의 `load(id)` 가 과목 폴더를 찾는다). 숫자를 바꾸면 그 검사도 같이.
- 용어집은 모든 과목 파일을 합친 한 벌이다. 같은 용어를 두 곳에 두지 않는다(과목이 달라도 — 검사가 잡는다). 다른 과목 용어를 [[ ]] 로 그대로 써도 된다.
- 단열 화염 온도는 해리 무시 계산(메탄-공기 ≈ 2,326 K, 평형 ≈ 2,226 K) — 억지로 맞추지 않고 화면에 밝힌다.
- 같은 상수는 같은 글자로(목록: `CONTENT_GUIDE.md` §4) — 2,326 K · 28.96 g/mol · O2 질량 23.1 %(시험 관례 23.2) · 에탄·프로판·부탄 · 메탄 자연발화 약 537 °C · 원자량은 IUPAC 2021 합(NO2 46.005).
- 공개 저장소다: 실명·고객사·사이트·S/N·비밀값 금지.
- `main` 에 push 하면 테스트 → 빌드 → GitHub Pages(`/Edu/`) 자동 배포. 테스트가 붉으면 배포되지 않는다.

## 검사
`npx tsc -b --noEmit` · `npx vitest run` · `npm run build`. 화면은 Playwright 390×844 로 콘솔 오류 0 확인.

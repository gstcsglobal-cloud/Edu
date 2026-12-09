# 외국어 학습 (`#/lang`) — 콘텐츠 집필 안내

영어(en) · 일본어(ja) · 중국어 대만(zh, 번체자 + 주음부호 + 한어병음). 화면 글은 한국어.
코드는 고치지 않고 **JSON 만 더하면** 새 단원이 화면에 나온다. 형식의 정본은 `schema.ts`, 검사는 `content.test.ts`.

## 폴더

```
src/lang/
  schema.ts            데이터 형식(유일한 정본)
  content/<lang>/course.json      단계(stage) 목록과 단계별 단원 id 순서
  content/<lang>/units/<id>.json  단원 하나 = 레슨 여러 개 = 문항 여러 개
  engine/              순수 TS: 채점(check) · 병음/주음(pinyin) · 간격 반복(srs) · XP/연속(stats) · 문항 만들기(quiz) · 배치 시험(placement)
  store.ts             진도 저장(localStorage 'chemlab.lang.v1' — 깨져도 던지지 않음)
  audio.ts             speechSynthesis(읽기) · SpeechRecognition(있을 때만, 선택)
  ui/ · LangApp.tsx · lang.css
```

## 계층

Course(언어) → Stage(단계) → Unit(단원) → Lesson(레슨) → Item(문항).

본 과정 단계(`track: "main"`): 1 소리와 글자 → 2 생존 표현 → 3 기초 문법 → 4 일상 회화 → 5 업무 회화.
그 밖에 `track: "field"`(현장 부록)와 `track: "exam"`(시험 대비)이 있다. `units: []` 인 단계는 화면에 «준비 중».

새 단원을 넣는 법:
1. `content/<lang>/units/<단원 id>.json` 을 만든다(파일 이름 = 단원 id).
2. `course.json` 의 알맞은 단계 `units` 배열에 id 를 순서대로 넣는다. 단원의 `stage` 는 그 단계 id 와 같아야 한다.
3. `npx vitest run src/lang` — 위반이 있으면 «어느 파일/레슨/문항: 무엇» 으로 알려 준다.

## id 규칙

- 모든 id(단계·단원·레슨·문항)는 **전역 유일**, 언어 접두어로 시작(`ja-`, `zh-`, `en-`).
- 한 번 배포한 문항 id 는 바꾸지 않는다 — 학습자의 복습 상자가 id 로 기억한다.

## 문항 종류(`type`)

| type | 쓰임 | 꼭 있어야 할 것 |
|---|---|---|
| `script` | 글자·소리(가나·주음부호) | `char`, `answer`(로마자·병음 글자), `ko`(한국어 근사음), 권장 `mnemonic`, `set`(같은 집합끼리 보기). 중국어는 `say`(대표 글자)+`sayReading`(병음). 소리만으로 구별 안 되는 글자(を·ぢ·づ)는 `noListen: true` |
| `vocab` | 낱말·표현 카드(배우기 + 복습 퀴즈 재료) | `term`, `ko`, ja/zh 는 `reading` 필수. `phrase: true` 면 표현집 «상황 표현». 예문 `ex: {t, r, ko}` |
| `listen` | 듣고 고르기 | `audio`, `q`, `choices`, `answer`(choices 안에) |
| `read` | 읽고 고르기(뜻·강세·성조) | `prompt`, `q`, `choices`, `answer`. 소리는 답한 뒤에만 나온다 |
| `build` | 낱말 조각 순서 맞추기 | `ko`, `tiles`(정답 순서), `sep`(영어 `" "`, 일·중 `""`), `answer` = `tiles.join(sep)`, 선택 `extra`(헷갈림 조각), `alts`(다른 정답 순서) |
| `fill` | 빈칸 | `text`(`___` 정확히 하나), `answer`, `ko`. `choices` 가 있으면 고르기, 없으면 입력. `alts` = 같이 맞는 표기 |
| `speak` | 섀도잉 | `text`, `ko`, 선택 `tip`. 음성 인식이 없어도 진행된다 |
| `dialogue` | 역할 대화 | `title`, `scene`, `role`(학습자 역할), `lines: [{who, t, r?, ko}]` |
| `grammar` | 한국어 설명 카드 | `title`, `body`, `examples`, 선택 `whys`(«왜 이렇게 말해요?» `{q, a, more}` — 화학 레슨의 Why 와 같은 모양) |
| `prompt` | 시험 말하기(OPIc · TOEIC Speaking) | `exam`, `q`, `qko`, `model`, `modelKo`, `structure[]`, `tips[]` |

공통 선택: `explain`(채점 뒤 한국어 설명), `tags`(시험 꼬리표 — 문항에 없으면 단원 `tags` 를 쓴다).

`body`·`a`·`mnemonic` 서식: `**굵게**`, 빈 줄 = 문단, `- ` 목록, `1. ` 번호 목록.

## 읽기 규칙(검사가 잡는다)

- **일본어**: `reading` 은 가나만(한자 X). 한자가 든 예문·대사·문장에는 `r`/`reading` 을 단다. 가타카나 외래어는 읽기도 가타카나 그대로.
- **중국어**: 글자는 **번체자**(간체자가 섞이면 실패). `reading` 은 **성조 부호 병음**, 낱말 안은 붙여 쓰고(`gōngchéngshī`) 낱말 사이는 띄운다.
  a/o/e 로 시작하는 음절이 낱말 중간에 오면 격음 부호(`zǎo'ān`). **한자 수 = 음절 수**여야 한다.
  성조는 사전 성조로 적되 一·不 는 학습서 관례대로 바뀐 성조(`yí ge`, `bú shì`), 3+3 은 원래대로(`nǐ hǎo`).
  대만 발음을 따른다(예: 名字 `míngzì`). 주음부호는 적지 않는다 — 엔진이 병음에서 만든다(`engine/pinyin.ts`).
- **영어**: `reading` 은 넣는다면 `/IPA/` 꼴.
- 한국어 뜻(`ko`)은 비우지 않는다. 실존 회사·고객사·사람 이름을 쓰지 않는다(예시 이름은 흔한 가상 이름).

## 채점이 알아서 맞춰 주는 것

대소문자, 문장부호, 전각/반각, 가타카나↔히라가나, 가나 읽기로 쓴 답(`てんけん` = `点検`, `reading` 이 있을 때),
병음 성조 숫자↔부호(`xie4xie` = `xièxie`, `lv4` = `lǜ`), 영어 축약형(`I'm` = `I am`). 그 밖의 다른 정답은 `alts` 에.

## 시험 꼬리표

`JLPT-N5`·`JLPT-N4`·`JLPT-N3` · `TOCFL-A1`·`TOCFL-A2`·`TOCFL-B1` · `CEFR-A2`·`CEFR-B1`(영어 일상 회화) · `OPIc` · `TOEIC-S`(토익 스피킹). 시험 대비 탭에서 꼬리표별 15문제 연습이 생긴다.

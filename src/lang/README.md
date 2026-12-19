# 외국어 학습 (`#/lang`) — 콘텐츠 집필 안내

영어(en) · 일본어(ja) · 중국어 대만(zh, 번체자 + 주음부호 + 한어병음) · 중국어 본토(zs, 간체자 + 한어병음, 주음부호 없음). 화면 글은 한국어.
zh 와 zs 는 **따로 과정**이다(글자·낱말·발음 관례가 다르다). 채점(병음 숫자↔부호)과 읽기 규칙 일부만 같이 쓴다(`isChinese`).
코드는 고치지 않고 **JSON 만 더하면** 새 단원이 화면에 나온다. 형식의 정본은 `schema.ts`, 검사는 `content.test.ts`.

## 폴더

```
src/lang/
  schema.ts            데이터 형식(유일한 정본)
  content/<lang>/course.json      단계(stage) 목록과 단계별 단원 id 순서
  content/<lang>/units/<id>.json  단원 하나 = 레슨 여러 개 = 문항 여러 개
  engine/              순수 TS: 채점(check) · 병음/주음(pinyin) · 간격 반복(srs) · XP/연속(stats) · 문항 만들기(quiz) · 배치 시험(placement)
  store.ts             진도 저장(localStorage 'chemlab.lang.v1' — 깨져도 던지지 않음). 단어장 상자는 vocab 칸(레슨 상자와 따로)
  settings.ts          사용자 설정(localStorage 'chemlab.lang.settings.v1' — 진도와 다른 열쇠)
  theme.ts             라이트·다크 × 강조색 5가지(대비 4.5:1 검사)
  audio.ts             speechSynthesis(읽기 · 목소리 종류) · 녹음 재생 · SpeechRecognition(있을 때만, 선택)
  clips.ts             녹음 목소리(public/tts) — 열쇠(hash) · 목록(index.json) · 목소리 종류별 고르기
  contentRules.ts      중국어 글 규칙(zh 번체 · zs 간체 · 병음 · 얼화) — 단원 검사와 단어장 검사가 같이 쓴다
  engine/hanzi.ts      간체 전용·번체 전용 글자 표(OpenCC 에서 한 번 만들어 둔 고정 표)
  vocab/words.json     단어장 1,000 낱말(네 언어 한 줄) · vocab/deck.ts 거르기·오늘 카드·퀴즈
  ui/ · LangApp.tsx · lang.css   (ui/vocab.tsx 단어장 · ui/settings.tsx 설정)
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

- 모든 id(단계·단원·레슨·문항)는 **전역 유일**, 언어 접두어로 시작(`ja-`, `zh-`, `zs-`, `en-`).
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
- **중국어 본토(zs)**: 글자는 **간체자**(번체 전용 글자가 섞이면 실패 — `engine/hanzi.ts`). 병음은 본토 발음(예: 垃圾 `lājī`, 星期 `xīngqī`).
  **주음부호는 한 글자도 쓰지 않는다**(글·읽기·설명 모두). 소리 단원(`script`)은 병음 글자(b·ang·zh…)로 만들고 `say`·`sayReading` 은 있으면 검사한다.
  얼화(儿化): `一点儿` = `yìdiǎnr` — 음절 끝 r 하나가 儿 한 글자를 대신한다(한자 수 = 음절 수 + 얼화 수). 과정 `tts` 는 `["zh-CN"]`.
- **영어**: `reading` 은 넣는다면 `/IPA/` 꼴.
- 한국어 뜻(`ko`)은 비우지 않는다. 실존 회사·고객사·사람 이름을 쓰지 않는다(예시 이름은 흔한 가상 이름).

## 채점이 알아서 맞춰 주는 것

대소문자, 문장부호, 전각/반각, 가타카나↔히라가나, 가나 읽기로 쓴 답(`てんけん` = `点検`, `reading` 이 있을 때),
병음 성조 숫자↔부호(`xie4xie` = `xièxie`, `lv4` = `lǜ`), 영어 축약형(`I'm` = `I am`). 그 밖의 다른 정답은 `alts` 에.

## 시험 꼬리표

`JLPT-N5`·`JLPT-N4`·`JLPT-N3` · `TOCFL-A1`·`TOCFL-A2`·`TOCFL-B1`(대만) · `HSK-1`~`HSK-4`(본토) · `CEFR-A2`·`CEFR-B1`(영어 일상 회화) · `OPIc` · `TOEIC-S`(토익 스피킹).
목록과 화면 이름표는 `schema.ts` 의 `EXAM_TAGS` 한 곳 — 목록 밖 꼬리표는 검사가 잡는다. 시험 대비 탭에서 꼬리표별 연습(기본 15문제, 설정에서 10–30)이 생긴다.

## 소리(audio.ts) — 다른 언어 목소리로 읽지 않는다

- 맞는 언어 목소리가 없으면 **읽지 않고** `'no-voice'` → 화면에 «이 기기에 ○○ 목소리가 없습니다 — 설치 방법»(안드로이드·iPhone·PC).
  예전처럼 lang 만 정해 읽으면 많은 휴대폰이 한국어 목소리로 외국어를 읽었다(«한국인 발음»). 목록을 아예 안 주는 브라우저(일부 iOS)만 lang 으로 읽는다.
- 중국어: zh 는 zh-TW → zh-CN → zh, zs 는 zh-CN·zh-Hans → zh → zh-TW. 광둥어(zh-HK·yue)는 어느 쪽에도 쓰지 않는다.
- 목소리 종류: 자동·남자·여자·노인·아가씨·학생·직접 조절. 남자~학생은 녹음 목소리가 먼저(아래 «녹음 목소리»). 기기 목소리로 읽을 때 성별은 목소리 이름으로 짐작(모르면 «모름»), 나이는 높낮이·빠르기로 흉내.
  언어 갈래가 성별보다 먼저 — 바라는 성별이 없으면 기본 목소리로 높낮이만 바꾸고, 설정 화면이 그렇다고 말한다. 언어마다 목소리를 직접 고를 수 있다.
- 모든 듣기 단추는 `ui/common.tsx` 의 `useSpeaker()` 를 거친다(설정의 종류·속도·고른 목소리·자동 듣기 반복).

## 녹음 목소리(clips.ts · public/tts)

안드로이드 크롬은 언어마다 기기 목소리를 하나(대개 여자)만 준다 — «남자»를 골라도 높낮이만 낮은 여자 목소리였다.
그래서 **남자·여자·노인·아가씨·학생**은 앱에 담긴 녹음(mp3)으로 읽는다. **자동·직접 조절**은 예전 그대로 기기 목소리.

- **어디서**: `public/tts/<lang>/<voice>/<hash>.mp3`(배포 base 아래) + 목록 `public/tts/index.json` = `{ "<lang>/<voice>": "<정렬된 16자리 hash 이어 붙임>" }`.
  hash = SHA-1(UTF-8(NFC(앞뒤 공백 뺀 글)))의 앞 16 자리. 목록이 없거나 깨졌으면 «녹음 없음» — 모두 기기 목소리로 읽는다.
- **어떻게 만드나**: 오픈 소스 TTS 모델 Kokoro-82M(Apache-2.0)으로 레슨 글(대상 언어 글)과 단어장 낱말을 미리 읽혀 mp3(32 kbps 모노)로 만든다.
  단어장 영어는 괄호 풀이를 뺀 글로 만들고(`check (bill)` → `check`), 앱도 같은 글로 읽는다(`vocab/deck.ts` `sayOf`).
  만든 폴더에서 옮기기: `node scripts/tts-sync.mjs <원본 폴더>` — 같은 파일은 건너뛰고, 빈 파일·방금 바뀐 파일(만드는 중)은 빼고, 목록을 다시 만든다.
- **목소리**: en `am_michael`(남)·`af_heart`(여) · ja `jm_kumo`·`jf_alpha` · zh·zs `zm_yunjian`·`zf_xiaoxiao`·`zm_yunxia`(젊은 남자).
  남자 → 남 · 여자 → 여 · 노인 → 남 ×0.88(낮고 느리게) · 아가씨 → 여 ×1.04 · 학생 → 중국어는 젊은 남자, 없으면 여 ×1.1.
  배수가 1 이 아니면 높낮이도 같이 바뀐다(`preservesPitch=false`). 듣기 속도(«천천히» 0.6 포함)는 그 위에 곱한다.
- **없으면**: 그 글(대화는 그 줄)만 기기 목소리로 — 같은 «다른 언어로 읽지 않는다» 규칙. 파일을 못 읽어도(404) 그 줄은 기기 목소리로.
- **중국어 녹음은 본토 발음**이다. 대만식 발음이 필요하면 «자동»(기기 목소리) — 설정 화면이 그렇게 말한다.
- **오프라인**: mp3 는 미리 받지 않는다(서비스 워커 `globIgnores`). 들은 녹음만 `tts` 저장소(CacheFirst, 3,000 개)에 남는다.
- 검사: `src/lang/clips.test.ts`(열쇠 · 고르기 · 섞어 읽기) · `scripts/tts-sync.test.mjs`.

녹음 목소리: Kokoro-82M (hexgrad, Apache-2.0) — https://huggingface.co/hexgrad/Kokoro-82M

## 단어장(`#/lang/<언어>/words`)

- `vocab/words.json` 1,000 낱말 × 네 언어: `zh`(대만 번체)+`p`, `zs`(본토 간체)+`ps`(병음이 다를 때만), `ja`+`jk`(가나)+`jr`(헵번식 로마자), `en`. 주제 21개(`t`), 급 `lv` 1 기초 · 2 일상 · 3 현장.
- **낱말 id(v0001…)는 바꾸지 않는다** — 진도 열쇠 «언어:id»(ja:v0001). 레슨 문항 상자(`deck`)와 따로 `vocab.deck` 에 쌓인다.
- 카드(뒤집기 → 알았어요/다시, 간격 반복) · 하루 새 낱말 한도(기본 10) · 4지선다(뜻 고르기·듣고 고르기, 같은 주제에서 보기). 맞히면 XP 는 하루 목표에 같이 쌓인다.
- 검사 `vocab/vocab.test.ts`: 1,000개·id/영어 겹침 없음·가나만·로마자 글자·병음 글자·zh 번체/zs 간체·음절 수.

## 설정(`#/lang/settings`)

화면(테마 라이트/다크/기기 · 글자 4단 · 강조색 5) · 표시(병음·가나, 주음부호(zh), 한글 근사음, 카드 방향, 자동 듣기·반복) ·
학습(보이는 언어 — 앱 첫 화면 카드도 거른다, 하루 목표, 하루 새 낱말, 퀴즈 문항 수, 관심 주제) · 목소리 · 관리(내보내기/가져오기 JSON, 초기화).
- 기본값 = 설정 화면이 생기기 전 화면 그대로(라이트·파랑·보통 글자). 다크·글자 크기는 언어 화면에 있을 때만 걸린다(다른 과목은 라이트 그대로).
- 가져오기는 아는 열쇠만·허용값 안으로(`sanitizeSettings`). **초기화·가져오기는 학습 기록을 건드리지 않는다**(검사 `settings.test.ts`).
- 화면 연기 검사: `npm run build && npx vite preview --port 4174 --strictPort` 를 띄운 뒤 `node scripts/lang-smoke.mjs`(390px · 콘솔 오류 0 · 가로 넘침 0 · «목소리 없음» 안내).

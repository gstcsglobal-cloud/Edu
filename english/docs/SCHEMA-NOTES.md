# SCHEMA-NOTES — DESIGN.md §5 를 앱이 읽는 방식 (콘텐츠 담당에게 전달)

> 앱 쪽(엔진·로더·검사)이 DESIGN.md §5 를 **이렇게** 해석한다. DESIGN.md 에 없던 것만 적는다.
> 정본 타입: `english/src/content/types.ts` · 검사: `english/src/content/validate.ts`(`npx vitest run src/content`).

## 1. 알파벳 — `content/alphabet.json` (DESIGN.md 에 형식이 없어서, 알파벳 담당이 쓴 형식을 정본으로 삼음)
```ts
type AlphabetFile = { letters: Letter[] };          // 26개, a→z
type Letter = {
  id?: string;          // 'abc-a'
  upper: string;        // 'A'
  lower: string;        // 'a'
  name?: string;        // 영어로 읽어 줄 글자 이름(없으면 대문자를 읽음)
  nameKo?: string;      // '에이'   (name · nameKo 중 하나는 필수)
  sound: string;        // '/æ/'
  soundKo?: string;     // '애'
  words?: string[];     // 예시 Word.id — 실제 있는 id 여야 함
  examples?: { id?: string; en: string; ko: string; emoji: string }[];
  tipKo?: string;
};
```
예시 단어는 `word`·`words`·`examples` 중 하나 이상. 앱은 `examples` 중 그림 있는 첫 항목을 대표 그림으로 쓴다.

## 2. 이야기 — 갈림길·끝
- `choices[].goto` = **0 부터 센 쪽 번호**(pages 배열의 인덱스). 검사가 범위를 확인한다.
- 쪽에 `end?: true` 를 달면 그 쪽에서 이야기가 끝난다(갈림길 이야기는 **각 결말 쪽에 `end: true`** 를 꼭 단다 —
  안 달면 다음 쪽으로 넘어가 다른 갈래로 새어 들어간다. 앱이 «다른 갈래 시작 쪽»에서 멈추는 보조 규칙이 있지만 믿지 말 것).
- 쪽에 `next?: number` 를 달면 «다음» 이 그 쪽으로 간다(갈래가 다시 합쳐질 때).
- `words` = 이야기에 나오는 핵심 단어. **Word.id 또는 영어 단어** 둘 다 받는다(`w-` 로 시작하면 id 로 보고 존재 확인).

- 이야기 담당 추가 칸(선택, 앱이 씀): `world`(1–8) · `mode: 'picture'|'branch'`(없으면 갈림길 유무로 정함) ·
  `vocab: [{en, ko, emoji}]`(읽기 화면·단어 복습에 뜻으로 보여 줌). `words` 는 영어 단어 그대로가 기본.
- 검사: 갈림길의 각 갈래는 `end: true`(또는 `next`·마지막 쪽)에 닿아야 하고, 다른 갈래 시작 쪽으로 새면 실패.

## 3. 문제(Question)
- `order`: `tokens` 를 공백으로 이어 붙여(문장부호 `. , ! ?` 앞 공백은 지움) `answer` 를 **만들 수 있어야** 한다(순서는 섞여 있어도 됨). `alts` 도 같은 토큰으로 만들 수 있어야 한다.
- `choice`/`blank`/`listen`: `answer` 는 0 부터 센 인덱스, 보기 중복 금지. `blank.en` 에는 `___`(밑줄 3개 이상)가 있어야 한다.
- `spell.answer` 는 영문자만(공백·하이픈 허용).

## 4. 단어
- `id` 는 **모든 묶음을 통틀어** 하나뿐. 같은 `en`+`pos` 가 두 묶음에 있으면 검사 실패(같은 철자라도 pos 가 다르면 허용 — 예: orange n / adj).
- 묶음 `level` 과 단어 `level` 은 같아야 한다(1–8). `emoji` 칸은 반드시 있어야 한다(`''` 허용). 피부색 변형(🏻–🏿) 금지.
- 파닉스 단원의 `words` 는 실제 있는 Word.id 여야 한다.

- 단어 `level` = 난이도 눈금(1–6), **월드는 묶음의 `world`** 로 정한다(로더가 단어에 `world` 를 붙임). 묶음 `level` 과 단어 `level` 은 같아야 한다.
- 파닉스 단원 추가 칸(선택): `level`, `sentences: {en, ko}[]`(해독 문장 — 파닉스 수업·놀이에 보여 줌). `minimalPairs` 의 id 도 실제 있어야 한다.
- 태그 `past:<형>` · `comp:<형>` · `sup:<형>` 은 «형태 바꾸기» 문제(과거형·비교급)에 쓴다.

## 5. 패턴·문법
- 패턴 파일 `{ world, patterns }` 의 각 `level` 은 1–8. 문법 파일 `{ id, world, level, title, explainKo, examples, check }`.
- id(단어·패턴·문법·이야기·파닉스)는 종류 안에서 하나뿐.
- 패턴 `frame: string[]` — `{이름}` 은 `slots[].name` 중 하나여야 한다. `{this/that}` 처럼 «/» 가 든 자리는 그 자리에서 고르는 보기로 본다(slots 불필요).
- 패턴 `model[].who`: 'A'|'B'|'C'(말풍선). 문법 `mistakes: {wrong, right, ko}[]`(«이렇게 틀리기 쉬워요»).
- SRS: 패턴·문법은 **확인 문제마다** 따로 기억한다(열쇠 `${id}#${문제 번호}`). 확인 문제 순서를 바꾸면 아이들 복습 기록이 엉키니 뒤에 덧붙이기만 할 것.

## 6. 온라인 가족 연동 — 서버 표 (DESIGN.md §9 · 정본 `english/supabase/migrations/`)
- 마이그레이션: `20261209000001_family_sync.sql`(표·함수·RLS) · `…02_fix_decide_request.sql`(변수 이름 겹침 수정) · `…03_advisor_fixes.sql`(`my_family()` 를 노출 안 되는 `private` 스키마로 · FK 색인).
- 표(모두 RLS 켬, `authenticated` 는 **읽기만**, 자기 가족 줄만): `family`(owner=auth.uid() · settings · pin_hash/recovery_hash 는 열 권한에서 뺌) · `profile`(id=기기가 만든 프로필 id 그대로) · `coined_key`(익힘 코인 받은 열쇠) · `activity_day`(공부한 날, KST) · `ledger`(덧붙이기만) · `allowance_request` · `profile_state`(state=jsonb, rev) · `earn_event`(멱등 기록 — 정책 없음 = 직접 접근 없음) · `audit`(PIN 설정/실패·결정·옮김·정정·설정).
- `profile_state.state` = 앱의 `Profile` JSON 그대로(타입 `english/src/engine/types.ts`). 받을 때는 `fillProfile`(저장소와 같은 검사)을 거친다. Profile 에 칸을 더하면: fillProfile 기본값 + `src/online/sync.ts` 의 `mergeProfile`(모으는 칸이면 합집합, 숫자면 큰 쪽)도 같이 본다.
- 익힘 열쇠 = SRS 열쇠(`coinedKeys`, 1–80자). 콘텐츠 id 를 바꾸면 서버도 «새 열쇠»로 보아 코인을 다시 준다 — id 는 바꾸지 않는다(§5 의 SRS 열쇠 규칙과 같음).
- 공개 함수(RPC): `ensure_family` · `set_pin` · `reset_pin` · `verify_pin` · `upsert_profile` · `set_profile_money` · `set_settings` · `put_state` · `earn` · `request_allowance` · `cancel_request` · `mark_seen` · `decide_request` · `add_correction` · `migrate_coins` · `family_overview`. 나머지 도우미(`fam_row`·`fam_pin_check`·`balance_of`·`locked_of`·`own_profile`·`kst_today`·`fam_setting`)는 `authenticated` 에서 실행 권한을 뺐다.
- 기기 쪽 열쇠: `eq.auth`(로그인 세션 — 있으면 앱을 열 때 온라인 모듈을 깨움) · `eq.sync.v1`(이은 아이·대기열·rev).

## 7. 발음 놀이 — `content/pronounce/*.json` (DESIGN.md §10 · 검사 `validatePronounce`)

파일 이름은 자유, 칸 이름으로 읽는다(한 파일에 여러 칸 가능). id 는 모든 파일을 통틀어 겹치지 않게.

- `pairs`: `{ id, label, tipKo, words: [[a, b, a뜻, b뜻], …] }` — 소리 짝꿍(1계단 🐣 소리 알). `tipKo` 는 한국어 입 모양 팁(8자 이상). 여섯 가지 이상.
- `steps`: `{ step: 2–6, items: [{ id, en, ko, level: 1|2, twister? }] }` — 2계단 한 낱말 · 3계단 두 낱말 · 4계단부터 문장 · 5–6계단은 `twister: true`(그 아래 계단엔 쓰지 않음). 계단마다 3줄 이상, level 1(3학년용, 10낱말까지)이 하나 이상.
- `accents`: `{ lang: "en-XX", flag, ko }` · `sentences`: `{ id, en, ko }` · `words`: `{ id, ko, emoji, us, uk }`(us ≠ uk, 4개 이상) · `sounds`: `{ id, word, us, uk, tipKo }`.

# 콘텐츠 검토 기록 (REVIEW-content)

검토 범위: `src/content` 의 alphabet.json · phonics.json · words/*.json(39묶음) · patterns/w4·w5.json(52패턴) · grammar/*.json(12단원) · stories/*.json(16편). `_seed` 제외.
검토 관점: 미국 영어 정확성·자연스러움, 한국어 번역, 학년 적합성(초3·초6), 정답 유일성(order 의 다른 어순 → alts), listen `say` = 정답, 이모지, 파닉스 낱말의 목표 소리, 무섭거나 문화적으로 어색한 내용.

기계 점검(전 파일): listen `say` 와 정답 보기 일치 · 정답 인덱스 범위 · order 토큰 = 정답 낱말 · spell `say` = `answer` — 모두 통과.
order 문제는 하나하나 다른 어순(문장부호가 붙은 토큰 위치·대소문자 포함)을 따져 봤고, alts 가 더 필요한 문제는 찾지 못했다.

규칙: id 는 그대로, 패턴·문법 확인 문제는 순서를 바꾸지 않고 덧붙이지도 않았다(SRS 열쇠 `${id}#${index}` 보존). JSON 들여쓰기(묶음별 1칸·2칸)는 원래대로.
수정 후 `npx vitest run`(6파일 47건 통과) · `npx tsc -b`(오류 없음). 콘텐츠 알림(frame 자유 칸 경고)도 0건.

## 고친 것 (15건 · 필드 16곳)

| 파일 | id | 칸 | 전 → 후 | 이유 |
|---|---|---|---|---|
| `words/l2-phonics-long.json` | w-cube | ex | {"en":"A dice is a cube.","ko":"주사위는 정육면체예요."} → {"en":"This block is a cube.","ko":"이 블록은 정육면체예요."} | «a dice» 는 단수 die 의 비표준 용법 — 아이 예문으로는 논란 없는 문장으로 |
| `words/l4-calendar.json` | w-late | ex | {"en":"Sorry, I'm late!","ko":"미안, 늦었어!"} → {"en":"I went to bed late last night.","ko":"나는 어젯밤 늦게 잤다."} | pos 가 adv 인데 예문 «I'm late» 는 형용사 용법 — 부사 예문으로(태그 later/latest 와도 맞음) |
| `words/l4-transport.json` | w-seat | ex | {"en":"Is this seat free?","ko":"이 자리 비어 있나요?"} → {"en":"Is this seat taken?","ko":"이 자리 주인 있나요?"} | «Is this seat free?» 보다 미국 영어에서 훨씬 자연스러운 표현 |
| `words/l5-past.json` | w-woke | ex | {"en":"The baby woke at six.","ko":"아기는 6시에 깼다."} → {"en":"The baby woke up at six.","ko":"아기는 6시에 깼다."} | «woke at six» 보다 «woke up» 이 일상 영어에서 자연스러움 |
| `words/l6-prepositions.json` | w-since | ex | {"en":"I have lived here since 2020.","ko":"나는 2020년부터 여기에 살았다."} → {"en":"I have lived here since 2020.","ko":"나는 2020년부터 지금까지 여기에 살고 있다."} | 현재완료(have lived since)는 지금도 살고 있다는 뜻 — «살았다» 는 끝난 일처럼 읽힘 |
| `words/l6-personality.json` | w-responsible | ex | {"en":"Theo is responsible for feeding the fish.","ko":"테오는 물고기 밥 주는 일을 맡고 있다."} → {"en":"Theo is responsible. He always feeds the fish on time.","ko":"테오는 책임감이 있다. 늘 제때 물고기 밥을 준다."} | 뜻은 «책임감 있는»(성격)인데 예문은 «be responsible for = ~을 맡다»로 다른 뜻 — 성격 뜻 예문으로 |
| `phonics.json` | ph-short-o | tipKo | "입을 동그랗게 크게 벌리고 «아»에 가깝게 소리 내요. hot 은 «핫»." → "입을 크게 벌리고(입술은 동그랗게 오므리지 말고) «아»에 가깝게 짧게 소리 내요. hot 은 «핫»." | 미국 영어 short o 는 /ɑ/ — 입술을 둥글게 하지 않음. «동그랗게» 지시는 /ɔ/·«오» 로 이끎 |
| `phonics.json` | ph-o-e-u-e | tipKo | "끝의 e 가 o 를 «오우», u 를 «유»로 바꿔요. not → note, tub → tube." → "끝의 e 가 o 를 «오우», u 를 «유» 또는 «우»로 바꿔요(cube·cute 는 «유», tube·flute 는 «우»). not → note, tub → tube." | 단원 낱말 tube·flute 는 미국 영어에서 /uː/(«우») — «유» 만 가르치면 flute 를 «플류트»로 읽게 됨 |
| `patterns/w4.json` | p4-color | frame | ["What color is {it}?","It's {color}."] → ["What color is {thing}?","It's {color}."] | frame 의 {it} 이 slots 에 없음 — {thing} 으로 바꾸고 slot 추가 |
| `patterns/w4.json` | p4-color | slots | [{"name":"color","options":["red","blue","yellow","green","pink","purple"]}] → [{"name":"thing","options":["it","your cap","your bag","this pencil"]},{"name":"color","options":["red","blue","yellow","green","pink","purple"]}] | {thing} 보기 추가(it 포함 — 모델 대화의 What color is it?) |
| `patterns/w4.json` | p4-have#2 | ko | "너 크레파스 있니?" → "너 크레용 있니?" | crayons = 크레용(단어장 w-crayon 과 같게). 크레파스는 oil pastel |
| `grammar/g-can.json` | g-can examples[5] | ko | "네 크레파스 써도 돼? — 그럼." → "네 크레용 써도 돼? — 그럼." | crayons = 크레용(단어장 w-crayon 과 같게) |
| `patterns/w5.json` | p5-compare | slots | [{"name":"adj-er","options":["bigger","faster","taller","heavier","longer"]}] → [{"name":"adj-er","options":["bigger","faster","taller","heavier","longer"]},{"name":"A","options":["a cheetah","an elephant","a giraffe","a train"]},{"name":"B","options":["a horse","a mouse","a dog","a bike"]}] | frame 의 {A}·{B} 가 slots 에 없음 — 보기 추가(A 쪽이 대체로 «더 ~한» 쪽이 되도록 짝) |
| `patterns/w5.json` | p5-best | slots | [{"name":"adj-est","options":["tallest","youngest","oldest","fastest"]},{"name":"group","options":["family","class","team"]}] → [{"name":"adj-est","options":["tallest","youngest","oldest","fastest"]},{"name":"group","options":["family","class","team"]},{"name":"name","options":["My dad","My mom","My brother","Mina","Jun"]}] | frame 의 {name} 이 slots 에 없음 — 보기 추가(문장 맨 앞이라 대문자) |
| `patterns/w5.json` | p5-favorite | slots | [{"name":"category","options":["subject","food","season","sport","color"]}] → [{"name":"category","options":["subject","food","season","sport","color"]},{"name":"thing","options":["science","pizza","winter","soccer","blue"]}] | frame 의 {thing} 이 slots 에 없음 — category 보기(subject/food/season/sport/color) 와 하나씩 짝인 보기 추가 |
| `stories/fire-dragon.json` | fire-dragon pages[3] | ko | "소라가 엠버에게 천천히 깊게 숨 쉬는 법을 도와줘요. \"작게 시작해 봐.\" 엠버가 살살 불자, 작고 따뜻한 불꽃이 하나 나와요." → "소라가 엠버가 천천히 깊게 숨을 쉬도록 도와줘요. \"작게 시작해 봐.\" 엠버가 살살 불자, 작고 따뜻한 불꽃이 하나 나와요." | «숨 쉬는 법을 도와줘요» 는 어색한 한국어(목적어 호응) — 원문 help Ember take a breath 에 맞게 |

종류별: 알려진 frame 자리표시 문제 4건(p4-color · p5-compare · p5-best · p5-favorite) · 영어 자연스러움 3건(w-cube · w-seat · w-woke) ·
낱말 뜻·품사와 예문 불일치 2건(w-late · w-responsible) · 한국어 번역 4건(w-since · fire-dragon 3쪽 · 크레파스→크레용 2곳) · 파닉스 설명 2건(short o · u_e).

## 판단이 필요한 것 (고치지 않음)

1. **한국어 말투가 레벨마다 다르다.** L1–L3 단어 예문은 «~해요», L4–L6 단어 예문은 «~한다/~다»(해라체), 패턴·문법은 반말 «~야/~어».
   일부러 나눈 것인지 정해야 한다(초3 화면에 해라체가 나오면 딱딱하게 읽힐 수 있음). 한쪽으로 맞추려면 200건 넘게 바뀐다.
2. **ph-short-a 의 w-can** — 단어장의 w-can 은 조동사 «~할 수 있다»라 실제 말에서는 약하게 /kən/ 으로 소리 난다.
   파닉스 낱말로는 «깡통 can(n, 🥫)» 을 따로 두거나 short-a 목록에서 빼는 편이 깔끔하다. 단원 낱말 목록·단어 id 에 걸려 있어 그대로 둠.
3. **ph-short-o 의 dog · fog** — 미국 영어에서 /dɔg/ 로 읽는 사람도 많다. 교재들이 흔히 short o 로 가르치니 그대로 둠.
4. **이모지**: w-wallet 👛(동전 지갑·핸드백 모양) · w-boots 👢(여성 부츠 — 뜻은 «장화, 부츠») · w-hat 🎩(실크해트). 틀리진 않지만 더 맞는 그림이 없어 둠.
5. **p5-order** 의 «An orange juice, please.» — 주문 상황에서는 자연스럽지만 juice 를 셀 수 없는 명사로 배우는 단계라 헷갈릴 수 있다. «A glass of orange juice» 로 바꿀지(모델 문장·slot 둘 다).
6. **p4-greet noteKo** «점심이 지나면 Good afternoon» — «낮 12시(정오)가 지나면» 이 더 정확. 의미 차이가 작아 둠.
7. **robot-soccer** 이야기의 `level: 7` — 학년 눈금(1–6)을 넘는다. 의도(심화)인지 확인.
8. **w-language** 예문 번역 «영어는 세계 공용어다» — 원문 «a world language» 보다 강한 말(«세계 여러 곳에서 쓰는 언어» 정도). 
   **w-generous** 예문 «generous with his time» — 초6에게 추상적. 둘 다 틀린 건 아니라 둠.
9. **품사 표시와 예문**: w-cough(n 인데 예문은 동사 «when you cough»), w-wish(n 인데 ko 에 «바라다» 포함), w-grow 에 `sight` 태그. «형태 바꾸기» 문제에 영향이 없어 둠.
10. **p5-compare 보기 짝**: A·B slot 은 화면에 따로 보여 주는 보기 칩이라, 아이가 «A mouse is bigger than an elephant» 처럼 사실과 반대로 짤 수 있다. A 쪽에 더 큰·빠른 것을 두어 줄였지만, 짝을 묶으려면 frame 을 문장 단위 slot 으로 바꾸는 편이 낫다.
11. **가족 호칭 가정**: p4-age «your sister → 네 누나», time-library «his sister, Mina → 누나 미나» 처럼 영어에 없는 손위·손아래를 번역에서 정했다. 이야기 안에서 모순은 없음.

## 확인했지만 문제없던 것(요약)
- 알파벳 26자: 소리·예시 낱말·이모지 모두 맞음(o/u/i/e 의 짧은 모음 예시 포함, x 는 끝소리 /ks/ 예시만).
- 파닉스 22단원: 낱말이 모두 목표 소리를 담음(was·put 같은 예외 낱말 없음, 묵음 글자 낱말 없음). 해독 문장도 단원 소리 위주.
- 이야기 16편: 갈림길 끝마다 결말이 있고 무섭거나 문화적으로 어색한 장면 없음(위험 장면은 «그물에 걸린 거북 구해 주기» 정도). 퀴즈 정답 모두 본문과 일치.

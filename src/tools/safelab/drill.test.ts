// 확인 경로(SF02) · 누출 대응(SF07) · 비상 대응(SF14) · TBM 대본(SF16) — 레슨 JSON 을 직접 읽어 글을 대조하고,
// 분기 그래프는 막다른 길·닿지 않는 마디·레슨 없는 끝이 없는지, 위험한 선택이 반드시 안전 실패로 끝나는지 본다.
import { describe, it, expect } from 'vitest';
import { load } from '../../content/checks/_lesson';
import { PATHS, QUIZ, buildQuiz, gradeQuiz, pathText, progress } from './verify';
import { rng } from './ppe';
import {
  caseTexts, choose, drillResult, drillText, getNode, numberTokens, reachableFrom, startPlay, validateDrill,
  type DrillDef, type Play,
} from './drill';
import { LEAK_DRILLS } from './leak';
import { EMERGENCY_DRILLS } from './emergency';
import { PHRASES, SECTIONS, TASKS, draftOf, parseStore, scriptText, template } from './tbm';

const all = (id: string) => {
  const out: string[] = [];
  const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(load(id));
  return out.join('\n').replace(/\*\*/g, '').replace(/\[\[([^\]]+)\]\]/g, '$1');
};
const stripIds = (s: string) => s.replace(/\b(?:L|MA|EL|IN|FL|TH|MD|DR|MT|SE|SF|MN)\d{2}\b/g, '');

describe('확인 경로 (SF02)', () => {
  const t = all('SF02');
  it('경로마다 근거 카드가 있고, 카드 제목·설명의 핵심 글자가 SF02 본문에 있다', () => {
    const titles = load('SF02').cards.map((c) => c.title);
    for (const p of PATHS) {
      expect(titles.some((x) => x.includes(p.card)), p.card).toBe(true);
      expect(p.steps.length).toBeGreaterThanOrEqual(5);
    }
    for (const s of ['국가법령정보센터', '행정규칙', '원문을 본다', '판·시행일', '출제 시점 법령', '작업 시점 법령 + 사이트 절차',
      '가장 엄한 것', '멈추고 묻는다', '«원래 이렇게 해 왔다»는 근거가 아니에요', '누가 허가서를 내주나', '체류·작업 자격',
      '법적 강제는 아닌', '산소 18 % 이상 23.5 % 미만', 'TWA 30 ppm', '노출 기준 고시', '산업안전보건기준에 관한 규칙']) expect(t).toContain(s);
  });
  it('MSDS 경로는 풀이 ①의 순서 2 → 8 → 4 → 6 → 10', () => {
    const msds = PATHS.find((p) => p.id === 'msds')!;
    expect(msds.steps.map((s) => Number(/^(\d+)번/.exec(s.title)![1]))).toEqual([2, 8, 4, 6, 10]);
    expect(t).toContain('2(유해성·위험성) → 8(노출 방지·보호구) → 4(응급조치), 이어서 6(누출 대처)·10(반응성)');
  });
  it('자기 점검: 답의 근거가 SF02 에 있고, 보기는 섞이며 채점된다', () => {
    for (const q of QUIZ) { expect(t, q.id).toContain(q.source); expect(new Set([q.answer, ...q.wrong]).size).toBe(4); }
    const a = buildQuiz(rng(1)), b = buildQuiz(rng(2));
    expect(a.length).toBe(QUIZ.length);
    for (const it of a) expect(it.options).toContain(it.answer);
    // 섞임: 두 판의 정답 자리 배열이 같지 않다
    const pos = (xs: typeof a) => xs.map((x) => `${x.id}:${x.options.indexOf(x.answer)}`).join();
    expect(pos(a)).not.toBe(pos(b));
    // 정답 자리가 한 곳에 몰리지 않는다
    expect(new Set(a.map((x) => x.options.indexOf(x.answer))).size).toBeGreaterThan(1);
    const right = Object.fromEntries(a.map((x) => [x.id, x.answer]));
    expect(gradeQuiz(a, right)).toEqual({ right: a.length, total: a.length });
    expect(gradeQuiz(a, {}).right).toBe(0);
  });
  it('진행·글 내보내기', () => {
    const p = PATHS[0];
    expect(progress(p, new Set([0, 1]))).toEqual({ done: 2, total: p.steps.length, all: false });
    expect(progress(p, new Set(p.steps.map((_, i) => i))).all).toBe(true);
    expect(pathText(p)).toContain('사이트 절차·제조사 매뉴얼이 우선');
  });
});

/** 바른 행동(fix)만 골라 끝까지 */
function fixWalk(d: DrillDef): Play {
  let p = startPlay(d);
  for (let i = 0; i < 50 && !getNode(d, p.at).end; i++) {
    const ch = getNode(d, p.at).choices!.find((c) => c.kind === 'fix')!;
    p = choose(d, p, ch.id);
  }
  return p;
}

const GROUPS: [string, readonly DrillDef[], string][] = [['누출 대응 (SF07)', LEAK_DRILLS, 'SF07'], ['비상 대응 (SF14)', EMERGENCY_DRILLS, 'SF14']];

for (const [name, drills, lesson] of GROUPS) {
  describe(name, () => {
    it('id 고유, 번호 1부터', () => {
      expect(new Set(drills.map((d) => d.id)).size).toBe(drills.length);
      expect(drills.map((d) => d.no)).toEqual(drills.map((_, i) => i + 1));
      for (const d of drills) expect(d.lessons).toContain(lesson);
    });
    for (const d of drills) {
      describe(d.title, () => {
        it('막다른 길·없는 마디·갇힌 고리·레슨 없는 끝이 없다', () => {
          expect(validateDrill(d)).toEqual([]);
        });
        it('모든 마디가 시작에서 닿고, 모든 마디에서 끝에 닿는다', () => {
          expect(reachableFrom(d, d.start).size).toBe(d.nodes.length);
          for (const n of d.nodes) expect([...reachableFrom(d, n.id)].some((id) => getNode(d, id).end), n.id).toBe(true);
        });
        it('끝마다 근거 레슨이 있고, 그 레슨이 실제로 있다', () => {
          for (const n of d.nodes.filter((x) => x.end)) {
            expect(n.end!.lessons.length, n.id).toBeGreaterThan(0);
            for (const l of n.end!.lessons) expect(() => load(l), l).not.toThrow();
          }
        });
        it('위험한 선택은 모두 이유가 적힌 안전 실패로, 안전 실패에는 위험한 선택으로만 닿는다', () => {
          for (const n of d.nodes) for (const c of n.choices ?? []) {
            const to = getNode(d, c.next);
            expect(c.kind === 'unsafe', `${n.id}/${c.id}`).toBe(to.end?.kind === 'unsafe');
            if (to.end?.kind === 'unsafe') expect(to.end.why).toBeTruthy();
          }
        });
        it('바른 행동만 고르면 안전하게 «해결», 지나온 길이 글로 나온다', () => {
          const p = fixWalk(d);
          const r = drillResult(d, p);
          expect(r.safe).toBe(true); expect(r.end.kind).toBe('solved'); expect(r.weak).toBe(0);
          expect(drillText(d, r)).toContain('사이트 비상 절차·제조사 매뉴얼 우선');
        });
        it('글 속 숫자는 모두 근거 레슨 글에 있다(지어낸 숫자 없음)', () => {
          const src = d.numberSources.map(all).join('\n');
          const have = new Set(numberTokens(stripIds(src)));
          for (const s of caseTexts(d)) for (const tok of numberTokens(stripIds(s))) expect(have.has(tok), `${tok} in «${s}»`).toBe(true);
        });
      });
    }
  });
}

describe('대응 분기 — 바른 길의 글이 레슨 그대로', () => {
  it('누출 첫 1분: 멈춘다 → 벗어난다 → 알린다 → 막는다(원격만) → 들어가지 않는다', () => {
    const t = all('SF07');
    for (const s of ['점화원을 만들지 않는다(전기 스위치 조작 금지)', '바람이 불어오는 쪽(바람 위쪽)·옆쪽', '사이트 비상 연락(운전실·고객사 안전 담당)',
      '다시 들어가 밸브를 잠그는 일은 하지 않는다', '맨몸으로 들어가지 않는다', '«오경보»로 단정하지 않아요', '교정·수리 전엔 쓰지 않아요',
      '근거와 승인 없이 바꾸지 않기', '사이트 비상 절차가 우선']) expect(t).toContain(s);
    const d = LEAK_DRILLS[0];
    const labels = fixWalk(d).steps.map((s) => getNode(d, s.node).title);
    expect(labels).toEqual(['경보', '벗어나기', '알리기', '막기', '쓰러진 사람', '나중에']);
  });
  it('위험한 지름길: 누출 구역 진입·재진입·맨몸 구조·스위치·설정값 변경은 안전 실패', () => {
    const d = LEAK_DRILLS[0];
    let p = startPlay(d); p = choose(d, p, 'stop'); p = choose(d, p, 'find');
    expect(drillResult(d, p).safe).toBe(false);
    p = startPlay(d); for (const c of ['stop', 'upwind', 'call', 'valve']) p = choose(d, p, c);
    expect(drillResult(d, p).end.kind).toBe('unsafe');
    p = startPlay(d); for (const c of ['stop', 'upwind', 'call', 'remote', 'rush']) p = choose(d, p, c);
    expect(drillResult(d, p).end.lessons).toContain('SF12');
    const d2 = LEAK_DRILLS[1];
    p = startPlay(d2); for (const c of ['tag', 'raise']) p = choose(d2, p, c);
    expect(drillResult(d2, p).safe).toBe(false);
  });
  it('아쉬운 선택은 안전하지만 세어진다', () => {
    const d = LEAK_DRILLS[0];
    let p = startPlay(d);
    for (const c of ['stop', 'downwind', 'side', 'wait', 'call2', 'remote', 'team', 'log']) p = choose(d, p, c);
    const r = drillResult(d, p);
    expect(r.safe).toBe(true); expect(r.end.kind).toBe('solved'); expect(r.weak).toBe(2);
  });
  it('비상: 네 동사 · 인터록 · 가스계 소화 · 엘리베이터 · 15분 · 가스 불', () => {
    const t = all('SF14');
    for (const s of ['알리고, 피하고, 막고, 돕는다', '초기 진압이 안 되면 즉시 대피', '엘리베이터는 쓰지 않아요', '문을 열고 바로 들어가지 않아요',
      '공정 장비가 가스 공급을 멈추는지', '덕트가 지나는 다른 구역도 알려요', '약 15분 이상', '10초 안에', '차단 밸브로 가스를 먼저 끊어요',
      '혼자 씻는 사람은 15분을 못 채우고 멈추기 쉬워요', '짐 챙기기·장비 마무리를 하러 돌아가지 않아요', '해산 지시가 있을 때까지 떠나지 않아요']) expect(t).toContain(s);
    const d = EMERGENCY_DRILLS[0];
    let p = startPlay(d); for (const c of ['tell', 'bypass']) p = choose(d, p, c);
    expect(drillResult(d, p).end.lessons).toContain('SF11');
    const g = EMERGENCY_DRILLS[2];
    p = choose(g, startPlay(g), 'ext');
    expect(drillResult(g, p).safe).toBe(false);
  });
  it('해결 끝은 사이트 절차 우선을 말한다', () => {
    for (const d of [...LEAK_DRILLS, ...EMERGENCY_DRILLS]) for (const n of d.nodes) {
      if (n.end?.kind === 'solved') expect(n.end.text, n.id).toMatch(/사이트|제조사/);
    }
  });
});

describe('TBM 대본 (SF16)', () => {
  const t = all('SF16');
  it('마디는 SF16 의 TBM 항목과 위험 예지 «목표 설정»', () => {
    for (const s of ['오늘 할 일', '위험', '대책', '역할', '비상 때 할 일', '질문', '5~10분', '목표 설정', '팀 행동 목표 한 줄',
      '«알겠어요?»에 «네»는 이해의 증거가 아니에요', '누구든 외치면 모두 멈춘다', '멈추고', '함께 확인', '다시 시작', '모르면 멈추고 묻는다', '옆 작업·날씨·교대']) expect(t).toContain(s);
    expect(SECTIONS.map((s) => s.key)).toEqual(['job', 'hazards', 'controls', 'roles', 'emergency', 'stop', 'questions', 'goal']);
  });
  it('짧은 말 카드는 SF16 현장 카드 글자 그대로', () => {
    for (const p of PHRASES) expect(t).toContain(p.join(' — '));
  });
  it('작업별 위험·대책 글이 그 레슨 본문에 있다', () => {
    const has = (id: string, ss: string[]) => { const x = all(id); for (const s of ss) expect(x, `${id}: ${s}`).toContain(s); };
    has('SF16', ['전기·잔압·약품', '이 차단기, 이 밸브, 이 보호구', '«오늘 잠글 곳을 말해 볼래요?»']);
    has('SF04', ['준비·통보 → 정지 → 차단 → 잠금·표지(내 자물쇠·내 열쇠) → 잔류 에너지 해소 → 확인(검전·압력 0·기동 시도)', '비상 정지·인터록은 제어일 뿐 에너지 차단이 아니다']);
    has('SF12', ['산소 먼저 → 가연성 → 독성), 위·가운데·아래, 들어가서도 계속', 'N2 라인은 맹판·분리', '감시인은 밖에', '맨몸 구조 금지', '머리만 넣어도 진입', '산소 18 % 이상 23.5 % 미만']);
    has('SF13', ['불 안 쓰는 방법이 먼저', '반경 11 m', '%LEL 측정', '화재 감시자는 끝난 뒤에도', '화재 감지기를 막는 것도 바이패스', '범위가 바뀌면 멈추고 다시']);
    has('SF09', ['정비는 덮개가 아니라 LOTO', '몸에 붙여 다리로', '매단 물건 아래 금지', '2 m 이상 → 작업 발판 → 방호망 → 안전대', '끈 뒤에도 뜨겁다', '신호수']);
    has('SF02', ['2 → 8 → 4']);
    has('SF14', ['알리고, 피하고, 막고, 돕는다', '내가 두 번째 피해자가 되지 않는다']);
    for (const task of TASKS) { expect(task.lessons).toContain('SF16'); for (const l of task.lessons) expect(() => load(l)).not.toThrow(); }
  });
  it('대본 글: 마디 순서 · 머리말 · 다국어 선택 · 사이트 우선', () => {
    const task = TASKS[0];
    const s = scriptText(task, template(task), { place: '장비실', when: '', leader: '', crew: '' }, true);
    let at = -1;
    for (const [i, sec] of SECTIONS.entries()) { const k = s.indexOf(`${i + 1}. ${sec.title}`); expect(k).toBeGreaterThan(at); at = k; }
    expect(s).toContain('장소: 장비실');
    expect(s).toContain('멈춰 — Stop — 停 — 止めて');
    expect(s).toContain('사이트 TBM 양식');
    expect(scriptText(task, template(task), { place: '', when: '', leader: '', crew: '' }, false)).not.toContain('止めて');
  });
  it('고친 글이 템플릿 위에 얹히고, 망가진 저장값은 무시된다', () => {
    const task = TASKS[1];
    const d = draftOf(task, { goal: '우리 목표' });
    expect(d.goal).toBe('우리 목표'); expect(d.hazards).toBe(template(task).hazards);
    expect(parseStore('{bad')).toEqual({});
    expect(parseStore('[1,2]')).toEqual({});
    expect(parseStore(JSON.stringify({ pump: { goal: 'x', nope: 1, job: 3 } }))).toEqual({ pump: { goal: 'x' } });
  });
});

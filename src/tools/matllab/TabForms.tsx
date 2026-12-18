// 탭 — 부식 형태 카드 맞히기(MT13). 그림은 손으로 그린 가상 그림(사진 아님), 글은 레슨 고장 카드의 단서.
import { useMemo, useState, type ReactNode } from 'react';
import { FORMS, makeQuiz, type FormCard } from './forms';
import { rng } from './fmt';
import { Sec } from './ui';

const RUST = '#9a4a1c', STEEL = '#9aa3ad', STEEL_D = '#6b7480', SS = '#cfd6dd', BRASS = '#d4a937', CU = '#b5532f';

/** 카드 그림 — 색만으로 말하지 않게 그림마다 글 설명(alt)이 있다 */
export const ART: Record<string, { alt: string; svg: ReactNode }> = {
  uniform: { alt: '판 단면: 점선이 처음 두께, 지금 면은 전체가 고르게 내려와 얇아졌다', svg: (
    <>
      <rect x="20" y="60" width="200" height="50" fill={STEEL} />
      <path d="M20 60 Q70 57 120 60 T220 60" fill="none" stroke={RUST} strokeWidth="5" />
      <line x1="20" y1="40" x2="220" y2="40" stroke={STEEL_D} strokeDasharray="5 4" strokeWidth="1.5" />
      <text x="120" y="34" fontSize="11" textAnchor="middle" fill={STEEL_D}>처음 면</text>
      {[50, 120, 190].map((x) => <path key={x} d={`M${x} 43 v12 m-4 -5 l4 5 l4 -5`} stroke={STEEL_D} fill="none" />)}
      <text x="120" y="130" fontSize="11" textAnchor="middle" fill="#333">단면 — 온 면이 같은 만큼</text>
    </>) },
  pitting: { alt: '판 윗면에 갈색 점이 줄지어 있고, 확대 단면에서 구멍 입구는 좁고 안쪽은 넓게 파였다', svg: (
    <>
      <rect x="10" y="15" width="120" height="100" rx="4" fill={SS} stroke={STEEL_D} />
      {[[30, 85], [48, 88], [65, 84], [82, 90], [100, 86], [40, 60], [90, 62]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.2" fill={RUST} />)}
      <text x="70" y="130" fontSize="10" textAnchor="middle" fill="#333">윗면(바닥 쪽에 몰림)</text>
      <rect x="145" y="40" width="85" height="55" fill={SS} stroke={STEEL_D} />
      <path d="M180 40 L184 40 Q200 70 194 82 Q187 92 176 84 Q166 70 180 40 Z" fill="#fff" stroke={RUST} strokeWidth="2" />
      <text x="188" y="110" fontSize="10" textAnchor="middle" fill="#333">단면 확대</text>
    </>) },
  crevice: { alt: '플랜지 면: 가스켓이 닿았던 고리 띠를 따라 갈색 점과 얕은 홈이 이어지고, 바깥면은 깨끗하다', svg: (
    <>
      <circle cx="120" cy="68" r="58" fill={SS} stroke={STEEL_D} />
      <circle cx="120" cy="68" r="22" fill="#fff" stroke={STEEL_D} />
      <circle cx="120" cy="68" r="34" fill="none" stroke={RUST} strokeWidth="9" strokeDasharray="6 3" opacity="0.85" />
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <circle key={i} cx={120 + 48 * Math.cos(a)} cy={68 + 48 * Math.sin(a)} r="5" fill="#fff" stroke={STEEL_D} />; })}
      <text x="120" y="138" fontSize="10" textAnchor="middle" fill="#333">가스켓 자리(고리)만 파임</text>
    </>) },
  igc: { alt: '가운데 세로 용접 비드 양옆으로 몇 mm 떨어져 나란한 녹 줄 두 개, 확대하면 결정립 경계를 따라 검게 녹았다', svg: (
    <>
      <rect x="10" y="10" width="140" height="115" fill={SS} stroke={STEEL_D} />
      <rect x="70" y="10" width="20" height="115" fill="#b7bec6" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M70 ${18 + i * 12} q10 6 20 0`} stroke="#8c949d" fill="none" />)}
      <rect x="52" y="10" width="5" height="115" fill={RUST} opacity="0.8" />
      <rect x="103" y="10" width="5" height="115" fill={RUST} opacity="0.8" />
      <circle cx="195" cy="62" r="38" fill={SS} stroke={STEEL_D} />
      <path d="M160 50 L185 40 L205 55 L230 48 M185 40 L190 70 L170 85 M190 70 L215 80 L230 70 M205 55 L215 80 M190 70 L200 98" stroke="#222" strokeWidth="2.5" fill="none" />
      <text x="80" y="140" fontSize="10" textAnchor="middle" fill="#333">용접선과 나란한 띠</text>
      <text x="195" y="114" fontSize="10" textAnchor="middle" fill="#333">경계를 따라</text>
    </>) },
  dezinc: { alt: '노란 황동 피팅 몸통에 붉은 구리색 얼룩이 군데군데 박혀 있다(모양은 그대로)', svg: (
    <>
      <rect x="40" y="40" width="160" height="50" rx="6" fill={BRASS} stroke="#8a6d1f" />
      <rect x="20" y="48" width="25" height="34" fill={BRASS} stroke="#8a6d1f" />
      <rect x="195" y="48" width="25" height="34" fill={BRASS} stroke="#8a6d1f" />
      {[[80, 58, 14], [130, 70, 10], [165, 55, 8], [105, 80, 6]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.7} fill={CU} />)}
      <text x="120" y="118" fontSize="10" textAnchor="middle" fill="#333">치수·모양 그대로, 붉은 얼룩</text>
    </>) },
  scc: { alt: '깨끗한 판 위에 나뭇가지처럼 여러 갈래로 갈라진 가는 금', svg: (
    <>
      <rect x="15" y="15" width="210" height="100" rx="4" fill={SS} stroke={STEEL_D} />
      <path d="M40 65 L70 62 L95 70 L120 60 L150 66 L180 58 L205 64 M70 62 L80 45 L88 38 M95 70 L100 88 L96 100 M120 60 L128 42 M150 66 L158 85 L170 95 M180 58 L190 40 M80 45 L70 35 M100 88 L112 96" stroke="#1f2937" strokeWidth="1.4" fill="none" />
      <text x="120" y="132" fontSize="10" textAnchor="middle" fill="#333">가지 친 가는 금, 녹 거의 없음</text>
    </>) },
  fatigue: { alt: '파면: 한쪽 가장자리의 시작점에서 조개껍데기처럼 동심 줄무늬(비치 마크)가 퍼져 있다', svg: (
    <>
      <circle cx="120" cy="68" r="56" fill={STEEL} stroke={STEEL_D} />
      <clipPath id="mt-fcl"><circle cx="120" cy="68" r="56" /></clipPath>
      <g clipPath="url(#mt-fcl)">{[14, 30, 46, 62, 78].map((r) => <path key={r} d={`M${120 - r} 124 A${r} ${r} 0 0 1 ${120 + r} 124`} stroke="#5a4a3a" strokeWidth="1.5" fill="none" />)}</g>
      <circle cx="120" cy="124" r="4" fill={RUST} />
      <text x="120" y="140" fontSize="10" textAnchor="middle" fill="#333">파면의 줄무늬(비치 마크)</text>
    </>) },
  erosion: { alt: '굽은 관: 흐름 화살표, 바깥쪽 벽에 흐름 방향으로 말굽·물결 무늬가 깎여 있다', svg: (
    <>
      <path d="M20 110 L20 70 A50 50 0 0 1 70 20 L220 20 L220 50 L70 50 A20 20 0 0 0 50 70 L50 110 Z" fill={SS} stroke={STEEL_D} />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${24 + i * 2} ${80 - i * 14} q6 -8 12 0`} transform={`rotate(${-i * 18} 70 70)`} stroke={RUST} strokeWidth="2" fill="none" />)}
      <path d="M35 105 L35 75 A35 35 0 0 1 70 35 L200 35" stroke="#2563eb" strokeWidth="2" fill="none" markerEnd="url(#mt-arr)" />
      <defs><marker id="mt-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#2563eb" /></marker></defs>
      <text x="150" y="80" fontSize="10" textAnchor="middle" fill="#333">굽은 곳 바깥쪽,</text>
      <text x="150" y="94" fontSize="10" textAnchor="middle" fill="#333">흐름 방향 물결</text>
    </>) },
  galvanic: { alt: '어두운 탄소강 판 위 반짝이는 육각 볼트 머리, 그 둘레로 붉은 녹 고리와 아래로 흐른 녹물 자국', svg: (
    <>
      <rect x="20" y="15" width="200" height="105" fill={STEEL_D} />
      <circle cx="120" cy="62" r="34" fill={RUST} opacity="0.85" />
      <path d="M110 92 q-3 16 2 28 M128 92 q4 14 0 28" stroke={RUST} strokeWidth="5" fill="none" />
      <polygon points="120,38 141,50 141,74 120,86 99,74 99,50" fill={SS} stroke="#fff" strokeWidth="2" />
      <text x="120" y="136" fontSize="10" textAnchor="middle" fill="#333">볼트는 멀쩡, 둘레의 탄소강이 녹</text>
    </>) },
};

const N = 8;

export default function TabForms() {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const quiz = useMemo(() => makeQuiz(rng(seed), N), [seed]);
  const [idx, setIdx] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [browse, setBrowse] = useState(false);
  const done = idx >= N;
  const q = quiz[idx];
  const choose = (id: string) => { if (pick) return; setPick(id); if (id === q.card.id) setScore((s) => s + 1); };
  const next = () => { setIdx((i) => i + 1); setPick(null); };
  const restart = () => { setSeed(Math.floor(Math.random() * 1e9)); setIdx(0); setPick(null); setScore(0); };

  return (
    <>
      <Sec id="mt-fm" title="고장 카드 맞히기 — 이 부식의 이름은?">
        <div className="mt-meta" aria-live="polite"><span>{done ? '끝' : `${idx + 1} / ${N} 장`}</span><span>맞힌 수 {score}</span></div>
        {done ? (
          <div className="mt-res" role="status">
            <b>한 판 끝 — {N}장 중 {score}장 맞혔어요.</b>
            <p className="small">이름을 붙이면 원인이 좁혀지고, 원인을 알면 대책이 나와요(형태 → 원인 → 대책).</p>
            <button type="button" className="btn btn-wide" onClick={restart}>새 판</button>
          </div>
        ) : (
          <>
            <Card card={q.card} />
            <div className="mt-quiz-opts">
              {q.options.map((o) => (
                <button key={o.id} type="button" className={`mt-opt${pick ? (o.id === q.card.id ? ' right' : o.id === pick ? ' wrong' : '') : ''}`} aria-pressed={pick === o.id}
                  onClick={() => choose(o.id)}>{o.name}{pick && o.id === q.card.id ? ' — 정답' : pick === o.id ? ' — 아니에요' : ''}</button>
              ))}
            </div>
            {pick && (
              <div className="mt-res" role="status">
                <span className="small"><b>원인</b> {q.card.cause}</span>
                <span className="small"><b>대책</b> {q.card.fix}</span>
                <span className="small muted">레슨 {q.card.lessons.join(' · ')}</span>
                <button type="button" className="btn btn-wide" onClick={next}>{idx + 1 < N ? '다음 카드' : '결과 보기'}</button>
              </div>
            )}
          </>
        )}
      </Sec>
      <Sec id="mt-fl" title="카드 모아 보기">
        <button type="button" className="btn btn-wide" aria-expanded={browse} onClick={() => setBrowse((b) => !b)}>{browse ? '접기' : `카드 ${FORMS.length}장 모두 펼치기`}</button>
        {browse && FORMS.map((c) => (
          <div key={c.id} className="mt-res">
            <b>{c.name}</b>
            <Card card={c} />
            <span className="small"><b>원인</b> {c.cause}</span>
            <span className="small"><b>대책</b> {c.fix}</span>
          </div>
        ))}
      </Sec>
    </>
  );
}

function Card({ card }: { card: FormCard }) {
  const a = ART[card.id];
  return (
    <figure className="mt-fig mt-card-fig">
      <svg viewBox="0 0 240 145" role="img" aria-label={`가상 그림: ${a.alt}`}>{a.svg}</svg>
      <figcaption><b>현장에서 본 것.</b> {card.clue}</figcaption>
    </figure>
  );
}

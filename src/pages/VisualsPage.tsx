// 그림 모음(작성자 확인용, 홈에 링크 없음) — #/visuals. 레슨에 아직 안 쓰인 그림도 한 화면에서 본다.
import { Visual } from '../components/Visual';
import { TopBar } from '../components/TopBar';
import { VISUAL_IDS } from '../lib/kinds';

export function VisualsPage() {
  return (
    <main className="page">
      <TopBar title="그림 모음" back="#/s/chem" kicker="연소·화학" />
      {VISUAL_IDS.filter((v) => v !== 'balance-game').map((id) => (
        <section key={id} className="card visual-sample" id={`v-${id}`}>
          <div className="muted small">{id}</div>
          <Visual id={id} />
        </section>
      ))}
    </main>
  );
}

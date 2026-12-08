import { FlameSim } from '../components/FlameSim';
import { TopBar } from '../components/TopBar';
import { autoChem } from '../components/Formula';

export function SimPage() {
  return (
    <main className="page">
      <TopBar title="화염 온도 시뮬레이터" back="#/s/chem" kicker="연소·화학" />
      <p className="muted small">{autoChem('메탄-공기 이론비(CH4 10 · CDA 95.24 LPM)에서 출발해, 유량 하나를 슬라이더로 밀어 단열 화염 온도와 공기비 λ 가 어떻게 바뀌는지 봐요.')}</p>
      <FlameSim />
    </main>
  );
}
